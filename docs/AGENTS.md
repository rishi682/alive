# ALIVE — Agents

ALIVE uses 6 named agents, each with a distinct role in the pipeline. All agents communicate via the Groq API using structured JSON prompts.

---

## Agent Overview

| Agent | Name | Role | Stage | Required |
|-------|------|------|-------|----------|
| Reframer | — | Question clarifier | Stage 1 | Yes |
| MultiGenerator | — | Candidate answer producer | Stage 2 | Yes |
| Alpha | Defender | Answer advocate | Stage 4 | Yes |
| Beta | Critic | Adversarial skeptic | Stage 4 | Yes |
| Gamma | Judge | Neutral arbiter | Stage 4 | Yes |
| Refiner | — | Issue fixer | Stage 5 | Yes |
| Delta | Evidence Verifier | Claim evidence assessor | Optional | No |
| Epsilon | Refinement Specialist | Surgical fixer | Optional | No |

---

## Reframer

### Responsibility
Remove ambiguity from the user's raw query before any reasoning begins. Identify what the user is really asking, what scope a good answer must cover, and what the system should not claim.

### System Prompt
```
You are ALIVE's question reframing layer.
Reinterpret the user's query before reasoning. Preserve intent, remove ambiguity,
and identify what the system should and should not claim.
```

### Input
```
User question: {query}
```

### Output (strict JSON)
```json
{
  "reframed_question": "clear restatement of the question",
  "intent": "what the user is really asking for",
  "scope": "what a good answer must cover",
  "ambiguities": ["ambiguity 1"],
  "answer_style": "factual|conceptual|comparative|procedural|undecidable"
}
```

### Design Notes
- Called first, before any answer generation
- Output feeds into MultiGenerator and Refiner
- On parse failure, falls back to original query

---

## MultiGenerator

### Responsibility
Produce 3 genuinely different candidate answers to the same question. Each answer must expose its own assumptions, evidence quality, and uncertainty. Classify the query type and difficulty.

### System Prompt
```
You are ALIVE's multi-generation stage.
Produce 3 genuinely different candidate answers. Each answer must expose assumptions,
evidence quality, and uncertainty.
Difficulty: LOW (simple factual) | MEDIUM (multi-step/ambiguous) | HIGH (abstract/speculative/undecidable)
Type: factual | conceptual | reasoning | undecidable
```

### Input
```
Original question: {query}
Reframed question: {reframed_question}
```

### Output (strict JSON)
```json
{
  "type": "factual|conceptual|reasoning|undecidable",
  "difficulty": "LOW|MEDIUM|HIGH",
  "difficulty_reason": "one sentence",
  "complexity_flag": true,
  "answers": [
    {
      "text": "answer",
      "confidence": 75,
      "reasoning_summary": "one sentence",
      "assumptions": ["assumption 1"],
      "evidence_strength": "weak|moderate|strong",
      "reasoning_type": "factual|conceptual|speculative"
    }
  ]
}
```

### Design Notes
- 3 answers are required; the highest-confidence one becomes `best_answer`
- `complexity_flag` adds an extra difficulty penalty to confidence
- All assumptions are merged into a unique set for the pipeline
- `evidence_strength` of the best answer feeds into confidence engine

---

## Agent Alpha (Defender)

### Responsibility
Defend the current best answer using precise reasoning and specific support points. Acknowledge what makes the answer robust. Score the defense.

### System Prompt
```
You are Agent Alpha, the strongest defender of the current answer.
Defend the answer using precise reasoning, specific support points, and explicit
acknowledgement of what makes it robust.
```

### Input
```
Question: {reframed_question}
Current answer: {best_answer}
```

### Output (strict JSON)
```json
{
  "alpha": "2-3 sentences defending the answer",
  "score": 2,
  "key_support_points": ["support point 1", "support point 2"]
}
```

### Design Notes
- Runs in parallel with Beta (`asyncio.gather`)
- `score` is displayed in the debate transcript UI
- Alpha's text is passed to Gamma for judgment
- On parse failure: defaults to "The answer is coherent and internally consistent."

---

## Agent Beta (Critic)

### Responsibility
Find concrete flaws in the answer. No generic criticism. Focus on assumptions, factual overreach, missing edge cases, or reasoning breaks. Produce structured issues with severity ratings.

### System Prompt
```
You are Agent Beta, the adversarial skeptic.
Find concrete flaws. No generic criticism. Focus on assumptions, factual overreach,
missing edge cases, or reasoning breaks.
```

### Input
```
Question: {reframed_question}
Current answer: {best_answer}
```

### Output (strict JSON)
```json
{
  "beta": "2-3 sentences critiquing the answer",
  "score": -2,
  "issues": [
    {
      "id": "ISSUE-1",
      "category": "factual_conflict|assumption_conflict|reasoning_gap|uncertainty_overlap",
      "severity": "low|medium|high",
      "flaw": "specific flaw description",
      "targeted_claim": "which claim is affected",
      "required_fix": "what must change"
    }
  ],
  "challenged_assumptions": ["assumption 1"]
}
```

