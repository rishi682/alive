import React from 'react'
import { RotateCcw, AlertTriangle, ShieldAlert } from 'lucide-react'

export function FailureCard({ result, onReset }) {
  if (!result || !['FAILURE', 'PARTIAL'].includes(result.status)) return null

  const partial = result.partial_failure || {}
  const uncertainCount = partial.uncertain_components?.length || 0
  const stableCount = partial.stable_components?.length || 0
  const unknownCount = partial.unknown_components?.length || 0

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border-2 border-rose-500/35 bg-rose-500/10 p-5">
        <div className="safe-failure-banner mb-4 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/12 px-3.5 py-2.5">
          <ShieldAlert size={15} className="text-amber-300" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">Safe failure mode activated</p>
            <p className="mt-0.5 text-[10px] text-white/45">ALIVE intentionally reduced certainty rather than bluffing through contradictions.</p>
          </div>
        </div>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/15">
            <AlertTriangle size={24} className="text-rose-300" />
          </div>
          <div>
            <p className="text-lg font-black text-rose-300">{result.status === 'PARTIAL' ? 'Partial answer only' : 'Consensus failed'}</p>
            <p className="text-xs text-white/40">
              {result.status === 'PARTIAL'
                ? 'Some components remained stable, but the full answer was not safe to claim.'
                : 'The system found unresolved contradictions and refused to overstate certainty.'}
            </p>
          </div>
        </div>

        <p className="rounded-xl border border-rose-500/20 bg-rose-500/8 p-3 text-xs leading-relaxed text-white/60">
          {result.failureReason || result.self_reflection}
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-center">
            <p className="text-xl font-black text-rose-300">{result.confidence}%</p>
            <p className="text-[10px] font-mono uppercase text-white/30">Final confidence</p>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-center">
            <p className="text-xl font-black text-rose-300">{result.agreement_score}%</p>
            <p className="text-[10px] font-mono uppercase text-white/30">Agreement</p>
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/8 p-3 text-center">
            <p className="text-lg font-black text-emerald-300">{stableCount}</p>
            <p className="text-[10px] font-mono uppercase text-white/30">Stable parts</p>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/8 p-3 text-center">
            <p className="text-lg font-black text-amber-300">{uncertainCount}</p>
            <p className="text-[10px] font-mono uppercase text-white/30">Uncertain parts</p>
          </div>
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/8 p-3 text-center">
            <p className="text-lg font-black text-rose-300">{unknownCount}</p>
            <p className="text-[10px] font-mono uppercase text-white/30">Unknown parts</p>
          </div>
        </div>
      </div>

      {(stableCount || uncertainCount || unknownCount) > 0 && (
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
          <p className="mb-3 text-[10px] font-mono uppercase tracking-wider text-white/25">Partial failure map</p>

          {partial.stable_components?.length > 0 && (
            <div className="mb-3">
              <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-emerald-300">Stable components</p>
              <div className="flex flex-col gap-2">
                {partial.stable_components.map((item, index) => (
                  <div key={index} className="rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2 text-xs text-white/65">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {partial.uncertain_components?.length > 0 && (
            <div className="mb-3">
              <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-amber-300">Uncertain components</p>
              <div className="flex flex-col gap-2">
                {partial.uncertain_components.map((item, index) => (
                  <div key={index} className="rounded-xl border border-amber-500/20 bg-amber-500/8 px-3 py-2 text-xs text-white/65">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {partial.unknown_components?.length > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-rose-300">Unknown components</p>
              <div className="flex flex-col gap-2">
                {partial.unknown_components.map((item, index) => (
                  <div key={index} className="rounded-xl border border-rose-500/20 bg-rose-500/8 px-3 py-2 text-xs text-white/65">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <button onClick={onReset} className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/50 transition hover:text-white/80">
        <RotateCcw size={13} />
        Try another question
      </button>
    </div>
  )
}
