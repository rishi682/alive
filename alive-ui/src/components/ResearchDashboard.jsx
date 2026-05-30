import React, { useState } from 'react'
import { clsx } from 'clsx'
import { ChevronDown, ChevronUp, FlaskConical, Activity, Brain, Database, Shield, GitBranch } from 'lucide-react'

/**
 * ResearchDashboard — Upgrade 8
 * Displays full research-grade breakdown when research_mode is enabled.
 * Receives the full pipeline result as a prop.
 */

// ── Inline SVG confidence trajectory chart ──────────────────────────────────
function ConfidenceChart({ journey }) {
  if (!journey || Object.keys(journey).length < 2) return null
  const points = [
    { label: 'Initial', value: journey.initial },
    { label: 'Reframe', value: journey.after_reframing },
    { label: 'Debate', value: journey.after_debate },
    { label: 'Final', value: journey.final },
  ].filter(p => p.value != null)

  if (points.length < 2) return null

  const W = 320, H = 80, PAD = 20
  const xs = points.map((_, i) => PAD + (i / (points.length - 1)) * (W - PAD * 2))
  const ys = points.map(p => H - PAD - ((p.value / 100) * (H - PAD * 2)))
  const polyline = xs.map((x, i) => `${x},${ys[i]}`).join(' ')

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
      <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">Confidence Trajectory</p>
      <svg width={W} height={H} className="w-full overflow-visible">
        {/* Grid lines */}
        {[25, 50, 75].map(v => {
          const y = H - PAD - ((v / 100) * (H - PAD * 2))
          return (
            <g key={v}>
              <line x1={PAD} y1={y} x2={W - PAD} y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <text x={PAD - 4} y={y + 3} fontSize="7" fill="rgba(255,255,255,0.2)" textAnchor="end">{v}</text>
            </g>
          )
        })}
        {/* Line */}
        <polyline points={polyline} fill="none" stroke="rgba(139,92,246,0.7)" strokeWidth="2" strokeLinejoin="round" />
        {/* Dots + labels */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={xs[i]} cy={ys[i]} r="4" fill={p.value >= 75 ? '#34d399' : p.value >= 50 ? '#fbbf24' : '#f472b6'} />
            <text x={xs[i]} y={H - 2} fontSize="7" fill="rgba(255,255,255,0.3)" textAnchor="middle">{p.label}</text>
            <text x={xs[i]} y={ys[i] - 7} fontSize="8" fill="rgba(255,255,255,0.6)" textAnchor="middle">{p.value}%</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

// ── Agent disagreements table ────────────────────────────────────────────────
function DisagreementTable({ conflicts }) {
  if (!conflicts?.length) return (
    <p className="text-[10px] text-white/25 font-mono">No conflicts detected.</p>
  )
  const severityColor = s => s === 'high' ? 'text-rose-400' : s === 'medium' ? 'text-amber-400' : 'text-emerald-400'
  return (
    <div className="flex flex-col gap-1.5">
      {conflicts.map((c, i) => (
        <div key={i} className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-2.5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-mono text-white/40">{c.conflict_type?.replace(/_/g, ' ')}</span>
            <span className={clsx('text-[10px] font-bold uppercase', severityColor(c.severity))}>{c.severity}</span>
          </div>
          <p className="text-[10px] text-white/55 leading-relaxed">{c.explanation}</p>
          {c.agents && <p className="mt-1 text-[9px] font-mono text-white/25">Agents: {c.agents.join(' vs ')}</p>}
        </div>
      ))}
    </div>
  )
}

// ── Contradiction pairwise graph ─────────────────────────────────────────────
function ContradictionGraph({ pairwise }) {
  if (!pairwise?.length) return null
  return (
    <div className="flex flex-col gap-1.5">
      {pairwise.map((p, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-white/35 w-16">{p.agents?.join('↔')}</span>
          <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.round(p.disagreement_severity * 100)}%`,
                background: p.disagreement_severity > 0.6
                  ? 'rgba(244,114,182,0.7)'
                  : p.disagreement_severity > 0.3
                    ? 'rgba(251,191,36,0.7)'
                    : 'rgba(52,211,153,0.7)',
              }}
            />
          </div>
          <span className="text-[10px] font-mono text-white/35 w-10 text-right">
            {Math.round(p.disagreement_severity * 100)}%
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Evidence support panel ───────────────────────────────────────────────────
function EvidencePanel({ evidenceLayer }) {
  if (!evidenceLayer) return <p className="text-[10px] text-white/25 font-mono">No evidence data.</p>
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[10px] font-mono text-white/30">Strength:</span>
        <span className={clsx('text-[10px] font-bold',
          evidenceLayer.evidence_strength === 'strong' ? 'text-emerald-400' :
          evidenceLayer.evidence_strength === 'moderate' ? 'text-amber-400' : 'text-rose-400'
        )}>{evidenceLayer.evidence_strength}</span>
        <span className="text-[10px] font-mono text-white/30">Type:</span>
        <span className="text-[10px] text-white/50">{evidenceLayer.reasoning_type}</span>
        <span className="text-[10px] font-mono text-white/30">Epistemic:</span>
        <span className="text-[10px] text-violet-300">{evidenceLayer.epistemic_status?.replace(/_/g, ' ')}</span>
      </div>
      {evidenceLayer.assumptions?.length > 0 && (
        <div>
          <p className="text-[9px] font-mono uppercase text-white/20 mb-1">Assumptions</p>
          <div className="flex flex-wrap gap-1">
            {evidenceLayer.assumptions.slice(0, 6).map((a, i) => (
              <span key={i} className="rounded-full border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[9px] text-white/40">{a}</span>
            ))}
          </div>
        </div>
      )}
      {evidenceLayer.uncertainty_notes && (
        <p className="text-[10px] text-amber-300/70 leading-relaxed">{evidenceLayer.uncertainty_notes}</p>
      )}
    </div>
  )
}

// ── Stage timing ─────────────────────────────────────────────────────────────
function StageTiming({ timing, total }) {
  if (!timing || !Object.keys(timing).length) return null
  const stages = Object.entries(timing)
  return (
    <div className="flex flex-col gap-1">
      {stages.map(([stage, t]) => (
        <div key={stage} className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-white/30 w-16">{stage}</span>
          <div className="flex-1 h-1 rounded-full bg-white/[0.06] overflow-hidden">
            <div className="h-full rounded-full bg-violet-500/40"
              style={{ width: `${Math.min((t / (total || 1)) * 100, 100)}%` }} />
          </div>
          <span className="text-[10px] font-mono text-white/35 w-12 text-right">{t}s</span>
        </div>
      ))}
      {total && <p className="text-[9px] font-mono text-white/20 mt-1">Total: {total}s</p>}
    </div>
  )
}

// ── Memory hits ───────────────────────────────────────────────────────────────
function MemoryHitsPanel({ memoryContext }) {
  if (!memoryContext) return <p className="text-[10px] text-white/25 font-mono">No memory data.</p>
  const { hits = [], skepticism_boost = 0, failure_clusters_matched = 0 } = memoryContext
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-4 flex-wrap">
        <span className="text-[10px] font-mono text-white/30">Skepticism boost: <span className="text-amber-400">{skepticism_boost}%</span></span>
        <span className="text-[10px] font-mono text-white/30">Failure clusters matched: <span className="text-rose-400">{failure_clusters_matched}</span></span>
      </div>
      {hits.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          {hits.map((h, i) => (
            <div key={i} className="rounded-lg border border-blue-500/15 bg-blue-500/5 p-2">
              <p className="text-[10px] text-white/55">{h.query}</p>
              <p className="text-[9px] font-mono text-white/25 mt-0.5">
                {h.topic} · similarity {Math.round((h.similarity || 0) * 100)}%
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[10px] text-white/25 font-mono">No memory hits for this query.</p>
      )}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export function ResearchDashboard({ result }) {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('confidence')

  if (!result) return null

  const rd = result.research_data || null
  const conflicts = result.disagreement_analysis?.conflicts || result.disagreementHeatmap?.conflicts || []
  const pairwise = result.disagreement_analysis?.pairwise || []
  const journey = result.confidenceJourney || result.confidence_journey || {}
  const evidenceLayer = result.evidenceLayer || result.evidence_layer || null

  const tabs = [
    { id: 'confidence', label: 'Confidence', icon: Activity },
    { id: 'conflicts', label: 'Conflicts', icon: GitBranch },
    { id: 'evidence', label: 'Evidence', icon: Shield },
    { id: 'memory', label: 'Memory', icon: Database },
    ...(rd ? [{ id: 'timing', label: 'Timing', icon: Brain }] : []),
  ]

  return (
    <div className="rounded-2xl border border-violet-500/20 bg-violet-500/5 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between p-4 hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/20">
            <FlaskConical size={13} className="text-violet-300" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-violet-300">Research Dashboard</p>
            <p className="text-[10px] text-white/30">
              {conflicts.length} conflicts · {Object.keys(journey).length} confidence stages
              {rd ? ` · ${rd.total_elapsed_seconds}s total` : ''}
            </p>
          </div>
          <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[9px] font-bold text-violet-400 uppercase tracking-wider">
            ALIVE 3.0
          </span>
        </div>
        {open ? <ChevronUp size={14} className="text-white/25" /> : <ChevronDown size={14} className="text-white/25" />}
      </button>

      {open && (
        <div className="border-t border-white/[0.05]">
          {/* Tabs */}
          <div className="flex gap-1 p-3 border-b border-white/[0.05] overflow-x-auto">
            {tabs.map(tab => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={clsx(
                    'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap transition',
                    activeTab === tab.id
                      ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                      : 'text-white/35 hover:text-white/60',
                  )}
                >
                  <Icon size={11} />
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Tab content */}
          <div className="p-4">
            {activeTab === 'confidence' && (
              <div className="flex flex-col gap-3">
                <ConfidenceChart journey={journey} />
                {rd?.full_confidence_breakdown && (
                  <div className="rounded-xl border border-white/[0.05] bg-white/[0.02] p-3">
                    <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">V2 Breakdown</p>
                    {rd.full_confidence_breakdown.v2_breakdown ? (
                      <div className="grid grid-cols-3 gap-2">
                        {Object.entries(rd.full_confidence_breakdown.v2_breakdown).map(([k, v]) => (
                          <div key={k} className="text-center">
                            <p className="text-sm font-bold text-white/70">{Math.round(v)}%</p>
                            <p className="text-[9px] font-mono text-white/25 capitalize">{k}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {Object.entries(rd.full_confidence_breakdown.normalized || {}).map(([k, v]) => (
                          <div key={k} className="text-center">
                            <p className="text-sm font-bold text-white/70">{Math.round(v * 100)}%</p>
                            <p className="text-[9px] font-mono text-white/25 capitalize">{k}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'conflicts' && (
              <div className="flex flex-col gap-4">
                <div>
                  <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">Agent Disagreements</p>
                  <DisagreementTable conflicts={conflicts} />
                </div>
                {pairwise.length > 0 && (
                  <div>
                    <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">Pairwise Severity</p>
                    <ContradictionGraph pairwise={pairwise} />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'evidence' && (
              <div>
                <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">Evidence Layer</p>
                <EvidencePanel evidenceLayer={evidenceLayer} />
              </div>
            )}

            {activeTab === 'memory' && (
              <div>
                <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">Memory Context</p>
                <MemoryHitsPanel memoryContext={rd?.memory_context} />
              </div>
            )}

            {activeTab === 'timing' && rd && (
              <div>
                <p className="mb-2 text-[9px] font-mono uppercase tracking-widest text-white/25">Stage Timing</p>
                <StageTiming timing={rd.stage_timing_seconds} total={rd.total_elapsed_seconds} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
