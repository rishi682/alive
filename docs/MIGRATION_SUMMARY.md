# ALIVE Migration Summary

## Scope

This migration replaces the previous GitHub `main` contents with the local ALIVE 3.0 workspace, which is now the canonical project source.

Backup branch:

- `legacy-alive` preserves the old GitHub `main` state at commit `506ec0f42bf9ecf4c5ee84647c3af491bb90a0d5`.

## Files Removed

No tracked GitHub files required deletion as standalone paths during the ALIVE 3.0 replacement because the local canonical workspace still contains the existing React frontend paths.

The old repository structure was superseded by updated versions of shared files such as:

- `README.md`
- `.gitignore`
- `alive-ui/src/App.jsx`
- `alive-ui/src/lib/aliveEngine.js`
- frontend UI components and configuration files

Local runtime and temporary files were intentionally excluded from the upgrade:

- `.env`
- `__pycache__/`
- `*.pyc`
- `alive_memory.db`
- logs
- temporary Playwright/debug files
- `node_modules/`
- `dist/`

## Files Added

Major additions in ALIVE 3.0:

- `alive-api/` - FastAPI backend, pipeline engine, memory service, agents, and evaluation framework.
- `docs/` - architecture, API, pipeline, confidence, debate, memory, migration, cleanup, and research documentation.
- `research/` - abstract, contribution summary, related work notes, evaluation methodology, benchmark plan, and publication targets.
- `assets/` - README/documentation visuals and asset inventory.
- `scripts/generate-alive-assets.ps1` - deterministic generator for ALIVE documentation graphics.
- `LICENSE` - MIT license.

## Architecture Changes

### Previous GitHub Main

```text
React/Vite frontend
  -> browser-side ALIVE interaction logic
  -> no Python backend in repository
  -> no persistent backend memory
  -> no docs/research publication structure
```

### ALIVE 3.0

```text
React 18 frontend
  -> FastAPI backend
  -> Groq model integration
  -> multi-agent verification pipeline
  -> confidence and contradiction engines
  -> SQLite-backed memory service
  -> evaluation and calibration package
  -> research/documentation assets
```

## ALIVE 1.0 To ALIVE 3.0 Evolution

### ALIVE 1.0

- Single-page React prototype.
- Basic question answering.
- Direct model interaction from the application layer.
- No persistent memory, confidence calibration, debate, or safe failure.

### ALIVE 2.0

- Multi-agent JavaScript-era verification.
- Alpha, Beta, and Gamma debate roles.
- Local contradiction detection.
- Confidence journey and safe-failure concepts.
- Still prototype-oriented and frontend-heavy.

### ALIVE 3.0

- Python/FastAPI backend owns reasoning logic.
- React frontend becomes a research console and visualization layer.
- Groq credentials move server-side.
- Persistent memory and failure clusters are supported.
- SSE streaming endpoint, evaluation package, research mode, and production-hardening primitives are added.
- Repository gains documentation, research preparation, and visual assets suitable for GitHub presentation and future publication work.

## Current Technology Stack

- Backend: Python, FastAPI, Pydantic, httpx, SQLite, uvicorn.
- Frontend: React 18, Vite, Tailwind CSS, lucide-react, clsx.
- Model provider: Groq OpenAI-compatible chat completions.
- Documentation/assets: Markdown docs, generated PNG diagrams, research notes.

## Result

GitHub `main` now represents ALIVE 3.0 as the source of truth. The previous GitHub state is preserved only on `legacy-alive`.
