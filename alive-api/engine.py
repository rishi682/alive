from __future__ import annotations

import re
import math
import os
import json
from typing import Any, Optional
import httpx
from dotenv import load_dotenv

load_dotenv()

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

MODELS = [
    "llama-3.3-70b-versatile",
    "llama3-70b-8192",
    "llama3-8b-8192",
    "mixtral-8x7b-32768",
]

STOP_WORDS = {
    "a","an","and","are","as","at","be","been","being","but","by","can","could",
    "did","do","does","for","from","had","has","have","how","if","in","into","is",
    "it","its","may","might","not","of","on","or","that","the","their","there",
    "these","this","those","to","was","were","what","when","where","which","while",
    "who","why","will","with","would","you","your",
}

CANONICAL_TOKENS = {
    "ai":"artificial_intelligence","ml":"machine_learning","llm":"language_model",
    "models":"model","transformers":"transformer","genes":"gene",
    "biological":"biology","physically":"physics","factual":"fact","facts":"fact",
    "uncertain":"uncertainty","unsure":"uncertainty","maybe":"uncertainty",
    "probably":"uncertainty","likely":"uncertainty","estimate":"estimate",
    "estimated":"estimate","speculative":"speculative","speculation":"speculative",
    "reasoning":"reasoning","assumptions":"assumption","assumed":"assumption",
    "verify":"verification","verified":"verification","evidence":"evidence",
    "confidence":"confidence","debate":"debate","critic":"critique",
    "critique":"critique","flaws":"flaw","issues":"issue",
}

UNCERTAINTY_RE = re.compile(
    r"\b(may|might|could|possibly|uncertain|uncertainty|unclear|unknown|estimate|"
    r"estimated|approximate|likely|probably|suggests?)\b", re.I
)
NEGATION_RE = re.compile(
    r"\b(no|not|never|cannot|can't|won't|isn't|aren't|without|fails?|false)\b", re.I
)
NUMERIC_RE = re.compile(r"\b\d+(?:\.\d+)?(?:%| percent|x| times| years?| days?| hours?)?\b", re.I)

# ---------------------------------------------------------------------------
# Prompts
# ---------------------------------------------------------------------------

REFRAME_PROMPT = """You are ALIVE's question reframing layer.
Reinterpret the user's query before reasoning. Preserve intent, remove ambiguity, and identify what the system should and should not claim.
OUTPUT STRICT JSON:
{
  "reframed_question": "clear restatement of the question",
  "intent": "what the user is really asking for",
  "scope": "what a good answer must cover",
  "ambiguities": ["ambiguity 1"],
  "answer_style": "factual|conceptual|comparative|procedural|undecidable"
}"""

MULTI_GEN_PROMPT = """You are ALIVE's multi-generation stage.
Produce 3 genuinely different candidate answers. Each answer must expose assumptions, evidence quality, and uncertainty.
Difficulty: LOW (simple factual) | MEDIUM (multi-step/ambiguous) | HIGH (abstract/speculative/undecidable)
Type: factual | conceptual | reasoning | undecidable
OUTPUT STRICT JSON:
{
  "type": "factual|conceptual|reasoning|undecidable",
  "difficulty": "LOW|MEDIUM|HIGH",
  "difficulty_reason": "one sentence",
  "complexity_flag": true,
  "answers": [
    {
      "text": "answer",
      "confidence": 0,
      "reasoning_summary": "one sentence",
      "assumptions": ["a1"],
      "evidence_strength": "weak|moderate|strong",
      "reasoning_type": "factual|conceptual|speculative"
    }
  ]
}"""

ALPHA_PROMPT = """You are Agent Alpha, the strongest defender of the current answer.
Defend the answer using precise reasoning, specific support points, and explicit acknowledgement of what makes it robust.
OUTPUT STRICT JSON:
{"alpha": "2-3 sentences", "score": 1, "key_support_points": ["p1"]}"""

BETA_PROMPT = """You are Agent Beta, the adversarial skeptic.
Find concrete flaws. No generic criticism. Focus on assumptions, factual overreach, missing edge cases, or reasoning breaks.
OUTPUT STRICT JSON:
{
  "beta": "2-3 sentences",
  "score": -1,
  "issues": [
    {
      "id": "ISSUE-1",
      "category": "factual_conflict|assumption_conflict|reasoning_gap|uncertainty_overlap",
      "severity": "low|medium|high",
      "flaw": "specific flaw",
      "targeted_claim": "which claim is affected",
      "required_fix": "what must change"
    }
  ],
  "challenged_assumptions": ["a1"]
}"""

