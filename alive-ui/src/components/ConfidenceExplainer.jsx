import React, { useState } from 'react'
import { ChevronDown, ChevronUp, Calculator } from 'lucide-react'

export function ConfidenceExplainer({ explainer, finalConf }) {
  const [open, setOpen] = useState(false)
  if (!explainer) return null

  const normalized = explainer.normalized || {}
  const penalties = explainer.penalties || {}

  const positiveRows = [
    ['Base support', normalized.base],
    ['Agent support', normalized.support],
    ['Agreement', normalized.agreement],
    ['Stability', normalized.stability],
    ['Evidence strength', normalized.evidence],
    ['Refinement resolution', normalized.refinement],
  ].filter(([, value]) => value != null)

  const penaltyRows = [
    ['Disagreement severity', penalties.disagreement],
    ['Unresolved issues', penalties.unresolved_issues],
    ['Assumption burden', penalties.assumptions],
    ['Memory skepticism', penalties.memory_skepticism],
    ['Difficulty penalty', penalties.difficulty],
  ].filter(([, value]) => value != null)

  return (
    <div className="overflow-hidden rounded-2xl border border-violet-500/20 bg-violet-500/5">
      <button onClick={() => setOpen(value => !value)} className="flex w-full items-center justify-between p-4 text-left">
        <div className="flex items-center gap-3">
          <Calculator size={14} className="text-violet-300" />
          <div>
            <p className="text-sm font-semibold text-white/80">Confidence breakdown</p>
            <p className="text-xs text-white/30">Normalized scoring instead of hand-tuned heuristics</p>
          </div>
        </div>
        {open ? <ChevronUp size={14} className="text-white/25" /> : <ChevronDown size={14} className="text-white/25" />}
      </button>

      {open && (
        <div className="border-t border-white/[0.05] p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-emerald-300">Positive signals</p>
              <div className="flex flex-col gap-2">
                {positiveRows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-white/45">{label}</span>
                    <span className="font-mono font-bold text-emerald-300">{Math.round(value * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-rose-300">Penalties</p>
              <div className="flex flex-col gap-2">
                {penaltyRows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-white/45">{label}</span>
                    <span className="font-mono font-bold text-rose-300">{Math.round(value * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/60">Agreement score</span>
              <span className="font-mono font-bold text-white/75">{explainer.agreement_score ?? 'n/a'}%</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-white/60">Confidence stability</span>
              <span className="font-mono font-bold text-white/75">{explainer.confidence_stability ?? 'n/a'}%</span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
              <span className="font-semibold text-white/70">Final confidence</span>
              <span className="text-base font-black text-violet-300">{finalConf}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
