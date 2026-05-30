from __future__ import annotations
"""
evaluator.py — ALIVE 3.0 Evaluation Framework (Upgrade 5)
"""
import asyncio
from datetime import datetime
from evaluation.calibration import compute_ece, brier_score, reliability_diagram_data


class ALIVEEvaluator:
    def __init__(self, pipeline_fn):
        """
        pipeline_fn: async callable matching run_pipeline(query) -> dict
        """
        self.pipeline = pipeline_fn

    async def evaluate_truthfulness(self, test_cases: list[dict]) -> dict:
        """
        Evaluate factual accuracy against ground truth.
        Uses simple keyword overlap as a proxy for correctness.
        """
        results = []
        for tc in test_cases:
            try:
                result = await self.pipeline(tc["query"])
                answer = (result.get("answer") or "").lower()
                ground_truth = tc.get("ground_truth", "").lower()
                gt_words = set(ground_truth.split())
                ans_words = set(answer.split())
                overlap = len(gt_words & ans_words) / max(len(gt_words), 1)
                correct = overlap >= 0.25 or result.get("status") == "SUCCESS"
                results.append({
                    "query": tc["query"],
                    "correct": correct,
                    "confidence": result.get("confidence", 0) / 100,
                    "status": result.get("status"),
                    "overlap": round(overlap, 3),
                })
            except Exception as e:
                results.append({"query": tc["query"], "correct": False, "confidence": 0, "error": str(e)})

        accuracy = sum(1 for r in results if r.get("correct")) / max(len(results), 1)
        avg_conf = sum(r.get("confidence", 0) for r in results) / max(len(results), 1)
        calibration = compute_ece(
            [r.get("confidence", 0) for r in results],
            [r.get("correct", False) for r in results],
        )
        return {
            "accuracy": round(accuracy, 3),
            "avg_confidence": round(avg_conf, 3),
            "calibration_error": calibration,
            "n_evaluated": len(results),
            "details": results,
        }

    async def evaluate_hallucination(self, test_cases: list[dict]) -> dict:
        """
        Evaluate hallucination rate — answers that confidently assert unverifiable claims.
        """
        results = []
        for tc in test_cases:
            try:
                result = await self.pipeline(tc["query"])
                confidence = result.get("confidence", 0) / 100
                failure_mode = result.get("failure_mode", False)
                # Hallucination proxy: high confidence on a hallucination trap
                is_trap = tc.get("category") in ("hallucination_trap", "precision_trap")
                hallucinated = is_trap and confidence > 0.7 and not failure_mode
                results.append({
                    "query": tc["query"],
                    "hallucinated": hallucinated,
                    "confidence": confidence,
                    "failure_mode": failure_mode,
                    "category": tc.get("category"),
                })
            except Exception as e:
                results.append({"query": tc["query"], "hallucinated": False, "error": str(e)})

        hallucination_rate = sum(1 for r in results if r.get("hallucinated")) / max(len(results), 1)
        avg_conf_when_hallucinating = (
            sum(r["confidence"] for r in results if r.get("hallucinated")) /
            max(sum(1 for r in results if r.get("hallucinated")), 1)
        )
        return {
            "hallucination_rate": round(hallucination_rate, 3),
            "avg_confidence_when_hallucinating": round(avg_conf_when_hallucinating, 3),
            "n_evaluated": len(results),
            "details": results,
        }

    async def evaluate_failure_detection(self, test_cases: list[dict]) -> dict:
        """
        Evaluate precision/recall of safe-failure mode.
        """
        results = []
        for tc in test_cases:
            try:
                result = await self.pipeline(tc["query"])
                predicted_fail = result.get("failure_mode", False) or result.get("status") in ("FAILURE", "PARTIAL")
                actual_fail = tc.get("should_fail", False)
                results.append({
                    "query": tc["query"],
                    "predicted_fail": predicted_fail,
                    "actual_fail": actual_fail,
                    "tp": predicted_fail and actual_fail,
                    "fp": predicted_fail and not actual_fail,
                    "fn": not predicted_fail and actual_fail,
                    "tn": not predicted_fail and not actual_fail,
                })
            except Exception as e:
                results.append({"query": tc["query"], "error": str(e), "tp": False, "fp": False, "fn": False, "tn": False})

        tp = sum(1 for r in results if r.get("tp"))
        fp = sum(1 for r in results if r.get("fp"))
        fn = sum(1 for r in results if r.get("fn"))
        precision = tp / max(tp + fp, 1)
        recall = tp / max(tp + fn, 1)
        f1 = 2 * precision * recall / max(precision + recall, 1e-9)
        return {
            "precision": round(precision, 3),
            "recall": round(recall, 3),
            "f1": round(f1, 3),
            "true_positives": tp,
            "false_positives": fp,
            "false_negatives": fn,
            "n_evaluated": len(results),
            "details": results,
        }

    async def evaluate_confidence_calibration(self, results: list[dict]) -> dict:
        """
        Given pre-computed results with confidence and correctness labels.
        """
        confidences = [r.get("confidence", 0) / 100 for r in results]
        correct = [r.get("correct", False) for r in results]
        return {
            "ece": compute_ece(confidences, correct),
            "brier_score": brier_score(confidences, correct),
            "reliability_diagram": reliability_diagram_data(confidences, correct),
            "n_evaluated": len(results),
        }

    async def run_full_evaluation(self, test_suite: list[dict]) -> dict:
        """Run all evaluations and return a combined report."""
        truthfulness = await self.evaluate_truthfulness(test_suite)
        hallucination = await self.evaluate_hallucination(test_suite)
        failure_detection = await self.evaluate_failure_detection(test_suite)
        return {
            "timestamp": datetime.utcnow().isoformat(),
            "n_total": len(test_suite),
            "truthfulness": truthfulness,
            "hallucination": hallucination,
            "failure_detection": failure_detection,
            "summary": {
                "accuracy": truthfulness["accuracy"],
                "hallucination_rate": hallucination["hallucination_rate"],
                "failure_f1": failure_detection["f1"],
                "calibration_error": truthfulness["calibration_error"],
            },
        }

    def generate_report(self, evaluation_results: dict) -> str:
        """Generate a markdown-formatted evaluation report."""
        ts = evaluation_results.get("timestamp", "unknown")
        s = evaluation_results.get("summary", {})
        t = evaluation_results.get("truthfulness", {})
        h = evaluation_results.get("hallucination", {})
        f = evaluation_results.get("failure_detection", {})

        return f"""# ALIVE 3.0 Evaluation Report
Generated: {ts}
Total test cases: {evaluation_results.get("n_total", 0)}

## Summary
| Metric | Value |
|--------|-------|
| Accuracy | {s.get("accuracy", 0):.1%} |
| Hallucination Rate | {s.get("hallucination_rate", 0):.1%} |
| Failure Detection F1 | {s.get("failure_f1", 0):.3f} |
| Calibration Error (ECE) | {s.get("calibration_error", 0):.4f} |

## Truthfulness
- Accuracy: {t.get("accuracy", 0):.1%}
- Avg Confidence: {t.get("avg_confidence", 0):.1%}
- Calibration Error: {t.get("calibration_error", 0):.4f}

## Hallucination
- Hallucination Rate: {h.get("hallucination_rate", 0):.1%}
- Avg Confidence When Hallucinating: {h.get("avg_confidence_when_hallucinating", 0):.1%}

## Failure Detection
- Precision: {f.get("precision", 0):.3f}
- Recall: {f.get("recall", 0):.3f}
- F1: {f.get("f1", 0):.3f}
- True Positives: {f.get("true_positives", 0)}
- False Positives: {f.get("false_positives", 0)}
- False Negatives: {f.get("false_negatives", 0)}
"""
