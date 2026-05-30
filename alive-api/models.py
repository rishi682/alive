from pydantic import BaseModel
from typing import Any, Optional


class QueryRequest(BaseModel):
    query: str
    research_mode: bool = False  # Upgrade 10: Research Mode


class QueryResponse(BaseModel):
    status: str
    answer: str
    confidence: int
    path: str
    query_type: str
    difficulty: str
    epistemic_status: str
    reframed_question: str
    self_reflection: str
    stopping_reason: Optional[str] = None
    failure_mode: bool = False
    failure_reason: Optional[str] = None
    memory_influenced: bool = False
    memory_source: Optional[str] = None
    agreement_score: int = 0
    confidence_stability: int = 0
    complexity_flag: bool = False
    confidence_journey: dict[str, Any] = {}
    disagreement_heatmap: dict[str, Any] = {}
    evidence_layer: dict[str, Any] = {}
    confidence_explainer: dict[str, Any] = {}
    debate_transcript: list[dict[str, Any]] = []
    iterations: list[dict[str, Any]] = []
    partial_failure: dict[str, Any] = {}
    initial_answer: Optional[str] = None