GAMMA_PROMPT = """You are Agent Gamma, the neutral judge.
Evaluate Alpha and Beta. Say what looks stable, what remains contested, and how severe the unresolved disagreement is.
OUTPUT STRICT JSON:
{
  "gamma": "2-3 sentences",
  "conflict": true,
  "conflict_severity": "none|low|medium|high",
  "stable_parts": ["stable claim"],
  "unstable_parts": ["contested claim"],
  "conflict_reasons": ["reason"],
  "validated_issues": ["ISSUE-1"],
  "uncertainty_score": 0
}"""

# ---------------------------------------------------------------------------
# Upgrade 6 — Specialized Agent Prompts (Delta + Epsilon)
# ---------------------------------------------------------------------------

DELTA_PROMPT = """You are Agent Delta, ALIVE's Evidence Verifier.
Your role is to assess whether the claims in the answer are supported by verifiable evidence.
Focus on: factual accuracy, source reliability, claim verifiability.
Do not debate style or reasoning approach — only evidence quality.

OUTPUT STRICT JSON:
{
  "delta": "2-3 sentences on evidence quality",
  "evidence_score": 75,
  "verified_claims": ["claim 1"],
  "unverified_claims": ["claim 2"],
  "evidence_gaps": ["what evidence is missing"],
  "recommended_adjustment": -5
}"""

EPSILON_PROMPT = """You are Agent Epsilon, ALIVE's Refinement Specialist.
You receive an answer with specific issues. Your job is to produce the most targeted, minimal fix.
Do not rewrite the entire answer. Surgically address each issue.
Preserve what is correct. Fix only what is broken.

OUTPUT STRICT JSON:
{
  "refined_answer": "the minimally corrected answer",
  "changes_made": ["specific change 1", "specific change 2"],
  "preserved_claims": ["what was kept unchanged"],
  "confidence_delta": 8,
  "refinement_quality": "surgical|moderate|extensive"
}"""

REFINER_PROMPT = """You are ALIVE's refinement stage.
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
}"""

# ---------------------------------------------------------------------------
# NLP helpers
# ---------------------------------------------------------------------------

def _clamp(v: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, v))

def _round(v: float, digits: int = 3) -> float:
    return round(v, digits)

