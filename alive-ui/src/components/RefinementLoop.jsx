import React, { useState, useEffect, useRef } from 'react'
import { clsx } from 'clsx'
import { RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'

/**
 * RefinementLoop
 * ──────────────
 * Visualizes the iterative refinement process.
 * - Orbit animation (two counter-rotating rings + orbiting dot)
 * - Iteration track: 3 nodes showing done / active / pending
 * - Score delta labels per completed iteration
 * - Auto-advances iteration every 1.8s when isRunning=true
 *
 * Props:
 *   isRunning   boolean   — drives the auto-advance simulation
 *   initialScore number   — starting confidence score
 */

// Simulated score gains per iteration
const GAINS = [13, 9, 7]

function OrbitRing({ isRunning }) {
  return (
    <div className="relative w-20 h-20 flex items-center justify-center mx-auto">
      {/* Outer ring CW */}
      <div className={clsx(
        'absolute inset-0 rounded-full border border-violet-500/25 transition-all duration-500',
        isRunning ? 'spin-slow' : 'opacity-40'
      )} />
      {/* Inner ring CCW */}
      <div className={clsx(
        'absolute inset-3 rounded-full border border-fuchsia-500/20 transition-all duration-500',
        isRunning ? 'spin-reverse' : 'opacity-30'
      )} />
      {/* Center icon */}
      <div className="relative z-10 w-9 h-9 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600
        flex items-center justify-center shadow-lg shadow-violet-500/30">
        <RefreshCw
          size={15}
          className={clsx('text-white transition-all', isRunning ? 'spin-med' : 'opacity-60')}
        />
      </div>
      {/* Orbiting dot — only when running */}
      {isRunning && (
        <div className="absolute inset-0 orbit-cw" style={{ transformOrigin: 'center' }}>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1
            w-2 h-2 rounded-full bg-violet-400 shadow-sm shadow-violet-400/60" />
        </div>
      )}
    </div>
  )
}

function IterNode({ num, status, score, prevScore }) {
  const isDone    = status === 'done'
  const isActive  = status === 'active'
  const isPending = status === 'pending'
  const delta     = isDone && prevScore != null && score != null ? score - prevScore : null

  return (
    <div className="flex flex-col items-center gap-1.5">
      {/* Node circle */}
      <div
        className={clsx(
          'w-12 h-12 rounded-2xl border-2 flex items-center justify-center',
          'text-sm font-bold transition-all duration-500',
          isDone   && 'border-violet-500/55 bg-violet-500/15 text-violet-300',
          isActive && 'border-fuchsia-400/70 bg-fuchsia-500/15 text-white scale-110',
          isPending && 'border-white/8 bg-white/3 text-white/20',
        )}
        style={isActive ? {
          boxShadow: '0 0 0 2px rgba(232,121,249,0.5), 0 0 16px rgba(232,121,249,0.25)',
        } : {}}
      >
        {isDone ? '✓' : num}
      </div>

      {/* Score */}
      <span className={clsx(
        'text-[10px] font-mono font-semibold transition-colors',
        isDone   && 'text-violet-400',
        isActive && 'text-fuchsia-400',
        isPending && 'text-white/20',
      )}>
        {score != null ? `${score}%` : '—'}
      </span>

      {/* Delta badge */}
      {delta != null && (
        <span className="text-[9px] font-mono text-emerald-400 fade-in">
          +{delta}
        </span>
      )}
    </div>
  )
}

export function RefinementLoop({ isRunning = false, initialScore = 42 }) {
  const [open, setOpen]           = useState(true)
  const [iteration, setIteration] = useState(0)   // 0 = not started, 1–3 = active/done
  const [scores, setScores]       = useState([initialScore])
  const timerRef                  = useRef(null)

  // Auto-advance when isRunning flips to true
  useEffect(() => {
    if (!isRunning) {
      // Reset when stopped
      setIteration(0)
      setScores([initialScore])
      clearInterval(timerRef.current)
      return
    }

    setIteration(1) // kick off first iteration immediately

    timerRef.current = setInterval(() => {
      setIteration(prev => {
        if (prev >= 3) {
          clearInterval(timerRef.current)
          return prev
        }
        return prev + 1
      })
      setScores(prev => {
        const gain = GAINS[prev.length - 1] !== undefined ? GAINS[prev.length - 1] : 5
        const next = Math.min(96, prev[prev.length - 1] + gain)
        return [...prev, next]
      })
    }, 1800)

    return () => clearInterval(timerRef.current)
  }, [isRunning, initialScore])

  const getStatus = (n) => {
    if (n < iteration)  return 'done'
    if (n === iteration && isRunning) return 'active'
    if (n === iteration && !isRunning && iteration > 0) return 'done'
    return 'pending'
  }

  const isDone = iteration >= 3 || (!isRunning && iteration > 0)

  return (
    <div className={clsx(
      'rounded-2xl border overflow-hidden transition-all duration-500',
      isRunning
        ? 'bg-fuchsia-500/5 border-fuchsia-500/20'
        : 'bg-white/[0.032] border-white/[0.07]'
    )}>
      {/* ── Header ── */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/[0.025] transition-colors"
      >
        <div className="flex items-center gap-3">
          <RefreshCw
            size={14}
            className={clsx(
              'transition-colors',
              isRunning ? 'text-fuchsia-400 spin-med' : 'text-white/35'
            )}
          />
          <div className="text-left">
            <p className="text-sm font-semibold text-white/80">Refinement Loop</p>
            <p className="text-xs text-white/30">
              {isRunning ? `Iteration ${iteration} of 3` : iteration > 0 ? `Completed ${iteration} iteration${iteration > 1 ? 's' : ''}` : 'Not started'}
            </p>
          </div>

          {/* Status badge */}
          {isRunning && (
            <span className="flex items-center gap-1.5 text-[10px] text-fuchsia-400
              bg-fuchsia-500/12 border border-fuchsia-500/25 px-2 py-0.5 rounded-full font-bold">
              <span className="w-1.5 h-1.5 bg-fuchsia-400 rounded-full animate-pulse" />
              ACTIVE
            </span>
          )}
          {isDone && !isRunning && iteration > 0 && (
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10
              border border-emerald-500/25 px-2 py-0.5 rounded-full font-bold">
              Done
            </span>
          )}
        </div>

        {open
          ? <ChevronUp size={14} className="text-white/25" />
          : <ChevronDown size={14} className="text-white/25" />
        }
      </button>

      {/* ── Body ── */}
      {open && (
        <div className="border-t border-white/[0.05] p-5 flex flex-col gap-5">

          {/* Orbit visual */}
          <OrbitRing isRunning={isRunning} />

          {/* Iteration track */}
          <div className="flex items-center gap-2">
            {[1, 2, 3].map(n => (
              <React.Fragment key={n}>
                <IterNode
                  num={n}
                  status={getStatus(n)}
                  score={scores[n]}
                  prevScore={scores[n - 1]}
                />
                {n < 3 && (
                  <div className={clsx(
                    'flex-1 h-px rounded-full transition-all duration-500',
                    n < iteration ? 'bg-violet-500/40' : 'bg-white/8'
                  )} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Score delta log */}
          {iteration > 0 && (
            <div className="flex flex-col gap-1 pt-1 border-t border-white/[0.05]">
              <p className="text-[9px] font-mono text-white/25 uppercase tracking-widest mb-1">
                Score Log
              </p>
              {Array.from({ length: Math.min(iteration, 3) }, (_, i) => i + 1).map(n => {
                const from = scores[n - 1]
                const to   = scores[n]
                const inProg = n === iteration && isRunning
                return (
                  <div key={n} className="flex items-center gap-2 text-[10px] font-mono text-white/35">
                    <span className="text-white/20">Iter {n}</span>
                    <span>{from}%</span>
                    <span className="text-white/15">→</span>
                    {inProg
                      ? <span className="text-fuchsia-400">refining...</span>
                      : to != null
                        ? <><span className="text-white/50">{to}%</span>
                           <span className="text-emerald-400 ml-1">+{to - from}pts</span></>
                        : null
                    }
                  </div>
                )
              })}
            </div>
          )}

          {/* Idle hint */}
          {!isRunning && iteration === 0 && (
            <p className="text-[10px] text-white/20 text-center font-mono">
              Activates when confidence &lt; 75%
            </p>
          )}
        </div>
      )}
    </div>
  )
}
