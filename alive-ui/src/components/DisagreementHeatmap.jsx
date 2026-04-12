import React, { useState } from 'react'
import { clsx } from 'clsx'
import { AlertTriangle, ChevronDown, ChevronUp, Flame } from 'lucide-react'

export function DisagreementHeatmap({ heatmap }) {
  const [open, setOpen] = useState(false)
  if (!heatmap) return null

  const stable = heatmap.stable_components || heatmap.stable_parts || []
  const uncertain = heatmap.uncertain_components || heatmap.unstable_parts || []
  const conflicts = heatmap.conflicts || []
  const primary = heatmap.primary_conflict
  const severity = primary?.severity || heatmap.conflict_severity || 'none'

  const severityColor = {
    none: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    low: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    medium: 'text-orange-300 bg-orange-500/10 border-orange-500/25',
    high: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
  }[severity] || 'text-amber-300 bg-amber-500/10 border-amber-500/25'

  return (
    <div className={clsx(
      'overflow-hidden rounded-2xl border transition',
      uncertain.length > 0 ? 'border-rose-500/20 bg-rose-500/5' : 'border-emerald-500/20 bg-emerald-500/5',
    )}>
      <button onClick={() => setOpen(value => !value)} className="flex w-full items-center justify-between p-4 text-left">
        <div className="flex items-center gap-3">
          <Flame size={14} className={uncertain.length > 0 ? 'text-rose-300' : 'text-emerald-300'} />
          <div>
            <p className="text-sm font-semibold text-white/80">Contradiction Engine</p>
            <p className="text-xs text-white/30">{stable.length} stable · {uncertain.length} uncertain · {conflicts.length} classified conflicts</p>
          </div>
          <span className={clsx('rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase', severityColor)}>
            {severity}
          </span>
        </div>
        {open ? <ChevronUp size={14} className="text-white/25" /> : <ChevronDown size={14} className="text-white/25" />}
      </button>

      {open && (
        <div className="border-t border-white/[0.05] p-4">
          {primary && (
            <div className="mb-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
              <p className="mb-1 text-[10px] font-mono uppercase tracking-wider text-white/25">Primary conflict</p>
              <p className="text-xs font-semibold text-white/70">{primary.conflict_type?.replace(/_/g, ' ')}</p>
              <p className="mt-1 text-xs leading-relaxed text-white/50">{primary.explanation}</p>
            </div>
          )}

          {stable.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-emerald-300">Stable components</p>
              <div className="flex flex-col gap-2">
                {stable.map((item, index) => (
                  <div key={index} className="rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2 text-xs leading-relaxed text-white/65">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {uncertain.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-rose-300">Uncertain components</p>
              <div className="flex flex-col gap-2">
                {uncertain.map((item, index) => (
                  <div key={index} className="rounded-xl border border-rose-500/20 bg-rose-500/8 px-3 py-2 text-xs leading-relaxed text-white/65">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {conflicts.length > 0 && (
            <div>
              <p className="mb-2 text-[10px] font-mono uppercase tracking-wider text-orange-300">Classified conflicts</p>
              <div className="flex flex-col gap-2">
                {conflicts.slice(0, 6).map((conflict, index) => (
                  <div key={index} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                    <div className="mb-1 flex items-center gap-2">
                      <AlertTriangle size={11} className="text-orange-300" />
                      <span className="text-xs font-semibold text-white/70">{conflict.conflict_type?.replace(/_/g, ' ')}</span>
                      <span className="text-[10px] font-mono text-white/25">{conflict.severity}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-white/50">{conflict.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
