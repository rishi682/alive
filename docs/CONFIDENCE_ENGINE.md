# ALIVE — Confidence Engine

## Overview

The confidence engine is the mathematical core of ALIVE. It translates qualitative signals (agreement, evidence strength, issue severity) into a single 0–100 confidence score that reflects how much the system trusts its own answer.

The engine has two versions:
- **V1** — core formula used throughout the pipeline
- **V2** — extended formula with evidence, memory, and calibration factors

---

## V1 Formula

### Function Signature
```python
def compute_confidence_engine(
    base_confidence: float,       # avg confidence from multi-gen (0-100)
    answer_confidences: list[float],  # per-answer confidence scores
    agreement_score: float,       # 0-100 from disagreement analysis
    confidence_stability: float,  # 0-100 from std dev of confidences
    disagreement_analysis: dict,  # full analysis object
    evidence_strength: str,       # "weak" | "moderate" | "strong"
    difficulty: str,              # "LOW" | "MEDIUM" | "HIGH"
    complexity_flag: bool,        # extra difficulty penalty
    skepticism_boost: float,      # 0-32 from memory clusters
    assumption_count: int,        # number of unique assumptions
    unresolved_issues: list[dict],# issues from debate
    refinement_resolution: float, # 0.0-1.0 fraction of issues resolved
) -> dict
```

### Positive Factors

| Factor | Weight | Source |
|--------|--------|--------|
| `base` | 0.24 | Average confidence from multi-gen answers |
| `support` | 0.24 | Average of all answer confidence scores |
| `agreement` | 0.16 | Agreement score from disagreement analysis |
| `stability` | 0.14 | Confidence stability (inverse of std dev) |
| `evidence` | 0.12 | Evidence strength mapping |
| `refinement` | 0.10 | Fraction of issues resolved |

All factors are normalized to [0, 1] before weighting.

```python
positive = (
    base * 0.24 + support * 0.24 + agreement * 0.16 +
    stability * 0.14 + evidence * 0.12 + refinement * 0.10
)
```

### Evidence Strength Mapping
```python
{"weak": 0.35, "moderate": 0.62, "strong": 0.86}
```

### Penalty Factors

| Penalty | Weight | Source |
|---------|--------|--------|
| `disagreement` | 0.16 | `avgSeverity` from disagreement analysis |
| `unresolved_issues` | 0.13 | Sum of issue severity scores / 3 |
| `assumptions` | 0.05 | `max(0, assumption_count - 1) / 5` |
| `memory_skepticism` | 0.06 | Skepticism boost from failure clusters |
| `difficulty` | 0.80 | Difficulty penalty + complexity flag |

```python
raw = clamp(
    positive
    - disagreement_penalty * 0.16
    - issue_penalty * 0.13
    - assumption_penalty * 0.05
    - memory_penalty * 0.06
    - difficulty_penalty * 0.80
)
```

### Difficulty Penalty Mapping
```python
{"LOW": 0.08, "MEDIUM": 0.18, "HIGH": 0.32}
# + 0.08 if complexity_flag is True
```

### Issue Severity Mapping
```python
{"none": 0.0, "low": 0.25, "medium": 0.6, "high": 0.9}
```

### Hard Failure Detection
```python
hard_failure = (
    agreement < 0.2
    and stability < 0.2
    and high_severity_count >= 2
    and stable_component_count == 0
)
```

If `hard_failure=True`, no floor is applied — the raw score stands.

### Floor Logic

When `signal >= 0.35` and not `hard_failure`:

| Condition | Floor |
|-----------|-------|
| `stable_components > 0` | 40% |
| `unresolved_issues` or `high_severity > 0` | 25% |
| Otherwise | 32% |

```python
signal = average([base, support, evidence])
final = raw if hard_failure else max(raw, floor)
```

### Publishability Thresholds
```python
"refuse"  if hard_failure
"partial" if final < 0.4
"answer"  otherwise
```

