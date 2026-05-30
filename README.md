# ALIVE

![ALIVE GitHub banner](assets/images/github-banner.png)

**Adaptive LLM with Iterative Verification**

ALIVE is a research-grade reasoning system for reducing overconfident hallucinations in large language model responses. Instead of producing one smooth answer and hiding uncertainty, ALIVE reframes the question, generates independent candidate answers, detects disagreement, runs a multi-agent debate, refines unstable claims, and activates safe failure when the system cannot justify full certainty.

> Failure is a feature: ALIVE would rather return a partial answer or refuse than bluff through unresolved contradictions.

## Key Features

- **Query reframing** for ambiguity reduction before generation.
- **Multi-generation reasoning** with independent candidate answers.
- **Contradiction detection** using local semantic, numeric, negation, and assumption checks.
- **Confidence engine** that separates agreement, stability, evidence, difficulty, memory, and contradiction penalties.
- **Multi-agent debate** with Alpha as defender, Beta as critic, and Gamma as judge.
- **Iterative refinement** that targets explicit issues instead of cosmetic rewriting.
- **Safe failure mode** that returns stable components and uncertainty maps when confidence remains unsafe.
- **Semantic memory** with SQLite-backed failure clusters and skepticism boosting.
- **Research dashboard** for confidence trajectory, conflicts, evidence, and memory analysis.

## Architecture

![ALIVE architecture diagram](assets/images/architecture-diagram.png)

ALIVE has two main services:

- `alive-ui/` - React 18, Vite, Tailwind CSS, and lucide-react.
- `alive-api/` - FastAPI, Groq chat completions, local NLP, SQLite memory, and evaluation utilities.

The frontend visualizes pipeline state, confidence movement, debate, refinements, safe failure, and research metrics. The backend owns the actual reasoning pipeline and returns a structured result object designed for auditability.

## Pipeline

![ALIVE pipeline flow](assets/images/pipeline-flow.png)

```text
User Query
  -> Query Reframer
  -> Multi Generator
  -> Disagreement Analysis
  -> Confidence Estimation
  -> Alpha/Beta/Gamma Debate
  -> Iterative Refinement
  -> Safe Failure Check
  -> Final Answer or Partial Refusal
```

## Visual System

| Agent Debate | Confidence Engine |
|---|---|
| ![Agent debate](assets/images/agent-debate.png) | ![Confidence engine](assets/images/confidence-engine.png) |

| Safe Failure | Roadmap |
|---|---|
| ![Safe failure](assets/images/safe-failure.png) | ![Roadmap](assets/images/roadmap.png) |

## Screenshots

The interface is designed as a dark research console with visible uncertainty, confidence stages, debate transcripts, partial failure maps, and a research dashboard. Add live screenshots to `assets/screenshots/` before publishing a public release.

Recommended screenshot set:

- Home and query input
- Pipeline processing
- Multi-agent debate
- Safe failure mode
- Research dashboard

## Installation

### Prerequisites

- Node.js 18+
- Python 3.10+
- A Groq API key for live model calls

### Backend

```bash
cd alive-api
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Create `alive-api/.env`:

```env
GROQ_API_KEY=your_groq_key_here
ALIVE_API_KEY=
RATE_LIMIT_PER_MINUTE=10
```

Run the API:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend

```bash
cd alive-ui
npm install
npm run dev
```

Open `http://localhost:5173`.

Optional frontend environment:

```env
VITE_API_URL=http://localhost:8000
```

## Running Locally

Start the backend first, then the frontend.

```bash
cd alive-api
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

```bash
cd alive-ui
npm run dev
```

Check API health:

```bash
curl http://localhost:8000/health
```

Submit a query:

```bash
curl -X POST http://localhost:8000/api/alive/query ^
  -H "Content-Type: application/json" ^
  -d "{\"query\":\"How does quantum entanglement work?\",\"research_mode\":true}"
```

## Folder Structure

```text
.
|-- alive-api/
|   |-- agents/
|   |-- evaluation/
|   |-- memory/
|   |-- embedding_service.py
|   |-- engine.py
|   |-- main.py
|   |-- models.py
|   |-- pipeline.py
|   |-- streaming_pipeline.py
|   `-- requirements.txt
|-- alive-ui/
|   |-- public/
|   |-- src/
|   |   |-- components/
|   |   |-- hooks/
|   |   |-- lib/
|   |   |-- App.jsx
|   |   `-- index.css
|   `-- package.json
|-- assets/
|   `-- images/
|-- docs/
|-- research/
|-- scripts/
`-- README.md
```

## API Documentation

Base URL: `http://localhost:8000`

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Health, version, memory stats, embedding mode |
| `POST` | `/api/alive/query` | Run the full ALIVE pipeline |
| `POST` | `/api/alive/stream` | Server-Sent Events pipeline stream |
| `GET` | `/api/alive/memory/stats` | Persistent memory statistics |
| `GET` | `/api/alive/memory/recent` | Recent memory entries |
| `POST` | `/api/alive/evaluate` | Built-in evaluation suite |

See [docs/API_REFERENCE.md](docs/API_REFERENCE.md) for request and response examples.

## Documentation

Start with [docs/MASTER_INDEX.md](docs/MASTER_INDEX.md).

Core references:

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Pipeline Flow](docs/PIPELINE_FLOW.md)
- [Agents](docs/AGENTS.md)
- [Confidence Engine](docs/CONFIDENCE_ENGINE.md)
- [Contradiction Detection](docs/CONTRADICTION_DETECTION.md)
- [Safe Failure Mode](docs/SAFE_FAILURE_MODE.md)
- [Evaluation Plan](docs/EVALUATION_PLAN.md)
- [Repository Audit](docs/REPOSITORY_AUDIT.md)

## Research

ALIVE is framed as a research prototype for confidence-aware LLM verification.

Potential paper title:

**ALIVE: A Multi-Agent Iterative Verification Framework for Reducing Overconfident Hallucinations in Large Language Models**

Research materials:

- [Abstract Draft](research/abstract-draft.md)
- [Contribution Summary](research/contribution-summary.md)
- [Related Work Notes](research/related-work-notes.md)
- [Evaluation Methodology](research/evaluation-methodology.md)
- [Benchmark Plan](research/benchmark-plan.md)
- [Publication Targets](research/publication-targets.md)

## Roadmap

- **ALIVE 1.0** - single-page UI prototype and core project concept.
- **ALIVE 2.0** - multi-agent debate, contradiction surfacing, confidence journey.
- **ALIVE 3.0** - FastAPI backend, Groq integration, semantic memory, research mode.
- **ALIVE 4.0** - benchmark suite, calibration reports, streaming frontend, paper-ready experiments.

See [docs/FUTURE_ROADMAP.md](docs/FUTURE_ROADMAP.md).

## Future Work

- Replace static sidebar memory examples with live memory API data.
- Wire the frontend to `/api/alive/stream` for true real-time stage updates.
- Add automated tests for contradiction detection, confidence scoring, and failure mapping.
- Add CI for frontend build, backend linting, and evaluation smoke tests.
- Publish benchmark results and calibration plots.
- Add deployment documentation for production demos.

## License

MIT. See [LICENSE](LICENSE).