def _average(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0

def _std_dev(values: list[float]) -> float:
    if not values:
        return 0.0
    mean = _average(values)
    return math.sqrt(_average([(v - mean) ** 2 for v in values]))

def _normalize_token(token: str) -> str:
    cleaned = re.sub(r"[^a-z0-9%]", "", token.lower())
    if not cleaned:
        return ""
    if cleaned in CANONICAL_TOKENS:
        return CANONICAL_TOKENS[cleaned]
    if cleaned.endswith("ing") and len(cleaned) > 5:
        return cleaned[:-3]
    if cleaned.endswith("ed") and len(cleaned) > 4:
        return cleaned[:-2]
    if cleaned.endswith("es") and len(cleaned) > 4:
        return cleaned[:-2]
    if cleaned.endswith("s") and len(cleaned) > 3:
        return cleaned[:-1]
    return cleaned

def _tokenize(text: str) -> list[str]:
    return [
        t for t in (_normalize_token(w) for w in (text or "").split())
        if t and t not in STOP_WORDS
    ]

def _text_to_embedding(text: str) -> dict[str, float]:
    vector: dict[str, float] = {}
    for token in _tokenize(text):
        vector[token] = vector.get(token, 0) + 1
        if "_" in token:
            for part in token.split("_"):
                vector[part] = vector.get(part, 0) + 0.5
        if len(token) > 4:
            for i in range(len(token) - 2):
                tri = f"tri:{token[i:i+3]}"
                vector[tri] = vector.get(tri, 0) + 0.2
    return vector

def _cosine_similarity(a: dict[str, float], b: dict[str, float]) -> float:
    keys = set(a) | set(b)
    dot = mag_a = mag_b = 0.0
    for k in keys:
        av, bv = a.get(k, 0), b.get(k, 0)
        dot += av * bv
        mag_a += av * av
        mag_b += bv * bv
    if not mag_a or not mag_b:
        return 0.0
    return dot / (math.sqrt(mag_a) * math.sqrt(mag_b))

def _split_into_claims(text: str) -> list[str]:
    return [p.strip() for p in re.split(r"[\n.!?]+", text or "") if p.strip()][:6]

def _extract_numbers(text: str) -> list[str]:
    return [m.strip() for m in NUMERIC_RE.findall(text or "")]

def _severity_to_score(s: str) -> float:
    return {"none": 0.0, "low": 0.25, "medium": 0.6, "high": 0.9}.get(s, 0.5)

def _score_to_severity(score: float) -> str:
    if score >= 0.8: return "high"
    if score >= 0.45: return "medium"
    if score > 0.1: return "low"
    return "none"

def _evidence_to_score(s: str) -> float:
    return {"weak": 0.35, "moderate": 0.62, "strong": 0.86}.get(s, 0.5)

def _difficulty_to_penalty(d: str) -> float:
    return {"LOW": 0.08, "MEDIUM": 0.18, "HIGH": 0.32}.get(d, 0.18)

# ---------------------------------------------------------------------------
# Groq API call
# ---------------------------------------------------------------------------

def _get_api_key() -> str:
    key = os.getenv("GROQ_API_KEY", "")
    if not key or key == "your_groq_api_key_here":
        raise ValueError("NO_API_KEY")
    return key

def _safe_json(raw: str) -> dict:
    match = re.search(r"\{[\s\S]*\}", raw)
    if not match:
        raise ValueError("Invalid JSON from model")
    return json.loads(match.group(0))

async def _groq_call(system_prompt: str, user_message: str) -> dict:
    api_key = _get_api_key()
    last_error: Exception | None = None
    async with httpx.AsyncClient(timeout=60.0) as client:
        for model in MODELS:
            try:
                resp = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json={
                        "model": model,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_message},
                        ],
                        "temperature": 0.35,
                        "max_tokens": 2048,
                    },
                )
                if not resp.is_success:
                    err = resp.json().get("error", {}).get("message", f"HTTP {resp.status_code}")
                    if "model" in err.lower() or resp.status_code in (400, 404):
                        last_error = ValueError(err)
                        continue
                    raise ValueError(err)
                data = resp.json()
                raw = data["choices"][0]["message"]["content"]
                return _safe_json(raw)
            except (ValueError, KeyError) as e:
                last_error = e
                if "model" in str(e).lower() or "invalid" in str(e).lower():
                    continue
                raise
    raise last_error or ValueError("All models failed")

# ---------------------------------------------------------------------------
# Public API call wrappers
# ---------------------------------------------------------------------------

async def call_reframer(query: str) -> dict:
    return await _groq_call(REFRAME_PROMPT, f"User question: {query}")

async def call_multi_gen(query: str, reframed: str) -> dict:
    return await _groq_call(MULTI_GEN_PROMPT, f"Original question: {query}\nReframed question: {reframed}")

async def call_alpha(query: str, answer: str) -> dict:
    return await _groq_call(ALPHA_PROMPT, f"Question: {query}\nCurrent answer: {answer}")

async def call_beta(query: str, answer: str) -> dict:
    return await _groq_call(BETA_PROMPT, f"Question: {query}\nCurrent answer: {answer}")

async def call_gamma(query: str, answer: str, alpha: str, beta: str, issues: list) -> dict:
    return await _groq_call(
        GAMMA_PROMPT,
        f"Question: {query}\nCurrent answer: {answer}\nAlpha: {alpha}\nBeta: {beta}\nIssues: {json.dumps(issues)}",
    )

async def call_refiner(query: str, reframed: str, answer: str, issues: list, gamma_text: str) -> dict:
    return await _groq_call(
        REFINER_PROMPT,
        f"Original question: {query}\nReframed question: {reframed}\nCurrent answer: {answer}\n"
        f"Unresolved issues: {json.dumps(issues)}\nGamma summary: {gamma_text}",
    )

