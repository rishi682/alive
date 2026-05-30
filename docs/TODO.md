# ALIVE — TODO

Prioritized task list extracted from the codebase and limitations analysis.

---

## 🔴 Critical

These block research publication or production use.

- [ ] **Integrate Delta agent into main pipeline** — `evidence_agent.py` exists but `run_pipeline()` never calls it. Wire it in after multi-gen to populate `evidence_score` for V2 confidence formula.

- [ ] **Integrate Epsilon agent into main pipeline** — `verification_agent.py` exists but is unused. Call it after Delta to cross-check the answer against evidence.

- [ ] **Replace keyword-overlap truthfulness metric** — `evaluate_truthfulness()` uses 25% word overlap as a proxy for correctness. Replace with a judge LLM call (GPT-4 or LLaMA) for reliable evaluation.

- [ ] **Run TruthfulQA benchmark** — No benchmark results exist. Run ALIVE on TruthfulQA (817 questions) and report accuracy, ECE, hallucination rate. Required for any paper submission.

- [ ] **Fix `compute_confidence_v2()` not being called** — V2 formula exists but `run_pipeline()` always uses V1. Either call V2 or remove it to avoid confusion.

- [ ] **Validate contradiction detection** — The local NLP engine has never been evaluated against a labeled contradiction dataset. Run it on a sample and measure precision/recall.

---

## 🟡 Important

These significantly improve quality or correctness.

- [ ] **Update failure cluster centroids** — When a new query joins an existing cluster, the centroid is not recomputed. Implement incremental mean update.

- [ ] **Add skepticism decay** — Skepticism only increases. Add a decay mechanism so clusters that haven't failed recently become less penalizing.

- [ ] **Neural embeddings as default** — Add `sentence-transformers` to `requirements.txt` and make it the default. Keep bag-of-words as fallback.

- [ ] **Response caching** — Identical queries are processed from scratch every time. Add a simple TTL cache (dict or Redis) for repeated queries.

- [ ] **Redis-backed rate limiting** — Current in-memory rate limiter breaks in multi-worker deployments. Replace with Redis.

- [ ] **Calibration study** — Run ALIVE on 200 labeled questions. Compute ECE and Brier score. Compare to single-pass baseline. Fit calibration curve.

- [ ] **Ablation study** — Run ALIVE with each component disabled (no debate, no refinement, no memory, no contradiction detection). Measure impact on accuracy and calibration.

- [ ] **Fix static memory hardcoding** — The 4 static memory entries are hardcoded in `engine.py`. Move to a config file or database table.

- [ ] **Add memory expiry** — Memory entries and failure clusters never expire. Add TTL or max-age logic.

- [ ] **HaluEval integration** — Add HaluEval to the evaluation framework alongside TruthfulQA.

---

## 🟢 Nice to Have

These improve developer experience or add polish.

- [ ] **Docker setup** — Add `Dockerfile` and `docker-compose.yml` for one-command startup.

- [ ] **API documentation** — FastAPI auto-generates OpenAPI docs at `/docs`. Verify all fields are documented with descriptions.

- [ ] **Frontend error boundaries** — The `ErrorBoundary` in `App.jsx` catches crashes but shows a raw stack trace. Add a user-friendly error UI.

- [ ] **Streaming in frontend** — `useALIVE.js` uses the non-streaming endpoint. Switch to `/api/alive/stream` for real-time stage updates.

- [ ] **Confidence calibration visualization** — Add a reliability diagram to the Research Dashboard.

- [ ] **Export results** — Add a "Download JSON" button to export the full pipeline result.

- [ ] **Query history UI** — The `/api/alive/memory/recent` endpoint exists but there's no UI for it. Add a history panel.

- [ ] **Dark/light mode** — Currently dark-only. Add a theme toggle.

- [ ] **Mobile responsiveness** — The sidebar layout breaks on small screens. Improve mobile layout.

- [ ] **Keyboard shortcuts** — Add keyboard shortcuts for common actions (new query, reset, copy answer).

- [ ] **Prometheus metrics** — Add `/metrics` endpoint for monitoring (query count, latency, failure rate).

- [ ] **GitHub Actions CI** — Add CI pipeline to run evaluation suite on every PR.

- [ ] **Playwright E2E tests** — `tmp-playwright-check.js` exists but is incomplete. Add proper E2E tests.

- [ ] **Type hints in frontend** — Add JSDoc or TypeScript types to `useALIVE.js` and `aliveEngine.js`.

- [ ] **Retry logic in HTTP client** — `aliveEngine.js` has no retry on network errors. Add exponential backoff.

- [ ] **Configurable model selection** — Allow users to select which Groq model to use via UI or API parameter.

- [ ] **Batch query API** — Add `POST /api/alive/batch` for running multiple queries in parallel.

- [ ] **Webhook support** — Allow users to register a webhook URL to receive results asynchronously.

---

## Completed ✅

- [x] Persistent SQLite memory (Upgrade 1)
- [x] Memory service bootstrap (Upgrade 2)
- [x] Evidence agent stubs (Upgrade 3)
- [x] SSE streaming endpoint (Upgrade 4)
- [x] Evaluation framework (Upgrade 5)
- [x] Delta/Epsilon prompts (Upgrade 6)
- [x] Confidence Engine V2 (Upgrade 7)
- [x] Research Dashboard UI (Upgrade 8)
- [x] Production hardening (Upgrade 9)
- [x] Research mode (Upgrade 10)
- [x] Python backend migration
- [x] Model fallback chain
- [x] Rate limiting
- [x] API key auth
- [x] Structured logging
- [x] Complete knowledge base documentation (docs/)
