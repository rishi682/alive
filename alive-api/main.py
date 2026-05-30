from __future__ import annotations
"""
main.py — ALIVE 3.0 FastAPI Application
Upgrades: 4 (streaming), 9 (production hardening), 10 (research mode)
"""
import os
import time
import traceback
import logging
from collections import defaultdict
from datetime import datetime
from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from models import QueryRequest
from pipeline import run_pipeline
from dotenv import load_dotenv

load_dotenv()

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("alive")

# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(title="ALIVE API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Startup — bootstrap persistent memory
# ---------------------------------------------------------------------------
_start_time = time.time()

@app.on_event("startup")
async def startup_event():
    try:
        from memory.memory_service import bootstrap_failure_memory
        bootstrap_failure_memory()
        logger.info("ALIVE 3.0 started — persistent memory loaded")
    except Exception as e:
        logger.warning(f"Memory bootstrap skipped: {e}")

# ---------------------------------------------------------------------------
# Upgrade 9 — Rate limiting (in-memory, per IP)
# ---------------------------------------------------------------------------
_rate_store: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT = int(os.getenv("RATE_LIMIT_PER_MINUTE", "10"))

def _check_rate_limit(ip: str) -> bool:
    now = time.time()
    window = [t for t in _rate_store[ip] if now - t < 60]
    _rate_store[ip] = window
    if len(window) >= RATE_LIMIT:
        return False
    _rate_store[ip].append(now)
    return True

# ---------------------------------------------------------------------------
# Upgrade 9 — Optional API key auth
# ---------------------------------------------------------------------------
ALIVE_API_KEY = os.getenv("ALIVE_API_KEY", "")

def _check_api_key(request: Request) -> None:
    if not ALIVE_API_KEY:
        return  # Auth disabled — backward compatible
    key = request.headers.get("X-API-Key", "")
    if key != ALIVE_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key header")

# ---------------------------------------------------------------------------
# Upgrade 9 — Global error handler
# ---------------------------------------------------------------------------
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}\n{traceback.format_exc()}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)},
    )

# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/health")
async def health():
    """Upgrade 9 — Enhanced health endpoint."""
    stats = {"total_queries": 0, "failure_clusters": 0}
    embedding_mode = "bag-of-words"
    try:
        from memory.memory_service import get_stats
        stats = get_stats()
    except Exception:
        pass
    try:
        from embedding_service import IS_NEURAL
        embedding_mode = "neural" if IS_NEURAL else "bag-of-words"
    except Exception:
        pass
    return {
        "status": "ok",
        "version": "3.0.0",
        "memory_entries": stats.get("total_queries", 0),
        "failure_clusters": stats.get("failure_clusters", 0),
        "embedding_mode": embedding_mode,
        "uptime_seconds": round(time.time() - _start_time),
    }


@app.post("/api/alive/query")
async def query(request_body: QueryRequest, request: Request):
    """
    Main query endpoint — backward compatible with ALIVE 2.0.
    Upgrade 9: rate limiting, auth, logging.
    Upgrade 10: research_mode support.
    """
    ip = request.client.host if request.client else "unknown"

    # Auth
    _check_api_key(request)

    # Rate limit
    if not _check_rate_limit(ip):
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Max 10 requests/minute.")

    if not request_body.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    start = time.time()
    logger.info(f"[query] ip={ip} query='{request_body.query[:80]}' research_mode={request_body.research_mode}")

    result = await run_pipeline(request_body.query.strip(), research_mode=request_body.research_mode)

    elapsed = round(time.time() - start, 2)
    logger.info(
        f"[result] status={result.get('status')} confidence={result.get('confidence')} "
        f"failure={result.get('failure_mode')} elapsed={elapsed}s"
    )

    # Save to persistent memory (non-blocking best-effort)
    try:
        from memory.memory_service import save_result
        save_result(result, request_body.query.strip())
    except Exception as e:
        logger.warning(f"Memory save failed: {e}")

    return result


@app.post("/api/alive/stream")
async def stream_query(request_body: QueryRequest, request: Request):
    """
    Upgrade 4 — Real-time SSE streaming endpoint.
    Returns Server-Sent Events as the pipeline executes.
    Backward compatible — /api/alive/query still works unchanged.
    """
    ip = request.client.host if request.client else "unknown"
    _check_api_key(request)

    if not _check_rate_limit(ip):
        raise HTTPException(status_code=429, detail="Rate limit exceeded.")

    if not request_body.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    logger.info(f"[stream] ip={ip} query='{request_body.query[:80]}'")

    from streaming_pipeline import run_streaming_pipeline

    return StreamingResponse(
        run_streaming_pipeline(request_body.query.strip()),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/alive/memory/stats")
async def memory_stats(request: Request):
    """Return persistent memory statistics."""
    _check_api_key(request)
    try:
        from memory.memory_service import get_stats
        return get_stats()
    except Exception as e:
        return {"error": str(e)}


@app.get("/api/alive/memory/recent")
async def memory_recent(request: Request, limit: int = 10):
    """Return recent query history."""
    _check_api_key(request)
    try:
        from memory.memory_service import get_repository
        return get_repository().get_recent(limit=min(limit, 50))
    except Exception as e:
        return {"error": str(e)}


@app.post("/api/alive/evaluate")
async def run_evaluation(request: Request):
    """Run the built-in evaluation suite."""
    _check_api_key(request)
    try:
        from evaluation.evaluator import ALIVEEvaluator
        from evaluation.test_suite import TRUTHFULQA_SAMPLE
        from pipeline import run_pipeline as _pipeline

        async def _pipeline_wrapper(q: str) -> dict:
            return await _pipeline(q)

        evaluator = ALIVEEvaluator(_pipeline_wrapper)
        results = await evaluator.run_full_evaluation(TRUTHFULQA_SAMPLE[:5])  # limit for speed
        report = evaluator.generate_report(results)
        return {"results": results, "report": report}
    except Exception as e:
        logger.error(f"Evaluation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
