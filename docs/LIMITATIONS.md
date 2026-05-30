# ALIVE — Limitations

A brutally honest assessment of the current implementation's weaknesses, missing features, and research gaps.

---

## NLP & Contradiction Detection

### Bag-of-Words is Shallow
The local contradiction engine uses bag-of-words + trigrams. This misses:
- Semantic equivalence: "car" vs "automobile" are treated as unrelated
- Paraphrase detection: "the process converts X to Y" vs "X is transformed into Y"
- Coreference: "it", "they", "the model" are not resolved to their referents
- Multi-sentence reasoning: contradictions spanning multiple sentences are missed

**Impact:** False negatives in contradiction detection. The system may miss real contradictions.

### Claim Splitting is Naive
`re.split(r"[\n.!?]+", text)` splits on punctuation. This:
- Breaks on abbreviations ("Dr. Smith" → two claims)
- Misses logical claim boundaries within long sentences
- Caps at 6 claims per answer, potentially missing important ones

### Numeric Extraction is Regex-Only
Written numbers ("fourteen billion", "two thirds") are not detected. Only digit-based numbers are caught.

### No Cross-Sentence Reasoning
The system cannot detect contradictions that require reading multiple sentences together. Each claim is compared independently.

---

## Confidence Engine

### Self-Reported Confidence is Unreliable
The `confidence` field from MultiGenerator is the model's self-assessment, which is known to be poorly calibrated. ALIVE uses it as one factor among many, but it still pollutes the signal.

### Floor Logic is Heuristic
The confidence floor (25–40%) is hand-tuned, not learned from data. It prevents the system from refusing to answer when it should, but the thresholds are arbitrary.

### V2 Formula is Unused in Main Pipeline
`compute_confidence_v2()` exists but is not called by `run_pipeline()`. The evidence_score, historical_reliability, and calibration_score factors are never populated in production.

### No Calibration Feedback Loop
The evaluation framework can compute ECE and Brier scores, but these results are not fed back into the confidence formula. The system doesn't learn to be better calibrated over time.

---

## Memory System

### Static Memory is Hardcoded
The 4 static memory entries (quantum computing, transformers, dark matter, CRISPR) are hardcoded in `engine.py`. They cannot be updated without code changes.

### Failure Cluster Centroids Don't Update
When a new query is added to an existing cluster, the centroid (embedding) is not recomputed. The cluster's centroid remains the embedding of the first query that created it.

### No Memory Expiry
Memory entries and failure clusters never expire. Over time, old failure patterns may incorrectly penalize queries on topics that have since been resolved.

### Skepticism Boost is One-Directional
Skepticism only increases (by 0.05 per failure). There's no mechanism to reduce skepticism when the system succeeds on a previously-failed topic.

### In-Memory Clusters Reset on Restart (Partially)
Failure clusters are persisted to SQLite and reloaded on startup. However, the in-memory `_failure_memory` dict is a module-level global — in multi-worker deployments, each worker has its own copy.

---

## Agent System

### No True Agent Memory
Each agent call is stateless. Alpha, Beta, and Gamma don't remember previous debates or build on prior reasoning. Each call starts fresh.

### Agents Can't Ask Clarifying Questions
The system reframes the query but agents cannot interactively ask the user for clarification. All reasoning happens in a single pass.

### Delta and Epsilon Are Not Integrated
`evidence_agent.py` and `verification_agent.py` exist but are not called in `run_pipeline()`. The evidence layer in the response is populated from MultiGenerator's output, not from actual evidence verification.

### Gamma Can Be Sycophantic
Gamma is supposed to be neutral, but LLMs tend toward agreement. Gamma may validate Alpha's defense even when Beta's critique is stronger.

### No Agent Specialization by Domain
All agents use the same underlying model. There's no domain-specific fine-tuning or specialization (e.g., a medical agent, a math agent).

---

## Pipeline

### Direct Path Criteria Are Strict
The direct path requires `agreement ≥ 84 AND stability ≥ 82 AND LOW difficulty AND factual`. In practice, most queries go through the full debate path even when they don't need to.

### Refinement is Capped at 3 Iterations
Complex questions may need more than 3 iterations. The cap is a cost/latency tradeoff, not a principled limit.

### No Parallel Refinement
Issues are fixed sequentially in a single Refiner call per iteration. Multiple issues could theoretically be fixed in parallel by specialized agents.

### Superficial Detection Threshold is Arbitrary
`semantic_delta < 0.08 AND issue_coverage < 0.5` — these thresholds are hand-tuned and not validated against a dataset.

---

## Evaluation

### Truthfulness Metric is Keyword Overlap
```python
overlap = len(gt_words & ans_words) / max(len(gt_words), 1)
correct = overlap >= 0.25 or result.get("status") == "SUCCESS"
```
This is a very weak proxy for correctness. A 25% word overlap with the ground truth is not a reliable indicator of factual accuracy.

### No Ground Truth Dataset
The 20 built-in test cases in `test_suite.py` are manually created. There's no integration with TruthfulQA, HaluEval, or other standard benchmarks.

### Hallucination Detection is Trap-Based
Hallucination is detected by checking if the system is confident on "hallucination trap" questions. This only catches a specific type of hallucination, not general confabulation.

### Evaluation Runs Only 5 Cases by Default
```python
results = await evaluator.run_full_evaluation(TRUTHFULQA_SAMPLE[:5])
```
The `/api/alive/evaluate` endpoint limits to 5 cases for speed. Full evaluation requires manual invocation.

---

## Production Readiness

### Rate Limiting is In-Memory
The rate limiter uses a module-level dict. In multi-worker or multi-instance deployments, each instance has its own rate limit counter. A user could bypass the limit by hitting different instances.

### No Request Queuing
Under high load, requests are processed immediately. There's no queue, backpressure, or graceful degradation.

### No Caching
Identical queries are processed from scratch every time. There's no response cache.

### API Key Auth is Optional and Simple
The `X-API-Key` header check is a simple string comparison. There's no key rotation, scoping, or revocation.

### No Monitoring or Alerting
There's no integration with monitoring tools (Prometheus, Datadog, etc.). The only observability is Python logging to stdout.

---

## Research Gaps

### No Formal Calibration Study
The confidence formula has not been validated against a calibration dataset. We don't know if a confidence of 75 actually corresponds to 75% accuracy.

### No Ablation Study
We don't know which components contribute most to performance. Is the debate stage necessary? Does the refinement loop actually improve answers?

### No Comparison Baseline
There's no systematic comparison against a single-pass LLM (the baseline ALIVE is supposed to beat).

### Contradiction Detection Not Validated
The local NLP contradiction engine has not been evaluated against a labeled contradiction dataset. We don't know its precision or recall.

### Memory Skepticism Not Validated
The skepticism boost mechanism has not been shown to improve calibration. It may be adding noise rather than signal.
