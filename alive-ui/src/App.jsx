import React, { useRef, useState } from 'react'
import { clsx } from 'clsx'
import {
  AlertTriangle, Brain, Check, CheckCircle2, Copy,
  Cpu, Database, Github, Info, RotateCcw,
  Search, Send, Sparkles, X, Zap,
} from 'lucide-react'
import { useALIVE } from './hooks/useALIVE'
import { ConfidenceBar, ConfidencePill } from './components/ConfidenceBar'
import { DebatePanel } from './components/DebatePanel'
import { RefinementLoop } from './components/RefinementLoop'
import { ConsensusFlash } from './components/ConsensusFlash'
import { BeforeAfter } from './components/BeforeAfter'
import { DisagreementHeatmap } from './components/DisagreementHeatmap'
import { ConfidenceExplainer } from './components/ConfidenceExplainer'
import { EvidenceLayer } from './components/EvidenceLayer'
import { FailureCard } from './components/FailureCard'
import { ResearchDashboard } from './components/ResearchDashboard'
import { ResearchModeToggle } from './components/ResearchModeToggle'

// Error boundary to catch crashes
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(e) { return { error: e } }
  render() {
    if (this.state.error) return (
      <div style={{ background: '#06060f', color: 'white', padding: 32, fontFamily: 'monospace', minHeight: '100vh' }}>
        <h2 style={{ color: '#f87171' }}>Runtime Error</h2>
        <pre style={{ color: '#fbbf24', fontSize: 12, marginTop: 16, whiteSpace: 'pre-wrap' }}>
          {this.state.error?.message}
          {'\n\n'}
          {this.state.error?.stack}
        </pre>
      </div>
    )
    return this.props.children
  }
}

const SUGGESTIONS = [
  'How does quantum entanglement work?',
  'Explain the Fermi paradox',
  'How do black holes evaporate?',
  'What is consciousness?',
  'How does the internet work?',
  'What is machine learning?',
]

const STAGES = ['idle', 'query', 'generate', 'estimate', 'debate', 'refine', 'answer']

const MEMORY_STORE = [
  { id: 1, query: 'How does quantum computing work?',   topic: 'Physics',   conf: 91 },
  { id: 2, query: 'Explain transformer architecture',   topic: 'AI/ML',     conf: 87 },
  { id: 3, query: 'What is dark matter?',               topic: 'Cosmology', conf: 74 },
  { id: 4, query: 'How does CRISPR gene editing work?', topic: 'Biology',   conf: 89 },
]

function Header({ isProcessing, isLowConf, apiError, researchMode, onToggleResearch }) {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-white/[0.06] bg-[#06060f]/90 px-5 py-3.5 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-sky-500">
          <Brain size={18} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-black tracking-tight text-white">ALIVE</p>
          <p className="text-[10px] font-mono text-white/30">Adaptive LLM with Iterative Verification</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ResearchModeToggle enabled={researchMode} onToggle={onToggleResearch} />
        <div className={clsx(
          'hidden rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:flex',
          apiError === 'demo'
            ? 'border-white/10 bg-white/5 text-white/40'
            : isProcessing || isLowConf
              ? 'border-amber-500/20 bg-amber-500/10 text-amber-400'
              : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400',
        )}>
          {apiError === 'demo' ? 'Demo mode' : isProcessing ? 'Processing' : isLowConf ? 'Verifying' : 'Stable'}
        </div>
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/8 bg-white/5 text-white/40 transition hover:text-white/70"
        >
          <Github size={14} />
        </a>
      </div>
    </header>
  )
}

