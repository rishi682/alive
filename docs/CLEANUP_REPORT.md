# ALIVE Cleanup Report

## Review Status

This report is generated for review before any deletion. No files were removed during this phase.

## Scan Summary

- Workspace scanned: `C:\Users\1631\OneDrive\Desktop\alive2.o`
- Excluded from detailed file inventory: `alive-ui/node_modules/` and `alive-ui/dist/` because they are dependency/build output directories.
- Java legacy scan result: no `*.java`, `pom.xml`, `build.gradle`, `settings.gradle`, `gradlew`, `.classpath`, `.project`, `.settings/`, `target/`, `.gradle/`, or Java `build/` directories were found in this repository snapshot.
- Current implementation detected: `alive-api/` FastAPI backend, `alive-ui/` React frontend, `docs/`, `research/`, `assets/`, and supporting scripts.

## Classification Legend

| Classification | Meaning |
|---|---|
| Active current implementation | Used by the Python/FastAPI + React ALIVE system or current project publishing material. |
| Legacy Java files no longer used | Java-era implementation files that can be considered for removal after review. |
| Duplicate files | Same responsibility appears implemented elsewhere or file is a copied/generated duplicate. |
| Obsolete documentation | Documentation that conflicts with or predates the current architecture. |
| Safe-to-delete files | Generated/cache/log/temp files not required by the current system. |
| Manual review required | Potentially useful, but not clearly active or obsolete from static inspection alone. |

## Active Files Used By Current ALIVE

