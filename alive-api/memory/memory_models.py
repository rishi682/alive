from __future__ import annotations
from pydantic import BaseModel, Field
from typing import Any, Optional
from datetime import datetime


class MemoryEntry(BaseModel):
    id: str
    query: str
    reframed_question: str = ""
    answer: str = ""
    confidence: int = 0
    status: str = "UNKNOWN"
    query_type: str = "factual"
    difficulty: str = "MEDIUM"
    epistemic_status: str = "model_inference"
    agreement_score: int = 0
    confidence_stability: int = 0
    failure_mode: bool = False
    debate_transcript: list[dict[str, Any]] = Field(default_factory=list)
    iterations: list[dict[str, Any]] = Field(default_factory=list)
    confidence_journey: dict[str, Any] = Field(default_factory=dict)
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class FailureCluster(BaseModel):
    id: int
    topic: str
    queries: list[str] = Field(default_factory=list)
    failures: int = 0
    skepticism: float = 0.16
    last_analysis: dict[str, Any] = Field(default_factory=dict)
    centroid_json: list[float] | dict[str, float] = Field(default_factory=dict)
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class MemorySearchResult(BaseModel):
    entry: MemoryEntry
    similarity: float