function Sidebar({ memoryHits }) {
  const hitIds = new Set((memoryHits || []).map(item => item.id))
  return (
    <aside className="flex w-full flex-col gap-4 border-b border-white/[0.06] p-4 lg:w-80 lg:border-b-0 lg:border-r">
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
        <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">System stance</p>
        <p className="text-xs leading-relaxed text-white/50">
          ALIVE now treats disagreement, confidence variance, refinement quality, and failure memory as logic primitives rather than cosmetic extras.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-center">
          <Cpu size={14} className="mx-auto mb-1 text-violet-300" />
          <p className="text-[9px] font-mono uppercase text-white/25">Agents</p>
          <p className="text-xs font-bold text-white/70">3 + judge</p>
        </div>
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3 text-center">
          <Search size={14} className="mx-auto mb-1 text-cyan-300" />
          <p className="text-[9px] font-mono uppercase text-white/25">Reframe</p>
          <p className="text-xs font-bold text-white/70">Active</p>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-center">
          <Database size={14} className="mx-auto mb-1 text-amber-300" />
          <p className="text-[9px] font-mono uppercase text-white/25">Memory</p>
          <p className="text-xs font-bold text-white/70">Adaptive</p>
        </div>
      </div>
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
        <div className="mb-3 flex items-center gap-2">
          <Database size={14} className="text-blue-400" />
          <p className="text-sm font-semibold text-white/75">Semantic memory</p>
        </div>
        <div className="flex flex-col gap-2">
          {MEMORY_STORE.map(item => (
            <div
              key={item.id}
              className={clsx(
                'rounded-xl border p-3 text-xs transition',
                hitIds.has(item.id)
                  ? 'border-blue-500/25 bg-blue-500/10 text-white/70'
                  : 'border-white/[0.05] bg-white/[0.02] text-white/45',
              )}
            >
              <p className="mb-1 leading-relaxed">{item.query}</p>
              <p className="text-[10px] font-mono text-white/25">{item.topic} · {item.conf}%</p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}

function PipelineStrip({ stage, confidenceHistory, currentIteration }) {
  const currentIndex = STAGES.indexOf(stage)
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-[10px] font-mono uppercase tracking-widest text-white/25">Pipeline</p>
        {confidenceHistory.length > 0 && (
          <p className="text-xs font-mono font-bold text-white/65">{confidenceHistory[confidenceHistory.length - 1]}%</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {STAGES.slice(1).map((item, index) => (
          <React.Fragment key={item}>
            <div className={clsx(
              'rounded-xl border px-3 py-2 text-[10px] font-semibold uppercase tracking-wide transition',
              currentIndex > index ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' :
              currentIndex === index + 1 ? 'border-amber-500/25 bg-amber-500/10 text-amber-300' :
              'border-white/[0.06] bg-white/[0.02] text-white/25',
            )}>
              {item}
            </div>
            {index < STAGES.length - 2 && <div className="h-px flex-1 bg-white/[0.08]" />}
          </React.Fragment>
        ))}
      </div>
      {confidenceHistory.length > 1 && (
        <div className="mt-4">
          <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-white/20">Confidence trajectory</p>
          <div className="flex h-10 items-end gap-1">
            {confidenceHistory.map((value, index) => (
              <div
                key={index}
                className="flex-1 rounded-sm"
                style={{
                  height: `${Math.max(6, value * 0.32)}px`,
                  background: value >= 75 ? 'rgba(52,211,153,0.55)' : value >= 50 ? 'rgba(251,191,36,0.55)' : 'rgba(244,114,182,0.55)',
                }}
              />
            ))}
          </div>
          {currentIteration > 0 && (
            <p className="mt-1 text-[10px] font-mono text-white/20">Refinement iteration {currentIteration}</p>
          )}
        </div>
      )}
    </div>
  )
}

function StageBanner({ stage, latestConf }) {
  const labels = {
    query: 'Reframing question and pulling memory context...',
    generate: 'Generating independent candidate answers...',
    estimate: 'Normalizing confidence and contradiction severity...',
    debate: 'Running Alpha, Beta, and Gamma debate...',
    refine: 'Applying issue-targeted refinement...',
    answer: 'Preparing final answer...',
  }

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/8 p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-amber-300">{labels[stage] || 'Processing...'}</p>
          <p className="mt-1 text-xs text-white/45">ALIVE exposes uncertainty instead of smoothing it away.</p>
        </div>
        {latestConf != null && <p className="text-lg font-black text-amber-300">{latestConf}%</p>}
      </div>
    </div>
  )
}

function HeroState() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-gradient-to-br from-violet-600 to-sky-500 shadow-lg shadow-violet-500/20">
        <Brain size={28} className="text-white" />
      </div>
      <div>
        <p className="text-4xl font-black tracking-tight text-white">Research-grade reasoning, not polished guesswork.</p>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/45">
          ALIVE now reframes the query, compares candidate answers semantically, clusters past failures, tracks confidence stability, audits each refinement step, and can return partial or full refusal when uncertainty remains too high.
        </p>
        <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300">
          <AlertTriangle size={13} />
          Failure is a feature: ALIVE would rather refuse than hallucinate.
        </div>
      </div>
    </div>
  )
}

function ImpactBanner({ result }) {
  if (!result) return null

  const contradictionCount = result.disagreement_analysis?.conflicts?.length || 0
  const isFailure = result.failureMode || ['FAILURE', 'PARTIAL'].includes(result.status)

  return (
    <div className={clsx(
      'rounded-2xl border p-4',
      isFailure ? 'border-amber-500/25 bg-amber-500/10' : 'border-cyan-500/20 bg-cyan-500/8',
    )}>
      <p className={clsx('text-sm font-bold', isFailure ? 'text-amber-300' : 'text-cyan-300')}>
        {isFailure ? 'Traditional LLMs would likely answer anyway.' : 'Traditional LLMs would hide most of this reasoning.'}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-white/50">
        {isFailure
          ? `ALIVE detected ${contradictionCount || 'multiple'} unresolved contradictions and intentionally reduced confidence instead of bluffing.`
          : 'ALIVE exposes disagreement, confidence movement, and evidence strength so the final answer reads like a reasoned conclusion rather than a polished guess.'}
      </p>
    </div>
  )
}

function AnswerCard({ result, onReset, prevScore }) {
  const [copied, setCopied] = useState(false)
  if (!result) return null

  const {
    answer,
    initialAnswer,
    confidence,
    path,
    debateTranscript,
    stoppingReason,
    memoryInfluenced,
    memorySource,
    failureMode,
    queryType,
    agreementScore,
    confidenceJourney,
    reframed_question,
    confidence_stability,
    epistemic_status,
    self_reflection,
    iterations = [],
    difficulty,
  } = result

  const conflictList = result.disagreement_analysis?.conflicts || []
  const conflictReasons = [
    ...(result.disagreementHeatmap?.conflict_reasons || []),
    ...conflictList.map(conflict => conflict.explanation).filter(Boolean),
  ].slice(0, 3)

  const copy = () => {
    navigator.clipboard.writeText(answer)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <ConfidencePill score={confidence} />
          <span className={clsx(
            'rounded-full border px-2.5 py-1 text-xs font-semibold',
            failureMode ? 'border-amber-500/25 bg-amber-500/10 text-amber-300' :
            path === 'verified' ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' :
            'border-blue-500/25 bg-blue-500/10 text-blue-300',
          )}>
            {failureMode ? 'Best possible answer' : path === 'verified' ? `Verified · ${iterations.length} iter` : 'Direct'}
          </span>
          {queryType && <span className="rounded-full border border-white/8 bg-white/5 px-2.5 py-1 text-xs font-mono uppercase tracking-wide text-white/30">{queryType}</span>}
          {difficulty && <span className="rounded-full border border-cyan-500/25 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300">Difficulty {difficulty}</span>}
          {epistemic_status && <span className="rounded-full border border-violet-500/25 bg-violet-500/10 px-2.5 py-1 text-xs font-semibold text-violet-300">{epistemic_status.replace(/_/g, ' ')}</span>}
          {agreementScore != null && <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">Agreement {agreementScore}%</span>}
          {confidence_stability != null && <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300">Stability {confidence_stability}%</span>}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={copy} className="flex items-center gap-1.5 rounded-xl border border-white/8 bg-white/5 px-3 py-1.5 text-xs text-white/35 transition hover:text-white/65">
            {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button onClick={onReset} className="flex items-center gap-1.5 rounded-xl border border-white/8 bg-white/5 px-3 py-1.5 text-xs text-white/35 transition hover:text-white/65">
            <RotateCcw size={11} />New query
          </button>
        </div>
      </div>

      <ConfidenceBar score={confidence} prevScore={prevScore} large failureMode={failureMode} />

      {failureMode && (
        <div className="safe-failure-banner rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4">
          <p className="text-sm font-bold text-amber-300">Safe failure mode activated</p>
          <p className="mt-1 text-xs leading-relaxed text-white/50">
            Confidence was reduced on purpose because the system could not resolve all contradiction points safely.
          </p>
        </div>
      )}

      {reframed_question && (
        <div className="rounded-xl border border-white/[0.05] bg-white/[0.025] p-3.5">
          <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-white/25">Reframed question</p>
          <p className="text-xs leading-relaxed text-white/55">{reframed_question}</p>
        </div>
      )}

      {memoryInfluenced && memorySource && (
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/8 p-3.5">
          <p className="text-xs font-bold text-blue-300">Memory influenced answer</p>
          <p className="mt-1 text-[10px] text-white/40">Context retrieved from "{memorySource}"</p>
        </div>
      )}

      {self_reflection && (
        <div className="rounded-2xl border border-violet-500/20 bg-violet-500/8 p-4">
          <p className="mb-1.5 text-[10px] font-mono uppercase tracking-wider text-violet-300">Self-aware summary</p>
          <p className="text-xs leading-relaxed text-white/60">{self_reflection}</p>
        </div>
      )}

      <ImpactBanner result={result} />

      {confidenceJourney && Object.keys(confidenceJourney).length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.05] bg-white/[0.025] p-3">
          <span className="text-[9px] font-mono uppercase tracking-wider text-white/25">Confidence Journey</span>
          {confidenceJourney.initial != null && <span className="text-[10px] font-mono text-rose-400">{confidenceJourney.initial}%</span>}
          {confidenceJourney.after_reframing != null && <><span className="text-xs text-white/20">→</span><span className="text-[10px] font-mono text-cyan-400">{confidenceJourney.after_reframing}%</span></>}
          {confidenceJourney.after_debate != null && <><span className="text-xs text-white/20">→</span><span className="text-[10px] font-mono text-amber-400">{confidenceJourney.after_debate}%</span></>}
          {confidenceJourney.final != null && <><span className="text-xs text-white/20">→</span><span className="text-[10px] font-mono text-emerald-400">{confidenceJourney.final}%</span></>}
        </div>
      )}

      <div className="rounded-2xl border border-white/[0.10] bg-white/[0.05] p-5">
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/80">{answer}</p>
      </div>

      {path === 'verified' && initialAnswer && (
        <BeforeAfter initialAnswer={initialAnswer} refinedAnswer={answer} memorySource={memorySource} />
      )}

      {stoppingReason && (
        <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.025] p-3.5">
          <Info size={13} className="mt-0.5 flex-shrink-0 text-white/25" />
          <div>
            <p className="mb-0.5 text-[9px] font-mono uppercase tracking-wider text-white/25">Stopping reason</p>
            <p className="text-xs text-white/45">{stoppingReason}</p>
          </div>
        </div>
      )}

      {debateTranscript?.length > 0 && (
        <DebatePanel
          messages={debateTranscript}
          isLive={false}
          conflictDetected={conflictList.length > 0}
          consensusReached={!failureMode}
          conflictCount={conflictList.length}
          conflictReasons={conflictReasons}
        />
      )}

      {iterations.length > 0 && (
        <div className="rounded-2xl border border-white/[0.05] bg-white/[0.025] p-4">
          <p className="mb-3 text-[10px] font-mono uppercase tracking-wider text-white/25">Iteration audit</p>
          <div className="flex flex-col gap-2">
            {iterations.map(iteration => (
              <div key={iteration.iteration} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-white/70">Iteration {iteration.iteration}</span>
                  <span className="text-[10px] font-mono text-emerald-400">{iteration.confidence}%</span>
                </div>
                <p className="text-xs leading-relaxed text-white/50">{iteration.improvements}</p>
                <p className="mt-2 text-[10px] font-mono text-white/30">
                  Coverage {Math.round((iteration.issue_coverage || 0) * 100)}% · Delta {Math.round((iteration.semantic_delta || 0) * 100)} · {iteration.superficial ? 'superficial' : 'material'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {result.disagreementHeatmap && <DisagreementHeatmap heatmap={result.disagreementHeatmap} />}
      {result.evidenceLayer && <EvidenceLayer layer={result.evidenceLayer} />}
      {result.confidenceExplainer && <ConfidenceExplainer explainer={result.confidenceExplainer} finalConf={confidence} />}
    </div>
  )
}

function ConsoleLog({ logs }) {
  if (!logs.length) return null
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
      <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/20">Console</p>
      <div className="flex max-h-40 flex-col gap-0.5 overflow-y-auto">
        {logs.slice(-14).map((log, index) => (
          <div key={index} className="flex items-start gap-2 text-[10px] font-mono">
            <span className="flex-shrink-0 text-white/15">{log.time}</span>
            <span className="flex-shrink-0 text-violet-400/60">[{log.stage}]</span>
            <span className="text-white/45">{log.message}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppInner />
    </ErrorBoundary>
  )
}

function AppInner() {
  const {
    stage, query, setQuery, result, isProcessing,
    stageLog, debateMessages, currentIteration,
    confidenceHistory, memoryHits,
    conflictDetected, consensusReached, failureMode,
    prevScore, apiError,
    agreementScore, confidenceJourney, complexityFlag,
    disagreementHeatmap, evidenceLayer, difficultyInfo, confidenceExplainer,
    runPipeline, reset,
    latestConf, isLowConf,
    researchMode, setResearchMode,
  } = useALIVE()

  const inputRef = useRef(null)
  const answerRef = useRef(null)
  const showAnswer = !!result && !isProcessing

  React.useEffect(() => {
    if (showAnswer && answerRef.current) {
      setTimeout(() => answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100)
    }
  }, [showAnswer])

  const handleSubmit = () => {
    if (!query.trim() || isProcessing) return
    runPipeline(query)
    setQuery('')
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div
      className="min-h-screen text-white"
      style={{
        backgroundColor: '#06060f',
        backgroundImage: isLowConf
          ? 'radial-gradient(ellipse 70% 40% at 15% 0%, rgba(245,158,11,0.08) 0%, transparent 60%), radial-gradient(ellipse 55% 35% at 90% 100%, rgba(239,68,68,0.06) 0%, transparent 60%)'
          : 'radial-gradient(ellipse 70% 40% at 15% 0%, rgba(124,58,237,0.14) 0%, transparent 60%), radial-gradient(ellipse 55% 35% at 90% 100%, rgba(56,189,248,0.08) 0%, transparent 60%)',
      }}
    >
      <ConsensusFlash show={consensusReached} />
      <Header isProcessing={isProcessing} isLowConf={isLowConf} apiError={apiError}
              researchMode={researchMode} onToggleResearch={() => setResearchMode(v => !v)} />

      <div className="mx-auto flex min-h-[calc(100vh-57px)] max-w-[1440px] flex-col lg:flex-row">
        <Sidebar memoryHits={memoryHits} />

        <main className="flex min-w-0 flex-1 flex-col">
          {stage !== 'idle' && (
            <div className="sticky top-[57px] z-40 border-b border-white/[0.06] bg-[#06060f]/80 p-4 backdrop-blur-xl">
              <PipelineStrip stage={stage} confidenceHistory={confidenceHistory} currentIteration={currentIteration} />
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4">
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
              {stage === 'idle' && <HeroState />}

              {stage === 'idle' && apiError === 'demo' && (
                <div className="rounded-2xl border border-blue-500/20 bg-blue-500/8 p-4">
                  <p className="text-sm font-bold text-blue-300">Running in demo mode</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/45">
                    Add `VITE_GROQ_API_KEY` to `alive-ui/.env` for live multi-agent reasoning.
                  </p>
                </div>
              )}

              {isProcessing && <StageBanner stage={stage} latestConf={latestConf} />}

              {isProcessing && isLowConf && (
                <div className="rounded-2xl border border-amber-500/20 bg-amber-500/8 p-4">
                  <p className="text-sm font-bold text-amber-300">Verification mode active</p>
                  <p className="mt-1 text-xs text-white/45">Confidence dropped below the safe threshold, so the system is debating and auditing its own answer.</p>
                </div>
              )}

              {conflictDetected && (
                <div className="contradiction-flash rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4">
                  <p className="text-sm font-bold text-rose-300">Contradiction detected</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/50">
                    The agents found visible disagreement, so the system is now exposing conflict instead of presenting a smooth answer.
                  </p>
                </div>
              )}

              {(stage === 'debate' || debateMessages.length > 0) && (
                <DebatePanel
                  messages={debateMessages}
                  isLive={stage === 'debate'}
                  conflictDetected={conflictDetected}
                  consensusReached={consensusReached}
                  conflictCount={disagreementHeatmap?.conflicts?.length || 0}
                  conflictReasons={disagreementHeatmap?.conflict_reasons || disagreementHeatmap?.conflicts?.map(conflict => conflict.explanation) || []}
                />
              )}

              {(stage === 'refine' || currentIteration > 0) && (
                <RefinementLoop isRunning={stage === 'refine'} initialScore={confidenceHistory[0] ?? 50} />
              )}

              {isProcessing && <ConsoleLog logs={stageLog} />}

              {showAnswer && result?.failureMode && (
                <div ref={answerRef}>
                  <FailureCard result={result} onReset={reset} />
                </div>
              )}

              {showAnswer && !result?.failureMode && (
                <div ref={answerRef}>
                  <AnswerCard result={result} onReset={reset} prevScore={prevScore} />
                </div>
              )}

              {/* Upgrade 8 — Research Dashboard */}
              {showAnswer && (
                <ResearchDashboard result={result} />
              )}
            </div>
          </div>

          <div className="sticky bottom-0 border-t border-white/[0.06] bg-[#06060f]/90 p-4 backdrop-blur-xl">
            <div className="mx-auto max-w-4xl">
              {stage === 'idle' && !query && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {SUGGESTIONS.map(suggestion => (
                    <button
                      key={suggestion}
                      onClick={() => {
                        setQuery(suggestion)
                        inputRef.current?.focus()
                      }}
                      className="rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-xs text-white/35 transition hover:border-violet-500/35 hover:text-violet-300"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}

              <div className={clsx(
                'flex items-center gap-3 rounded-[22px] border border-white/[0.09] bg-white/[0.038] p-4 transition',
                isProcessing && 'opacity-70',
              )}>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-sky-500">
                  <Sparkles size={14} className="text-white" />
                </div>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask ALIVE a question..."
                  disabled={isProcessing}
                  className="flex-1 bg-transparent text-sm text-white/85 outline-none placeholder:text-white/20"
                />
                {isProcessing ? (
                  <button onClick={reset} className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
                    <X size={14} />
                  </button>
                ) : (
                  <button
                    onClick={handleSubmit}
                    disabled={!query.trim()}
                    className={clsx(
                      'flex h-8 w-8 items-center justify-center rounded-xl transition',
                      query.trim()
                        ? 'bg-gradient-to-br from-violet-600 to-sky-500 text-white shadow-lg shadow-violet-500/20'
                        : 'bg-white/5 text-white/15',
                    )}
                  >
                    <Send size={14} />
                  </button>
                )}
              </div>
              <p className="mt-2 text-center text-[10px] font-mono text-white/15">Enter to send · Shift+Enter for newline</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