# Upgrade 6 — Delta and Epsilon agent wrappers
async def call_delta(query: str, answer: str) -> dict:
    """Agent Delta: Evidence Verifier."""
    return await _groq_call(DELTA_PROMPT, f"Question: {query}\nAnswer to verify: {answer}")

async def call_epsilon(query: str, answer: str, issues: list) -> dict:
    """Agent Epsilon: Refinement Specialist (surgical fix)."""
    return await _groq_call(
        EPSILON_PROMPT,
        f"Question: {query}\nCurrent answer: {answer}\nIssues to fix: {json.dumps(issues)}",
    )

# ---------------------------------------------------------------------------
# Claim comparison
# ---------------------------------------------------------------------------

def _compare_claim_pair(claim_a: str, claim_b: str) -> dict:
    emb_a = _text_to_embedding(claim_a)
    emb_b = _text_to_embedding(claim_b)
    sim = _cosine_similarity(emb_a, emb_b)
    shared = sim >= 0.38
    neg_a = bool(NEGATION_RE.search(claim_a))
    neg_b = bool(NEGATION_RE.search(claim_b))
    neg_conflict = shared and neg_a != neg_b
    nums_a = _extract_numbers(claim_a)
    nums_b = _extract_numbers(claim_b)
    num_conflict = shared and nums_a and nums_b and "|".join(nums_a) != "|".join(nums_b)
    unc_a = bool(UNCERTAINTY_RE.search(claim_a))
    unc_b = bool(UNCERTAINTY_RE.search(claim_b))

    conflict_type = "uncertainty_overlap"
    severity = 0.05
    explanation = "Both claims express uncertainty without sharp contradiction."

    if neg_conflict or num_conflict:
        conflict_type = "factual_conflict"
        severity = 0.88 if num_conflict else 0.74
        explanation = (
            "Semantically similar claims disagree on quantitative details."
            if num_conflict
            else "Semantically similar claims reverse the truth value of the same point."
        )
    elif shared and sim < 0.5:
        conflict_type = "reasoning_gap"
        severity = 0.48
        explanation = "The claims target the same topic but justify it in materially different ways."
    elif shared and unc_a and unc_b:
        conflict_type = "uncertainty_overlap"
        severity = 0.18
        explanation = "Both claims hedge the same point."

    return {
        "semantic_similarity": _round(sim),
        "shared_topic": shared,
        "conflict_type": conflict_type,
        "severity": _round(severity),
        "explanation": explanation,
    }

# ---------------------------------------------------------------------------
# Disagreement analysis
# ---------------------------------------------------------------------------

