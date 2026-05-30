# ALIVE Migration History

## Scope And Evidence Note

This report compares the requested **Legacy Java ALIVE** architecture with the current **Python/FastAPI ALIVE** implementation.

Important source limitation: this repository snapshot does not contain Java source files, Maven files, Gradle files, or an archived Java module. A local scan found no `*.java`, `pom.xml`, `build.gradle`, or `settings.gradle` artifacts. The current repository documentation records ALIVE 1.0 and 2.0 as browser/JavaScript-era systems and ALIVE 3.0 as the Python backend migration. Therefore, the legacy side below is treated as the pre-Python legacy service/application architecture at a migration level, not as a file-by-file Java audit.

## Executive Summary

ALIVE migrated from a legacy application model where reasoning logic lived close to the client/application layer into a service-oriented Python backend. The current system centralizes model access, confidence scoring, contradiction analysis, refinement, memory, evaluation, and research telemetry inside `alive-api/`, while the React frontend became a visualization and interaction layer.

The migration was not a cosmetic rewrite. It changed ALIVE from a prototype-style reasoning interface into a research backend with API boundaries, persistent memory, evaluation scaffolding, streaming support, optional authentication, rate limiting, and structured failure behavior.

## What Was Removed

| Removed Area | Legacy State | Current Replacement |
|---|---|---|
| Java runtime/build path | No Java artifacts remain in this repository snapshot. | Python service under `alive-api/` with `requirements.txt`. |
| Monolithic application logic | Legacy behavior appears to have been consolidated in application/client logic rather than isolated as an API service. | Pipeline split across `main.py`, `pipeline.py`, `engine.py`, `memory/`, `agents/`, and `evaluation/`. |
| Browser/client model-key exposure | Earlier ALIVE docs mention direct Groq calls from the browser through `VITE_GROQ_API_KEY`. | Groq key moved to server-side `alive-api/.env` as `GROQ_API_KEY`. |
| Non-persistent memory | Legacy memory was static/in-memory and reset between runs. | SQLite-backed memory entries and failure clusters. |
| Ad hoc response shape | Earlier frontend logic consumed locally produced state. | Standardized backend result object with confidence journey, debate transcript, evidence layer, disagreement heatmap, and partial failure map. |
| No dedicated evaluation package | No standalone evaluation framework is documented for the legacy version. | `alive-api/evaluation/` with evaluator, test suite, and calibration utilities. |
| No production hardening layer | Legacy versions did not document auth, rate limiting, structured server errors, or health metadata. | FastAPI middleware/routes include CORS, optional API key auth, rate limiting, global errors, logging, and `/health`. |

## What Was Retained

| Retained Concept | Legacy Role | Current Python/FastAPI Role |
|---|---|---|
| ALIVE identity | Adaptive LLM with Iterative Verification. | Same project identity and research thesis. |
| React UI | Primary user interface. | Still primary interface in `alive-ui/`. |
| Groq integration | LLM provider for generation and reasoning. | Server-side Groq integration with fallback chain. |
| Multi-agent reasoning | Alpha/Beta/Gamma debate model in ALIVE 2.0-era docs. | Preserved in backend prompts and debate transcript. |
| Contradiction detection | Local NLP comparison of candidate answers. | Preserved and expanded in `engine.py`. |
| Confidence scoring | Multi-factor confidence estimate. | Preserved with confidence engine and V2 extension. |
| Iterative refinement | Up to three refinement iterations. | Preserved with audit checks for issue coverage and superficial changes. |
| Safe failure mode | Refuse or partially answer when contradictions remain. | Preserved as explicit failure result and partial failure map. |
| Confidence journey | Initial, reframed, debate, final confidence tracking. | Preserved in API response and frontend dashboard. |

## Architecture Differences

### Legacy Java/Application Architecture

The legacy system is best understood as a prototype-era application architecture:

```text
User
  -> UI/application layer
  -> local reasoning orchestration
  -> direct model calls
  -> local confidence/debate/failure rendering
```

Characteristics:

- Reasoning and presentation were more tightly coupled.
- Model access was closer to the client/application layer.
- Persistent memory and evaluation infrastructure were absent or not documented.
- Deployment boundary was less explicit because there was no documented standalone ALIVE API service in the current snapshot.

### Current Python/FastAPI Architecture

The current system separates UI from reasoning:

```text
React UI
  -> POST /api/alive/query
  -> FastAPI app
  -> pipeline orchestrator
  -> engine: Groq calls, local NLP, confidence, debate, refinement
  -> SQLite memory
  -> structured result
  -> React visualization
```

Current backend modules:

