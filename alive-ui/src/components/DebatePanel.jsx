import React, { useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'
import { Sparkles, Swords, ScanSearch, ChevronDown, ChevronUp, AlertTriangle, CheckCircle2 } from 'lucide-react'

const AGENT_META = {
  A: {
    icon: Sparkles,
    role: 'Reasoning',
    gradient: 'from-violet-500 to-purple-600',
    bubble: 'bg-violet-500/10 border-violet-500/25',
    nameColor: 'text-violet-300',
    align: 'left',
  },
  B: {
    icon: Swords,
    role: 'Critical',
    gradient: 'from-rose-500 to-red-600',
    bubble: 'bg-rose-500/10 border-rose-500/25',
    nameColor: 'text-rose-300',
    align: 'right',
  },
  C: {
    icon: ScanSearch,
    role: 'Fact-checker',
    gradient: 'from-cyan-500 to-sky-600',
    bubble: 'bg-cyan-500/10 border-cyan-500/25',
    nameColor: 'text-cyan-300',
    align: 'left',
  },
}

function AgentBubble({ msg, showConflict }) {
  const meta = AGENT_META[msg.agent] ?? AGENT_META.A
  const Icon = meta.icon
  const isRight = meta.align === 'right'

  return (
    <div className={clsx('fade-up flex gap-2.5', isRight && 'flex-row-reverse')}>
      <div
        className={clsx(
          'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br',
          meta.gradient,
          msg.isConflict && 'ring-2 ring-rose-500/60 ring-offset-1 ring-offset-[#06060f]',
        )}
      >
        <Icon size={14} className="text-white" />
      </div>

      <div className="flex max-w-[72%] flex-col gap-1">
        {msg.isConflict && showConflict && (
          <div className="fade-in flex items-center gap-1.5">
            <AlertTriangle size={10} className="text-rose-400" />
            <span className="text-[9px] font-bold uppercase tracking-wider text-rose-400">Conflict detected</span>
          </div>
        )}

        <div
          className={clsx(
            'rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed transition-all duration-300',
            meta.bubble,
            isRight ? 'rounded-tr-sm' : 'rounded-tl-sm',
            msg.isConflict && 'border-rose-500/50 shadow-sm shadow-rose-500/15',
          )}
        >
          <div className={clsx('mb-1 flex items-center gap-1.5 text-[10px] font-bold', meta.nameColor)}>
            {msg.name}
            <span className="font-normal opacity-40">· {meta.role}</span>
            {msg.isConflict && <span className="text-rose-400 opacity-80">!</span>}
          </div>
          <p className="text-xs leading-relaxed text-white/75">{msg.content}</p>
          <p className="mt-1.5 text-right font-mono text-[9px] text-white/20">{msg.time}</p>
        </div>
      </div>
    </div>
  )
}

function ConflictAlert({ conflictCount, conflictReasons }) {
  const visibleReasons = (conflictReasons || []).filter(Boolean).slice(0, 3)

  return (
    <div className="contradiction-flash rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 fade-up">
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={14} className="mt-0.5 flex-shrink-0 text-rose-400" />
        <div className="flex-1">
          <p className="text-xs font-bold text-rose-300">Contradiction detected</p>
          <p className="mt-0.5 text-[10px] text-white/45">
            Conflict points detected: {conflictCount}. ALIVE is surfacing disagreements instead of smoothing them away.
          </p>
          {visibleReasons.length > 0 && (
            <div className="mt-2 flex flex-col gap-1.5">
              {visibleReasons.map((reason, index) => (
                <div key={`${reason}-${index}`} className="rounded-lg border border-white/[0.06] bg-black/20 px-2.5 py-2 text-[10px] leading-relaxed text-white/60">
                  {reason}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ConsensusAchieved() {
  return (
    <div className="fade-up flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
      <CheckCircle2 size={14} className="flex-shrink-0 text-emerald-400" />
      <div className="flex-1">
        <p className="text-xs font-bold text-emerald-400">Consensus achieved</p>
        <p className="mt-0.5 text-[10px] text-white/35">Conflicts were judged and the answer can move into refinement.</p>
      </div>
      <div className="h-1.5 w-20 flex-shrink-0 overflow-hidden rounded-full bg-white/8">
        <div className="consensus-fill h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" />
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 pl-10 text-white/30">
      <span className="dot-bounce" />
      <span className="dot-bounce" />
      <span className="dot-bounce" />
      <span className="ml-1 text-[10px]">Agents deliberating...</span>
    </div>
  )
}

export function DebatePanel({
  messages = [],
  isLive = false,
  conflictDetected = false,
  consensusReached = false,
  conflictCount = 0,
  conflictReasons = [],
}) {
  const [open, setOpen] = useState(true)
  const bottomRef = useRef(null)
  const showConflict = conflictDetected
  const detectedCount = conflictCount || messages.filter(message => message.isConflict).length

  useEffect(() => {
    if (isLive && messages.length > 0) setOpen(true)
  }, [isLive, messages.length])

  useEffect(() => {
    if (open && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length, open])

  return (
    <div
      className={clsx(
        'overflow-hidden rounded-2xl border transition-all duration-500',
        conflictDetected && !consensusReached
          ? 'bg-rose-500/5 border-rose-500/20'
          : consensusReached
            ? 'bg-emerald-500/5 border-emerald-500/20'
            : 'bg-white/[0.032] border-white/[0.07]',
      )}
    >
      <button onClick={() => setOpen(value => !value)} className="flex w-full items-center justify-between p-4 transition-colors hover:bg-white/[0.025]">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-1.5">
            {['A', 'B', 'C'].map(agent => {
              const meta = AGENT_META[agent]
              const Icon = meta.icon
              return (
                <div key={agent} className={clsx('flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#06060f] bg-gradient-to-br', meta.gradient)}>
                  <Icon size={12} className="text-white" />
                </div>
              )
            })}
          </div>

          <div className="text-left">
            <p className="text-sm font-semibold text-white/80">Multi-agent debate</p>
            <p className="text-xs text-white/30">
              {messages.length} messages
              {detectedCount > 0 ? ` · ${detectedCount} conflict points` : ''}
            </p>
          </div>

          {isLive && !conflictDetected && (
            <span className="flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/12 px-2 py-0.5 text-[10px] font-bold text-amber-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
              LIVE
            </span>
          )}
          {conflictDetected && !consensusReached && (
            <span className="contradiction-flash flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/12 px-2 py-0.5 text-[10px] font-bold text-rose-400">
              <AlertTriangle size={9} />
              Conflict
            </span>
          )}
          {consensusReached && (
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
              <CheckCircle2 size={9} />
              Resolved
            </span>
          )}
        </div>

        {open ? <ChevronUp size={14} className="text-white/25" /> : <ChevronDown size={14} className="text-white/25" />}
      </button>

      {open && (
        <div className="flex max-h-96 flex-col gap-3 overflow-y-auto border-t border-white/[0.05] p-4">
          {conflictDetected && (
            <ConflictAlert conflictCount={detectedCount} conflictReasons={conflictReasons} />
          )}

          {messages.map((msg, i) => (
            <AgentBubble key={`${msg.agent}-${i}`} msg={msg} showConflict={showConflict} />
          ))}

          {isLive && messages.length > 0 && messages.length < 9 && <TypingIndicator />}
          {consensusReached && <ConsensusAchieved />}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  )
}
