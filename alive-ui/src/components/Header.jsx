import React from 'react'
import { clsx } from 'clsx'
import { Brain, Github } from 'lucide-react'

/**
 * Header
 * ──────
 * Sticky top bar. Branding + live status pill + GitHub link.
 *
 * Props:
 *   isProcessing  boolean  — switches status pill amber "Processing..." vs emerald "Online"
 */
export function Header({ isProcessing }) {
  return (
    <header className="sticky top-0 z-50 flex items-center justify-between px-5 py-3.5
      border-b border-white/[0.05] bg-[#06060f]/85 backdrop-blur-xl">

      {/* ── Logo ── */}
      <div className="flex items-center gap-3">
        <div className="relative w-8 h-8">
          <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 opacity-20 blur-sm" />
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600
            flex items-center justify-center">
            <Brain size={16} className="text-white" />
          </div>
        </div>
        <div>
          <span className="text-sm font-black gradient-text tracking-tight">ALIVE</span>
          <p className="text-[9px] text-white/25 font-mono -mt-0.5">
            Adaptive LLM · Iterative Verification
          </p>
        </div>
      </div>

      {/* ── Right controls ── */}
      <div className="flex items-center gap-2">
        {/* Status pill — changes color + label based on isProcessing */}
        <div className={clsx(
          'hidden sm:flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full font-semibold border transition-all duration-500',
          isProcessing
            ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
            : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
        )}>
          <span className={clsx(
            'w-1.5 h-1.5 rounded-full animate-pulse',
            isProcessing ? 'bg-amber-400' : 'bg-emerald-400'
          )} />
          {isProcessing ? 'Processing...' : 'LLaMA 3 · Online'}
        </div>

        {/* GitHub */}
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="w-8 h-8 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center
            text-white/35 hover:text-white/65 hover:bg-white/8 transition-all"
        >
          <Github size={14} />
        </a>
      </div>
    </header>
  )
}
