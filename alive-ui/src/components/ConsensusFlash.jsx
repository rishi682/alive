import React, { useEffect, useState } from 'react'
import { clsx } from 'clsx'
import { CheckCircle2 } from 'lucide-react'

/**
 * ConsensusFlash
 * ──────────────
 * Full-screen "wow" moment overlay when consensus is reached.
 * Fades in, holds for 1.8s, fades out automatically.
 *
 * Props:
 *   show  boolean  — triggers the flash
 */
export function ConsensusFlash({ show }) {
  const [visible, setVisible] = useState(false)
  const [fading, setFading]   = useState(false)

  useEffect(() => {
    if (!show) return
    setVisible(true)
    setFading(false)
    const t1 = setTimeout(() => setFading(true), 1800)
    const t2 = setTimeout(() => setVisible(false), 2400)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [show])

  if (!visible) return null

  return (
    <div className={clsx(
      'fixed inset-0 z-[100] flex items-center justify-center pointer-events-none',
      'transition-opacity duration-600',
      fading ? 'opacity-0' : 'opacity-100'
    )}>
      {/* Radial glow backdrop */}
      <div className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 50%, rgba(16,185,129,0.12) 0%, transparent 70%)' }}
      />

      {/* Center card */}
      <div className="relative flex flex-col items-center gap-4 px-10 py-8 rounded-3xl
        bg-emerald-500/10 border border-emerald-500/40 backdrop-blur-xl
        shadow-2xl shadow-emerald-500/20 scale-in">

        {/* Pulsing ring */}
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-emerald-500/20 animate-ping scale-150" />
          <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500
            flex items-center justify-center shadow-lg shadow-emerald-500/40">
            <CheckCircle2 size={32} className="text-white" />
          </div>
        </div>

        <div className="text-center">
          <p className="text-xl font-black text-emerald-400 tracking-tight">
            Consensus Achieved
          </p>
          <p className="text-xs text-white/40 mt-1">
            All agents aligned — answer verified
          </p>
        </div>

        {/* Animated bar */}
        <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 consensus-fill" />
        </div>
      </div>
    </div>
  )
}
