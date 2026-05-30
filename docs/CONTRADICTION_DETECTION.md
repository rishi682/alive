# ALIVE — Contradiction Detection

## Overview

ALIVE detects contradictions between the 3 generated answers using a purely local NLP pipeline — no external APIs, no neural models required. The system uses bag-of-words embeddings, trigram features, cosine similarity, and pattern matching to identify four types of conflicts.

---

## Architecture

```
3 candidate answers
    ↓
[Claim Splitter]
  Split each answer into up to 6 claims (sentences)
    ↓
[Pairwise Claim Comparator]
  For each pair of answers, compare all claim pairs
    ↓
[Conflict Classifier]
  Classify each comparison as one of 4 conflict types
    ↓
[Assumption Analyzer]
  Compare assumption sets between answers
    ↓
[Aggregator]
  Compute agreement_score, confidence_stability
  Classify claims as stable or uncertain
```

---

## Text Embedding

### Tokenization
```python
def _tokenize(text: str) -> list[str]:
    # 1. Split on whitespace
    # 2. Lowercase + strip non-alphanumeric
    # 3. Apply canonical token mapping (e.g., "ai" → "artificial_intelligence")
    # 4. Apply suffix stemming (ing, ed, es, s)
    # 5. Remove stop words
```

Stop words: a, an, and, are, as, at, be, been, being, but, by, can, could, did, do, does, for, from, had, has, have, how, if, in, into, is, it, its, may, might, not, of, on, or, that, the, their, there, these, this, those, to, was, were, what, when, where, which, while, who, why, will, with, would, you, your

### Canonical Token Mapping
```python
CANONICAL_TOKENS = {
    "ai": "artificial_intelligence",
    "ml": "machine_learning",
    "llm": "language_model",
    "models": "model",
    "transformers": "transformer",
    "genes": "gene",
    "uncertain": "uncertainty",
    "unsure": "uncertainty",
    "maybe": "uncertainty",
    "probably": "uncertainty",
    "likely": "uncertainty",
    # ... (20+ mappings)
}
```

### Embedding Construction
```python
def _text_to_embedding(text: str) -> dict[str, float]:
    vector = {}
    for token in tokenize(text):
        vector[token] += 1.0          # unigram
        for part in token.split("_"):
            vector[part] += 0.5       # sub-token (for compound tokens)
        for i in range(len(token)-2):
            vector[f"tri:{token[i:i+3]}"] += 0.2  # trigram
    return vector
```

The embedding is a sparse dict mapping token → weight. Trigrams provide partial-match sensitivity (e.g., "transform" and "transformer" share trigrams).

### Cosine Similarity
```python
def _cosine_similarity(a: dict, b: dict) -> float:
    keys = set(a) | set(b)
    dot = sum(a.get(k,0) * b.get(k,0) for k in keys)
    mag_a = sqrt(sum(v*v for v in a.values()))
    mag_b = sqrt(sum(v*v for v in b.values()))
    return dot / (mag_a * mag_b) if mag_a and mag_b else 0.0
```

---

## Claim Splitting

```python
def _split_into_claims(text: str) -> list[str]:
    return [p.strip() for p in re.split(r"[\n.!?]+", text) if p.strip()][:6]
```

Each answer is split into up to 6 claims at sentence boundaries. Claims are the atomic unit of comparison.

---

## Conflict Types

### 1. Factual Conflict

**Detection:**
```python
neg_a = bool(NEGATION_RE.search(claim_a))
neg_b = bool(NEGATION_RE.search(claim_b))
neg_conflict = shared_topic and neg_a != neg_b
```

Negation regex:
```
\b(no|not|never|cannot|can't|won't|isn't|aren't|without|fails?|false)\b
```

**Trigger:** Two claims share a topic (similarity ≥ 0.38) but one negates what the other asserts.

**Severity:** 0.74

**Example:**
- Claim A: "Quantum computers can solve NP-hard problems efficiently."
- Claim B: "Quantum computers cannot solve NP-hard problems in polynomial time."

---

### 2. Numeric Conflict

**Detection:**
```python
nums_a = NUMERIC_RE.findall(claim_a)
nums_b = NUMERIC_RE.findall(claim_b)
num_conflict = shared_topic and nums_a and nums_b and nums_a != nums_b
```

Numeric regex:
```
\b\d+(?:\.\d+)?(?:%| percent|x| times| years?| days?| hours?)?\b
```

**Trigger:** Two claims share a topic and both contain numbers, but the numbers differ.

**Severity:** 0.88 (highest — numeric disagreements are the most concrete)

**Example:**
- Claim A: "The universe is approximately 13.8 billion years old."
- Claim B: "The universe is about 14.5 billion years old."

