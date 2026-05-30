# ALIVE — System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     BROWSER (React UI)                       │
│  alive-ui/src/                                               │
│  ├── App.jsx              — layout, routing, state display   │
│  ├── hooks/useALIVE.js    — pipeline state manager          │
│  ├── lib/aliveEngine.js   — thin HTTP client to backend      │
│  └── components/          — 20+ UI components               │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP POST /api/alive/query
                       │ JSON: { query: string, research_mode: bool }
┌──────────────────────▼──────────────────────────────────────┐
│                  PYTHON FASTAPI BACKEND                       │
│  alive-api/                                                  │
│  ├── main.py              — FastAPI app, CORS, routes        │
│  ├── models.py            — Pydantic request/response schemas│
│  ├── pipeline.py          — 6-stage pipeline orchestrator    │
│  ├── engine.py            — NLP, AI calls, confidence logic  │
│  ├── embedding_service.py — neural embeddings (optional)    │
│  ├── streaming_pipeline.py — SSE streaming                  │
│  ├── memory/              — persistent SQLite storage        │
│  ├── agents/              — evidence + verification agents   │
│  └── evaluation/          — evaluation framework            │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS POST (httpx async)
                       │ Bearer: GROQ_API_KEY
┌──────────────────────▼──────────────────────────────────────┐
│                   GROQ CLOUD API                             │
│  api.groq.com/openai/v1/chat/completions                     │
│  Models (fallback chain):                                    │
│  1. llama-3.3-70b-versatile  (primary)                       │
│  2. llama3-70b-8192          (fallback 1)                    │
│  3. llama3-8b-8192           (fallback 2)                    │
│  4. mixtral-8x7b-32768       (fallback 3)                    │
└─────────────────────────────────────────────────────────────┘
```

## Backend Architecture

### Module Map

```
alive-api/
├── main.py                  FastAPI app entry point
├── models.py                Pydantic schemas (QueryRequest, QueryResponse)
├── pipeline.py              Full pipeline orchestrator (run_pipeline)
├── engine.py                Core logic: NLP, Groq calls, confidence, memory
├── embedding_service.py     Neural/bag-of-words embeddings
├── streaming_pipeline.py    SSE streaming variant
├── alive_memory.db          SQLite database (auto-created)
├── .env                     GROQ_API_KEY, ALIVE_API_KEY, RATE_LIMIT
├── requirements.txt         Python dependencies
├── memory/
│   ├── __init__.py
│   ├── memory_models.py     Pydantic schemas for memory
│   ├── memory_repository.py SQLite CRUD layer
│   └── memory_service.py    Service layer + bootstrap
├── agents/
│   ├── __init__.py
│   ├── evidence_agent.py    Agent Delta (evidence verifier)
│   └── verification_agent.py Agent Epsilon (cross-checker)
└── evaluation/
    ├── __init__.py
    ├── evaluator.py         ALIVEEvaluator class
    ├── test_suite.py        20 built-in test cases
    └── calibration.py       ECE, Brier score, reliability diagram
