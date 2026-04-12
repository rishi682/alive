# ALIVE — Adaptive LLM with Iterative Verification

> A confidence-aware AI system that runs a multi-agent verification pipeline when uncertain.

## Stack

- **React 18** + **Vite 5**
- **Tailwind CSS 3** — dark glassmorphism design
- **Lucide React** — icons
- **clsx** — conditional classnames

## Architecture

```
User Query
    ↓
LLaMA Generator  →  Initial Response
    ↓
Confidence Estimator  (0–100 score)
    ↓
Decision Gate
  ├── score ≥ 75  →  Direct Answer ✓
  └── score < 75  →  Verification Pipeline
                          ↓
                   Adaptive Verifier Selection
                   (60–74: retrieval / 40–59: rule+retrieval / <40: full debate)
                          ↓
                   Multi-Agent Debate
                   Agent A (Proponent) · Agent B (Critic) · Agent C (Arbitrator)
                          ↓
                   Memory Check  (past verified answers)
                          ↓
                   Refinement Loop  (max 3 iterations)
                          ↓
                   Early Stopping
                          ↓
                   Final Verified Answer
```

## Components

| Component | Purpose |
|---|---|
| `App.jsx` | Root layout — sidebar + main panel |
| `QueryInput` | Textarea with suggestions, send/stop |
| `PipelineViz` | Animated node graph of the full pipeline |
| `StageProgress` | Compact linear stage tracker |
| `ProcessingView` | Live processing state — debate bubbles, iteration tracker, console log |
| `AnswerPanel` | Final answer with confidence badge, debate transcript, copy |
| `DebateViewer` | Chat-bubble style multi-agent debate display |
| `ConfidenceBadge` | Color-coded score badge (green/amber/red) |
| `MemoryPanel` | Sidebar memory store with retrieved entries highlighted |
| `useALIVE` | Core hook — simulates the full pipeline with realistic delays |

## Setup

```bash
cd alive-ui
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Confidence Tiers

| Score | Color | Path |
|---|---|---|
| ≥ 75 | 🟢 Green | Direct answer |
| 60–74 | 🟡 Amber | Light verification |
| < 60 | 🔴 Red | Full multi-agent debate |

## Connecting to a Real Backend

Replace the `sleep()` simulation in `src/hooks/useALIVE.js` with actual `fetch()` calls to your backend's `/api/query` endpoint. The hook is structured to mirror the exact pipeline stages.
