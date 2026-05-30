# ALIVE — Data Structures

Every major object used throughout the ALIVE pipeline, documented with field types and descriptions.

---

## QueryRequest

Pydantic model for incoming API requests (`models.py`).

```python
class QueryRequest(BaseModel):
    query: str              # The question to answer
    research_mode: bool = False  # Attach stage timing and full breakdowns
```

---

## QueryResponse

Pydantic model for API responses (`models.py`).

```python
class QueryResponse(BaseModel):
    status: str                          # SUCCESS | PARTIAL | FAILURE
    answer: str                          # Final answer text
    confidence: int                      # 0-100
    path: str                            # "direct" | "verified"
    query_type: str                      # factual | conceptual | reasoning | undecidable
    difficulty: str                      # LOW | MEDIUM | HIGH
    epistemic_status: str                # verified_fact | scientific_estimate | model_inference | speculative | undecidable
    reframed_question: str               # Clarified version of the query
    self_reflection: str                 # Human-readable summary of what the system knows/doesn't
    stopping_reason: Optional[str]       # Why refinement stopped
    failure_mode: bool = False           # Whether safe failure was triggered
    failure_reason: Optional[str]        # Explanation of failure
    memory_influenced: bool = False      # Whether memory context affected the answer
    memory_source: Optional[str]         # Which memory entry was retrieved
    agreement_score: int = 0             # 0-100, how aligned the 3 answers were
    confidence_stability: int = 0        # 0-100, variance in answer confidences
    complexity_flag: bool = False        # Whether query was flagged as complex
    confidence_journey: dict             # {initial, after_reframing, after_debate, final}
    disagreement_heatmap: dict           # Full disagreement analysis
    evidence_layer: dict                 # Assumptions, evidence strength, stable components
    confidence_explainer: dict           # Normalized factors and penalties
    debate_transcript: list[dict]        # Alpha/Beta/Gamma messages
    iterations: list[dict]               # Refinement iteration history
    partial_failure: dict                # Stable/uncertain/unknown components + failure map
    initial_answer: Optional[str]        # Best answer before refinement
```

---

## GeneratedAnswer

One of 3 candidate answers from MultiGenerator.

```python
{
    "text": str,                # Answer text
    "confidence": int,          # 0-100, model's self-reported confidence
    "reasoning_summary": str,   # One sentence summary of reasoning
    "assumptions": list[str],   # Explicit assumptions made
    "evidence_strength": str,   # "weak" | "moderate" | "strong"
    "reasoning_type": str       # "factual" | "conceptual" | "speculative"
}
```

---

## DisagreementAnalysis

Output of `analyze_disagreement()` in `engine.py`.

```python
{
    "agreementScore": int,          # 0-100
    "avgSeverity": float,           # 0.0-1.0, average conflict severity
    "confidenceStability": int,     # 0-100
    "pairwise": list[PairwiseResult],
    "conflicts": list[Conflict],
    "stable_components": list[str], # Claims supported by multiple answers
    "uncertain_components": list[str], # Claims challenged by other answers
    "unknown_components": list[str],   # High-severity conflict explanations
    "primary_conflict": Conflict | None,
    # Added after debate:
    "gamma_conflict": str           # "none" | "low" | "medium" | "high"
}
```

---

## PairwiseResult

Comparison between two generated answers.

```python
{
    "agents": list[str],            # e.g. ["G1", "G2"]
    "semantic_similarity": float,   # 0.0-1.0 (70% answer + 30% reasoning)
    "reasoning_similarity": float,  # 0.0-1.0
    "assumption_overlap": float,    # 0.0-1.0
    "disagreement_severity": float  # 0.0-1.0
}
```

---

## Conflict

A detected contradiction between two answers.

```python
{
    "conflict_type": str,   # "factual_conflict" | "reasoning_gap" | "assumption_conflict" | "uncertainty_overlap"
    "severity": str,        # "low" | "medium" | "high"
    "explanation": str,     # Human-readable description
    "agents": list[str],    # Which answers conflict, e.g. ["G1", "G2"]
    "claims": list[str]     # Optional: the specific claims that conflict
}
```

---

## Issue

A structured flaw identified by Beta or the contradiction engine.

```python
{
    "id": str,              # "ISSUE-1", "ISSUE-2", ... or "LOCAL-1", ...
    "category": str,        # "factual_conflict" | "assumption_conflict" | "reasoning_gap" | "uncertainty_overlap"
    "severity": str,        # "low" | "medium" | "high"
    "flaw": str,            # Specific description of the flaw
    "targeted_claim": str,  # Which claim is affected
    "required_fix": str,    # What must change to resolve this
    "sources": list[str]    # ["beta"] | ["contradiction_engine"] | ["beta", "contradiction_engine"]
}
```

---

## ConfidenceResult

Output of `compute_confidence_engine()`.

```python
{
    "confidence": int,          # 0-100
    "normalized": {
        "base": float,          # 0.0-1.0
        "support": float,       # 0.0-1.0
        "agreement": float,     # 0.0-1.0
        "stability": float,     # 0.0-1.0
        "evidence": float,      # 0.0-1.0
        "refinement": float     # 0.0-1.0
    },
    "penalties": {
        "disagreement": float,      # 0.0-1.0
        "unresolved_issues": float, # 0.0-1.0
        "assumptions": float,       # 0.0-1.0
        "memory_skepticism": float, # 0.0-1.0
        "difficulty": float         # 0.0-1.0
    },
    "publishability": str,      # "refuse" | "partial" | "answer"
    "floor_applied": float      # 0.0-1.0
}
```

