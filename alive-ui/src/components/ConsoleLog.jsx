import React from 'react'

/**
 * ConsoleLog
 * ──────────
 * Developer-style log panel. Shows raw pipeline output during processing.
 * Hidden when logs array is empty.
 *
 * Props:
 *   logs  LogEntry[]  — { stage: string, message: string, time: string }[]
 *
 * Behaviour:
 *   - Shows last 12 entries
 *   - Monospace font, violet stage tags, dim timestamps
 *   - Max height 144px with overflow scroll
 */
export function ConsoleLog({ logs }) {
  if (!logs.length) return null

  return (
    <div className="glass rounded-2xl p-4 max-h-36 overflow-y-auto">
      <p className="text-[9px] font-mono text-white/20 uppercase tracking-widest mb-2">
        Console
      </p>
      <div className="flex flex-col gap-0.5">
        {logs.slice(-12).map((l, i) => (
          <div key={i} className="flex items-start gap-2 text-[10px] font-mono">
            <span className="text-white/15 flex-shrink-0 tabular-nums">{l.time}</span>
            <span className="text-violet-400/60 flex-shrink-0">[{l.stage}]</span>
            <span className="text-white/45">{l.message}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