### Return Value
```python
{
  "confidence": 0-100,
  "normalized": {
    "base": 0.0-1.0,
    "support": 0.0-1.0,
    "agreement": 0.0-1.0,
    "stability": 0.0-1.0,
    "evidence": 0.0-1.0,
    "refinement": 0.0-1.0,
  },
  "penalties": {
    "disagreement": 0.0-1.0,
    "unresolved_issues": 0.0-1.0,
    "assumptions": 0.0-1.0,
    "memory_skepticism": 0.0-1.0,
    "difficulty": 0.0-1.0,
  },
  "publishability": "refuse|partial|answer",
  "floor_applied": 0.0-1.0,
}
```

---

## Confidence Stability

### Function
```python
def compute_confidence_stability(
    confidences: list[float],
    disagreement_severity: float = 0.0
) -> int
```

### Formula
```python
dev = std_dev(confidences)
variance_penalty = clamp(dev / 28)
disagreement_penalty = clamp(disagreement_severity)
stability = clamp(1 - variance_penalty * 0.65 - disagreement_penalty * 0.35) * 100
```

- High variance in answer confidences → lower stability
- High disagreement severity → lower stability
- Returns 0–100 integer

---

## V2 Formula

### Additional Parameters
```python
evidence_score: float = 50.0        # from Delta agent (0-100)
historical_reliability: float = 50.0 # from memory DB (0-100)
memory_confidence: float = 50.0     # from memory context (0-100)
calibration_score: float = 50.0     # from evaluation framework (0-100)
```

### V2 Adjustment
```python
v2_adjustment = (
    (evidence_factor - 0.5) * 0.12 +
    (historical_factor - 0.5) * 0.08 +
    (memory_factor - 0.5) * 0.06 +
    (calibration_factor - 0.5) * 0.04
)
v2_confidence = clamp(v1_confidence / 100 + v2_adjustment) * 100
```

Each factor is centered at 0.5 (neutral). Values above 0.5 boost confidence; below 0.5 penalize.

### V2 Return Value
Includes all V1 fields plus:
```python
{
  "v2_breakdown": {
    "overall": 0-100,
    "agreement": 0.0-100.0,
    "evidence": 0.0-100.0,
    "stability": 0.0-100.0,
    "memory": 0.0-100.0,
    "calibration": 0.0-100.0,
    "historical": 0.0-100.0,
  },
  "v2_adjustment": -10.0 to +10.0,
}
```

---

## Confidence Journey

The pipeline tracks confidence at 4 points:

```python
def build_confidence_journey(
    initial: float,       # base_confidence from multi-gen
    after_reframing: float,  # pre_debate confidence
    after_debate: float,  # after_debate confidence
    final: float,         # final confidence
) -> dict
```

Returns:
```python
{
  "initial": 65,
  "after_reframing": 58,
  "after_debate": 52,
  "final": 71
}
```

This is displayed in the UI as a trajectory: `65% → 58% → 52% → 71%`

---

## Confidence Thresholds (Pipeline Decisions)

| Threshold | Meaning |
|-----------|---------|
| `agreement ≥ 84 AND stability ≥ 82` | Direct path eligible |
| `after_debate < 28` | Debate failure |
| `agreement < 35` | Debate failure |
| `stability < 35` | Debate failure |
| `final < 45 AND structural_instability` | PARTIAL/FAILURE status |
| `confidence < 75` | Low-conf mode in UI |

---

## Design Rationale

### Why not just use the model's own confidence?
LLM self-reported confidence is poorly calibrated. A model that says "I'm 95% confident" is often wrong. ALIVE computes confidence from behavioral signals (agreement between independent answers, stability of reasoning, evidence quality) rather than trusting the model's self-assessment.

### Why a floor?
Without a floor, the formula can produce near-zero confidence for any non-trivial question. The floor ensures that if there's genuine signal (stable components, reasonable evidence), the system doesn't refuse to answer when it actually has something useful to say.

### Why penalize difficulty so heavily (0.80)?
Difficulty is the strongest predictor of unreliability. A HIGH-difficulty question with a 0.32 penalty × 0.80 weight = 0.256 subtracted from the raw score. This is intentional — the system should be much less confident on speculative or abstract questions.

### Why separate V1 and V2?
V1 is the core formula that runs on every query. V2 adds optional factors (evidence agent, memory DB, calibration) that require additional API calls or infrastructure. V2 is available but not called by default in the main pipeline.
