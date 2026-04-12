import React from 'react'
import { clsx } from 'clsx'
import { Search, Cpu, Gauge, MessageSquare, RefreshCw, CheckCircle } from 'lucide-react'

/**
 * LiveStageBanner
 * ───────────────
 * Full-width status banner showing what the pipeline is currently doing.
 * Color, icon, and label all change per stage.
 *
 * Props:
 *   stage       string           — current pipeline stage id
 *   latestConf  number|undefined — latest confidence score (shown right side)
 *
 * Visual states (one per stage):
 *   query    → blue
 *   generate → violet
 *   estimate → indigo
 *   debate   → amber
 *   refine   → fuchsia
 *   answer   → emerald
 *
 * Animations:
 *   - Icon spins (animate-spin)
 *   - 3 bouncing dots below label
 *   - Entire banner fades up on mount
 *   - Score number uses num-flash on change
 */

const CFG = {
  query:    { label: 'Reading your query...',           icon: Search,        tw: 'text-blue-400',    bg: 'bg-blue-500/8',    border: 'border-blue-500/20'    },
  generate: { label: 'LLaMA 3 generating response...', icon: Cpu,           tw: 'text-violet-400',  bg: 'bg-violet-500/8',  border: 'border-violet-500/20'  },
  estimate: { label: 'Estimating confidence score...', icon: Gauge,         tw: 'text-indigo-400',  bg: 'bg-indigo-500/8',  border: 'border-indigo-500/20'  },
  debate:   { label: 'Multi-agent debate active...',   icon: MessageSquare, tw: 'text-amber-400',   bg: 'bg-amber-500/8',   border: 'border-amber-500/20'   },
  refine:   { label: 'Refining answer iteratively...', icon: RefreshCw,     tw: 'text-fuchsia-400', bg: 'bg-fuchsia-500/8', border: 'border-fuchsia-500/20' },
  answer:   { label: 'Finalizing verified answer...',  icon: CheckCircle,   tw: 'text-emerald-400', bg: 'bg-emerald-500/8', border: 'border-emerald-500/20' },
}

export function LiveStageBanner({ stage, latestConf }) {
  const cfg  = CFG[stage] ?? CFG.query
  const Icon = cfg.icon

  return (
    <div className={clsx(
      'flex items-center gap-4 p-4 rounded-2xl border fade-up transition-all duration-500',
      cfg.bg, cfg.border
    )}>
      {/* Spinning stage icon */}
      <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/8
        flex items-center justify-center flex-shrink-0">
        <Icon size={20} className={clsx(cfg.tw, 'animate-spin')} />
      </div>

      {/* Label + bouncing dots */}
      <div className="flex-1 min-w-0">
        <p className={clsx('text-sm font-semibold', cfg.tw)}>{cfg.label}</p>
        <div className={clsx('flex items-center gap-1 mt-1.5', cfg.tw)}>
          <span className="dot-bounce" />
          <span className="dot-bounce" />
          <span className="dot-bounce" />
        </div>
      </div>

      {/* Confidence readout — only when score is available */}
      {latestConf !== undefined && (
        <div className="flex-shrink-0 text-right">
          <p className={clsx('text-xl font-black font-mono num-flash', cfg.tw)}>
            {latestConf}%
          </p>
          <p className="text-[9px] text-white/25 font-mono uppercase tracking-wider">
            Confidence
          </p>
        </div>
      )}
    </div>
  )
}
