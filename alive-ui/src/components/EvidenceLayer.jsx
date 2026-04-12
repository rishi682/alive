import React, { useState } from 'react'
import { clsx } from 'clsx'
import { ChevronDown, ChevronUp, Layers } from 'lucide-react'

export function EvidenceLayer({ layer }) {
  const [open, setOpen] = useState(false)
  if (!layer) return null

  const {
    assumptions = [],
    evidence_strength = 'moderate',
    reasoning_type = 'factual',
    epistemic_status,
    uncertainty_notes,
    stable_components = [],
  } = layer

  const strengthColor = {
    strong: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    moderate: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    weak: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
  }[evidence_strength] || 'text-amber-300 bg-amber-500/10 border-amber-500/25'

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025]">
      <button onClick={() => setOpen(value => !value)} className="flex w-full items-center justify-between p-4 text-left">
        <div className="flex items-center gap-3">
          <Layers size={14} className="text-blue-300" />
          <div>
            <p className="text-sm font-semibold text-white/80">Evidence and epistemics</p>
            <p className="text-xs text-white/30">{assumptions.length} assumptions · {evidence_strength} evidence · {reasoning_type}</p>
          </div>
          <span className={clsx('rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase', strengthColor)}>
            {evidence_strength}
          </span>
        </div>
        {open ? <ChevronUp size={14} className="text-white/25" /> : <ChevronDown size={14} className="text-white/25" />}
      </button>

      {open && (
        <div className="border-t border-white/[0.05] p-4">
          {epistemic_status && (
            <div className="mb-4 rounded-xl border border-violet-500/20 bg-violet-500/8 p-3">
              <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-violet-300">Epistemic status</p>
              <p className="text-xs font-semibold text-white/70">{epistemic_status.replace(/_/g, ' ')}</p>
            </div>
          )}

          {assumptions.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-white/25">Active assumptions</p>
              <div className="flex flex-col gap-2">
                {assumptions.map((assumption, index) => (
                  <div key={index} className="flex items-start gap-2 text-xs text-white/55">
                    <span className="mt-0.5 text-white/25">{index + 1}.</span>
                    <span>{assumption}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {stable_components.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-emerald-300">Stable evidence-backed components</p>
              <div className="flex flex-col gap-2">
                {stable_components.map((item, index) => (
                  <div key={index} className="rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2 text-xs leading-relaxed text-white/65">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {uncertainty_notes && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/8 p-3">
              <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-amber-300">Remaining uncertainty</p>
              <p className="text-xs leading-relaxed text-white/55">{uncertainty_notes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
