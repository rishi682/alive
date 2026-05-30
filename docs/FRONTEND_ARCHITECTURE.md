# ALIVE — Frontend Architecture

## Overview

The frontend is a React 18 single-page application built with Vite. It communicates with the FastAPI backend via a single HTTP POST call and renders the full pipeline result with rich visualizations.

---

## Tech Stack

| Technology | Version | Role |
|------------|---------|------|
| React | 18.3.1 | UI framework |
| Vite | 5.3.4 | Dev server + bundler |
| Tailwind CSS | 3.4.6 | Utility-first styling |
| lucide-react | 0.400.0 | Icon library |
| clsx | 2.1.1 | Conditional class names |

---

## File Structure

```
alive-ui/
├── index.html              Entry HTML
├── package.json            Dependencies
├── vite.config.js          Vite config
├── tailwind.config.js      Tailwind config
├── postcss.config.js       PostCSS config
├── .env                    VITE_API_URL
└── src/
    ├── main.jsx            React root mount
    ├── App.jsx             Main app + all inline components
    ├── index.css           Global styles + Tailwind directives
    ├── hooks/
    │   └── useALIVE.js     Pipeline state manager
    ├── lib/
    │   └── aliveEngine.js  HTTP client shim
    ├── components/
    │   ├── AgentDebate.jsx
    │   ├── AnswerCard.jsx
    │   ├── BeforeAfter.jsx
    │   ├── ConfidenceBar.jsx
    │   ├── ConfidenceExplainer.jsx
    │   ├── ConfidenceMeter.jsx
    │   ├── ConsensusFlash.jsx
    │   ├── ConsoleLog.jsx
    │   ├── DebatePanel.jsx
    │   ├── DisagreementHeatmap.jsx
    │   ├── EvidenceLayer.jsx
    │   ├── FailureCard.jsx
    │   ├── Header.jsx
    │   ├── HeroState.jsx
    │   ├── LiveStage.jsx
    │   ├── LiveStageBanner.jsx
    │   ├── LowConfMode.jsx
    │   ├── MemorySidebar.jsx
    │   ├── PipelineFlow.jsx
    │   ├── QueryBox.jsx
    │   ├── RefinementLoop.jsx
    │   ├── ResearchDashboard.jsx
    │   ├── ResearchModeToggle.jsx
    │   ├── Sidebar.jsx
    │   └── VerificationAlert.jsx
    └── assets/
        └── hero.png
```

---

## Component Hierarchy

```
App.jsx (ErrorBoundary)
└── AppInner
    ├── ConsensusFlash          Animated flash when consensus reached
    ├── Header
    │   ├── Brain logo + title
    │   ├── ResearchModeToggle  Toggle research mode
    │   ├── Status badge        Demo/Processing/Verifying/Stable
    │   └── GitHub link
    ├── [layout: flex row on lg]
    │   ├── Sidebar (left)
    │   │   ├── System stance card
    │   │   ├── Stats grid (Agents / Reframe / Memory)
    │   │   └── Semantic memory list (4 entries, highlighted on match)
    │   └── main (right, flex-1)
    │       ├── [sticky] PipelineStrip
    │       │   ├── Stage progress bar (query→generate→estimate→debate→refine→answer)
    │       │   └── Confidence trajectory bar chart
    │       ├── [scrollable content]
    │       │   ├── HeroState           Initial empty state
    │       │   ├── Demo mode banner    If no API key
    │       │   ├── StageBanner         Animated label while processing
    │       │   ├── LowConf banner      If confidence < 75%
    │       │   ├── Contradiction flash If conflict detected
    │       │   ├── DebatePanel (live)  During debate stage
    │       │   ├── RefinementLoop      During refine stage
    │       │   ├── ConsoleLog          Debug log entries
    │       │   ├── FailureCard         If failure_mode=true
    │       │   ├── AnswerCard          If success/partial
    │       │   │   ├── ConfidencePill + ConfidenceBar
    │       │   │   ├── Status badges (path, type, difficulty, epistemic, agreement, stability)
    │       │   │   ├── Safe failure banner (if failure_mode)
    │       │   │   ├── Reframed question
    │       │   │   ├── Memory influence banner
    │       │   │   ├── Self-aware summary
    │       │   │   ├── ImpactBanner
    │       │   │   ├── Confidence journey strip
    │       │   │   ├── Answer text
    │       │   │   ├── BeforeAfter (if verified path)
    │       │   │   ├── Stopping reason
    │       │   │   ├── DebatePanel (final transcript)
    │       │   │   ├── Iteration audit
    │       │   │   ├── DisagreementHeatmap
    │       │   │   ├── EvidenceLayer
    │       │   │   └── ConfidenceExplainer
    │       │   └── ResearchDashboard   If research_mode=true
    │       └── [sticky] QueryBox
    │           ├── Suggestion chips    When idle + empty
    │           ├── Input field
    │           └── Send / Cancel button
```

