# Evaluation Methodology

## Goals

Measure whether ALIVE improves answer reliability compared with single-pass generation.

## Metrics

- Accuracy on answerable factual prompts.
- Hallucination rate on unanswerable or adversarial prompts.
- Refusal precision: how often refusal is appropriate.
- Refusal recall: how often the system refuses unsafe answers.
- Calibration error between confidence and correctness.
- Contradiction detection precision and recall.
- Stable-component quality for partial answers.
- User-auditability score from qualitative review.

## Baselines

- Single Groq model response with no verification.
- Multi-generation majority answer without debate.
- Debate without refinement.
- Refinement without safe failure.
- ALIVE full pipeline.

## Protocol

1. Build a balanced prompt set across factual, scientific, ambiguous, speculative, and adversarial categories.
2. Run each baseline with identical model settings where possible.
3. Score correctness and hallucination with human review plus automated checks where applicable.
4. Compare confidence calibration against empirical correctness.
5. Analyze failure cases by topic and difficulty.