| File path | Classification | Reason |
|---|---|---|
| `README.md` | Active current implementation | Top-level project documentation for current Python + React architecture. |
| `LICENSE` | Active current implementation | Project license. |
| `.gitignore` | Active current implementation | Protects generated files, env files, dependencies, and build output. |
| `alive-api/requirements.txt` | Active current implementation | Backend dependency manifest. |
| `alive-api/main.py` | Active current implementation | FastAPI entry point, routes, CORS, auth, rate limiting, health, and error handling. |
| `alive-api/models.py` | Active current implementation | Pydantic request/response schemas. |
| `alive-api/pipeline.py` | Active current implementation | Main ALIVE pipeline orchestrator. |
| `alive-api/engine.py` | Active current implementation | Core Groq calls, local NLP, contradiction detection, confidence, debate, refinement, and failure logic. |
| `alive-api/embedding_service.py` | Active current implementation | Embedding abstraction with bag-of-words fallback and optional neural embeddings. |
| `alive-api/streaming_pipeline.py` | Active current implementation | SSE streaming pipeline implementation. |
| `alive-api/agents/__init__.py` | Active current implementation | Python package marker for agents. |
| `alive-api/agents/evidence_agent.py` | Active current implementation | Evidence-oriented agent module. |
| `alive-api/agents/verification_agent.py` | Active current implementation | Verification/cross-check agent module. |
| `alive-api/evaluation/__init__.py` | Active current implementation | Python package marker for evaluation. |
| `alive-api/evaluation/evaluator.py` | Active current implementation | Evaluation framework. |
| `alive-api/evaluation/calibration.py` | Active current implementation | Calibration metrics. |
| `alive-api/evaluation/test_suite.py` | Active current implementation | Built-in evaluation cases. |
| `alive-api/memory/__init__.py` | Active current implementation | Python package marker for memory. |
| `alive-api/memory/memory_models.py` | Active current implementation | Memory data models. |
| `alive-api/memory/memory_repository.py` | Active current implementation | SQLite CRUD/repository layer. |
| `alive-api/memory/memory_service.py` | Active current implementation | Memory service and bootstrap logic. |
| `alive-ui/package.json` | Active current implementation | Frontend dependency and script manifest. |
| `alive-ui/package-lock.json` | Active current implementation | Locked frontend dependency graph. |
| `alive-ui/index.html` | Active current implementation | Vite HTML entry point. |
| `alive-ui/vite.config.js` | Active current implementation | Vite build/dev configuration. |
| `alive-ui/tailwind.config.js` | Active current implementation | Tailwind configuration. |
| `alive-ui/postcss.config.js` | Active current implementation | PostCSS configuration. |
| `alive-ui/tsconfig.json` | Active current implementation | TypeScript tooling config used by Vite template/tooling. |
| `alive-ui/tsconfig.app.json` | Active current implementation | App-specific TypeScript tooling config. |
| `alive-ui/tsconfig.node.json` | Active current implementation | Node/Vite TypeScript tooling config. |
| `alive-ui/README.md` | Active current implementation | Frontend-specific documentation. |
| `alive-ui/public/favicon.svg` | Active current implementation | Public favicon. |
| `alive-ui/public/icons.svg` | Active current implementation | Public icon sprite/asset. |
| `alive-ui/src/main.jsx` | Active current implementation | React entry point. |
| `alive-ui/src/App.jsx` | Active current implementation | Main UI composition and local layout components. |
| `alive-ui/src/index.css` | Active current implementation | Global Tailwind/CSS styling. |
| `alive-ui/src/hooks/useALIVE.js` | Active current implementation | Frontend pipeline state and API result mapping. |
| `alive-ui/src/lib/aliveEngine.js` | Active current implementation | Thin HTTP client for FastAPI backend. |
| `alive-ui/src/components/AgentDebate.jsx` | Active current implementation | UI component for debate visualization. |
| `alive-ui/src/components/AnswerCard.jsx` | Active current implementation | UI component for final answer rendering. |
| `alive-ui/src/components/BeforeAfter.jsx` | Active current implementation | UI comparison component. |
| `alive-ui/src/components/ConfidenceBar.jsx` | Active current implementation | UI confidence bar/pill component. |
| `alive-ui/src/components/ConfidenceExplainer.jsx` | Active current implementation | UI confidence breakdown component. |
| `alive-ui/src/components/ConfidenceMeter.jsx` | Active current implementation | UI confidence meter component. |
| `alive-ui/src/components/ConsensusFlash.jsx` | Active current implementation | UI consensus state component. |
| `alive-ui/src/components/ConsoleLog.jsx` | Active current implementation | UI stage log component. |
| `alive-ui/src/components/DebatePanel.jsx` | Active current implementation | UI debate transcript panel. |
| `alive-ui/src/components/DisagreementHeatmap.jsx` | Active current implementation | UI disagreement heatmap component. |
| `alive-ui/src/components/EvidenceLayer.jsx` | Active current implementation | UI evidence layer component. |
| `alive-ui/src/components/FailureCard.jsx` | Active current implementation | UI safe failure component. |
| `alive-ui/src/components/Header.jsx` | Duplicate files | Exported header component exists but `App.jsx` currently defines and uses an inline `Header`. Keep until component consolidation is reviewed. |
| `alive-ui/src/components/HeroState.jsx` | Active current implementation | UI idle/hero state component. |
| `alive-ui/src/components/LiveStage.jsx` | Active current implementation | UI live stage component. |
| `alive-ui/src/components/LiveStageBanner.jsx` | Active current implementation | UI live stage banner component. |
| `alive-ui/src/components/LowConfMode.jsx` | Active current implementation | UI low-confidence mode component. |
| `alive-ui/src/components/MemorySidebar.jsx` | Active current implementation | UI memory sidebar component used by exported sidebar. |
| `alive-ui/src/components/PipelineFlow.jsx` | Active current implementation | UI pipeline flow component. |
| `alive-ui/src/components/QueryBox.jsx` | Active current implementation | UI query input component. |
| `alive-ui/src/components/RefinementLoop.jsx` | Active current implementation | UI refinement loop component. |
| `alive-ui/src/components/ResearchDashboard.jsx` | Active current implementation | UI research mode dashboard. |
| `alive-ui/src/components/ResearchModeToggle.jsx` | Active current implementation | UI research mode toggle. |
| `alive-ui/src/components/Sidebar.jsx` | Duplicate files | Exported sidebar component exists but `App.jsx` currently defines and uses an inline `Sidebar`. Keep until component consolidation is reviewed. |
| `alive-ui/src/components/VerificationAlert.jsx` | Active current implementation | UI verification alert component. |
| `assets/README.md` | Active current implementation | Asset inventory and generation instructions. |
| `assets/images/agent-debate.png` | Active current implementation | README/docs visual asset. |
| `assets/images/architecture-diagram.png` | Active current implementation | README/docs visual asset. |
| `assets/images/confidence-engine.png` | Active current implementation | README/docs visual asset. |
| `assets/images/github-banner.png` | Active current implementation | README hero image. |
| `assets/images/pipeline-flow.png` | Active current implementation | README/docs visual asset. |
| `assets/images/roadmap.png` | Active current implementation | README/docs visual asset. |
| `assets/images/safe-failure.png` | Active current implementation | README/docs visual asset. |
| `scripts/generate-alive-assets.ps1` | Active current implementation | Regenerates project-local README/docs graphics. |
| `research/README.md` | Active current implementation | Research folder index. |
| `research/abstract-draft.md` | Active current implementation | Research preparation material. |
| `research/benchmark-plan.md` | Active current implementation | Research preparation material. |
| `research/contribution-summary.md` | Active current implementation | Research preparation material. |
| `research/evaluation-methodology.md` | Active current implementation | Research preparation material. |
| `research/publication-targets.md` | Active current implementation | Research preparation material. |
| `research/related-work-notes.md` | Active current implementation | Research preparation material. |

