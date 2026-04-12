import React, { useState } from 'react'
import { clsx } from 'clsx'
import { CheckCircle2, Zap, Copy, Check, RotateCcw, Info } from 'lucide-react'
import { ConfidenceMeter, ConfidencePill } from './ConfidenceMeter'
import { AgentDebate } from './AgentDebate'

export function AnswerCard({ result, onReset }) {
  const [copied, setCopied] = useState(false)
  if (!result) return null

  const { answer, confidence, iterations, path, debateTranscript, stoppingReason } = result

  const copy = () => {
    navigator.clipboard.writeText(answer)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-4 scale-in">
      {/* Meta row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <ConfidencePill score={confidence} />
          {path === 'verified' ? (
            <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full font-semibold">
              <CheckCircle2 size={11} />
              Verified · {iterations} iter{iterations !== 1 ? 's' : ''}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/25 px-2.5 py-1 rounded-full font-semibold">
              <Zap size={11} />
              Direct
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={copy}
            className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/65 bg-white/5 hover:bg-white/8 border border-white/8 hover:border-white/15 px-3 py-1.5 rounded-xl transition-all"
          >
            {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 text-xs text-white/35 hover:text-white/65 bg-white/5 hover:bg-white/8 border border-white/8 hover:border-white/15 px-3 py-1.5 rounded-xl transition-all"
          >
            <RotateCcw size={11} />
            New query
          </button>
        </div>
      </div>

      {/* Confidence meter */}
      <ConfidenceMeter score={confidence} />

      {/* Answer text */}
      <div className="glass-md rounded-2xl p-5">
        <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{answer}</p>
      </div>

      {/* Stopping reason */}
      {stoppingReason && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.05]">
          <Info size={13} className="text-white/25 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-[9px] text-white/25 font-mono uppercase tracking-wider mb-0.5">
              Stopping Reason
            </p>
            <p className="text-xs text-white/45">{stoppingReason}</p>
          </div>
        </div>
      )}

      {/* Debate transcript (collapsed) */}
      {debateTranscript?.length > 0 && (
        <AgentDebate messages={[]} isActive={false} transcript={debateTranscript} />
      )}
    </div>
  )
}
