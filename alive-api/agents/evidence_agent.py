from __future__ import annotations
"""
evidence_agent.py — Upgrade 3: Evidence Retrieval Layer
Agent Delta: assesses evidence quality for each claim in an answer.
"""
import json
from engine import _groq_call

EVIDENCE_AGENT_PROMPT = """You are ALIVE's Evidence Agent (Agent Delta).
For each claim provided, assess:
1. Whether the claim is verifiable
2. What evidence supports it
3. What evidence contradicts it
4. An evidence support score (0-100)
5. An evidence contradiction score (0-100)

Be specific. Do not invent sources. Acknowledge when evidence is uncertain.

OUTPUT STRICT JSON:
{
  "claims": [
    {
      "claim": "the original claim text",
      "verifiable": true,
      "support_evidence": ["evidence point 1"],
      "contradiction_evidence": ["contradiction 1"],
      "support_score": 85,
      "contradiction_score": 15,
      "confidence_impact": "positive|negative|neutral"
    }
  ],
  "overall_evidence_score": 80,
  "evidence_summary": "one sentence summary of overall evidence quality"
}"""


async def run_evidence_agent(claims: list[str], query: str) -> dict:
    """
    Assess evidence quality for a list of claims extracted from an answer.
    Returns structured evidence report.
    """
    if not claims:
        return {
            "claims": [],
            "overall_evidence_score": 50,
            "evidence_summary": "No claims provided for evidence assessment.",
        }

    claims_text = "\n".join(f"{i+1}. {c}" for i, c in enumerate(claims[:6]))
    user_msg = f"Question: {query}\n\nClaims to assess:\n{claims_text}"

    try:
        result = await _groq_call(EVIDENCE_AGENT_PROMPT, user_msg)
        return result
    except Exception as e:
        return {
            "claims": [
                {
                    "claim": c,
                    "verifiable": False,
                    "support_evidence": [],
                    "contradiction_evidence": [],
                    "support_score": 50,
                    "contradiction_score": 50,
                    "confidence_impact": "neutral",
                }
                for c in claims
            ],
            "overall_evidence_score": 50,
            "evidence_summary": f"Evidence assessment unavailable: {e}",
        }
