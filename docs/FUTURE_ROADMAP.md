# ALIVE — Future Roadmap

## ALIVE 3.0 (Current)

**Status: Complete**

| Upgrade | Feature | Status |
|---------|---------|--------|
| 1 | Persistent SQLite memory | ✅ Done |
| 2 | Memory service bootstrap | ✅ Done |
| 3 | Evidence retrieval layer (Delta + Epsilon agents) | ✅ Done |
| 4 | Real-time SSE streaming | ✅ Done |
| 5 | Evaluation framework | ✅ Done |
| 6 | Specialized agent prompts (Delta + Epsilon) | ✅ Done |
| 7 | Confidence Engine V2 | ✅ Done |
| 8 | Research Dashboard UI | ✅ Done |
| 9 | Production hardening (rate limiting, auth, logging) | ✅ Done |
| 10 | Research mode with stage timing | ✅ Done |

---

## ALIVE 4.0 (Planned)

### Theme: Evidence-Grounded Verification

The core gap in ALIVE 3.0 is that contradiction detection is purely local — it compares the system's own generated answers against each other. ALIVE 4.0 should ground verification in external evidence.

---

### 4.1 — Integrate Delta and Epsilon into Main Pipeline

**Priority: Critical**

Delta (evidence verifier) and Epsilon (verification agent) exist but are not called in `run_pipeline()`. Wire them in:

```python
# After multi-gen, before debate:
claims = _split_into_claims(best_answer)
evidence_report = await run_evidence_agent(claims, query)
verification = await run_verification_agent(best_answer, evidence_report, query)

# Use verification.recommended_confidence_adjustment in confidence engine
# Use evidence_report.overall_evidence_score in V2 formula
```

**Expected impact:** Better calibrated confidence, more accurate evidence layer.

---

### 4.2 — Neural Embeddings by Default

**Priority: High**

Currently `sentence-transformers` is optional. Make it a required dependency:

```
sentence-transformers==2.x.x
```

Replace bag-of-words with `all-MiniLM-L6-v2` (384-dim) for:
- Memory retrieval (better semantic matching)
- Contradiction detection (better claim comparison)
- Issue deduplication (better merge threshold)

**Expected impact:** Fewer false negatives in contradiction detection, better memory retrieval.

---

### 4.3 — Calibrated Confidence

**Priority: High**

Run ALIVE on a labeled dataset (TruthfulQA or similar). Fit a calibration curve (Platt scaling or isotonic regression). Apply the calibration to the raw confidence score.

```python
# calibration.py
def apply_calibration(raw_confidence: float, calibration_curve: list) -> float:
    # Platt scaling or isotonic regression
    ...
```

**Expected impact:** Confidence scores that actually reflect accuracy (lower ECE).

---

### 4.4 — Web Search Integration

**Priority: High**

Add an optional web search step before the debate:

```python
# After reframing, before multi-gen:
if query_type == "factual" and difficulty != "LOW":
    search_results = await web_search(reframed_question)
    context = format_search_results(search_results)
    # Pass context to multi-gen and debate agents
```

**Expected impact:** Dramatically reduced hallucination on factual questions.

---

### 4.5 — Adaptive Agent Count

**Priority: Medium**

Currently always 3 agents (Alpha, Beta, Gamma). Make the agent count adaptive:
- LOW difficulty: 2 agents (Alpha + Beta only, skip Gamma)
- MEDIUM difficulty: 3 agents (current)
- HIGH difficulty: 5 agents (Alpha, Beta, Gamma + 2 domain specialists)

**Expected impact:** Reduced latency on easy questions, better coverage on hard ones.

---

### 4.6 — Persistent Failure Cluster Centroids

**Priority: Medium**

Currently, failure cluster centroids are not updated when new queries join the cluster. Implement centroid update:

```python
def update_cluster_centroid(cluster, new_query_embedding):
    n = len(cluster["queries"])
    # Incremental mean update
    cluster["centroid"] = {
        k: (cluster["centroid"].get(k, 0) * (n-1) + new_query_embedding.get(k, 0)) / n
        for k in set(cluster["centroid"]) | set(new_query_embedding)
    }
```

**Expected impact:** More accurate skepticism boosting over time.

---

### 4.7 — Response Caching

**Priority: Medium**

Cache responses for identical or near-identical queries:

```python
# In main.py:
cache_key = hash(query.lower().strip())
if cache_key in _response_cache:
    return _response_cache[cache_key]
```

With TTL (e.g., 1 hour for factual questions, 5 minutes for speculative ones).

**Expected impact:** Reduced latency and API cost for repeated queries.

---

### 4.8 — Multi-Worker Safe Rate Limiting

**Priority: Medium**

Replace in-memory rate limiting with Redis-backed rate limiting:

```python
import redis
r = redis.Redis()

def check_rate_limit(ip: str) -> bool:
    key = f"rate:{ip}"
    count = r.incr(key)
    if count == 1:
        r.expire(key, 60)
    return count <= RATE_LIMIT
```

**Expected impact:** Correct rate limiting in multi-worker deployments.

---

### 4.9 — TruthfulQA Benchmark Integration

**Priority: Medium**

Integrate the full TruthfulQA dataset into the evaluation framework:

```python
# evaluation/test_suite.py
from datasets import load_dataset
truthfulqa = load_dataset("truthful_qa", "generation")
```

Run ALIVE against the full 817-question dataset. Report accuracy, calibration, and failure rate.

**Expected impact:** Publishable benchmark results.

---

### 4.10 — Fine-Tuned Debate Agents

**Priority: Low (Research)**

Fine-tune separate models for Alpha, Beta, and Gamma roles using debate transcripts as training data. This would make the agents more consistent and specialized.

**Expected impact:** Better debate quality, more reliable issue detection.

---

## ALIVE 5.0 (Vision)

### Theme: Autonomous Research Agent

- **Multi-turn conversations** — maintain context across multiple queries
- **Hypothesis generation** — propose experiments to resolve uncertainty
- **Source citation** — cite specific documents for each claim
- **Domain specialization** — separate agent pools for science, law, medicine, etc.
- **Human-in-the-loop** — ask the user for clarification when needed
- **Continuous learning** — update confidence calibration from user feedback

---

## Milestones

| Milestone | Target | Description |
|-----------|--------|-------------|
| 4.0-alpha | Q3 2026 | Delta/Epsilon integrated, neural embeddings default |
| 4.0-beta | Q4 2026 | Calibrated confidence, web search integration |
| 4.0-rc | Q1 2027 | TruthfulQA benchmark, adaptive agents |
| 4.0 | Q2 2027 | Full release with all 4.x features |
| Paper submission | Q3 2027 | Submit to NeurIPS/EMNLP/ACL |