```

### Core Modules

#### `main.py` — FastAPI Application
- Entry point for all HTTP requests
- CORS middleware (allows localhost:5173 and wildcard)
- Rate limiting: 10 req/min per IP (configurable via `RATE_LIMIT_PER_MINUTE`)
- Optional API key auth via `X-API-Key` header (disabled if `ALIVE_API_KEY` not set)
- Global exception handler with structured JSON errors
- Startup event: bootstraps persistent failure memory from SQLite

Routes:
| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Liveness check + stats |
| POST | `/api/alive/query` | Main query endpoint |
| POST | `/api/alive/stream` | SSE streaming endpoint |
| GET | `/api/alive/memory/stats` | Memory statistics |
| GET | `/api/alive/memory/recent` | Query history |
| POST | `/api/alive/evaluate` | Run evaluation suite |

#### `pipeline.py` — Pipeline Orchestrator
- `run_pipeline(query, research_mode=False)` — main async function
- Sequences all 6 stages with timing markers
- Manages state between stages
- Decides routing (direct path vs debate vs failure)
- Attaches `research_data` when `research_mode=True`
- Returns full result dict with all fields

#### `engine.py` — Core Logic (~874 lines)
Contains:
- **NLP layer** — tokenization, stemming, bag-of-words, trigrams, cosine similarity
- **Groq API layer** — `_groq_call()` with 4-model fallback chain
- **6 public agent wrappers** — reframer, multi_gen, alpha, beta, gamma, refiner
- **2 optional agent wrappers** — delta (evidence), epsilon (surgical refinement)
- **Disagreement analysis** — `analyze_disagreement()` with pairwise claim comparison
- **Confidence engine** — V1 and V2 formulas
- **Memory system** — static store + dynamic failure clusters
- **Helper functions** — merge, classify, build, audit

#### `embedding_service.py` — Neural Embeddings (Optional)
- Tries to load `sentence-transformers` (all-MiniLM-L6-v2)
- Falls back to bag-of-words if unavailable
- Exports: `embed_text()`, `batch_embed()`, `semantic_similarity()`, `IS_NEURAL` flag
- Current state: **bag-of-words active** (neural ready when installed)

#### `memory/` Package — Persistent Storage
- `memory_repository.py` — SQLite interface
  - Tables: `memory_entries`, `failure_clusters`
  - Methods: `save_entry`, `get_recent`, `search_similar`, `load_failure_clusters`, `get_stats`
- `memory_service.py` — Service layer
  - `bootstrap_failure_memory()` — loads clusters from DB into engine on startup
  - `save_result()` — saves pipeline result after each query
  - `get_memory_context_persistent()` — merges static + DB memory
- `memory_models.py` — Pydantic schemas

#### `agents/` Package — Specialized Agents
- `evidence_agent.py` — Agent Delta
  - Assesses evidence quality per claim
  - Returns support/contradiction scores per claim
- `verification_agent.py` — Verification Agent (Epsilon role)
  - Cross-checks answer against evidence report
  - Produces verification verdict + confidence adjustment

#### `evaluation/` Package — Evaluation Framework
- `evaluator.py` — `ALIVEEvaluator` class
  - `evaluate_truthfulness()` — keyword overlap proxy
  - `evaluate_hallucination()` — trap-based detection
  - `evaluate_failure_detection()` — precision/recall/F1
  - `evaluate_confidence_calibration()` — ECE, Brier score
  - `run_full_evaluation()` — runs all evaluations
  - `generate_report()` — markdown report
- `test_suite.py` — 20 built-in test cases
- `calibration.py` — ECE, reliability diagram, Brier score

#### `streaming_pipeline.py` — Real-Time Streaming
- `run_streaming_pipeline()` — async generator
- Yields SSE events at each stage
- Events: `stage`, `debate_message`, `confidence_update`, `refine_iteration`, `result`, `done`

## Frontend Architecture

### Component Hierarchy

```
App.jsx (ErrorBoundary wrapper)
└── AppInner
    ├── ConsensusFlash        — animated flash on consensus
    ├── Header                — title, research toggle, status badge
    ├── Sidebar               — system stance, stats, memory store
    ├── [sticky] PipelineStrip — stage progress + confidence trajectory
    ├── main content area
    │   ├── HeroState         — initial empty state
    │   ├── StageBanner       — animated stage label while processing
    │   ├── [low conf] LowConfMode banner
    │   ├── [conflict] contradiction flash
    │   ├── DebatePanel       — Alpha/Beta/Gamma transcript (live + final)
    │   ├── RefinementLoop    — iteration progress
    │   ├── ConsoleLog        — debug log entries
    │   ├── FailureCard       — if failure_mode=true
    │   ├── AnswerCard        — main answer + all metadata
    │   │   ├── ConfidencePill + ConfidenceBar
    │   │   ├── BeforeAfter   — initial vs refined diff
    │   │   ├── DebatePanel   — final transcript
    │   │   ├── DisagreementHeatmap
    │   │   ├── EvidenceLayer
    │   │   └── ConfidenceExplainer
    │   └── ResearchDashboard — research mode only
    └── [sticky] QueryBox     — input + suggestions
