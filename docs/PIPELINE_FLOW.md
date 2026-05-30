# ALIVE — Pipeline Flow

## Complete Request Pipeline

```
User submits query
    ↓
[Stage 1: QUERY]
  - get_memory_context(query)         → skepticism boost, memory hits
  - call_reframer(query)              → reframed_question, intent, scope
    ↓
[Stage 2: GENERATE]
  - call_multi_gen(query, reframed)   → 3 candidate answers, difficulty, type
  - analyze_disagreement(answers)     → agreement_score, conflicts, stable/uncertain
    ↓
[Stage 3: ESTIMATE]
  - compute_confidence_engine(...)    → pre_debate confidence
  - Decision: Direct path?
    ├─ YES (agreement≥84, stability≥82, LOW, factual, no high-severity) → SUCCESS
    └─ NO → continue to debate
    ↓
[Stage 4: DEBATE]
  - call_alpha(query, answer)  [parallel]
  - call_beta(query, answer)   [parallel]
  - merge_debate_with_analysis()      → merged_issues (deduplicated)
  - call_gamma(query, answer, alpha, beta, merged_issues)
  - compute_confidence_engine(...)    → after_debate confidence
  - Decision: Debate failure?
    ├─ YES (agreement<35 OR stability<35 OR ≥2 high-severity OR conf<28)
    │   → record_failure_pattern() → FAILURE or PARTIAL
    └─ NO → continue to refine
    ↓
[Stage 5: REFINE] (up to 3 iterations)
  - call_refiner(query, reframed, answer, issues, gamma_text)
  - audit_refinement_iteration(old, new, issues, addressed)
  - Decision: Superficial? (delta<0.08 AND coverage<0.5)
    ├─ YES → penalize confidence -6, stop
    └─ NO → recompute confidence, continue
  - Decision: All issues resolved?
    ├─ YES → stop
    └─ NO → next iteration
    ↓
[Stage 6: ANSWER]
  - classify_epistemic_status()
  - build_partial_failure()
  - build_self_aware_summary()
  - build_confidence_journey()
  - Determine final status: SUCCESS / PARTIAL / FAILURE
  - If research_mode=True: attach research_data
    ↓
Return result to frontend
```

---

## Stage 1: Query Reframing

### Purpose
Remove ambiguity from the user's question before reasoning begins. Identify intent and scope.

### Input
- `user_query: str` — raw user input

### Process
1. `get_memory_context(query)` — retrieve memory hits and compute skepticism boost
2. `call_reframer(query)` — Groq API call with `REFRAME_PROMPT`
3. Parse JSON response, extract fields

### Output
```python
{
  "reframed_question": "Clear restatement of the question",
  "intent": "What the user is really asking for",
  "scope": "What a good answer must cover",
  "ambiguities": ["ambiguity 1", "ambiguity 2"],
  "answer_style": "factual|conceptual|comparative|procedural|undecidable"
}
```

### Decision Points
- None — always proceeds to Stage 2
- On API error: returns `FAILURE` result immediately with setup instructions

---

## Stage 2: Multi-Generation & Disagreement Analysis

### Purpose
Generate 3 independent candidate answers and analyze their disagreement using local NLP.

### Input
- `query: str` — original query
- `reframed_question: str` — from Stage 1

### Process
1. `call_multi_gen(query, reframed)` — Groq API call with `MULTI_GEN_PROMPT`
2. Parse JSON: type, difficulty, complexity_flag, answers[]
3. Sort answers by confidence (descending), pick best
4. Compute average base_confidence
5. Collect all unique assumptions across answers
6. `analyze_disagreement(answers)`:
   - Split each answer into claims (up to 6 per answer)
   - Compare claims pairwise using cosine similarity
   - Detect: negation conflicts, numeric conflicts, reasoning gaps, uncertainty overlaps
   - Compute agreement_score, confidence_stability
   - Classify claims as stable or uncertain

### Output
```python
# From multi_gen
{
  "type": "factual|conceptual|reasoning|undecidable",
  "difficulty": "LOW|MEDIUM|HIGH",
  "difficulty_reason": "one sentence",
  "complexity_flag": bool,
  "answers": [
    {
      "text": "answer text",
      "confidence": 0-100,
      "reasoning_summary": "one sentence",
      "assumptions": ["assumption 1"],
      "evidence_strength": "weak|moderate|strong",
      "reasoning_type": "factual|conceptual|speculative"
    }
  ]
}

# From analyze_disagreement
{
  "agreementScore": 0-100,
  "avgSeverity": 0.0-1.0,
  "confidenceStability": 0-100,
  "pairwise": [
    {
      "agents": ["G1", "G2"],
      "semantic_similarity": 0.0-1.0,
      "reasoning_similarity": 0.0-1.0,
      "assumption_overlap": 0.0-1.0,
      "disagreement_severity": 0.0-1.0
    }
  ],
  "conflicts": [
    {
      "conflict_type": "factual_conflict|reasoning_gap|assumption_conflict|uncertainty_overlap",
      "severity": "low|medium|high",
      "explanation": "...",
      "agents": ["G1", "G2"]
    }
  ],
  "stable_components": ["claim 1", "claim 2"],
  "uncertain_components": ["claim 3"],
  "unknown_components": ["what remains unknown"],
  "primary_conflict": { ... }
}
```

### Decision Points
- None — always proceeds to Stage 3

---

## Stage 3: Confidence Estimation

### Purpose
Compute pre-debate confidence and decide if a direct path is possible.

### Input
- All data from Stages 1–2
- `memory_context["skepticismBoost"]`

