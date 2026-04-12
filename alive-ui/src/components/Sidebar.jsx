import React from 'react'
import { clsx } from 'clsx'
import { Cpu, Shield, Zap } from 'lucide-react'
import { MemorySidebar } from './MemorySidebar'

/**
 * StatPill
 * ────────
 * Small colored info chip used inside the sidebar.
 *
 * Props:
 *   icon   LucideIcon
 *   label  string      — mono uppercase label above value
 *   value  string      — bold display value
 *   color  'violet' | 'blue' | 'cyan'
 */
function StatPill({ icon: Icon, label, value, color }) {
  const colors = {
    violet: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
    blue:   'text-blue-400   bg-blue-500/10   border-blue-500/20',
    cyan:   'text-cyan-400   bg-cyan-500/10   border-cyan-500/20',
  }
  return (
    <div className={clsx('flex items-center gap-2.5 px-3 py-2.5 rounded-xl border', colors[color])}>
      <Icon size={13} />
      <div>
        <p className="text-[9px] opacity-45 font-mono uppercase tracking-wide">{label}</p>
        <p className="text-xs font-bold leading-tight">{value}</p>
      </div>
    </div>
  )
}

/**
 * Sidebar
 * ───────
 * Fixed-width left panel. Contains system info, model stats, and memory store.
 *
 * Props:
 *   memoryHits  MemoryItem[]  — IDs of currently retrieved memory entries
 */
export function Sidebar({ memoryHits }) {
  return (
    <aside className="lg:w-72 xl:w-80 flex-shrink-0 p-4 flex flex-col gap-4
      border-b lg:border-b-0 lg:border-r border-white/[0.05]">

      {/* About card */}
      <div className="glass rounded-2xl p-4">
        <p className="text-[9px] font-mono text-white/25 uppercase tracking-widest mb-2">
          What is ALIVE?
        </p>
        <p className="text-xs text-white/45 leading-relaxed">
          A confidence-aware AI that runs a multi-agent verification pipeline when
          uncertain — debating, refining, and verifying before answering.
        </p>
      </div>

      {/* Model stats */}
      <div className="flex flex-col gap-2">
        <StatPill icon={Cpu}    label="Model"     value="LLaMA 3 70B"    color="violet" />
        <StatPill icon={Shield} label="Threshold" value="75% confidence" color="blue"   />
        <StatPill icon={Zap}    label="Max iters" value="3 refinements"  color="cyan"   />
      </div>

      {/* Memory store — highlights retrieved entries */}
      <MemorySidebar memoryHits={memoryHits} />
    </aside>
  )
}
