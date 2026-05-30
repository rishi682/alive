# ALIVE Repository Audit

## Snapshot

ALIVE is organized as a two-service research prototype:

- `alive-ui/` contains the React 18 + Vite + Tailwind interface.
- `alive-api/` contains the FastAPI backend, Groq integration, memory layer, and evaluation package.
- `docs/` contains architecture, pipeline, agent, confidence, memory, research, and roadmap documentation.
- `research/` contains publication-preparation notes.
- `assets/images/` contains README and documentation graphics.

## Frontend

The frontend is a single-page research console. `alive-ui/src/App.jsx` coordinates layout and top-level UI state, while `alive-ui/src/hooks/useALIVE.js` owns pipeline state transitions, backend calls, stage animation, confidence history, and error handling. Visual behavior is split across focused components including debate, refinement, confidence, evidence, failure, and research dashboard views.

Strengths:

- Strong visual identity aligned with the ALIVE thesis: dark research-console UI, confidence states, debate panels, and failure surfacing.
- Clear mapping from backend snake_case fields into frontend camelCase view models.
- Research mode is already represented as a first-class UI toggle.

Risks and improvements:

- Backend streaming exists, but the frontend currently calls the non-streaming endpoint.
- Static sidebar memory examples are useful for demo polish but should eventually be replaced by `/api/alive/memory/recent`.
- The GitHub link in the header should be updated to the real repository URL before publishing.

## Backend

The backend exposes `/health`, `/api/alive/query`, `/api/alive/stream`, memory stats/history, and evaluation endpoints. `pipeline.py` orchestrates the full ALIVE reasoning flow. `engine.py` contains local NLP, Groq calls, disagreement analysis, confidence logic, debate wrappers, partial failure construction, and refinement auditing.

Strengths:

- Clear research pipeline with explicit stages: reframe, generate, estimate, debate, refine, answer.
- Optional API-key gate and simple in-memory rate limiting.
- Persistent SQLite memory layer with failure clusters.
- Evaluation package with calibration and test-suite scaffolding.

Risks and improvements:

- `.env` and generated SQLite files should remain local-only; `.gitignore` now covers them.
- The project should add backend unit tests around contradiction detection, confidence scoring, and failure mapping.
- Production deployment should replace in-memory rate limiting with shared storage.

## APIs

The API surface is compact and suitable for research demos:

- `GET /health`
- `POST /api/alive/query`
- `POST /api/alive/stream`
- `GET /api/alive/memory/stats`
- `GET /api/alive/memory/recent`
- `POST /api/alive/evaluate`

The response model already includes confidence journey, debate transcript, disagreement heatmap, evidence layer, confidence explainer, refinement iterations, and partial failure data.

## Documentation

The documentation set is broad and now includes a master index. Existing files cover the major system surfaces requested for a publication-ready open-source project.

Recommended next step:

- Normalize older box-drawing diagrams whose encoding appears damaged in some files.
- Add screenshots captured directly from the app after a final visual QA pass.
- Add endpoint examples with `curl` and JavaScript snippets.

## Assets

The repository now has generated PNG assets under `assets/images/` for:

- README banner
- Architecture diagram
- Pipeline flow
- Agent debate
- Confidence engine
- Safe failure mode
- Roadmap

These images are designed to match the ALIVE interface references: dark research-console surfaces, violet/cyan/amber accents, rounded system panels, and confidence/failure visual language.

## Publication Readiness

ALIVE is suitable for a GitHub portfolio and research prototype showcase after the following final touches:

- Add a real license holder name and year.
- Replace placeholder repository links with the final GitHub URL.
- Add CI for frontend build and backend tests.
- Add a short demo video or GIF once the public repo URL is stable.