---

### 3. Reasoning Gap

**Detection:**
```python
elif shared_topic and semantic_similarity < 0.5:
    conflict_type = "reasoning_gap"
    severity = 0.48
```

**Trigger:** Two claims target the same topic (similarity ≥ 0.38) but justify it in materially different ways (similarity < 0.5).

**Severity:** 0.48

**Example:**
- Claim A: "Photosynthesis works by converting CO2 using chlorophyll."
- Claim B: "Photosynthesis is driven by the light-dependent reactions in the thylakoid."

---

### 4. Uncertainty Overlap

**Detection:**
```python
unc_a = bool(UNCERTAINTY_RE.search(claim_a))
unc_b = bool(UNCERTAINTY_RE.search(claim_b))
elif shared_topic and unc_a and unc_b:
    conflict_type = "uncertainty_overlap"
    severity = 0.18
```

Uncertainty regex:
```
\b(may|might|could|possibly|uncertain|uncertainty|unclear|unknown|estimate|
estimated|approximate|likely|probably|suggests?)\b
```

**Trigger:** Both claims hedge the same point with uncertainty language.

**Severity:** 0.18 (lowest — both answers agree they don't know)

---

### 5. Assumption Conflict

**Detection:**
```python
set_a = {normalize(t) for t in answer_a["assumptions"]}
set_b = {normalize(t) for t in answer_b["assumptions"]}
assumption_overlap = len(set_a & set_b) / max(len(set_a), len(set_b), 1)
if assumption_overlap < 0.35:
    assumption_conflict = 0.58
```

**Trigger:** Two answers rely on materially different assumptions (overlap < 35%).

**Severity:** 0.58

---

## Pairwise Analysis

For each pair of answers (G1-G2, G1-G3, G2-G3):

```python
{
  "agents": ["G1", "G2"],
  "semantic_similarity": 0.0-1.0,    # 70% answer sim + 30% reasoning sim
  "reasoning_similarity": 0.0-1.0,
  "assumption_overlap": 0.0-1.0,
  "disagreement_severity": 0.0-1.0,  # max(claim_severity, assumption_conflict)
}
```

### Agreement Score
```python
avg_sim = average([p["semantic_similarity"] for p in pairwise])
avg_sev = average([p["disagreement_severity"] for p in pairwise])
agreement_score = round(clamp(avg_sim * 0.72 + (1 - avg_sev) * 0.28) * 100)
```

---

## Stable vs Uncertain Classification

For each claim in the first answer (G1):
1. Find the best-matching claim in G2 and G3
2. Count how many support it (similarity ≥ 0.56 AND severity < 0.45)
3. Check if any challenge it (severity ≥ 0.45)

```python
supportive = sum(1 for s in support if s["semantic_similarity"] >= 0.56 and s["severity"] < 0.45)
challenged = any(s["severity"] >= 0.45 for s in support)

if supportive >= 1 and not challenged:
    stable_components.append(claim)
else:
    uncertain_components.append(claim)
```

---

## Issue Deduplication (Merge)

When combining Beta's issues with local contradiction engine's conflicts:

```python
def merge_debate_with_analysis(disagreement_analysis, beta_issues):
    # Start with local conflicts
    merged = list(local_conflicts)
    
    for beta_issue in beta_issues:
        beta_emb = embed(beta_issue["flaw"])
        # Check if similar to any existing issue
        is_duplicate = any(
            cosine_similarity(beta_emb, embed(existing["flaw"])) >= 0.62
            for existing in merged
        )
        if not is_duplicate:
            merged.append(beta_issue)
        else:
            # Keep highest severity version
            ...
    
    return merged
```

Deduplication threshold: **0.62** cosine similarity.

---

## Severity Score Mapping

```python
def _severity_to_score(s: str) -> float:
    return {"none": 0.0, "low": 0.25, "medium": 0.6, "high": 0.9}.get(s, 0.5)

def _score_to_severity(score: float) -> str:
    if score >= 0.8: return "high"
    if score >= 0.45: return "medium"
    if score > 0.1: return "low"
    return "none"
```

---

## Limitations

1. **Bag-of-words is shallow** — misses semantic equivalence ("car" vs "automobile")
2. **Trigrams help but aren't perfect** — "transform" and "transformer" share trigrams but aren't always related
3. **Claim splitting is naive** — sentence boundaries don't always align with logical claims
4. **No coreference resolution** — "it" and "the model" aren't linked
5. **Numeric extraction is regex-based** — misses written numbers ("fourteen billion")
6. **Assumption comparison is string-based** — relies on model producing consistent assumption phrasing
7. **No cross-sentence reasoning** — can't detect contradictions that span multiple sentences
