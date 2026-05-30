# ALIVE — Version History

Architecture evolution from ALIVE 1.0 to 3.0.

---

## ALIVE 1.0 — Initial Prototype

### Architecture
```
Browser
  └── React UI
      └── Direct Groq API calls (VITE_GROQ_API_KEY in browser)
```

### Capabilities
- Single-pass LLM inference
- Basic question answering
- Simple React UI
- No verification, no debate, no confidence estimation

### Limitations
- API key exposed in browser
- No uncertainty quantification
- No failure mode
- No memory
- Single answer, no cross-checking

---

## ALIVE 2.0 — Multi-Agent JavaScript

### Architecture
```
Browser
  └── React UI
      ├── useALIVE.js (pipeline state + logic)
      └── aliveEngine.js (all AI calls + NLP)
          └── Direct Groq API calls
```

### New Capabilities
- Multi-agent debate (Alpha, Beta, Gamma)
- Local contradiction detection (bag-of-words + cosine similarity)
- Confidence estimation (multi-factor formula)
- Iterative refinement (up to 3 iterations)
- Safe failure mode
- Partial failure map
- Confidence journey tracking
- Epistemic status classification
- Memory store (static, in-memory)
- Skepticism boosting from failure clusters

### Architecture Decisions
- All logic in JavaScript (aliveEngine.js ~1000+ lines)
- Direct browser-to-Groq API calls
- No backend server
- No persistent storage

### Limitations
- API key in browser (security risk)
- No persistent memory (resets on page refresh)
- No evaluation framework
- No streaming
- No production hardening

---

## ALIVE 3.0 — Python Backend Migration

### Architecture
```
Browser                          Python Backend
  └── React UI                     └── FastAPI
      ├── useALIVE.js (state)          ├── main.py (routes)
      └── aliveEngine.js (HTTP)        ├── pipeline.py (orchestrator)
          └── POST /api/alive/query    ├── engine.py (core logic)
                                       ├── memory/ (SQLite)
                                       ├── agents/ (Delta, Epsilon)
                                       └── evaluation/ (framework)
```

### Migration
All logic from `aliveEngine.js` and `useALIVE.js` was ported to Python:

| JavaScript (2.0) | Python (3.0) |
|------------------|--------------|
| `aliveEngine.js` | `engine.py` + `pipeline.py` |
| `runALIVEQuery()` | `run_pipeline()` |
| `MEMORY_STORE` | `engine.MEMORY_STORE` + SQLite |
| `_failure_memory` | `engine._failure_memory` + SQLite |
| Direct Groq calls | `_groq_call()` with fallback chain |
| Inline NLP | Dedicated NLP functions in engine.py |

### New Capabilities (3.0 vs 2.0)
- **Persistent memory** — SQLite storage survives restarts
- **Evidence agents** — Delta and Epsilon (not yet integrated in main pipeline)
- **Real-time streaming** — SSE endpoint
- **Evaluation framework** — ALIVEEvaluator with calibration metrics
- **Production hardening** — rate limiting, auth, logging, error handling
- **Research mode** — stage timing and full breakdowns
- **Model fallback chain** — 4 models, automatic fallback
- **Neural embeddings** — optional sentence-transformers support
- **API security** — key stays on server, not in browser

### Frontend Changes (3.0)
- `aliveEngine.js` reduced to a thin HTTP client shim (~30 lines)
- `useALIVE.js` handles state and maps backend response to frontend state
- All AI logic removed from frontend
- `ResearchModeToggle` and `ResearchDashboard` added

### Breaking Changes (2.0 → 3.0)
- Requires Python backend running on port 8000
- `VITE_GROQ_API_KEY` no longer needed in frontend `.env`
- `GROQ_API_KEY` must be set in `alive-api/.env`
- Response field names changed (snake_case from backend, camelCase in frontend state)

---

## Planned: ALIVE 4.0

See [FUTURE_ROADMAP.md](FUTURE_ROADMAP.md) for details.

### Key Changes
- Delta and Epsilon integrated into main pipeline
- Neural embeddings by default
- Calibrated confidence (Platt scaling)
- Web search integration
- TruthfulQA benchmark results
- Redis-backed rate limiting
- Response caching
