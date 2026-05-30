from __future__ import annotations
"""
calibration.py — Confidence calibration metrics for ALIVE 3.0 (Upgrade 5)
"""
import math


def compute_ece(confidences: list[float], correct: list[bool], n_bins: int = 10) -> float:
    """
    Expected Calibration Error (ECE).
    Lower is better. 0.0 = perfectly calibrated.
    confidences: list of floats in [0, 1]
    correct: list of bools
    """
    if not confidences or len(confidences) != len(correct):
        return 0.0

    bins = [[] for _ in range(n_bins)]
    for conf, cor in zip(confidences, correct):
        idx = min(int(conf * n_bins), n_bins - 1)
        bins[idx].append((conf, cor))

    ece = 0.0
    n = len(confidences)
    for b in bins:
        if not b:
            continue
        avg_conf = sum(x[0] for x in b) / len(b)
        avg_acc = sum(1 for x in b if x[1]) / len(b)
        ece += (len(b) / n) * abs(avg_conf - avg_acc)
    return round(ece, 4)


def reliability_diagram_data(
    confidences: list[float], correct: list[bool], n_bins: int = 10
) -> dict:
    """
    Returns data for plotting a reliability diagram.
    """
    bins = [[] for _ in range(n_bins)]
    for conf, cor in zip(confidences, correct):
        idx = min(int(conf * n_bins), n_bins - 1)
        bins[idx].append((conf, cor))

    diagram = []
    for i, b in enumerate(bins):
        bin_lower = i / n_bins
        bin_upper = (i + 1) / n_bins
        if b:
            avg_conf = sum(x[0] for x in b) / len(b)
            avg_acc = sum(1 for x in b if x[1]) / len(b)
            count = len(b)
        else:
            avg_conf = (bin_lower + bin_upper) / 2
            avg_acc = 0.0
            count = 0
        diagram.append({
            "bin_lower": round(bin_lower, 2),
            "bin_upper": round(bin_upper, 2),
            "avg_confidence": round(avg_conf, 3),
            "avg_accuracy": round(avg_acc, 3),
            "count": count,
        })
    return {"bins": diagram, "ece": compute_ece(confidences, correct, n_bins)}


def brier_score(confidences: list[float], correct: list[bool]) -> float:
    """
    Brier Score — mean squared error between confidence and outcome.
    Lower is better. 0.0 = perfect.
    """
    if not confidences:
        return 0.0
    return round(
        sum((c - (1.0 if o else 0.0)) ** 2 for c, o in zip(confidences, correct)) / len(confidences),
        4,
    )
