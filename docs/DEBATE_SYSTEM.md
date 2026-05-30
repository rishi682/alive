# ALIVE — Debate System

## Overview

The debate system is Stage 4 of the ALIVE pipeline. It runs three specialized agents in a structured adversarial format to expose flaws in the best candidate answer. The debate produces a transcript, a merged issue list, and an updated confidence score.

---

## Debate Flow

```
best_answer (from Stage 2)
    ↓
┌───────────────────────────────────────┐
│  asyncio.gather (parallel)            │
│  ┌─────────────┐  ┌─────────────────┐ │
│  │ Agent Alpha │  │  Agent Beta     │ │
│  │ (Defender)  │  │  (Critic)       │ │
│  └──────┬──────┘  └────────┬────────┘ │
└─────────┼──────────────────┼──────────┘
          │                  │
          ▼                  ▼
     alpha_text          beta_issues
          │                  │
          └────────┬─────────┘
                   ▼
        merge_debate_with_analysis()
        (Beta issues + local contradictions)
                   ↓
             merged_issues
                   ↓
           Agent Gamma (Judge)
           (alpha + beta + merged_issues)
                   ↓
           gamma_text + verdict
                   ↓
        compute_confidence_engine()
                   ↓
        after_debate_confidence
                   ↓
        Decision: debate_failure?
```

---

## Agent Alpha (Defender)

### Role
Defend the current answer. Find the strongest possible case for why it is correct.

### Prompt
```
You are Agent Alpha, the strongest defender of the current answer.
Defend the answer using precise reasoning, specific support points, and explicit
acknowledgement of what makes it robust.
OUTPUT STRICT JSON:
{"alpha": "2-3 sentences", "score": 1, "key_support_points": ["p1"]}
```

### Behavior
- Runs in parallel with Beta
- Produces 2-3 sentences of defense
- Lists specific support points
- Score is displayed in UI (typically +2)
- On failure: defaults to "The answer is coherent and internally consistent."

---

## Agent Beta (Critic)

### Role
Find concrete flaws. No generic criticism. Produce structured issues with severity ratings.

### Prompt
```
You are Agent Beta, the adversarial skeptic.
Find concrete flaws. No generic criticism. Focus on assumptions, factual overreach,
missing edge cases, or reasoning breaks.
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
}
```

### Behavior
- Runs in parallel with Alpha
- Produces structured issues with IDs (ISSUE-1, ISSUE-2, ...)
- Each issue has a category, severity, targeted claim, and required fix
- Score is displayed in UI (typically -2)
- On failure: defaults to "The answer still contains unresolved reasoning flaws."

---

## Agent Gamma (Judge)

### Role
Evaluate Alpha and Beta neutrally. Identify what's stable, what's contested, and how severe the unresolved disagreement is.

### Prompt
```
You are Agent Gamma, the neutral judge.
Evaluate Alpha and Beta. Say what looks stable, what remains contested,
and how severe the unresolved disagreement is.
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
}
```

### Behavior
- Called after Alpha and Beta complete
- Receives: query, answer, alpha_text, beta_text, merged_issues (JSON)
- `stable_parts` merged into `disagreement_analysis.stable_components`
- `unstable_parts` merged into `disagreement_analysis.uncertain_components`
- `conflict_severity` stored as `disagreement_analysis.gamma_conflict`
- On failure: defaults to "The answer remains partially unstable."

---

## Issue Merging Strategy

Beta's issues and the local contradiction engine's conflicts are merged into a single deduplicated list.

### Algorithm
```python
def merge_debate_with_analysis(disagreement_analysis, beta_issues):
    # 1. Start with local contradiction engine's conflicts
    merged = [
        {
            "id": f"LOCAL-{i+1}",
            "category": conflict["conflict_type"],
            "severity": conflict["severity"],
            "flaw": conflict["explanation"],
            "targeted_claim": conflict.get("claims", [""])[0],
            "required_fix": "Resolve the identified contradiction.",
            "sources": ["contradiction_engine"],
        }
        for i, conflict in enumerate(disagreement_analysis.get("conflicts", []))
    ]
    
    # 2. Add Beta's issues if not duplicates
    for beta_issue in beta_issues:
        beta_emb = embed(beta_issue["flaw"])
        is_duplicate = any(
            cosine_similarity(beta_emb, embed(existing["flaw"])) >= 0.62
            for existing in merged
        )
        if not is_duplicate:
            merged.append({**beta_issue, "sources": ["beta"]})
        else:
            # Keep highest severity version
            for existing in merged:
                if cosine_similarity(embed(beta_issue["flaw"]), embed(existing["flaw"])) >= 0.62:
                    if severity_score(beta_issue["severity"]) > severity_score(existing["severity"]):
                        existing["severity"] = beta_issue["severity"]
                    existing["sources"] = list(set(existing["sources"] + ["beta"]))
    
    return merged
```

**Deduplication threshold:** 0.62 cosine similarity

**Conflict resolution:** When two issues are duplicates, the higher severity is kept.

---

## Debate Failure Conditions

```python
severe_count = sum(1 for i in merged_issues if i.get("severity") == "high")

debate_failure = (
    disagreement_analysis["agreementScore"] < 35    # answers too different
    or confidence_stability < 35                     # confidence too unstable
    or severe_count >= 2                             # too many high-severity issues
    or after_debate["confidence"] < 28               # confidence too low
)
```

### On Debate Failure
1. `record_failure_pattern(reframed_question, disagreement_analysis)` — saves to memory
2. Classify epistemic status
3. Build partial failure map
4. Return `PARTIAL` (if stable_components exist) or `FAILURE`

---

## Transcript Format

The debate transcript is an array of message objects:

```python
[
  {
    "agent": "A",
    "name": "Agent Alpha",
    "role": "Defender",
    "content": "The answer correctly identifies...",
    "isConflict": False,
    "time": "14:32:01",
    "score": "+2"
  },
  {
    "agent": "B",
    "name": "Agent Beta",
    "role": "Critic",
    "content": "The answer fails to account for...",
    "isConflict": True,
    "time": "14:32:01",
    "score": "-2"
  },
  {
    "agent": "C",
    "name": "Agent Gamma",
    "role": "Judge",
    "content": "Alpha's defense is partially valid...",
    "isConflict": False,
    "time": "14:32:02"
  }
]
```

---

## After-Debate Confidence

After the debate, confidence is recomputed with updated data:

```python
after_debate = compute_confidence_engine(
    base_confidence=pre_debate["confidence"],  # use pre-debate as new base
    answer_confidences=[...],
    agreement_score=disagreement_analysis["agreementScore"],
    confidence_stability=confidence_stability,
    disagreement_analysis=disagreement_analysis,  # now includes gamma's stable/unstable
    evidence_strength=evidence_strength,
    difficulty=difficulty,
    complexity_flag=is_complex,
    skepticism_boost=memory_context["skepticismBoost"],
    assumption_count=len(assumptions),
    unresolved_issues=merged_issues,  # now includes Beta's issues
    refinement_resolution=0.2,
)
```

Key differences from pre-debate:
- `disagreement_analysis` now includes Gamma's stable/unstable classification
- `unresolved_issues` now includes Beta's structured issues
- `refinement_resolution` is 0.2 (lower than pre-debate's 0.25)

---

## UI Representation

The debate transcript is displayed in `DebatePanel.jsx`:
- Alpha messages: green/emerald styling
- Beta messages: red/rose styling (isConflict=True)
- Gamma messages: neutral/violet styling
- Live mode: messages appear one by one during processing
- Final mode: full transcript shown in result

Conflict count and conflict reasons are displayed above the transcript.