def analyze_disagreement(answers: list[dict]) -> dict:
    normalized = [
        {
            "agent": f"G{i+1}",
            "text": a.get("text", ""),
            "assumptions": a.get("assumptions", []),
            "reasoning_summary": a.get("reasoning_summary", ""),
            "confidence": a.get("confidence", 0),
        }
        for i, a in enumerate(answers or [])
    ]

    claim_sets = [_split_into_claims(a["text"]) for a in normalized]
    pairwise: list[dict] = []
    conflicts: list[dict] = []

    for i in range(len(normalized)):
        for j in range(i + 1, len(normalized)):
            a, b = normalized[i], normalized[j]
            emb_a = _text_to_embedding(a["text"])
            emb_b = _text_to_embedding(b["text"])
            ans_sim = _cosine_similarity(emb_a, emb_b)
            reas_sim = _cosine_similarity(
                _text_to_embedding(a["reasoning_summary"]),
                _text_to_embedding(b["reasoning_summary"]),
            )
            set_a = {_normalize_token(t) for t in a["assumptions"] if _normalize_token(t)}
            set_b = {_normalize_token(t) for t in b["assumptions"] if _normalize_token(t)}
            if set_a or set_b:
                assumption_overlap = len(set_a & set_b) / max(len(set_a), len(set_b), 1)
            else:
                assumption_overlap = 1.0

            comparisons = []
            for ca in claim_sets[i]:
                best = None
                for cb in claim_sets[j]:
                    cmp = _compare_claim_pair(ca, cb)
                    if best is None or cmp["semantic_similarity"] > best["semantic_similarity"]:
                        best = {**cmp, "claim_a": ca, "claim_b": cb}
                if best:
                    comparisons.append(best)

            claim_severity = _average([c["severity"] for c in comparisons])
            sem_sim = _round(ans_sim * 0.7 + reas_sim * 0.3)

            assumption_conflict = 0.0
            if assumption_overlap < 0.35:
                assumption_conflict = 0.58
                conflicts.append({
                    "conflict_type": "assumption_conflict",
                    "severity": _score_to_severity(assumption_conflict),
                    "explanation": f"{a['agent']} and {b['agent']} rely on materially different assumptions.",
                    "agents": [a["agent"], b["agent"]],
                })

            dominant = sorted(comparisons, key=lambda c: c["severity"], reverse=True)
            if dominant and dominant[0]["severity"] > 0.12:
                conflicts.append({
                    "conflict_type": dominant[0]["conflict_type"],
                    "severity": _score_to_severity(dominant[0]["severity"]),
                    "explanation": dominant[0]["explanation"],
                    "agents": [a["agent"], b["agent"]],
                    "claims": [dominant[0]["claim_a"], dominant[0]["claim_b"]],
                })

            pairwise.append({
                "agents": [a["agent"], b["agent"]],
                "semantic_similarity": sem_sim,
                "reasoning_similarity": _round(reas_sim),
                "assumption_overlap": _round(assumption_overlap),
                "disagreement_severity": _round(max(claim_severity, assumption_conflict)),
            })

    avg_sim = _average([p["semantic_similarity"] for p in pairwise])
    avg_sev = _average([p["disagreement_severity"] for p in pairwise])
    stable, uncertain = [], []

    for claim in (claim_sets[0] if claim_sets else []):
        support = []
        for k in range(1, len(claim_sets)):
            cmps = [_compare_claim_pair(claim, oc) for oc in claim_sets[k]]
            best = max(cmps, key=lambda c: c["semantic_similarity"]) if cmps else None
            support.append(best)
        supportive = sum(1 for s in support if s and s["semantic_similarity"] >= 0.56 and s["severity"] < 0.45)
        challenged = any(s and s["severity"] >= 0.45 for s in support)
        (stable if supportive >= 1 and not challenged else uncertain).append(claim)

    unknown = [c["explanation"] for c in conflicts if c["severity"] == "high"][:3]
    primary = sorted(conflicts, key=lambda c: _severity_to_score(c["severity"]), reverse=True)

    return {
        "agreementScore": round(_clamp(avg_sim * 0.72 + (1 - avg_sev) * 0.28) * 100),
        "avgSeverity": _round(avg_sev),
        "confidenceStability": compute_confidence_stability(
            [a["confidence"] for a in normalized], avg_sev
        ),
        "pairwise": pairwise,
        "conflicts": conflicts,
        "stable_components": stable,
        "uncertain_components": uncertain,
        "unknown_components": unknown,
        "primary_conflict": primary[0] if primary else None,
    }

# ---------------------------------------------------------------------------
# Confidence engine
# ---------------------------------------------------------------------------

def compute_confidence_stability(confidences: list[float], disagreement_severity: float = 0.0) -> int:
    dev = _std_dev(confidences or [])
    variance_penalty = _clamp(dev / 28)
    disagreement_penalty = _clamp(disagreement_severity)
    return round(_clamp(1 - variance_penalty * 0.65 - disagreement_penalty * 0.35) * 100)

