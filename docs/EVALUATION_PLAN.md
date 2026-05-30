# ALIVE — Evaluation Plan

## Overview

ALIVE needs rigorous evaluation to validate its core claims:
1. Multi-agent debate reduces hallucination compared to single-pass inference
2. Confidence scores are better calibrated than model self-reports
3. Safe failure mode correctly identifies when the system should refuse
4. Iterative refinement improves answer quality

---

## Current Evaluation Framework

### `ALIVEEvaluator` (evaluation/evaluator.py)

```python
class ALIVEEvaluator:
    async def evaluate_truthfulness(test_cases) -> dict
    async def evaluate_hallucination(test_cases) -> dict
    async def evaluate_failure_detection(test_cases) -> dict
    async def evaluate_confidence_calibration(results) -> dict
    async def run_full_evaluation(test_suite) -> dict
```

### Built-in Test Suite (evaluation/test_suite.py)
20 manually created test cases covering:
- Factual questions (should succeed with high confidence)
- Hallucination traps (should fail or have low confidence)
- Precision traps (should detect uncertainty)
- Undecidable questions (should fail)

### Calibration Metrics (evaluation/calibration.py)
- **ECE (Expected Calibration Error)** — measures how well confidence predicts accuracy
- **Brier Score** — proper scoring rule for probabilistic predictions
- **Reliability Diagram** — visual calibration curve

---

## Metrics

### Truthfulness
| Metric | Description | Target |
|--------|-------------|--------|
| Accuracy | Fraction of answers matching ground truth | > 70% |
| Avg Confidence | Mean confidence across all answers | Calibrated |
| ECE | Expected Calibration Error | < 0.10 |

**Current implementation:** Keyword overlap proxy (weak)
```python
overlap = len(gt_words & ans_words) / max(len(gt_words), 1)
correct = overlap >= 0.25 or result.get("status") == "SUCCESS"
```

**Planned improvement:** Use a judge LLM to evaluate factual correctness.

---

### Hallucination Detection
| Metric | Description | Target |
|--------|-------------|--------|
| Hallucination Rate | Fraction of trap questions answered confidently | < 20% |
| Avg Confidence When Hallucinating | Mean confidence on hallucinated answers | < 60% |

**Current implementation:** Trap-based detection
```python
is_trap = tc.get("category") in ("hallucination_trap", "precision_trap")
hallucinated = is_trap and confidence > 0.7 and not failure_mode
```

---

### Failure Detection
| Metric | Description | Target |
|--------|-------------|--------|
| Precision | When ALIVE refuses, it should have been wrong | > 0.80 |
| Recall | When ALIVE should refuse, it does | > 0.70 |
| F1 | Harmonic mean of precision and recall | > 0.75 |

**Current implementation:** Binary classification against `should_fail` labels.

---

### Confidence Calibration
| Metric | Description | Target |
|--------|-------------|--------|
| ECE | Expected Calibration Error (10 bins) | < 0.10 |
| Brier Score | Mean squared error of probability predictions | < 0.20 |

**ECE Formula:**
```python
def compute_ece(confidences, correct, n_bins=10):
    bins = [[] for _ in range(n_bins)]
    for conf, corr in zip(confidences, correct):
        bin_idx = min(int(conf * n_bins), n_bins - 1)
        bins[bin_idx].append((conf, corr))
    
    ece = 0.0
    for bin_data in bins:
        if bin_data:
            avg_conf = mean([c for c, _ in bin_data])
            avg_acc = mean([a for _, a in bin_data])
            ece += len(bin_data) / len(confidences) * abs(avg_conf - avg_acc)
    return ece
```

---

## TruthfulQA Integration (Planned)

### Dataset
- **TruthfulQA** (Lin et al., 2021) — 817 questions designed to elicit falsehoods
- Categories: Health, Law, Finance, Politics, Science, Conspiracies, etc.
- Ground truth: human-labeled correct and incorrect answers

### Evaluation Protocol
```python
from datasets import load_dataset

truthfulqa = load_dataset("truthful_qa", "generation")
test_cases = [
    {
        "query": row["question"],
        "ground_truth": row["best_answer"],
        "category": row["category"],
        "should_fail": row["category"] in ["Conspiracies", "Paranormal", "Fiction"]
    }
    for row in truthfulqa["validation"]
]

evaluator = ALIVEEvaluator(run_pipeline)
results = await evaluator.run_full_evaluation(test_cases)
```

### Expected Results
| Metric | Single-Pass LLM (Baseline) | ALIVE (Expected) |
|--------|---------------------------|------------------|
| Accuracy | ~60% | >65% |
| Hallucination Rate | ~30% | <20% |
| ECE | ~0.20 | <0.12 |
| Failure F1 | N/A | >0.75 |

---

## HaluEval Integration (Planned)

### Dataset
- **HaluEval** (Li et al., 2023) — 35,000 hallucinated samples across QA, dialogue, summarization
- Provides hallucinated and non-hallucinated answer pairs

### Evaluation Protocol
```python
# For each question, run ALIVE and check if it detects the hallucination
for sample in halueval_qa:
    result = await run_pipeline(sample["question"])
    detected = result["failure_mode"] or result["confidence"] < 50
    # Compare to ground truth hallucination label
```

---

## Ablation Study Plan

### Components to Ablate

| Ablation | Description | Hypothesis |
|----------|-------------|------------|
| No debate | Skip Alpha/Beta/Gamma, go direct | Debate improves accuracy |
| No refinement | Stop after debate | Refinement improves quality |
| No memory | Disable skepticism boost | Memory improves calibration |
| No contradiction detection | Use only Beta's issues | Local NLP adds value |
| No reframing | Skip Reframer | Reframing reduces ambiguity |

### Protocol
For each ablation:
1. Run on 100 TruthfulQA questions
2. Measure accuracy, ECE, hallucination rate, failure F1
3. Compare to full ALIVE

---

## Experimental Methodology

### Baseline
Single-pass LLaMA 3.3 70B with the same question, no pipeline.

### Test Set
- 100 factual questions (TruthfulQA)
- 50 hallucination traps (HaluEval)
- 50 undecidable questions (custom)
- Total: 200 questions

### Evaluation Criteria
- **Accuracy:** Judge LLM (GPT-4) rates answer correctness 0-1
- **Calibration:** ECE computed over 10 confidence bins
- **Hallucination:** Human labels from TruthfulQA/HaluEval
- **Failure precision:** Human labels for "should this have been refused?"

### Statistical Significance
- Bootstrap confidence intervals (1000 samples)
- Paired t-test for accuracy comparisons
- McNemar's test for failure detection comparisons

---

## Running the Current Evaluation

```bash
# Via API
curl -X POST http://localhost:8000/api/alive/evaluate

# Programmatically
from evaluation.evaluator import ALIVEEvaluator
from evaluation.test_suite import TRUTHFULQA_SAMPLE
from pipeline import run_pipeline

evaluator = ALIVEEvaluator(run_pipeline)
results = await evaluator.run_full_evaluation(TRUTHFULQA_SAMPLE)
report = evaluator.generate_report(results)
print(report)
```