```

### State Management (`useALIVE.js`)

| State | Type | Description |
|-------|------|-------------|
| `stage` | string | idle/query/generate/estimate/debate/refine/answer |
| `query` | string | User input |
| `result` | object | Full pipeline result |
| `isProcessing` | bool | Request in flight |
| `stageLog` | array | Console log entries |
| `debateMessages` | array | Alpha/Beta/Gamma transcript |
| `currentIteration` | number | Refinement iteration count |
| `confidenceHistory` | array | Confidence at each stage |
| `memoryHits` | array | Retrieved memory entries |
| `conflictDetected` | bool | Whether contradictions found |
| `consensusReached` | bool | Whether debate resolved |
| `failureMode` | bool | Whether system refused |
| `researchMode` | bool | Research mode toggle |
| `disagreementHeatmap` | object | Conflict visualization data |
| `evidenceLayer` | object | Assumptions + evidence |
| `confidenceExplainer` | object | Confidence breakdown |

### Communication

`aliveEngine.js` exports:
- `runALIVEQuery(query, researchMode)` — single `fetch` POST to `/api/alive/query`
- `MEMORY_STORE` — static memory entries for sidebar display
- `API_BASE` — reads from `VITE_API_URL` env var, defaults to `http://localhost:8000`

## AI Layer

### Groq API Integration

| Property | Value |
|----------|-------|
| Endpoint | `https://api.groq.com/openai/v1/chat/completions` |
| Auth | Bearer token (GROQ_API_KEY) |
| Timeout | 60 seconds per call |
| Temperature | 0.35 |
| Max tokens | 2048 |
| Calls per query | 6–9 (reframer, multi_gen, alpha+beta parallel, gamma, refiner×1-3) |

### Model Fallback Chain

```
llama-3.3-70b-versatile  →  llama3-70b-8192  →  llama3-8b-8192  →  mixtral-8x7b-32768
```

If a model returns a 400/404 or "model" error, the next model is tried automatically.

## Memory Layer

### Static Memory (in-memory)
- 4 hardcoded entries (quantum computing, transformers, dark matter, CRISPR)
- Pre-embedded at startup using `_text_to_embedding()`
- Retrieved by cosine similarity (threshold ≥ 0.16)

### Dynamic Memory (SQLite)
- Failure clusters (up to 24 in-memory, unlimited in DB)
- Stored in `alive_memory.db`
- Loaded on startup via `bootstrap_failure_memory()`
- Updated after each failure via `record_failure_pattern()`
- Skepticism boost (0–32%) applied to similar queries

### Persistent Query History
- Every query result saved to `memory_entries` table
- Searchable by embedding similarity
- Provides historical reliability context

## Confidence Layer

### V1 Formula

```
Positive factors (weighted sum):
  base_confidence × 0.24
  support         × 0.24
  agreement       × 0.16
  stability       × 0.14
  evidence        × 0.12
  refinement      × 0.10

Penalties (subtracted):
  disagreement_severity × 0.16
  unresolved_issues     × 0.13
  assumption_count      × 0.05
  memory_skepticism     × 0.06
  difficulty_penalty    × 0.80

Floor logic (if signal ≥ 0.35 and not hard_failure):
  stable_components > 0  → floor = 40%
  unresolved issues      → floor = 25%
  otherwise              → floor = 32%
```

### V2 Extensions

Adds 4 additional factors:
- `evidence_score` (0–100) — from Delta agent
- `historical_reliability` (0–100) — from memory DB
- `memory_confidence` (0–100) — from memory context
- `calibration_score` (0–100) — from evaluation framework

V2 adjustment formula:
```
v2_adjustment = (evidence_factor - 0.5) × 0.12
              + (historical_factor - 0.5) × 0.08
              + (memory_factor - 0.5) × 0.06
              + (calibration_factor - 0.5) × 0.04
```