- `main.py` - FastAPI app, routes, CORS, auth, rate limiting, health, errors.
- `pipeline.py` - stage orchestration and final response assembly.
- `engine.py` - model calls, local NLP, disagreement analysis, confidence, agents, failure construction.
- `memory/` - SQLite repository and service layer.
- `agents/` - evidence and verification agent modules.
- `evaluation/` - benchmark and calibration scaffolding.
- `streaming_pipeline.py` - SSE-oriented pipeline stream.

## Feature Differences

| Feature | Legacy Java ALIVE | Current Python/FastAPI ALIVE |
|---|---|---|
| Query reframing | Not reliably documented for earliest legacy versions. | First-class stage through `call_reframer()`. |
| Multi-generation | Present in later legacy ALIVE behavior. | Server-side `call_multi_gen()` with structured candidates. |
| Debate agents | Alpha/Beta/Gamma retained from legacy multi-agent design. | Server-side Alpha, Beta, Gamma with transcript response. |
| Evidence agents | Not documented in legacy version. | Delta and Epsilon prompts/wrappers added, with evidence-oriented modules. |
| Contradiction detection | Local semantic comparison retained from legacy logic. | Bag-of-words, trigram features, cosine similarity, negation, numeric conflict, assumption analysis. |
| Confidence engine | Multi-factor scoring existed in legacy ALIVE 2.0-era docs. | Expanded confidence engine plus V2 factor support. |
| Refinement loop | Present as up to three iterations. | Preserved with issue coverage and semantic delta auditing. |
| Safe failure | Present conceptually. | API-level failure mode with stable, uncertain, unknown components and failure reason. |
| Memory | Static/in-memory legacy store. | Persistent SQLite memory and failure clusters. |
| Streaming | Not documented. | `/api/alive/stream` SSE endpoint. |
| Research mode | Not documented. | `research_mode` request flag with timing and full breakdowns. |
| Evaluation | Not documented. | Built-in evaluation endpoint and calibration helpers. |
| Production hardening | Not documented. | Rate limiting, optional API key auth, structured logging, global error handling. |

## Technology Stack Differences

| Layer | Legacy Java ALIVE | Current Python/FastAPI ALIVE |
|---|---|---|
| Backend language | Requested as Java legacy; no Java files are present in this checkout. | Python 3.x. |
| Backend framework | Not present in repository snapshot. | FastAPI 0.115.5 with uvicorn ASGI server. |
| API schema | Not documented as a standalone service contract. | Pydantic models and FastAPI-generated OpenAPI. |
| LLM client | Legacy docs indicate direct Groq access from application/browser code. | `httpx` async server-side calls to Groq OpenAI-compatible endpoint. |
| Storage | No persistent store documented for legacy versions. | SQLite through Python `sqlite3`. |
| Frontend | React UI retained. | React 18 + Vite + Tailwind CSS + lucide-react. |
| Build/dependency management | No Java Maven/Gradle files in current checkout. | `requirements.txt` for backend, `package.json` for frontend. |
| Evaluation tooling | Not documented. | Python evaluation package with calibration metrics. |
| Runtime boundary | Less explicit; application/client logic carried reasoning work. | Clear split between `localhost:5173` UI and `localhost:8000` API. |

## Migration Impact

### Security

The largest security improvement is moving model credentials out of the frontend/application layer and into the backend environment. The current design supports optional API-key protection for ALIVE itself and prevents exposing `GROQ_API_KEY` in browser bundles.

### Maintainability

The Python version decomposes the reasoning system into clearer ownership boundaries. HTTP routing, orchestration, model logic, memory, agents, streaming, and evaluation are separate modules rather than one large application logic surface.

### Research Readiness

The current version is substantially more research-ready because it can record persistent memory, expose stage timings, return structured intermediate artifacts, and run evaluation/calibration code.

### Deployment

The current architecture requires two processes: the FastAPI backend and Vite/React frontend. This is more operationally complex than a single prototype application, but it creates a cleaner production path and a safer model-key boundary.

## Migration Risks And Follow-Ups

- The frontend still contains static memory examples; these should eventually come from `/api/alive/memory/recent`.
- The streaming endpoint exists, but the frontend currently uses the non-streaming query endpoint.
- Delta and Epsilon are present as specialized agents, but the main pipeline documentation notes they are not fully integrated as default decision-makers.
- Older documentation uses ALIVE 1.0/2.0 JavaScript terminology rather than Java terminology; if a separate Java archive exists, it should be added under an archive branch or referenced here for a true file-level migration audit.

## Final State

The migration leaves ALIVE with a modern research-project shape:

```text
alive-ui/   React visualization and interaction layer
alive-api/  Python/FastAPI reasoning backend
docs/       architecture, API, pipeline, agent, confidence, and migration docs
research/   paper and evaluation preparation
assets/     README and documentation visuals
```

In practical terms, ALIVE moved from a legacy prototype/application implementation into a backend-centered verification framework suitable for API use, research evaluation, portfolio demonstration, and future deployment.
