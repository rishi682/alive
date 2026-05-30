# ALIVE — Safe Failure Mode

## Overview

Safe failure mode is ALIVE's principled refusal mechanism. When the system cannot resolve contradictions to a sufficient degree, it refuses to present a confident answer and instead returns only what it can verify, along with a detailed explanation of what remains uncertain.

**Core principle:** A partial answer with honest uncertainty is more valuable than a confident hallucination.

---

## Failure Conditions

### Debate Failure (Stage 4)

Triggered when the debate reveals irreconcilable disagreement:

```python
debate_failure = (
    disagreement_analysis["agreementScore"] < 35    # answers too different
    or confidence_stability < 35                     # confidence too unstable
    or severe_count >= 2                             # ≥2 high-severity issues
    or after_debate["confidence"] < 28               # confidence too low
)
```

### Post-Refinement Failure (Stage 6)

Triggered when refinement couldn't resolve enough issues:

```python
high_remaining = sum(1 for i in unresolved if i.get("severity") == "high")
structural_instability = (
    disagreement_analysis["agreementScore"] < 45
    or confidence_stability < 40
    or disagreement_analysis.get("avgSeverity", 0) > 0.65
)

final_status = (
    "PARTIAL" if final_partial["stable_components"] else "FAILURE"
    if (
        high_remaining >= 2
        or (structural_instability and unresolved and current_confidence < 45)
    )
    else "SUCCESS"
)
```

### Hard Failure (Confidence Engine)

Triggered when all signals are simultaneously bad:

```python
hard_failure = (
    agreement < 0.2
    and stability < 0.2
    and high_severity_count >= 2
    and stable_component_count == 0
)
```

When `hard_failure=True`, no confidence floor is applied — the raw score stands (potentially near 0).

---

## Failure Status Types

| Status | Meaning | Answer Content |
|--------|---------|----------------|
| `SUCCESS` | All issues resolved | Full refined answer |
| `PARTIAL` | Some issues unresolved, but stable components exist | Stable components only |
| `FAILURE` | No stable components, or too many high-severity issues | Empty or minimal answer |

---

## Partial Failure Map

Built by `build_partial_failure(disagreement_analysis, unresolved_issues)`:

```python
{
  "stable_components": ["claim 1", "claim 2"],    # what can be trusted
  "uncertain_components": ["claim 3"],             # what is contested
  "unknown_components": ["what remains unknown"],  # what the system can't determine
  "failure_map": [
    {
      "issue_id": "ISSUE-1",
      "category": "factual_conflict",
      "severity": "high",
      "flaw": "specific flaw description",
      "targeted_claim": "which claim is affected",
      "required_fix": "what would need to change"
    }
  ],
  "resolution_possible": bool,  # whether the issues could theoretically be resolved
}
```

### Stable Components
Claims from the first generated answer that:
- Are supported by at least one other answer (similarity ≥ 0.56)
- Are not challenged by any answer (severity < 0.45)
- Are confirmed by Gamma's `stable_parts`

### Uncertain Components
Claims that:
- Are challenged by at least one other answer
- Or are only in Gamma's `unstable_parts`

### Unknown Components
High-severity conflict explanations — things the system explicitly cannot determine.

---

## Self-Aware Summary

Built by `build_self_aware_summary(partial_failure, epistemic_status)`:

A human-readable explanation of what the system knows and doesn't know. Example:

> "The system identified 2 stable claims and 1 contested claim. The contested claim involves a factual conflict that could not be resolved. The epistemic status is 'model_inference' — this answer is based on model reasoning without strong external evidence."

This is displayed in the UI as the "Self-aware summary" section.

---

## Failure Memory

When a failure occurs, the pattern is recorded:

```python
def record_failure_pattern(query: str, analysis: dict) -> None:
    emb = _text_to_embedding(query)
    
    # Check if similar to existing cluster
    candidates = sorted(
        [{"cluster": c, "similarity": cosine_similarity(emb, c["centroid"])}
         for c in _failure_memory["clusters"]],
        key=lambda x: x["similarity"], reverse=True,
    )
    
    if candidates and candidates[0]["similarity"] >= 0.62:
        # Update existing cluster
        c = candidates[0]["cluster"]
        c["queries"].append(query)
        c["failures"] += 1
        c["skepticism"] = clamp(c["skepticism"] + 0.05, 0.08, 0.32)
    else:
        # Create new cluster
        _failure_memory["clusters"].append({
            "id": next_id,
            "topic": topic_label(query),
            "centroid": emb,
            "queries": [query],
            "failures": 1,
            "skepticism": 0.16 + analysis.get("avgSeverity", 0) * 0.12,
        })
```

### Skepticism Boost
Future queries similar to a failure cluster receive a skepticism penalty:

```python
skepticism_boost = round(
    clamp(average([c["similarity"] * c["skepticism"] for c in cluster_hits]), 0, 0.32) * 100
)
```

Range: 0–32 (percentage points subtracted from confidence).

---

## Failure Response Structure

When `failure_mode=True`, the API response includes:

```python
{
  "status": "FAILURE" | "PARTIAL",
  "answer": "stable components joined by newline, or empty",
  "confidence": 0-44,  # always below 45 for failures
  "failure_mode": True,
  "failure_reason": "The system found unresolved high-severity contradictions...",
  "partial_failure": {
    "stable_components": [...],
    "uncertain_components": [...],
    "unknown_components": [...],
    "failure_map": [...]
  },
  "self_reflection": "human-readable explanation",
  "epistemic_status": "speculative|undecidable",
  "debate_transcript": [...],  # full debate still returned
  "disagreement_analysis": {...},  # full analysis still returned
}
```

---

## UI Representation

When `failure_mode=True`:
- `FailureCard.jsx` is rendered instead of `AnswerCard.jsx`
- Background shifts to amber/warning colors
- "Safe failure mode activated" banner is shown
- Stable components are listed separately from uncertain ones
- Failure map shows each unresolved issue
- Full debate transcript is still shown for transparency

The UI also shows:
- "Traditional LLMs would likely answer anyway." — impact banner
- Confidence bar in red/amber
- Epistemic status badge

---

## Epistemic Status Classification

```python
def classify_epistemic_status(
    query_type: str,
    evidence_strength: str,
    confidence: float,
    agreement_score: float,
    disagreement_analysis: dict,
    forced_status: str | None = None,
) -> str
```

| Status | Conditions |
|--------|-----------|
| `verified_fact` | factual + strong evidence + confidence ≥ 80 + agreement ≥ 80 |
| `scientific_estimate` | factual/conceptual + moderate/strong evidence + confidence ≥ 60 |
| `model_inference` | confidence ≥ 45 + agreement ≥ 50 |
| `speculative` | confidence ≥ 30 OR reasoning type |
| `undecidable` | everything else |

The Refiner can override this via `epistemic_status` in its output (`forced_status`).
