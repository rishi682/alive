import React, { useRef, useEffect } from 'react'
import { clsx } from 'clsx'
import { Send, X, Sparkles } from 'lucide-react'

const SUGGESTIONS = [
  'How does quantum entanglement work?',
  'Explain the Fermi Paradox',
  'How do black holes evaporate?',
  'What is consciousness?',
  'How does CRISPR work?',
]

export function QueryBox({ query, setQuery, onSubmit, isProcessing, onReset }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!ref.current) return
    ref.current.style.height = 'auto'
    ref.current.style.height = Math.min(ref.current.scrollHeight, 140) + 'px'
  }, [query])

  const submit = () => {
    if (query.trim() && !isProcessing) onSubmit(query)
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Suggestion pills */}
      {!query && !isProcessing && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.slice(0, 4).map((s, i) => (
            <button
              key={i}
              onClick={() => { setQuery(s); ref.current?.focus() }}
              className="text-xs text-white/35 bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.07] hover:border-violet-500/35 hover:text-violet-300 px-3 py-1.5 rounded-full transition-all duration-200"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className={clsx('glass-input relative', isProcessing && 'opacity-70')}>
        {isProcessing && (
          <div className="absolute inset-0 rounded-[22px] shimmer pointer-events-none" />
        )}

        <div className="flex items-start gap-3 p-4">
          {/* Icon */}
          <div className="mt-0.5 w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center flex-shrink-0">
            <Sparkles size={14} className="text-white" />
          </div>

          {/* Textarea */}
          <textarea
            ref={ref}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
            }}
            placeholder="Ask anything..."
            disabled={isProcessing}
            rows={1}
            className="flex-1 bg-transparent text-white/85 placeholder-white/20 text-sm leading-relaxed resize-none outline-none min-h-[24px] max-h-[140px]"
          />

          {/* Send / Stop */}
          {isProcessing ? (
            <button
              onClick={onReset}
              className="flex-shrink-0 mt-0.5 w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 hover:bg-rose-500/25 transition-colors"
              title="Stop"
            >
              <X size={14} />
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={!query.trim()}
              className={clsx(
                'flex-shrink-0 mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200',
                query.trim()
                  ? 'btn-primary text-white'
                  : 'bg-white/5 text-white/15 cursor-not-allowed'
              )}
            >
              <Send size={14} />
            </button>
          )}
        </div>
      </div>

      <p className="text-[10px] text-white/15 text-center font-mono">
        Enter to send · Shift+Enter for newline
      </p>
    </div>
  )
}