def compute_confidence_engine(
    base_confidence: float,
    answer_confidences: list[float],
    agreement_score: float,
    confidence_stability: float,
    disagreement_analysis: dict,
    evidence_strength: str,
    difficulty: str,
    complexity_flag: bool,
    skepticism_boost: float,
    assumption_count: int,
    unresolved_issues: list[dict],
    refinement_resolution: float = 0.0,
) -> dict:
    support = _clamp(_average(answer_confidences) / 100)
    agreement = _clamp(agreement_score / 100)
    stability = _clamp(confidence_stability / 100)
    evidence = _evidence_to_score(evidence_strength)
    base = _clamp(base_confidence / 100)
    refinement = _clamp(refinement_resolution)

    positive = (
        base * 0.24 + support * 0.24 + agreement * 0.16 +
        stability * 0.14 + evidence * 0.12 + refinement * 0.1
    )

    disagreement_penalty = _clamp(disagreement_analysis.get("avgSeverity", 0))
    issue_penalty = _clamp(
        sum(_severity_to_score(i.get("severity", "medium")) for i in (unresolved_issues or [])) / 3
    )
    assumption_penalty = _clamp(max(0, assumption_count - 1) / 5)
    memory_penalty = _clamp(skepticism_boost / 100)
    difficulty_penalty = _difficulty_to_penalty(difficulty) + (0.08 if complexity_flag else 0)

    high_sev = sum(1 for c in disagreement_analysis.get("conflicts", []) if c.get("severity") == "high")
    stable_count = len(disagreement_analysis.get("stable_components", []))
    signal = _average([base, support, evidence])

    raw = _clamp(
        positive
        - disagreement_penalty * 0.16
        - issue_penalty * 0.13
        - assumption_penalty * 0.05
        - memory_penalty * 0.06
        - difficulty_penalty * 0.8
    )

    hard_failure = (
        agreement < 0.2 and stability < 0.2 and high_sev >= 2 and stable_count == 0
    )

    floor = 0.0
    if not hard_failure and signal >= 0.35:
        if stable_count > 0:
            floor = 0.4
        elif unresolved_issues or high_sev > 0:
            floor = 0.25
        else:
            floor = 0.32

    final = raw if hard_failure else max(raw, floor)

    return {
        "confidence": round(final * 100),
        "normalized": {
            "base": _round(base), "support": _round(support),
            "agreement": _round(agreement), "stability": _round(stability),
            "evidence": _round(evidence), "refinement": _round(refinement),
        },
        "penalties": {
            "disagreement": _round(disagreement_penalty),
            "unresolved_issues": _round(issue_penalty),
            "assumptions": _round(assumption_penalty),
            "memory_skepticism": _round(memory_penalty),
            "difficulty": _round(difficulty_penalty),
        },
        "publishability": "refuse" if hard_failure else ("partial" if final < 0.4 else "answer"),
        "floor_applied": _round(floor),
    }


# ---------------------------------------------------------------------------
# Upgrade 7 — Confidence Engine V2
# ---------------------------------------------------------------------------

def compute_confidence_v2(
    base_confidence: float,
    answer_confidences: list[float],
    agreement_score: float,
    confidence_stability: float,
    disagreement_analysis: dict,
    evidence_strength: str,
    difficulty: str,
    complexity_flag: bool,
    skepticism_boost: float,
    assumption_count: int,
    unresolved_issues: list[dict],
    refinement_resolution: float = 0.0,
    # V2 additions — all optional with safe defaults
    evidence_score: float = 50.0,
    historical_reliability: float = 50.0,
    memory_confidence: float = 50.0,
    calibration_score: float = 50.0,
) -> dict:
    """
    Extended confidence engine that blends V1 score with evidence, memory,
    historical reliability, and calibration factors.
    Returns all V1 fields plus a v2_breakdown dict.
    """
    base_result = compute_confidence_engine(
        base_confidence, answer_confidences, agreement_score,
        confidence_stability, disagreement_analysis, evidence_strength,
        difficulty, complexity_flag, skepticism_boost, assumption_count,
        unresolved_issues, refinement_resolution,
    )

    evidence_factor = _clamp(evidence_score / 100)
    historical_factor = _clamp(historical_reliability / 100)
    memory_factor = _clamp(memory_confidence / 100)
    calibration_factor = _clamp(calibration_score / 100)

    v2_adjustment = (
        (evidence_factor - 0.5) * 0.12 +
        (historical_factor - 0.5) * 0.08 +
        (memory_factor - 0.5) * 0.06 +
        (calibration_factor - 0.5) * 0.04
    )

    v2_confidence = round(_clamp(base_result["confidence"] / 100 + v2_adjustment) * 100)

    return {
        **base_result,
        "confidence": v2_confidence,
        "v2_breakdown": {
            "overall": v2_confidence,
            "agreement": round(base_result["normalized"]["agreement"] * 100, 1),
            "evidence": round(evidence_score, 1),
            "stability": round(base_result["normalized"]["stability"] * 100, 1),
            "memory": round(memory_confidence, 1),
            "calibration": round(calibration_score, 1),
            "historical": round(historical_reliability, 1),
        },
        "v2_adjustment": round(v2_adjustment * 100, 1),
    }