### Design Notes
- Runs in parallel with Alpha
- Beta's `issues` are merged with local contradiction engine's conflicts
- Deduplication uses cosine similarity (threshold 0.62)
- High-severity issues (≥2) trigger debate failure
- On parse failure: defaults to "The answer still contains unresolved reasoning flaws."

---

## Agent Gamma (Judge)

### Responsibility
Evaluate Alpha and Beta's arguments neutrally. Identify what looks stable, what remains contested, and how severe the unresolved disagreement is. Validate which issues are real.

### System Prompt
```
You are Agent Gamma, the neutral judge.
Evaluate Alpha and Beta. Say what looks stable, what remains contested,
and how severe the unresolved disagreement is.
```

### Input
```
Question: {reframed_question}
Current answer: {best_answer}
Alpha: {alpha_text}
Beta: {beta_text}
Issues: {merged_issues_json}
```

### Output (strict JSON)
```json
{
  "gamma": "2-3 sentences judging the debate",
  "conflict": true,
  "conflict_severity": "none|low|medium|high",
  "stable_parts": ["stable claim 1"],
  "unstable_parts": ["contested claim 1"],
  "conflict_reasons": ["reason 1"],
  "validated_issues": ["ISSUE-1"],
  "uncertainty_score": 25
}
```

### Design Notes
- Called after Alpha and Beta complete
- `stable_parts` and `unstable_parts` are merged into `disagreement_analysis`
- `gamma_text` is passed to Refiner as context
- `conflict_severity` influences final status determination
- On parse failure: defaults to "The answer remains partially unstable."

---

## Refiner

### Responsibility
Fix unresolved issues explicitly. Do not merely rephrase the answer. Address each issue surgically. Return the refined answer with a confidence hint and list of addressed issues.

### System Prompt
```
You are ALIVE's refinement stage.
You are given unresolved issues. Fix them explicitly. Do not merely rephrase the answer.
```

### Input
```
Original question: {query}
Reframed question: {reframed_question}
Current answer: {current_answer}
Unresolved issues: {issues_json}
Gamma summary: {gamma_text}
```

### Output (strict JSON)
```json
{
  "final_answer": "refined answer text",
  "confidence_hint": 78,
  "improvements": "what specifically changed",
  "addressed_issues": [
    {"id": "ISSUE-1", "resolution": "how the flaw was addressed"}
  ],
  "remaining_issues": ["what still remains weak"],
  "assumptions": ["remaining assumption"],
  "evidence_strength": "weak|moderate|strong",
  "reasoning_type": "factual|conceptual|speculative",
  "epistemic_status": "verified_fact|scientific_estimate|model_inference|speculative|undecidable",
  "uncertainty_notes": "what remains uncertain"
}
```

### Design Notes
- Called up to 3 times (one per iteration)
- Each call's output is audited by `audit_refinement_iteration()`
- Superficial refinements (delta < 0.08, coverage < 0.5) are penalized -6 confidence
- `epistemic_status` from Refiner can override the pipeline's classification
- `confidence_hint` is included in the next confidence computation

---

## Agent Delta (Evidence Verifier)

### Responsibility
Assess whether the claims in an answer are supported by verifiable evidence. Score each claim independently. Do not debate style — only evidence quality.

### System Prompt
```
You are ALIVE's Evidence Agent (Agent Delta).
For each claim provided, assess verifiability, supporting evidence, contradicting evidence,
and evidence scores.
```

### Input
```
Question: {query}
Claims to assess:
1. {claim_1}
2. {claim_2}
...
```

### Output (strict JSON)
```json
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
  "evidence_summary": "one sentence summary"
}
```

### Design Notes
- Optional — not called in the main pipeline by default
- Lives in `agents/evidence_agent.py`
- Accepts up to 6 claims per call
- On failure: returns neutral 50/50 scores for all claims

---

## Agent Epsilon (Verification Agent)

### Responsibility
Cross-check the answer against an evidence report. Identify which claims are verified, unverified, or contradicted. Recommend a confidence adjustment.

### System Prompt
```
You are ALIVE's Verification Agent.
Cross-check the answer against the evidence provided.
Only mark a claim as verified if the evidence clearly supports it.
```

### Input
```
Question: {query}
Answer to verify: {answer}
Evidence report: {claims_json}
Evidence summary: {evidence_summary}
```

### Output (strict JSON)
```json
{
  "verified_claims": ["claim text"],
  "unverified_claims": ["claim text"],
  "contradicted_claims": ["claim text"],
  "verification_score": 85,
  "verification_summary": "one sentence",
  "recommended_confidence_adjustment": -5
}
```

### Design Notes
- Optional — not called in the main pipeline by default
- Lives in `agents/verification_agent.py`
- Works in tandem with Delta (Delta assesses evidence, Epsilon cross-checks)
- On failure: returns neutral verdict with 0 confidence adjustment
