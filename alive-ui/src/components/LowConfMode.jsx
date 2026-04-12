import React from 'react'
import { clsx } from 'clsx'
import { AlertTriangle, ShieldAlert } from 'lucide-react'

/**
 * LowConfBanner
 * ─────────────
 * Full-width amber alert shown when confidence < 75.
 * Slides in, amber tint, ⚠️ icon.
 *
 * Props:  none — parent controls visibility
 */
export function LowConfBanner() {
  return (
    <div className="flex items-start gap-3 p-4 rounded-2xl border
      bg-amber-500/8 border-amber-500/25 transition-all duration-300">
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

/**
 * LowConfStageBanner
 * ──────────────────
 * Replaces the normal stage banner when in low-conf mode.
 * Shows amber color scheme + current confidence score.
 *
 * Props:
 *   score   number   current confidence score
 *   label   string   stage description text
 */
export function LowConfStageBanner({ score, label = 'Multi-agent debate active...' }) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl border
      bg-amber-500/8 border-amber-500/20 transition-all duration-500">

      {/* Icon */}
      <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25
        flex items-center justify-center flex-shrink-0">
        <ShieldAlert size={20} className="text-amber-400" />
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-amber-400">{label}</p>
        <div className="flex items-center gap-1.5 mt-1">
          <span className="text-[10px] text-amber-400/60 font-mono">
            3 agents deliberating
          </span>
          <span className="flex gap-0.5">
            {[0,1,2].map(i => (
              <span key={i} className="w-1 h-1 rounded-full bg-amber-400/50" />
            ))}
          </span>
        </div>
      </div>

      {/* Score */}
      <div className="flex-shrink-0 text-right">
        <p className="text-xl font-black font-mono text-amber-400">{score}%</p>
        <p className="text-[9px] text-white/25 font-mono uppercase tracking-wider">Confidence</p>
      </div>
    </div>
  )
}

/**
 * LowConfModeWrapper
 * ──────────────────
 * Wraps content with a subtle amber border glow when in low-conf mode.
 * Purely visual container.
 *
 * Props:
 *   active    boolean
 *   children  ReactNode
 */
export function LowConfModeWrapper({ active, children }) {
  return (
    <div className={clsx(
      'rounded-2xl transition-all duration-700',
      active && 'ring-1 ring-amber-500/20 shadow-[0_0_40px_rgba(245,158,11,0.06)]'
    )}>
      {children}
    </div>
  )
}
