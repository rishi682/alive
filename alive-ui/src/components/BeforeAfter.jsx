import React, { useState } from 'react'
import { clsx } from 'clsx'
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'

/**
 * BeforeAfter
 * ───────────
 * Split view showing initial (faded) vs refined (highlighted) answer.
 * Collapsible. Only shown when path = 'verified'.
 *
 * Props:
 *   initialAnswer  string
 *   refinedAnswer  string
 *   memorySource   string | undefined  — which memory entry influenced the answer
 */
export function BeforeAfter({ initialAnswer, refinedAnswer, memorySource }) {
  const [open, setOpen] = useState(false)

  if (!initialAnswer || !refinedAnswer) return null

  return (
    <div className="rounded-2xl border bg-white/[0.025] border-white/[0.07] overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/[0.03] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-white/30 bg-white/5 px-2 py-0.5 rounded-full">Before</span>
            <ArrowRight size={11} className="text-white/20" />
            <span className="text-[10px] font-bold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/25">After</span>
          </div>
          <p className="text-sm font-semibold text-white/70">Answer Comparison</p>
          {memorySource && (
            <span className="text-[10px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full font-semibold">
              💾 Memory influenced
            </span>
          )}
        </div>
        {open ? <ChevronUp size={14} className="text-white/25" /> : <ChevronDown size={14} className="text-white/25" />}
      </button>

      {open && (
        <div className="border-t border-white/[0.05] p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Before */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider">Initial Response</span>
              <span className="text-[9px] text-white/20 bg-white/5 px-1.5 py-0.5 rounded-full">Unverified</span>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-xs text-white/35 leading-relaxed line-clamp-6">{initialAnswer}</p>
            </div>
          </div>

          {/* After */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-violet-400 uppercase tracking-wider">Refined Response</span>
              <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20">Verified</span>
            </div>
            <div className="p-4 rounded-xl bg-violet-500/5 border border-violet-500/20"
              style={{ boxShadow: '0 0 20px rgba(139,92,246,0.08)' }}>
              <p className="text-xs text-white/75 leading-relaxed line-clamp-6">{refinedAnswer}</p>
            </div>
            {memorySource && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-500/8 border border-blue-500/20">
                <span className="text-base">💾</span>
                <div>
                  <p className="text-[10px] font-bold text-blue-400">Memory Influenced Answer</p>
                  <p className="text-[9px] text-white/30 mt-0.5">
                    Context from: "{memorySource}"
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