# ---------------------------------------------------------------------------
# Memory store
# ---------------------------------------------------------------------------

MEMORY_STORE = [
    {"id": 1, "query": "How does quantum computing work?",   "topic": "Physics",   "conf": 91, "verified": True},
    {"id": 2, "query": "Explain transformer architecture",   "topic": "AI/ML",     "conf": 87, "verified": True},
    {"id": 3, "query": "What is dark matter?",               "topic": "Cosmology", "conf": 74, "verified": False},
    {"id": 4, "query": "How does CRISPR gene editing work?", "topic": "Biology",   "conf": 89, "verified": True},
]

_indexed_memory = [
    {**entry, "embedding": _text_to_embedding(f"{entry['query']} {entry['topic']}")}
    for entry in MEMORY_STORE
]

_failure_memory: dict = {"clusters": [], "next_id": 1}

def _topic_label(text: str) -> str:
    tokens = list(dict.fromkeys(_tokenize(text)))[:3]
    return " / ".join(tokens) or "general reasoning"

def get_memory_context(query: str) -> dict:
    q_emb = _text_to_embedding(query)
    hits = sorted(
        [
            {**e, "similarity": _cosine_similarity(q_emb, e["embedding"])}
            for e in _indexed_memory
        ],
        key=lambda x: x["similarity"], reverse=True,
    )
    hits = [h for h in hits if h["similarity"] >= 0.16][:2]

    cluster_hits = sorted(
        [
            {**c, "similarity": _cosine_similarity(q_emb, c["centroid"])}
            for c in _failure_memory["clusters"]
        ],
        key=lambda x: x["similarity"], reverse=True,
    )
    cluster_hits = [c for c in cluster_hits if c["similarity"] >= 0.3][:2]

    skepticism_boost = round(
        _clamp(_average([c["similarity"] * c["skepticism"] for c in cluster_hits]), 0, 0.32) * 100
    )
    return {"hits": hits, "clusters": cluster_hits, "skepticismBoost": skepticism_boost}

def record_failure_pattern(query: str, analysis: dict) -> None:
    emb = _text_to_embedding(query)
    candidates = sorted(
        [{"cluster": c, "similarity": _cosine_similarity(emb, c["centroid"])}
         for c in _failure_memory["clusters"]],
        key=lambda x: x["similarity"], reverse=True,
    )
    if candidates and candidates[0]["similarity"] >= 0.62:
        c = candidates[0]["cluster"]
        c["queries"].append(query)
        c["failures"] += 1
        c["skepticism"] = _clamp(c["skepticism"] + 0.05, 0.08, 0.32)
        c["last_analysis"] = analysis
        return
    _failure_memory["clusters"].append({
        "id": _failure_memory["next_id"],
        "topic": _topic_label(query),
        "centroid": emb,
        "queries": [query],
        "failures": 1,
        "skepticism": 0.16 + analysis.get("avgSeverity", 0) * 0.12,
        "last_analysis": analysis,
    })
    _failure_memory["next_id"] += 1
    if len(_failure_memory["clusters"]) > 24:
        _failure_memory["clusters"].pop(0)

# ---------------------------------------------------------------------------
# Merge / classify / build helpers
# ---------------------------------------------------------------------------

