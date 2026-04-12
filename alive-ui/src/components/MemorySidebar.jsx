import React, { useState, useEffect, useRef } from 'react'
import { clsx } from 'clsx'
import { Database, Clock, Tag, CheckCircle2, ChevronRight } from 'lucide-react'
import { MEMORY_STORE } from '../hooks/useALIVE'

function MemoryItem({ item, isHit, justRetrieved }) {
  return (
    <div className={clsx(
      'p-3 rounded-xl border transition-all duration-400',
      isHit
        ? 'bg-violet-500/10 border-violet-500/30'
        : 'bg-white/[0.025] border-white/[0.05] hover:bg-white/[0.04]',
      justRetrieved && 'scale-in',
    )}>
      {isHit && (
        <span className="inline-block text-[9px] font-bold text-violet-400 bg-violet-500/15 px-1.5 py-0.5 rounded-full mb-1.5 fade-in">
          RETRIEVED
        </span>
      )}
      <p className="text-xs text-white/65 leading-snug mb-2 line-clamp-2">{item.query}</p>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="flex items-center gap-1 text-[10px] text-white/25">
          <Tag size={8} />{item.topic}
        </span>
        <span className="flex items-center gap-1 text-[10px] text-white/25">
          <Clock size={8} />{item.time}
        </span>
        <span className={clsx(
          'text-[10px] font-mono font-semibold',
          item.conf >= 75 ? 'text-emerald-400' : 'text-amber-400'
        )}>
          {item.conf}%
        </span>
        {item.verified && (
          <span className="flex items-center gap-0.5 text-[10px] text-emerald-400">
            <CheckCircle2 size={8} />Verified
          </span>
        )}
      </div>
    </div>
  )
}

export function MemorySidebar({ memoryHits }) {
  const [open, setOpen] = useState(true)
  const hitIds = new Set((memoryHits ?? []).map(m => m.id))
  const prevHitIds = useRef(new Set())
  const [justRetrieved, setJustRetrieved] = useState(new Set())

  useEffect(() => {
    const newlyHit = [...hitIds].filter(id => !prevHitIds.current.has(id))
    if (newlyHit.length > 0) {
      setJustRetrieved(new Set(newlyHit))
      setTimeout(() => setJustRetrieved(new Set()), 1000)
    }
    prevHitIds.current = new Set(hitIds)
  }, [memoryHits])

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between p-4 hover:bg-white/[0.025] transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
            <Database size={14} className="text-blue-400" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-white/75">Memory Store</p>
            <p className="text-xs text-white/30">{MEMORY_STORE.length} cached entries</p>
          </div>
          {memoryHits?.length > 0 && (
            <span className="text-[10px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full font-bold fade-in">
              {memoryHits.length} retrieved
            </span>
          )}
        </div>
        <ChevronRight size={13} className={clsx(
          'text-white/25 transition-transform duration-200',
          open && 'rotate-90'
        )} />
      </button>

      {open && (
        <div className="border-t border-white/[0.05] p-3 flex flex-col gap-2">
          {MEMORY_STORE.map(item => (
            <MemoryItem
              key={item.id}
              item={item}
              isHit={hitIds.has(item.id)}
              justRetrieved={justRetrieved.has(item.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