---

## ConfidenceJourney

Confidence at each pipeline stage.

```python
{
    "initial": int,          # Base confidence from multi-gen
    "after_reframing": int,  # Pre-debate confidence
    "after_debate": int,     # After-debate confidence
    "final": int             # Final confidence after refinement
}
```

---

## DebateMessage

One message in the debate transcript.

```python
{
    "agent": str,       # "A" | "B" | "C"
    "name": str,        # "Agent Alpha" | "Agent Beta" | "Agent Gamma"
    "role": str,        # "Defender" | "Critic" | "Judge"
    "content": str,     # Message text
    "isConflict": bool, # True for Beta messages
    "time": str,        # "HH:MM:SS"
    "score": str        # "+2" for Alpha, "-2" for Beta (optional for Gamma)
}
```

---

## RefinementIteration

One iteration of the refinement loop.

```python
{
    "iteration": int,           # 1, 2, or 3
    "targeted_issues": list[str], # Issue IDs passed to refiner
    "improvements": str,        # What specifically changed
    "issue_coverage": float,    # 0.0-1.0, fraction of issues addressed
    "semantic_delta": float,    # 0.0-1.0, how much the answer changed
    "superficial": bool,        # Whether the fix was mostly rephrasing
    "confidence": int           # Confidence after this iteration
}
```

---

## PartialFailure

Map of what the system can and cannot verify.

```python
{
    "stable_components": list[str],   # Claims that can be trusted
    "uncertain_components": list[str], # Claims that are contested
    "unknown_components": list[str],   # What the system cannot determine
    "failure_map": list[FailureEntry], # Detailed issue breakdown
    "resolution_possible": bool        # Whether issues could theoretically be resolved
}
```

---

## FailureEntry

One entry in the failure map.

```python
{
    "issue_id": str,        # "ISSUE-1"
    "category": str,        # conflict type
    "severity": str,        # "low" | "medium" | "high"
    "flaw": str,            # description
    "targeted_claim": str,  # affected claim
    "required_fix": str     # what would resolve it
}
```

---

## EvidenceLayer

Evidence and assumption context for the final answer.

```python
{
    "assumptions": list[str],       # Remaining assumptions after refinement
    "evidence_strength": str,       # "weak" | "moderate" | "strong"
    "reasoning_type": str,          # "factual" | "conceptual" | "speculative"
    "epistemic_status": str,        # Final epistemic classification
    "uncertainty_notes": str,       # What remains uncertain (from Refiner)
    "stable_components": list[str]  # Stable claims from partial failure map
}
```

---

## MemoryContext

Output of `get_memory_context()`.

```python
{
    "hits": list[MemoryHit],    # Static memory matches
    "clusters": list[ClusterHit], # Failure cluster matches
    "skepticismBoost": int      # 0-32, penalty applied to confidence
}
```

---

## MemoryHit

A retrieved static memory entry.

```python
{
    "id": int,
    "query": str,
    "topic": str,
    "conf": int,
    "verified": bool,
    "embedding": dict,      # Internal — not returned in API
    "similarity": float     # Cosine similarity to current query
}
```

---

## FailureCluster

A learned failure pattern.

```python
{
    "id": int,
    "topic": str,           # Auto-generated label from query tokens
    "centroid": dict,       # Embedding dict (average of failed queries)
    "queries": list[str],   # All queries that contributed to this cluster
    "failures": int,        # Number of failures in this cluster
    "skepticism": float,    # 0.08-0.32, penalty strength
    "last_analysis": dict   # DisagreementAnalysis from last failure
}
```

---

## ResearchData

Attached to response when `research_mode=True`.

```python
{
    "stage_timing_seconds": {
        "reframe": float,
        "generate": float,
        "estimate": float,
        "debate": float,
        "refine": float,
        "answer": float
    },
    "total_elapsed_seconds": float,
    "full_confidence_breakdown": ConfidenceResult,
    "full_disagreement_analysis": DisagreementAnalysis,
    "all_generated_answers": list[GeneratedAnswer],
    "merged_issues": list[Issue],
    "iteration_audit": list[RefinementIteration],
    "memory_context": {
        "hits": list[dict],
        "skepticism_boost": int,
        "failure_clusters_matched": int
    },
    "epistemic_classification": str,
    "failure_explanation": str,
    "evidence_traceability": EvidenceLayer,
    "reframed_question": str
}
```

---

## MemoryEntry (SQLite)

Row in the `memory_entries` table.

```python
{
    "id": str,                  # UUID
    "query": str,
    "reframed_question": str,
    "answer": str,
    "confidence": int,
    "status": str,              # SUCCESS | PARTIAL | FAILURE
    "query_type": str,
    "difficulty": str,
    "epistemic_status": str,
    "agreement_score": int,
    "confidence_stability": int,
    "failure_mode": bool,
    "debate_transcript": list,  # Deserialized from JSON
    "iterations": list,         # Deserialized from JSON
    "confidence_journey": dict, # Deserialized from JSON
    "created_at": str           # ISO datetime
}
```