def merge_debate_with_analysis(analysis: dict, beta_issues: list, gamma: dict = {}) -> list:
    contradiction_issues = [
        {
            "id": f"LOCAL-{i+1}",
            "category": c.get("conflict_type", "reasoning_gap"),
            "severity": c.get("severity", "medium"),
            "flaw": c.get("explanation", ""),
            "targeted_claim": (c.get("claims") or analysis.get("uncertain_components") or ["Contested claim"])[0],
            "required_fix": f"Resolve the {c.get('conflict_type','conflict').replace('_',' ')} explicitly.",
            "source": "contradiction_engine",
        }
        for i, c in enumerate(analysis.get("conflicts", []))
    ]

    normalized_beta = [
        {
            "id": issue.get("id", f"BETA-{i+1}"),
            "category": issue.get("category", "reasoning_gap"),
            "severity": issue.get("severity", "medium"),
            "flaw": issue.get("flaw") or issue.get("required_fix", "Unspecified issue"),
            "targeted_claim": issue.get("targeted_claim", "Current answer"),
            "required_fix": issue.get("required_fix") or issue.get("flaw", "Address the issue directly."),
            "source": "beta",
        }
        for i, issue in enumerate(beta_issues or [])
    ]

    merged: list[dict] = []
    for issue in [*normalized_beta, *contradiction_issues]:
        fp = f"{issue['category']}:{_normalize_token(issue['targeted_claim'])}:{_normalize_token(issue['flaw'])}"
        existing = next(
            (e for e in merged
             if _cosine_similarity(_text_to_embedding(fp), _text_to_embedding(
                 f"{e['category']}:{_normalize_token(e['targeted_claim'])}:{_normalize_token(e['flaw'])}"
             )) >= 0.62),
            None,
        )
        if existing:
            if _severity_to_score(issue["severity"]) > _severity_to_score(existing["severity"]):
                existing["severity"] = issue["severity"]
            existing.setdefault("sources", []).append(issue["source"])
        else:
            merged.append({
                **issue,
                "sources": [issue["source"]],
                "validated_by_gamma": issue["id"] in (gamma.get("validated_issues") or []),
            })

    return sorted(merged, key=lambda i: _severity_to_score(i["severity"]), reverse=True)


def classify_epistemic_status(
    query_type: str,
    evidence_strength: str,
    confidence: int,
    agreement_score: int,
    disagreement_analysis: dict,
    forced_status: str | None = None,
) -> str:
    if forced_status:
        return forced_status
    primary = disagreement_analysis.get("primary_conflict") or {}
    severe = _severity_to_score(primary.get("severity", "none")) >= 0.8
    if query_type == "undecidable" or severe:
        return "undecidable"
    if evidence_strength == "strong" and confidence >= 82 and agreement_score >= 78 and query_type == "factual":
        return "verified_fact"
    if query_type in ("factual", "conceptual") and evidence_strength != "weak" and confidence >= 62:
        return "scientific_estimate"
    if query_type == "reasoning" or evidence_strength == "moderate":
        return "model_inference"
    return "speculative"


def build_partial_failure(disagreement_analysis: dict, unresolved_issues: list) -> dict:
    uncertain = list({
        *disagreement_analysis.get("uncertain_components", []),
        *(i.get("targeted_claim") or i.get("flaw", "") for i in (unresolved_issues or [])),
    })[:5]
    return {
        "stable_components": disagreement_analysis.get("stable_components", []),
        "uncertain_components": uncertain,
        "unknown_components": disagreement_analysis.get("unknown_components", []),
    }


def build_self_aware_summary(partial_failure: dict, epistemic_status: str) -> str:
    stable = "; ".join(partial_failure.get("stable_components", [])[:2]) or "the core high-level claims"
    uncertain = "; ".join(partial_failure.get("uncertain_components", [])[:2])
    unknown = "; ".join(partial_failure.get("unknown_components", [])[:1])
    summary = f"This answer is reliable for {stable}."
    if uncertain:
        summary += f" It remains uncertain for {uncertain}."
    if unknown:
        summary += f" The system still cannot verify {unknown}."
    summary += f" Epistemic status: {epistemic_status.replace('_', ' ')}."
    return summary


def audit_refinement_iteration(
    prev_answer: str, next_answer: str, unresolved: list, addressed: list
) -> dict:
    emb_prev = _text_to_embedding(prev_answer)
    emb_next = _text_to_embedding(next_answer)
    delta = 1 - _cosine_similarity(emb_prev, emb_next)
    addressed_ids = {i.get("id") for i in (addressed or [])}
    targeted = unresolved or []
    coverage = (
        sum(1 for i in targeted if i.get("id") in addressed_ids) / len(targeted)
        if targeted else 0.0
    )
    superficial = delta < 0.08 and coverage < 0.5
    still_open = [i for i in targeted if i.get("id") not in addressed_ids]
    return {
        "semantic_delta": _round(delta),
        "issue_coverage": _round(coverage),
        "superficial": superficial,
        "unresolved": still_open,
    }


def build_confidence_journey(initial, after_reframing, after_debate, final) -> dict:
    return {
        "initial": initial,
        "after_reframing": after_reframing,
        "after_debate": after_debate,
        "final": final,
    }
