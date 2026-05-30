# ALIVE — Refinement Engine

## Overview

The refinement engine is Stage 5 of the ALIVE pipeline. It iteratively fixes issues identified during the debate, audits each fix for quality, and recomputes confidence after each iteration. The engine stops when issues are resolved, when a fix is superficial, or after 3 iterations.

---

## Refinement Loop

```python
for iteration in range(1, 4):
    if not unresolved:
        stopping_reason = f"Stopped after iteration {iteration-1}: no unresolved issues."
        break
    
    # 1. Call Refiner
    refined = await call_refiner(query, reframed, current_answer, unresolved, gamma_text)
    
    # 2. Audit the fix
    audit = audit_refinement_iteration(current_answer, next_answer, unresolved, addressed_issues)
    
    # 3. Decide: material or superficial?
    material_fix = not audit["superficial"] and audit["issue_coverage"] > 0
    
    # 4. Recompute confidence
    if material_fix:
        post_refine = compute_confidence_engine(...)
        next_confidence = post_refine["confidence"]
    else:
        next_confidence = max(0, current_confidence - 6)  # penalty
    
    # 5. Update state
    current_answer = next_answer
    current_confidence = next_confidence
    unresolved = audit["unresolved"]
    
    # 6. Check stopping criteria
    if audit["superficial"]: break
    if not unresolved: break
```

---

## Refiner Agent

### Prompt
```
You are ALIVE's refinement stage.
You are given unresolved issues. Fix them explicitly. Do not merely rephrase the answer.
OUTPUT STRICT JSON:
{
  "final_answer": "refined answer",
  "confidence_hint": 0,
  "improvements": "what specifically changed",
  "addressed_issues": [{"id": "ISSUE-1", "resolution": "how the flaw was addressed"}],
  "remaining_issues": ["what still remains weak"],
  "assumptions": ["remaining assumption"],
  "evidence_strength": "weak|moderate|strong",
  "reasoning_type": "factual|conceptual|speculative",
  "epistemic_status": "verified_fact|scientific_estimate|model_inference|speculative|undecidable",
  "uncertainty_notes": "what remains uncertain"
}
```

### Input
```
Original question: {query}
Reframed question: {reframed_question}
Current answer: {current_answer}
Unresolved issues: {issues_json}
Gamma summary: {gamma_text}
```

### Key Fields
- `final_answer` — the refined answer (replaces current_answer)
- `confidence_hint` — model's self-reported confidence (used in next confidence computation)
- `addressed_issues` — which issues were fixed and how
- `epistemic_status` — can override pipeline's classification (stored as `forced_epistemic`)
- `uncertainty_notes` — stored in evidence layer

---

## Refinement Audit

### Function
```python
def audit_refinement_iteration(
    old_answer: str,
    new_answer: str,
    issues: list[dict],
    addressed_issues: list[dict],
) -> dict
```

### Semantic Delta
```python
emb_old = _text_to_embedding(old_answer)
emb_new = _text_to_embedding(new_answer)
semantic_delta = 1.0 - cosine_similarity(emb_old, emb_new)
```

Measures how much the answer changed. Range: 0.0 (identical) to 1.0 (completely different).

### Issue Coverage
```python
addressed_ids = {i.get("id") for i in addressed_issues}
issue_ids = {i.get("id") for i in issues}
issue_coverage = len(addressed_ids & issue_ids) / max(len(issue_ids), 1)
```

Fraction of tracked issues that were addressed. Range: 0.0 to 1.0.

### Superficial Detection
```python
superficial = semantic_delta < 0.08 and issue_coverage < 0.5
```

A refinement is superficial if:
- The answer barely changed (delta < 8%)
- AND fewer than half the issues were addressed

### Unresolved Issues
```python
addressed_ids = {i.get("id") for i in addressed_issues}
unresolved = [i for i in issues if i.get("id") not in addressed_ids]
```

Issues not in `addressed_issues` carry forward to the next iteration.