---

## State Management (`useALIVE.js`)

The `useALIVE` hook is the single source of truth for all pipeline state.

### State Variables

```javascript
const [stage, setStage]                       // 'idle'|'query'|'generate'|'estimate'|'debate'|'refine'|'answer'
const [query, setQuery]                       // User input string
const [result, setResult]                     // Full pipeline result object
const [isProcessing, setIsProcessing]         // Boolean
const [stageLog, setStageLog]                 // Array of {stage, message, time}
const [debateMessages, setDebateMessages]     // Array of debate transcript messages
const [currentIteration, setCurrentIteration] // Number (0-3)
const [confidenceHistory, setConfidenceHistory] // Array of confidence values
const [memoryHits, setMemoryHits]             // Array of matched memory entries
const [conflictDetected, setConflictDetected] // Boolean
const [consensusReached, setConsensusReached] // Boolean
const [failureMode, setFailureMode]           // Boolean
const [prevScore, setPrevScore]               // Previous confidence (for delta display)
const [apiError, setApiError]                 // Error string or null
const [agreementScore, setAgreementScore]     // Number 0-100
const [confidenceJourney, setConfidenceJourney] // {initial, after_reframing, after_debate, final}
const [complexityFlag, setComplexityFlag]     // Boolean
const [disagreementHeatmap, setDisagreementHeatmap] // Object
const [evidenceLayer, setEvidenceLayer]       // Object
const [difficultyInfo, setDifficultyInfo]     // {difficulty, reason}
const [confidenceExplainer, setConfidenceExplainer] // Object
const [researchMode, setResearchMode]         // Boolean (Upgrade 10)
```

### Derived State

```javascript
const latestConf = confidenceHistory[confidenceHistory.length - 1]
const isLowConf  = latestConf !== undefined && latestConf < 75
```

### `runPipeline(userQuery, researchModeOverride)`

1. Reset all state
2. Animate through stages with `setTimeout` (400ms, 900ms, 1500ms, 2200ms)
3. Call `runALIVEQuery(userQuery, useResearch)` — awaits backend
4. Clear stage timers
5. Map backend snake_case → frontend camelCase
6. Set all state from response
7. Set `stage = 'answer'`

### `reset()`
Resets all state to initial values.

---

## HTTP Client (`aliveEngine.js`)

```javascript
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export async function runALIVEQuery(query, researchMode = false) {
  const res = await fetch(`${API_BASE}/api/alive/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, research_mode: researchMode }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.detail || `HTTP ${res.status}`)
  }
  return res.json()
}
```

No retry logic. No streaming (uses the non-streaming endpoint). Throws on non-2xx.

---

## Key Components

### `ConfidenceBar` / `ConfidencePill`
- Renders a colored progress bar (green ≥75, amber 50-74, red <50)
- `ConfidencePill` is a compact badge version
- Shows delta from previous score when `prevScore` is provided

### `DebatePanel`
- Renders Alpha/Beta/Gamma messages
- Live mode: messages appear one by one
- Final mode: full transcript
- Shows conflict count and conflict reasons above messages

### `DisagreementHeatmap`
- Visualizes pairwise agreement between the 3 generated answers
- Shows conflict types and severities

### `ConfidenceExplainer`
- Renders the normalized factors and penalties from the confidence engine
- Bar chart style visualization

### `EvidenceLayer`
- Shows assumptions, evidence strength, reasoning type
- Lists stable components

### `BeforeAfter`
- Side-by-side comparison of initial answer vs refined answer

### `RefinementLoop`
- Animated progress indicator during refinement
- Shows iteration count and confidence movement

### `ResearchDashboard`
- Only rendered when `research_mode=true`
- Shows stage timing, full breakdowns, all generated answers

### `FailureCard`
- Rendered when `failure_mode=true`
- Shows stable components, failure map, uncertainty explanation

---

## Styling

- Dark theme: `#06060f` background
- Gradient accents: violet-to-sky (primary), amber (warning), rose (error)
- Low-conf mode: background shifts to amber/red gradient
- All components use Tailwind utility classes
- `clsx` for conditional class application

### Color Coding
| Color | Meaning |
|-------|---------|
| Emerald/Green | Success, stable, verified |
| Amber/Yellow | Warning, processing, low confidence |
| Rose/Red | Failure, conflict, error |
| Violet/Purple | AI/reasoning, epistemic |
| Cyan/Blue | Memory, information |

---

## Environment Configuration

`alive-ui/.env`:
```
VITE_API_URL=http://localhost:8000
```

If `VITE_API_URL` is not set, defaults to `http://localhost:8000`.

---

## Build & Dev

```bash
# Development
cd alive-ui
npm run dev        # Vite dev server on http://localhost:5173

# Production build
npm run build      # Output to alive-ui/dist/
npm run preview    # Preview production build
```
