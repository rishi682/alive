/**
 * aliveEngine.js — thin client shim
 * All logic now lives in the Python FastAPI backend (alive-api/).
 * This file only exports the memory store used by the sidebar UI.
 */

export const MEMORY_STORE = [
  { id: 1, query: 'How does quantum computing work?',   topic: 'Physics',   conf: 91, time: '2h ago',  verified: true  },
  { id: 2, query: 'Explain transformer architecture',   topic: 'AI/ML',     conf: 87, time: '5h ago',  verified: true  },
  { id: 3, query: 'What is dark matter?',               topic: 'Cosmology', conf: 74, time: '1d ago',  verified: false },
  { id: 4, query: 'How does CRISPR gene editing work?', topic: 'Biology',   conf: 89, time: '2d ago',  verified: true  },
]

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

/**
 * Run the full ALIVE pipeline via the Python backend.
 * Returns the raw result object the pipeline produces.
 */
export async function runALIVEQuery(query, researchMode = false) {
  const res = await fetch(`${API_BASE}/api/alive/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, research_mode: researchMode }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.detail || `HTTP ${res.status}`)
  }

  return res.json()
}
