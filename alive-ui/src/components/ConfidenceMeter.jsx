import React, { useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'

function getTier(score) {
  if (score >= 75) return 'high'
  if (score >= 55) return 'mid'
  return 'low'
}

const TIER_CFG = {
  high: {
    badge: 'Verified',
    label: 'HIGH',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/25',
    barFrom: '#10b981',
    barTo: '#34d399',
  },
  mid: {
    badge: 'Checking',
    label: 'MEDIUM',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
    barFrom: '#f59e0b',
    barTo: '#fbbf24',
  },
  low: {
    badge: 'Debating',
    label: 'LOW',
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/25',
    barFrom: '#ef4444',
    barTo: '#fb923c',
  },
}

export function ConfidenceMeter({ score }) {
  const tier = getTier(score)
  const cfg  = TIER_CFG[tier]

  // Animate score number counting up
  const [displayed, setDisplayed] = useState(0)
  const prevRef = useRef(0)
  useEffect(() => {
    const start = prevRef.current
    const end   = score
    if (start === end) return
    const steps = 20
    const step  = (end - start) / steps
    let i = 0
    const id = setInterval(() => {
      i++
      setDisplayed(Math.round(start + step * i))
      if (i >= steps) { setDisplayed(end); clearInterval(id) }
    }, 40)
    prevRef.current = end
    return () => clearInterval(id)
  }, [score])

  return (
    <div className={clsx('flex flex-col gap-2.5 p-4 rounded-2xl border transition-all duration-700', cfg.bg, cfg.border)}>
      <div className="flex items-center justify-between">
        <span className={clsx('text-xs font-bold', cfg.color)}>{cfg.badge}</span>
        <span className={clsx('text-2xl font-black font-mono num-flash', cfg.color)}>
          {displayed}<span className="text-sm font-medium opacity-50">%</span>
        </span>
      </div>

      {/* Bar */}
      <div className="h-2 rounded-full bg-white/8 overflow-hidden">
        <div
          className="h-full rounded-full conf-bar"
          style={{
            width: `${score}%`,
            background: `linear-gradient(90deg, ${cfg.barFrom}, ${cfg.barTo})`,
          }}
        />
      </div>

      <p className={clsx('text-[9px] font-mono opacity-50', cfg.color)}>
        CONFIDENCE · {cfg.label}
      </p>
    </div>
  )
}

export function ConfidencePill({ score }) {
  const tier = getTier(score)
  const cfg  = TIER_CFG[tier]
  return (
    <span className={clsx(
      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border',
      cfg.bg, cfg.border, cfg.color
    )}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.barTo }} />
      {score}%
    </span>
  )
}