### Process
1. `compute_confidence_engine(...)` with `refinement_resolution=0.25`
2. Store as `pre_debate_confidence`
3. Build `latest_confidence_explainer` dict

### Decision Points
```python
can_direct = (
    disagreement_analysis["agreementScore"] >= 84
    and confidence_stability >= 82
    and difficulty == "LOW"
    and query_type == "factual"
    and not any(c.get("severity") == "high" for c in conflicts)
)
```

If `can_direct`:
- Classify epistemic status
- Build partial failure map
- Build self-aware summary
- Build confidence journey
- Return `SUCCESS` immediately (skips debate + refine)

---

## Stage 4: Adversarial Debate

### Purpose
Run a 3-agent debate to expose flaws and contradictions in the best answer.

### Input
- `best_answer` — highest-confidence answer from Stage 2
- All previous analysis

### Process
1. **Alpha & Beta in parallel** (`asyncio.gather`):
   - `call_alpha(reframed_question, best_answer)` → defense
   - `call_beta(reframed_question, best_answer)` → critique with structured issues
2. Build transcript entries for Alpha and Beta
3. `merge_debate_with_analysis(disagreement_analysis, beta_issues)`:
   - Combines Beta's issues with local contradiction engine's conflicts
   - Deduplicates by cosine similarity (threshold 0.62)
   - Keeps highest severity for each unique issue
4. `call_gamma(reframed_question, best_answer, alpha_text, beta_text, merged_issues)` → verdict
5. Merge Gamma's stable/unstable parts into disagreement_analysis
6. `compute_confidence_engine(...)` → `after_debate_confidence`

### Output
```python
transcript = [
  {"agent": "A", "name": "Agent Alpha", "role": "Defender", "content": "...", "score": "+2"},
  {"agent": "B", "name": "Agent Beta",  "role": "Critic",   "content": "...", "score": "-2"},
  {"agent": "C", "name": "Agent Gamma", "role": "Judge",    "content": "..."}
]

merged_issues = [
  {
    "id": "ISSUE-1",
    "category": "factual_conflict|reasoning_gap|assumption_conflict|uncertainty_overlap",
    "severity": "low|medium|high",
    "flaw": "specific flaw",
    "targeted_claim": "which claim is affected",
    "required_fix": "what must change",
    "sources": ["beta", "contradiction_engine"]
  }
]
```

### Decision Points
```python
debate_failure = (
    disagreement_analysis["agreementScore"] < 35
    or confidence_stability < 35
    or severe_count >= 2          # high-severity issues
    or after_debate["confidence"] < 28
)
```

If `debate_failure`:
- `record_failure_pattern(reframed_question, disagreement_analysis)`
- Return `PARTIAL` (if stable_components exist) or `FAILURE`

---

## Stage 5: Iterative Refinement

### Purpose
Fix identified issues through targeted refinement (up to 3 iterations).

### Input
- `current_answer` — best answer
- `unresolved` — merged issues from debate
- `gamma_text` — Gamma's summary

### Process (per iteration)
1. `call_refiner(query, reframed, current_answer, unresolved, gamma_text)`
2. `audit_refinement_iteration(old_answer, new_answer, unresolved, addressed_issues)`:
   - Computes `semantic_delta` (cosine similarity change)
   - Computes `issue_coverage` (fraction of issues addressed)
   - Sets `superficial = delta < 0.08 AND coverage < 0.5`
3. If material fix: `compute_confidence_engine(...)` with new data
4. If superficial: `next_confidence = current_confidence - 6`
5. Update `current_answer`, `current_confidence`, `unresolved`
6. Append to `iteration_history`

### Stopping Criteria
| Condition | Action |
|-----------|--------|
| `unresolved` is empty | Stop — all issues resolved |
| `audit["superficial"]` is True | Stop — refinement was rephrasing |
| Iteration 3 reached | Stop — max iterations |
| `call_refiner` throws | Stop — refinement failed |

### Output per iteration
```python
{
  "iteration": 1,
  "targeted_issues": ["ISSUE-1", "ISSUE-2"],
  "improvements": "what specifically changed",
  "issue_coverage": 0.0-1.0,
  "semantic_delta": 0.0-1.0,
  "superficial": bool,
  "confidence": 0-100
}
```

---

## Stage 6: Final Answer

### Purpose
Classify the result, build all metadata, determine final status.

### Process
1. `classify_epistemic_status(query_type, evidence_strength, confidence, agreement, disagreement_analysis, forced_status)`
2. `build_partial_failure(disagreement_analysis, unresolved)` — stable vs uncertain components
3. `build_self_aware_summary(partial, epistemic)` — human-readable summary
4. `build_confidence_journey(initial, pre_debate, after_debate, final)` — confidence trajectory

### Final Status Logic
```python
final_status = (
    "PARTIAL" if final_partial["stable_components"] else "FAILURE"
    if (
        high_remaining >= 2
        or (structural_instability and unresolved and current_confidence < 45)
    )
    else "SUCCESS"
)
```

Where `structural_instability = agreement < 45 OR stability < 40 OR avgSeverity > 0.65`

### Research Mode
If `research_mode=True`, attaches `research_data`:
```python
{
  "stage_timing_seconds": {"reframe": 0.8, "generate": 2.1, ...},
  "total_elapsed_seconds": 8.4,
  "full_confidence_breakdown": {...},
  "full_disagreement_analysis": {...},
  "all_generated_answers": [...],
  "merged_issues": [...],
  "iteration_audit": [...],
  "memory_context": {...},
  "epistemic_classification": "...",
  "failure_explanation": "...",
  "evidence_traceability": {...},
  "reframed_question": "..."
}
```