### Return Value
```python
{
  "semantic_delta": 0.0-1.0,
  "issue_coverage": 0.0-1.0,
  "superficial": bool,
  "unresolved": [list of remaining issues],
}
```

---

## Stopping Criteria

| Condition | Stopping Reason |
|-----------|----------------|
| `unresolved` is empty at start | "Stopped after iteration N-1: no unresolved issues remained." |
| `audit["superficial"]` is True | "Stopped at iteration N: the refinement was mostly rephrasing." |
| `not unresolved` after audit | "Stopped at iteration N: all tracked issues were addressed." |
| Iteration 3 reached | "Stopped after 3 iterations." |
| `call_refiner` throws | "Stopped at iteration N: refinement failed ({error})." |

---

## Confidence Recomputation

After a material fix, confidence is recomputed with updated data:

```python
post_refine = compute_confidence_engine(
    base_confidence=current_confidence,
    answer_confidences=[
        *[a.get("confidence", 0) for a in generated_answers],
        refined.get("confidence_hint") or current_confidence,  # add refiner's hint
    ],
    agreement_score=disagreement_analysis["agreementScore"],
    confidence_stability=confidence_stability,
    disagreement_analysis=disagreement_analysis,
    evidence_strength=refined.get("evidence_strength") or evidence_strength,
    difficulty=difficulty,
    complexity_flag=is_complex,
    skepticism_boost=memory_context["skepticismBoost"],
    assumption_count=len(refined.get("assumptions") or assumptions),
    unresolved_issues=audit["unresolved"],  # fewer issues = lower penalty
    refinement_resolution=max(audit["issue_coverage"], 0.25),  # higher coverage = higher score
)
```

Key changes from debate confidence:
- `base_confidence` is now the after-debate confidence (not original)
- `confidence_hint` from Refiner is added to the answer_confidences list
- `unresolved_issues` shrinks as issues are resolved
- `refinement_resolution` increases as coverage improves

### Superficial Penalty
```python
next_confidence = max(0, current_confidence - 6)
```

If the refinement was superficial, confidence is penalized by 6 points.

---

## Iteration History

Each iteration is recorded:

```python
{
  "iteration": 1,
  "targeted_issues": ["ISSUE-1", "ISSUE-2"],  # IDs of issues passed to refiner
  "improvements": "what specifically changed",
  "issue_coverage": 0.75,
  "semantic_delta": 0.23,
  "superficial": False,
  "confidence": 71
}
```

This is returned in the API response as `iterations[]` and displayed in the UI as the "Iteration audit" section.

---

## State Updates Per Iteration

After each iteration, the pipeline updates:

| Variable | Updated To |
|----------|-----------|
| `current_answer` | `refined["final_answer"]` |
| `current_confidence` | `post_refine["confidence"]` or `current_confidence - 6` |
| `unresolved` | `audit["unresolved"]` |
| `evidence_strength` | `refined["evidence_strength"]` (if provided) |
| `reasoning_type` | `refined["reasoning_type"]` (if provided) |
| `assumptions` | `refined["assumptions"]` (if provided) |
| `forced_epistemic` | `refined["epistemic_status"]` (if provided) |
| `uncertainty_notes` | `refined["uncertainty_notes"]` (if provided) |

---

## Design Rationale

### Why up to 3 iterations?
More iterations increase latency and API cost. In practice, most issues are resolved in 1-2 iterations. 3 is a reasonable upper bound that catches complex cases without excessive cost.

### Why detect superficial refinements?
Without this check, the Refiner could simply rephrase the answer without fixing anything, and the pipeline would report "issues resolved" falsely. The semantic delta + coverage check catches this.

### Why penalize superficial refinements?
A superficial refinement is evidence that the issues are hard to fix. Penalizing confidence (-6) reflects this — the system is less certain because it couldn't actually improve the answer.

### Why use the Refiner's confidence_hint?
The Refiner has seen the issues and the answer. Its self-reported confidence is one data point in the confidence computation. It's not trusted blindly (it's just one of many answer_confidences), but it provides signal about whether the model thinks the fix was successful.
