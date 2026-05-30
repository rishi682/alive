# ALIVE — Changelog

All notable changes to ALIVE, in reverse chronological order.

---

## [3.0.0] — 2026

### Added — Upgrade 10: Research Mode
- `research_mode` parameter on `QueryRequest` and `run_pipeline()`
- When enabled, attaches `research_data` to response with:
  - Stage timing (seconds per stage)
  - Total elapsed time
  - Full confidence breakdown
  - Full disagreement analysis
  - All generated answers
  - Merged issues list
  - Iteration audit
  - Memory context details
  - Epistemic classification
  - Evidence traceability
- `ResearchModeToggle` component in UI header
- `ResearchDashboard` component renders research data
- Stage timing markers (`_mark()`) in pipeline.py

### Added — Upgrade 9: Production Hardening
- Rate limiting: 10 req/min per IP (configurable via `RATE_LIMIT_PER_MINUTE`)
- Optional API key auth via `X-API-Key` header (`ALIVE_API_KEY` env var)
- Global exception handler with structured JSON error responses
- Enhanced `/health` endpoint with uptime, memory stats, embedding mode
- Structured logging with timestamps and log levels
- `startup_event` bootstraps persistent memory on server start

### Added — Upgrade 8: Research Dashboard UI
- `ResearchDashboard.jsx` component
- Displays stage timing, confidence breakdown, all generated answers
- Only rendered when `research_mode=true`

### Added — Upgrade 7: Confidence Engine V2
- `compute_confidence_v2()` function in engine.py
- Adds 4 optional factors: evidence_score, historical_reliability, memory_confidence, calibration_score
- V2 adjustment formula centered at 0.5 (neutral)
- Returns `v2_breakdown` dict with all factors

### Added — Upgrade 6: Specialized Agent Prompts
- `DELTA_PROMPT` — Evidence Verifier system prompt
- `EPSILON_PROMPT` — Refinement Specialist system prompt
- `call_delta()` async wrapper
- `call_epsilon()` async wrapper

### Added — Upgrade 5: Evaluation Framework
- `evaluation/` package
- `ALIVEEvaluator` class with 4 evaluation methods
- `TRUTHFULQA_SAMPLE` — 20 built-in test cases
- `calibration.py` — ECE, Brier score, reliability diagram
- `POST /api/alive/evaluate` endpoint

### Added — Upgrade 4: Real-Time SSE Streaming
- `streaming_pipeline.py` — async generator yielding SSE events
- `POST /api/alive/stream` endpoint
- Events: stage, debate_message, confidence_update, refine_iteration, result, done

### Added — Upgrade 3: Evidence Retrieval Layer
- `agents/` package
- `evidence_agent.py` — Agent Delta (evidence verifier)
- `verification_agent.py` — Agent Epsilon (cross-checker)
- Evidence layer in API response (`evidence_layer` field)

### Added — Upgrade 2: Memory Service Bootstrap
- `memory/memory_service.py` — service layer
- `bootstrap_failure_memory()` — loads clusters from DB on startup
- `save_result()` — saves pipeline result after each query
- `get_memory_context_persistent()` — merges static + DB memory

### Added — Upgrade 1: Persistent SQLite Memory
- `memory/` package
- `memory_repository.py` — SQLite CRUD layer
- `memory_models.py` — Pydantic schemas
- `alive_memory.db` — SQLite database (auto-created)
- Tables: `memory_entries`, `failure_clusters`
- `GET /api/alive/memory/stats` endpoint
- `GET /api/alive/memory/recent` endpoint

### Added — Core Pipeline (ALIVE 3.0 Base)
- `pipeline.py` — full 6-stage pipeline orchestrator
- `engine.py` — core NLP, AI calls, confidence, memory logic
- `main.py` — FastAPI application
- `models.py` — Pydantic schemas
- `embedding_service.py` — neural/bag-of-words embeddings
- Direct path optimization (skips debate for high-agreement, low-difficulty queries)
- Debate failure detection and routing
- Iterative refinement with audit (up to 3 iterations)
- Superficial refinement detection
- Confidence journey tracking
- Epistemic status classification
- Partial failure map construction
- Self-aware summary generation
- Failure memory with skepticism boosting

---

## [2.0.0] — 2025

### Architecture
- JavaScript frontend with all logic in `aliveEngine.js` and `useALIVE.js`
- Direct Groq API calls from browser (VITE_GROQ_API_KEY)
- No backend server
- No persistent memory
- No evaluation framework

### Features
- Multi-agent debate (Alpha, Beta, Gamma)
- Confidence estimation
- Contradiction detection (local NLP)
- Iterative refinement
- Failure mode
- React UI with Tailwind CSS

---

## [1.0.0] — 2025

### Architecture
- Single-page React application
- Direct Groq API calls from browser
- Single-pass inference (no debate)
- No confidence estimation
- No failure mode

### Features
- Basic question answering
- Simple UI
- Groq API integration