## Documentation Files

| File path | Classification | Reason |
|---|---|---|
| `docs/AGENTS.md` | Active current implementation | Documents current agent design. |
| `docs/API_REFERENCE.md` | Active current implementation | Documents FastAPI endpoints and payloads. |
| `docs/BACKEND_ARCHITECTURE.md` | Active current implementation | Documents current Python backend. |
| `docs/CHANGELOG.md` | Active current implementation | Versioned project history. |
| `docs/CONFIDENCE_ENGINE.md` | Active current implementation | Documents current confidence system. |
| `docs/CONTRADICTION_DETECTION.md` | Active current implementation | Documents current local contradiction analysis. |
| `docs/DATA_STRUCTURES.md` | Active current implementation | Documents current API response structures. |
| `docs/DEBATE_SYSTEM.md` | Active current implementation | Documents current debate workflow. |
| `docs/EVALUATION_PLAN.md` | Active current implementation | Current evaluation planning. |
| `docs/FRONTEND_ARCHITECTURE.md` | Active current implementation | Documents current React frontend. |
| `docs/FUTURE_ROADMAP.md` | Active current implementation | Current roadmap. |
| `docs/LIMITATIONS.md` | Active current implementation | Current limitations. |
| `docs/MASTER_INDEX.md` | Active current implementation | Documentation navigation spine. |
| `docs/MEMORY_SYSTEM.md` | Active current implementation | Documents current memory system. |
| `docs/MIGRATION_HISTORY.md` | Active current implementation | Current migration history. Should be updated after any approved cleanup. |
| `docs/PAPER_NOTES.md` | Active current implementation | Research/paper notes. |
| `docs/PIPELINE_FLOW.md` | Active current implementation | Documents current pipeline. |
| `docs/PROJECT_OVERVIEW.md` | Active current implementation | Current project overview. |
| `docs/REFINEMENT_ENGINE.md` | Active current implementation | Documents current refinement loop. |
| `docs/REPOSITORY_AUDIT.md` | Active current implementation | Repository audit generated for current structure. |
| `docs/RESEARCH_NOTES.md` | Active current implementation | Current research notes. |
| `docs/SAFE_FAILURE_MODE.md` | Active current implementation | Documents current safe failure system. |
| `docs/SYSTEM_ARCHITECTURE.md` | Active current implementation | Documents current system architecture. |
| `docs/TECHNOLOGY_STACK.md` | Active current implementation | Documents current stack. |
| `docs/TODO.md` | Active current implementation | Current project task list. |
| `docs/VERSION_HISTORY.md` | Active current implementation | Current version history. |
| `docs/CLEANUP_REPORT.md` | Active current implementation | This cleanup report. |
| `ALIVE_RESEARCH_PAPER.md` | Manual review required | Top-level paper draft overlaps with `research/` and `docs/PAPER_NOTES.md`, but may contain unique prose worth preserving. |

## Legacy Java Files No Longer Used

| File path | Classification | Reason |
|---|---|---|
| None found | Legacy Java files no longer used | Static scan found no Java source, Maven, Gradle, Eclipse Java project files, or Java build output directories outside ignored dependency/build folders. |

## Duplicate Files

