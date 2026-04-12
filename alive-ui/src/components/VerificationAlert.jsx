import React from 'react'

/**
 * VerificationAlert
 * ─────────────────
 * The ⚠️ "Entering Verification Mode" amber banner.
 * Only rendered when confidence is below threshold AND
 * the pipeline is in debate or refine stage.
 *
 * Props:   none  (parent controls visibility via conditional render)
 *
 * Animation:
 *   - slide-down on mount
 *   - amber bg + amber border
 */
export function VerificationAlert() {
  return (
    <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/8 border border-amber-500/20 slide-down">
      <span className="text-2xl flex-shrink-0 mt-0.5">⚠️</span>
      <div>
        <p className="text-sm font-bold text-amber-400">Entering Verification Mode</p>
        <p className="text-xs text-white/40 mt-0.5 leading-relaxed">
          Confidence below threshold — running multi-agent verification pipeline
        </p>
      </div>
    </div>
  )
}
