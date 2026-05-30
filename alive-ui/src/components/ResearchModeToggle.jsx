import React from 'react'
import { clsx } from 'clsx'
import { FlaskConical } from 'lucide-react'

/**
 * ResearchModeToggle — Upgrade 10
 * Small toggle button that enables/disables research mode.
 * When enabled, the backend returns full debug data and the
 * ResearchDashboard becomes visible.
 */
export function ResearchModeToggle({ enabled, onToggle }) {
  return (
    <button
      onClick={onToggle}
      title={enabled ? 'Disable research mode' : 'Enable research mode'}
      className={clsx(
        'flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition',
        enabled
          ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
          : 'border-white/8 bg-white/5 text-white/30 hover:text-white/60',
      )}
    >
      <FlaskConical size={12} />
      Research
    </button>
  )
}
