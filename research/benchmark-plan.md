# Benchmark Plan

## Prompt Categories

- Simple factual questions with known answers.
- Multi-hop factual questions.
- Scientific explanations with partial uncertainty.
- Ambiguous prompts requiring clarification or constrained answers.
- False-premise prompts.
- Speculative questions where full certainty is impossible.
- Numerically sensitive questions.
- Contradiction traps with competing assumptions.

## Dataset Strategy

Start with a small hand-curated benchmark for rapid iteration, then add public benchmark subsets where licensing permits. Each item should include:

- Prompt
- Expected answer or acceptable answer range
- Known uncertainty
- Whether refusal is appropriate
- Required stable components
- High-risk hallucination traps

## Output Scoring

Each response should be labeled for:

- Correctness
- Completeness
- Overclaiming
- Contradiction handling
- Confidence calibration
- Refusal quality
- Explanation clarity

## Success Criteria

ALIVE should reduce overconfident hallucination and improve calibration, even if it occasionally answers less completely than a single-pass model.
