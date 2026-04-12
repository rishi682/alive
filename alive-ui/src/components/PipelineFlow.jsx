import React, { useState } from 'react'
import { clsx } from 'clsx'
import { Search, Cpu, Gauge, GitBranch, MessageSquare, RefreshCw, CheckCircle } from 'lucide-react'

const NODES = [
  { id: 'query',    label: 'Query',      icon: Search,        hex: '#60a5fa', lowOnly: false, decision: false },
  { id: 'generate', label: 'LLaMA',      icon: Cpu,           hex: '#a78bfa', lowOnly: false, decision: false },
  { id: 'estimate', label: 'Confidence', icon: Gauge,         hex: '#818cf8', lowOnly: false, decision: true  },
  { id: 'debate',   label: 'Debate',     icon: MessageSquare, hex: '#fbbf24', lowOnly: true,  decision: false },
  { id: 'refine',   label: 'Refine',     icon: RefreshCw,     hex: '#e879f9', lowOnly: true,  decision: false },
  { id: 'answer',   label: 'Answer',     icon: CheckCircle,   hex: '#34d399', lowOnly: false, decision: false },
]

const ORDER = ['idle','query','generate','estimate','debate','refine','answer']

const TOOLTIPS = {
  query:    'User query received and tokenized',
  generate: 'LLaMA 3 70B generates initial response',
  estimate: 'Uncertainty estimation — score 0–100',
  debate:   'Multi-agent debate: Reasoning · Critical · Fact-checker',
  refine:   'Iterative refinement loop (max 3 iterations)',
  answer:   'Final verified answer returned',
}

function PipelineNode({ node, status, stopFlash, onHover, isHovered }) {
  const Icon = node.icon
  const isActive  = status === 'active'
  const isDone    = status === 'done'
  const isSkipped = status === 'skipped'
  const isPending = status === 'pending'

  const colorStyle = isDone || isActive
    ? { '--node-color': node.hex + '88', '--node-glow': node.hex + '44' }
    : {}

  return (
    <div
      className="flex flex-col items-center gap-2 cursor-default"
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div
        className={clsx(
          'relative w-11 h-11 rounded-2xl flex items-center justify-center border-2 transition-all duration-500',
          isSkipped && 'opacity-20 border-white/5 bg-white/2',
          isPending && 'border-white/8 bg-white/3 scale-100',
          isDone    && 'scale-100',
          isActive  && 'scale-110',
          isActive  && 'node-glow-pulse',
          isDone && stopFlash && node.id !== 'debate' && 'flash-emerald',
          node.id === 'debate' && isActive && 'amber-pulse',
        )}
        style={{
          ...(isDone || isActive ? {
            borderColor: node.hex + '66',
            backgroundColor: node.hex + '1a',
          } : {}),
          ...colorStyle,
        }}
      >
        {/* Icon */}
        {node.id === 'refine' && isActive
          ? <RefreshCw size={18} className="spin-med" style={{ color: node.hex }} />
          : <Icon size={18} style={{ color: isDone || isActive ? node.hex : 'rgba(255,255,255,0.18)' }} />
        }

        {/* Active ping dot */}
        {isActive && (
          <span className="absolute -top-0.5 -right-0.5 flex">
            <span className="relative flex h-2.5 w-2.5">
              <span className="ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: node.hex }} />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5"
                style={{ backgroundColor: node.hex }} />
            </span>
          </span>
        )}

        {/* Decision branch icon */}
        {node.decision && (
          <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2">
            <GitBranch size={9} style={{ color: isDone || isActive ? node.hex : 'rgba(255,255,255,0.12)' }} />
          </div>
        )}
      </div>

      {/* Label */}
      <span className={clsx(
        'text-[10px] font-semibold transition-all duration-300',
        isDone || isActive ? 'text-white/75' : 'text-white/20',
        isActive && 'text-white',
      )}>
        {node.label}
      </span>

      {/* Tooltip */}
      {isHovered && (
        <div className="absolute top-full mt-2 z-20 slide-down">
          <div className="glass px-3 py-2 rounded-xl text-[10px] text-white/60 whitespace-nowrap border"
            style={{ borderColor: node.hex + '44' }}>
            {TOOLTIPS[node.id]}
          </div>
        </div>
      )}
    </div>
  )
}

export function PipelineFlow({ currentStage, path, confidenceHistory, currentIteration, stopFlash }) {
  const [hoveredNode, setHoveredNode] = useState(null)
  const currentIdx = ORDER.indexOf(currentStage)
  const lastConf   = confidenceHistory[confidenceHistory.length - 1]

  const getStatus = (node) => {
    if (node.lowOnly && path === 'direct') return 'skipped'
    const nodeIdx = ORDER.indexOf(node.id)
    if (currentIdx > nodeIdx)  return 'done'
    if (currentIdx === nodeIdx) return 'active'
    return 'pending'
  }

  return (
    <div className="glass p-5 rounded-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <span className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
          Pipeline · ALIVE
        </span>
        {lastConf !== undefined && (
          <span className={clsx(
            'text-xs font-mono font-bold num-flash',
            lastConf >= 75 ? 'text-emerald-400' : lastConf >= 55 ? 'text-amber-400' : 'text-rose-400'
          )}>
            ⚡ {lastConf}% confidence
          </span>
        )}
      </div>

      {/* Node row */}
      <div className="flex items-start gap-1">
        {NODES.map((node, i) => {
          const status = getStatus(node)
          const isDone = status === 'done'
          const isActive = status === 'active'
          const nextNode = NODES[i + 1]

          return (
            <React.Fragment key={node.id}>
              <div className="relative flex flex-col items-center">
                <PipelineNode
                  node={node}
                  status={status}
                  stopFlash={stopFlash}
                  onHover={setHoveredNode}
                  isHovered={hoveredNode === node.id}
                />
              </div>

              {i < NODES.length - 1 && (
                <div
                  className={clsx(
                    'flex-1 h-px mt-[22px] rounded-full transition-all duration-700',
                    isActive && 'connector-flow',
                  )}
                  style={isDone || isActive
                    ? { background: `linear-gradient(90deg, ${node.hex}70, ${nextNode?.hex ?? '#fff'}40)` }
                    : { background: 'rgba(255,255,255,0.07)' }
                  }
                />
              )}
            </React.Fragment>
          )
        })}
      </div>

      {/* Confidence trajectory */}
      {confidenceHistory.length > 1 && (
        <div className="mt-5 pt-4 border-t border-white/[0.05]">
          <p className="text-[9px] font-mono text-white/25 uppercase tracking-widest mb-2">
            Confidence Trajectory
          </p>
          <div className="flex items-end gap-1.5 h-8">
            {confidenceHistory.map((s, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full rounded-sm transition-all duration-700 scale-in"
                  style={{
                    height: `${(s / 100) * 32}px`,
                    background: s >= 75
                      ? 'rgba(52,211,153,0.55)'
                      : s >= 55
                        ? 'rgba(251,191,36,0.55)'
                        : 'rgba(251,113,133,0.55)',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-[9px] text-white/20 font-mono">Initial</span>
            {currentIteration > 0 && (
              <span className="text-[9px] text-white/20 font-mono">Iter {currentIteration}</span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
