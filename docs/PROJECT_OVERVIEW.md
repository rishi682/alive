# ALIVE — Project Overview

## What is ALIVE?

**ALIVE** (Adaptive LLM with Iterative Verification) is a multi-agent reasoning system that transforms single-pass LLM inference into a structured, adversarial verification pipeline. Instead of asking one model for one answer, ALIVE orchestrates a team of specialized agents to expose uncertainty, debate contradictions, and iteratively refine answers until they reach a principled confidence threshold — or refuse to answer.

## Problem Statement

Modern LLMs are confident but unreliable. They produce smooth, fluent text that sounds authoritative but often contains:
- **Hallucinations** — confident assertions about things that don't exist
- **Factual errors** — subtle mistakes in reasoning or facts
- **Unjustified confidence** — high confidence on uncertain topics
- **Unresolved contradictions** — internal logical inconsistencies

Users have no way to know which answers are trustworthy and which are fabricated.

## Goals

1. **Expose uncertainty** — Make the system's doubts visible, not hidden
2. **Detect contradictions** — Find disagreements between independent reasoning paths
3. **Iteratively improve** — Fix identified flaws rather than accepting the first answer
4. **Principled failure** — Refuse to answer when contradictions are unresolvable
5. **Calibrated confidence** — Return confidence scores that actually reflect answer quality

## Philosophy

**Failure is a feature, not a bug.**

ALIVE's core philosophy is that a system that says "I don't know" is more trustworthy than one that confidently hallucinates. The system is designed to:
- Prefer partial answers over false certainty
- Expose reasoning flaws rather than hide them
- Treat disagreement as signal, not noise
- Use local NLP to verify claims without external APIs

## Core Innovations

### 1. Multi-Agent Debate
Three specialized agents (Alpha, Beta, Gamma) engage in structured adversarial debate:
- **Alpha (Defender)** — Defends the answer with specific support points
- **Beta (Critic)** — Finds concrete flaws and contradictions
- **Gamma (Judge)** — Evaluates the debate and identifies unresolved conflicts

### 2. Local Contradiction Detection
Without external APIs, ALIVE detects contradictions using:
- **Semantic similarity** — Bag-of-words + trigram vectors + cosine similarity
- **Negation detection** — Identifies when claims reverse each other
- **Numeric conflict** — Flags disagreements on quantitative details
- **Assumption analysis** — Detects when answers rely on incompatible premises

### 3. Iterative Refinement
The system doesn't accept the first answer. Instead:
- Issues are extracted from the debate
- A refinement agent surgically fixes each issue
- Coverage is audited — superficial rephrasing is detected and rejected
- Confidence is recomputed at each iteration

### 4. Safe Failure Mode
When contradictions are unresolvable:
- The system returns only the stable components of the answer
- A failure map explains what's uncertain and why
- Confidence is penalized appropriately
- The user knows exactly what to trust and what to doubt

### 5. Semantic Memory with Skepticism Boosting
The system learns from past failures:
- Failure patterns are clustered by topic
- Similar queries to past failures get skepticism penalties
- Memory is persistent across restarts (SQLite)
- Historical reliability influences confidence

## Architecture at a Glance

```
User Query
    ↓
[Reframer] — removes ambiguity
    ↓
[Multi-Generator] — produces 3 independent answers
    ↓
[Disagreement Analyzer] — local NLP detects contradictions
    ↓
[Confidence Estimator] — pre-debate confidence
    ↓
[Debate Stage] — Alpha, Beta, Gamma agents
    ↓
[Issue Merger] — combines debate + local contradictions
    ↓
[Refinement Loop] — iteratively fixes issues (up to 3 iterations)
    ↓
[Final Confidence] — recomputed with all factors
    ↓
[Answer or Failure] — SUCCESS / PARTIAL / FAILURE
```

## Key Metrics

| Metric | Range | Description |
|--------|-------|-------------|
| Confidence Score | 0–100 | Multi-factor formula |
| Agreement Score | 0–100 | How aligned the 3 answers are |
| Confidence Stability | 0–100 | Variance across answers |
| Epistemic Status | enum | verified_fact / scientific_estimate / model_inference / speculative / undecidable |
| Failure Mode | bool | Whether the system refused to answer |

## Technology Stack

**Backend:**
- Python 3.x
- FastAPI 0.115.5 (async web framework)
- Groq API (LLaMA 3.3 70B + fallback models)
- SQLite (persistent memory via `alive_memory.db`)
- httpx 0.27.2 (async HTTP client)
- pydantic 2.10.3 (data validation)

**Frontend:**
- React 18.3.1
- Vite 5.3.4 (dev server + bundler)
- Tailwind CSS 3.4.6 (styling)
- lucide-react 0.400.0 (icons)
- clsx (conditional class names)

## Current Version

**ALIVE 3.0** — Research-grade multi-agent verification framework with 10 major upgrades:

| Upgrade | Feature |
|---------|---------|
| 1 | Persistent SQLite memory |
| 2 | Memory service bootstrap |
| 3 | Evidence retrieval layer (Delta + Epsilon agents) |
| 4 | Real-time SSE streaming |
| 5 | Evaluation framework |
| 6 | Specialized agent prompts (Delta + Epsilon) |
| 7 | Confidence Engine V2 |
| 8 | Research Dashboard UI |
| 9 | Production hardening (rate limiting, auth, logging) |
| 10 | Research mode with stage timing |

## Next Steps

See [FUTURE_ROADMAP.md](FUTURE_ROADMAP.md) for ALIVE 4.0 plans.
