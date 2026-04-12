import React, { useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'

function getTier(score) {
  if (score >= 75) return 'high'
  if (score >= 55) return 'mid'
  return 'low'
}

const TIER = {
  high: {
    badge: 'Verified',
    label: 'HIGH',
    text: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/25',
    barFrom: '#10b981',
    barTo: '#34d399',
    dot: 'bg-emerald-400',
    glow: 'shadow-emerald-500/30',
  },
  mid: {
    badge: 'Checking',
    label: 'MEDIUM',
    text: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
    barFrom: '#f59e0b',
    barTo: '#fbbf24',
    dot: 'bg-amber-400',
    glow: 'shadow-amber-500/20',
  },
  low: {
    badge: 'Debating',
    label: 'LOW',
    text: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/25',
    barFrom: '#ef4444',
    barTo: '#fb923c',
    dot: 'bg-rose-400',
    glow: 'shadow-rose-500/20',
  },
}

export function ConfidenceBar({ score, prevScore = null, large = false, failureMode = false }) {
  const tier = getTier(score)
  const t = TIER[tier]

  const [displayed, setDisplayed] = useState(prevScore ?? score)
  const [glowing, setGlowing] = useState(false)
  const prevRef = useRef(prevScore ?? score)

  useEffect(() => {
    const start = prevRef.current
    const end = score
    if (start === end) return

    if (start < 75 && end >= 75) {
      setTimeout(() => {
        setGlowing(true)
        setTimeout(() => setGlowing(false), 1800)
      }, 600)
    }

    const steps = 30
    const stepSize = (end - start) / steps
    let i = 0
    const id = setInterval(() => {
      i += 1
      setDisplayed(Math.round(start + stepSize * i))
      if (i >= steps) {
        setDisplayed(end)
        clearInterval(id)
      }
    }, 30)
    prevRef.current = end
    return () => clearInterval(id)
  }, [score])

  return (
    <div
      className={clsx(
        'flex flex-col gap-2.5 rounded-2xl border p-4 transition-all duration-700',
        t.bg,
        t.border,
        glowing && `shadow-xl ${t.glow}`,
      )}
      style={glowing ? { boxShadow: `0 0 0 2px ${t.barTo}55, 0 0 40px ${t.barTo}30` } : {}}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={clsx('h-2 w-2 rounded-full', t.dot, glowing && 'animate-ping')} />
          <span className={clsx('text-xs font-bold', t.text)}>{t.badge}</span>
          {glowing && (
            <span className="fade-in rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              Threshold crossed
            </span>
          )}
        </div>
        <span className={clsx('font-mono font-black transition-all duration-300', t.text, large ? 'text-3xl' : 'text-xl', glowing && 'scale-110')}>
          {displayed}
          <span className="text-sm font-medium opacity-50">%</span>
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-white/8">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${score}%`, background: `linear-gradient(90deg, ${t.barFrom}, ${t.barTo})` }}
        />
      </div>

      <div className="flex items-center justify-between">
        <p className={clsx('text-[9px] font-mono opacity-50', t.text)}>
          CONFIDENCE · {t.label}
        </p>
        {prevScore !== null && prevScore !== score && (
          <span
            className={clsx(
              'fade-in text-[9px] font-mono font-bold',
              score > prevScore ? 'text-emerald-400' : 'text-rose-400',
            )}
          >
            {score > prevScore ? '↑' : '↓'} {Math.abs(score - prevScore)}pts
          </span>
        )}
      </div>

      {failureMode && (
        <div className="refusal-pulse mt-1 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/12 p-2.5 fade-up">
          <span className="text-base text-amber-300">!</span>
          <div>
            <p className="text-xs font-bold text-amber-300">Confidence intentionally reduced</p>
            <p className="mt-0.5 text-[10px] text-white/45">
              Unresolved contradictions remained after debate, so ALIVE refused to present a falsely stable answer.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export function ConfidencePill({ score }) {
  const t = TIER[getTier(score)]
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold', t.bg, t.border, t.text)}>
      <span className={clsx('h-1.5 w-1.5 rounded-full', t.dot)} />
      {score}%
    </span>
  )
}
