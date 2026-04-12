import React, { useRef, useEffect, useState } from 'react'
import { clsx } from 'clsx'
import { Sparkles, Swords, ScanSearch, ChevronDown, ChevronUp } from 'lucide-react'

const META = {
  A: {
    icon: Sparkles,
    label: 'Reasoning',
    gradient: 'from-violet-500 to-purple-600',
    bubble: 'bg-violet-500/10 border-violet-500/25',
    nameColor: 'text-violet-300',
    align: 'left',
  },
  B: {
    icon: Swords,
    label: 'Critical',
    gradient: 'from-rose-500 to-red-600',
    bubble: 'bg-rose-500/10 border-rose-500/25',
    nameColor: 'text-rose-300',
    align: 'right',
  },
  C: {
    icon: ScanSearch,
    label: 'Fact-checker',
    gradient: 'from-cyan-500 to-sky-600',
    bubble: 'bg-cyan-500/10 border-cyan-500/25',
    nameColor: 'text-cyan-300',
    align: 'left',
  },
}

function AgentBubble({ msg }) {
  const m = META[msg.agent] ?? META.A
  const Icon = m.icon
  const isRight = m.align === 'right'

  return (
    <div className={clsx('flex gap-2.5 fade-up', isRight && 'flex-row-reverse')}>
      {/* Avatar */}
      <div className={clsx(
        'flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center bg-gradient-to-br',
        m.gradient
      )}>
        <Icon size={14} className="text-white" />
      </div>

      {/* Bubble */}
      <div className={clsx(
        'max-w-[72%] px-3.5 py-2.5 rounded-2xl border text-sm leading-relaxed',
        m.bubble,
        isRight ? 'rounded-tr-sm' : 'rounded-tl-sm',
      )}>
        <div className={clsx('text-[10px] font-bold mb-1 flex items-center gap-1.5', m.nameColor)}>
          {msg.name}
          <span className="opacity-40 font-normal">· {m.label}</span>
        </div>
        <p className="text-white/75">{msg.content}</p>
        <p className="text-[9px] text-white/20 font-mono mt-1.5 text-right">{msg.time}</p>
      </div>
    </div>
  )
}

function ConsensusBar() {
  return (
    <div className="mt-2 p-3 rounded-xl bg-cyan-500/8 border border-cyan-500/20 fade-up">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-cyan-400 font-semibold">✦ Consensus forming...</span>
      </div>
      <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 consensus-fill" />
      </div>
    </div>
  )
}

export function AgentDebate({ messages, isActive, transcript }) {
  const [open, setOpen] = useState(false)
  const bottomRef = useRef(null)
  const display = isActive ? messages : (transcript ?? [])

  // Auto-open when first message arrives
  useEffect(() => {
    if (isActive && messages.length > 0 && !open) setOpen(true)
  }, [isActive, messages.length])

  // Auto-scroll
  useEffect(() => {
    if (open && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length, open])

  if (display.length === 0 && !isActive) return null

  // Check if all 3 agents have responded (9 messages total)
  const allDone = !isActive && display.length >= 9

  return (
    <div className="glass rounded-2xl overflow-hidden fade-up">
      {/* Header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/[0.025] transition-colors"
      >
        <div className="flex items-center gap-3">
          {/* Stacked avatars */}
          <div className="flex -space-x-1.5">
            {['A','B','C'].map(a => {
              const m = META[a]; const I = m.icon
              return (
                <div key={a} className={clsx(
                  'w-7 h-7 rounded-lg flex items-center justify-center bg-gradient-to-br border-2 border-[#06060f]',
                  m.gradient
                )}>
                  <I size={12} className="text-white" />
                </div>
              )
            })}
          </div>

          <div className="text-left">
            <p className="text-sm font-semibold text-white/80">Multi-Agent Debate</p>
            <p className="text-xs text-white/30">{display.length} messages</p>
          </div>

          {isActive && (
            <span className="flex items-center gap-1.5 text-[10px] text-amber-400 bg-amber-500/12 border border-amber-500/25 px-2 py-0.5 rounded-full font-bold">
              <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse" />
              LIVE
            </span>
          )}
        </div>

        {open
          ? <ChevronUp size={14} className="text-white/25" />
          : <ChevronDown size={14} className="text-white/25" />
        }
      </button>

      {/* Messages */}
      {open && (
        <div className="border-t border-white/[0.05] p-4 max-h-80 overflow-y-auto flex flex-col gap-3">
          {display.map((msg, i) => <AgentBubble key={i} msg={msg} />)}

          {/* Typing indicator */}
          {isActive && messages.length > 0 && messages.length < 9 && (
            <div className="flex items-center gap-2 text-white/30 text-sm pl-10">
              <span className="dot-bounce" />
              <span className="dot-bounce" />
              <span className="dot-bounce" />
              <span className="text-xs ml-1">Agents deliberating...</span>
            </div>
          )}

          {/* Consensus bar — shown when all agents done during live */}
          {isActive && messages.length >= 9 && <ConsensusBar />}

          <div ref={bottomRef} />
        </div>
      )}
    </div>
  )
}
