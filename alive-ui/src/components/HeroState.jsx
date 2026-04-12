import React from 'react'
import { Brain } from 'lucide-react'

/**
 * HeroState
 * ─────────
 * Full-height idle screen shown before any query is submitted.
 * Purely presentational — no props, no state.
 *
 * Contains:
 *   - Animated logo with two counter-rotating orbiting dots
 *   - "Ask ALIVE" gradient heading + description
 *   - 2×2 feature grid (glass cards with hover lift)
 */
export function HeroState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-8 py-16 px-4 fade-in">

      {/* ── Animated logo ── */}
      <div className="relative flex items-center justify-center w-28 h-28">
        {/* Ambient glow behind card */}
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-violet-500/20 to-blue-600/20 blur-3xl scale-150" />

        {/* Logo card */}
        <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-violet-600 to-blue-600
          flex items-center justify-center shadow-2xl shadow-violet-500/30">
          <Brain size={40} className="text-white" />

          {/* Clockwise orbit dot */}
          <div className="absolute inset-0 orbit-cw" style={{ transformOrigin: 'center' }}>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1.5
              w-2.5 h-2.5 rounded-full bg-violet-300/80" />
          </div>

          {/* Counter-clockwise orbit dot */}
          <div className="absolute inset-0 orbit-ccw" style={{ transformOrigin: 'center' }}>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1.5
              w-2 h-2 rounded-full bg-blue-300/80" />
          </div>
        </div>
      </div>

      {/* ── Heading ── */}
      <div className="text-center max-w-md">
        <h2 className="text-3xl font-black gradient-text mb-3">Ask ALIVE</h2>
        <p className="text-sm text-white/40 leading-relaxed">
          An AI that knows when it doesn't know. Low-confidence answers trigger a full
          multi-agent debate before responding.
        </p>
      </div>

      {/* ── Feature grid ── */}
      <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
        {[
          { icon: '🧠', label: 'Multi-agent debate',   sub: 'Reasoning · Critical · Fact-checker' },
          { icon: '🔄', label: 'Iterative refinement', sub: 'Up to 3 improvement loops'           },
          { icon: '💾', label: 'Memory retrieval',     sub: 'Past verified answers'               },
          { icon: '📊', label: 'Confidence scoring',   sub: 'Transparent uncertainty'             },
        ].map(f => (
          <div
            key={f.label}
            className="glass p-3.5 rounded-2xl hover:bg-white/[0.05] hover:-translate-y-0.5
              transition-all duration-200 cursor-default"
          >
            <span className="text-xl">{f.icon}</span>
            <p className="text-xs font-semibold text-white/70 mt-2">{f.label}</p>
            <p className="text-[10px] text-white/30 mt-0.5">{f.sub}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