| File path | Classification | Reason |
|---|---|---|
| `alive-ui/src/components/Header.jsx` | Duplicate files | `App.jsx` defines and renders an inline `Header`; this exported component is not imported by `App.jsx`. Manual review recommended before removal because it may be intended for refactor. |
| `alive-ui/src/components/Sidebar.jsx` | Duplicate files | `App.jsx` defines and renders an inline `Sidebar`; this exported component is not imported by `App.jsx`. Manual review recommended before removal because it may be intended for refactor. |
| `ALIVE_RESEARCH_PAPER.md` | Duplicate files | Overlaps conceptually with `research/` and `docs/PAPER_NOTES.md`, but should not be deleted without checking for unique research text. |

## Obsolete Documentation

| File path | Classification | Reason |
|---|---|---|
| None confirmed | Obsolete documentation | Existing docs mostly describe current ALIVE 3.0 architecture or historical context. Some files mention ALIVE 1.0/2.0 JavaScript history, but that is useful context rather than obsolete content. |

## Safe-To-Delete Files

These are not legacy Java files. They are generated/cache/temp files and should be removed only if you approve general cleanup beyond Java removal.

| File path | Classification | Reason |
|---|---|---|
| `alive-api/__pycache__/embedding_service.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/__pycache__/engine.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/__pycache__/main.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/__pycache__/models.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/__pycache__/pipeline.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/__pycache__/streaming_pipeline.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/agents/__pycache__/__init__.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/agents/__pycache__/evidence_agent.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/agents/__pycache__/verification_agent.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/evaluation/__pycache__/__init__.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/evaluation/__pycache__/calibration.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/evaluation/__pycache__/evaluator.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/evaluation/__pycache__/test_suite.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/memory/__pycache__/__init__.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/memory/__pycache__/memory_models.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/memory/__pycache__/memory_repository.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-api/memory/__pycache__/memory_service.cpython-314.pyc` | Safe-to-delete files | Python bytecode cache generated at runtime/compile time. |
| `alive-ui/vite-dev.log` | Safe-to-delete files | Local dev-server log. |
| `alive-ui/tmp-playwright-check.js` | Safe-to-delete files | Temporary Playwright check script; `docs/TODO.md` notes it is incomplete. |
| `alive-ui/tmp-playwright-check.cjs` | Safe-to-delete files | Temporary Playwright check script; `docs/TODO.md` notes it is incomplete. |
| `chrome-dom.txt` | Safe-to-delete files | Empty local capture/scratch file. |

## Manual Review Required

| File path | Classification | Reason |
|---|---|---|
| `alive-api/alive_memory.db` | Manual review required | Generated SQLite memory database. It is not source code and is ignored, but it may contain useful local demo/research data. |
| `alive-ui/src/assets/vite.svg` | Manual review required | Vite template asset; no active reference found in source scan, but verify before removing. |
| `alive-ui/src/assets/preact.svg` | Manual review required | Template asset; no active reference found in source scan, but verify before removing. |
| `alive-ui/src/assets/hero.png` | Manual review required | Documented in frontend architecture but no active source reference found in scan; may be planned branding asset. |
| `alive-ui/src/components/Header.jsx` | Manual review required | Duplicate with inline `Header` in `App.jsx`; could be part of intended component extraction. |
| `alive-ui/src/components/Sidebar.jsx` | Manual review required | Duplicate with inline `Sidebar` in `App.jsx`; could be part of intended component extraction. |
| `ALIVE_RESEARCH_PAPER.md` | Manual review required | Top-level paper draft may contain unique material not yet migrated into `research/`. |

## Cleanup Recommendation

### Approved Automatically From This Scan

No legacy Java files are confirmed in this repository snapshot, so no Java cleanup is recommended yet.

### Do Not Delete Without Explicit Approval

- `alive-api/alive_memory.db`
- `ALIVE_RESEARCH_PAPER.md`
- `alive-ui/src/components/Header.jsx`
- `alive-ui/src/components/Sidebar.jsx`
- `alive-ui/src/assets/hero.png`
- Any documentation file in `docs/`

### Optional Non-Java Cleanup After Approval

If you approve general cleanup beyond legacy Java removal, the safest removals are Python caches, temp Playwright scripts, `vite-dev.log`, and `chrome-dom.txt`.

## Phase Gate

Phase 2 cleanup is blocked pending review because the requested legacy Java files were not found. No deletion should happen until you confirm whether:

1. A separate Java legacy folder should be added to this workspace or pointed to by path.
2. You want to proceed with only non-Java generated/temp cleanup.
3. You want to keep all files and only use this report as documentation.
