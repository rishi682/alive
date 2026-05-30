from __future__ import annotations
"""
verification_agent.py — Upgrade 3: Evidence Retrieval Layer
Agent Epsilon (verification role): cross-checks answer against evidence report.
"""
import json
from engine import _groq_call

VERIFICATION_AGENT_PROMPT = """You are ALIVE's Verification Agent.
Cross-check the answer against the evidence provided.
Identify which claims are verified, which are unverified, and which are contradicted.
Be precise. Only mark a claim as verified if the evidence clearly supports it.

OUTPUT STRICT JSON:
{
  "verified_claims": ["claim text"],
  "unverified_claims": ["claim text"],
  "contradicted_claims": ["claim text"],
  "verification_score": 85,
  "verification_summary": "one sentence",
  "recommended_confidence_adjustment": -5
}"""


async def run_verification_agent(answer: str, evidence_report: dict, query: str) -> dict:
    """
    Cross-check the answer against the evidence report.
    Returns verification verdict with confidence adjustment recommendation.
    """
    evidence_summary = evidence_report.get("evidence_summary", "No evidence available.")
    claims_data = json.dumps(evidence_report.get("claims", []), indent=2)

    user_msg = (
        f"Question: {query}\n\n"
        f"Answer to verify:\n{answer}\n\n"
        f"Evidence report:\n{claims_data}\n\n"
        f"Evidence summary: {evidence_summary}"
    )

    try:
        result = await _groq_call(VERIFICATION_AGENT_PROMPT, user_msg)
        return result
    except Exception as e:
        return {
            "verified_claims": [],
            "unverified_claims": [],
            "contradicted_claims": [],
            "verification_score": 50,
            "verification_summary": f"Verification unavailable: {e}",
            "recommended_confidence_adjustment": 0,
        }
