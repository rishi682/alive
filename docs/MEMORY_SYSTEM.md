# ALIVE — Memory System

## Overview

ALIVE has a three-layer memory system:
1. **Static memory** — 4 hardcoded reference entries (in-memory)
2. **Dynamic failure clusters** — learned failure patterns (in-memory + SQLite)
3. **Persistent query history** — all past queries and results (SQLite)

---

## Layer 1: Static Memory

### Definition
```python
MEMORY_STORE = [
    {"id": 1, "query": "How does quantum computing work?",   "topic": "Physics",   "conf": 91, "verified": True},
    {"id": 2, "query": "Explain transformer architecture",   "topic": "AI/ML",     "conf": 87, "verified": True},
    {"id": 3, "query": "What is dark matter?",               "topic": "Cosmology", "conf": 74, "verified": False},
    {"id": 4, "query": "How does CRISPR gene editing work?", "topic": "Biology",   "conf": 89, "verified": True},
]
```

### Indexing
At startup, each entry is pre-embedded:
```python
_indexed_memory = [
    {**entry, "embedding": _text_to_embedding(f"{entry['query']} {entry['topic']}")}
    for entry in MEMORY_STORE
]
```

### Retrieval
```python
def get_memory_context(query: str) -> dict:
    q_emb = _text_to_embedding(query)
    hits = sorted(
        [{**e, "similarity": cosine_similarity(q_emb, e["embedding"])} for e in _indexed_memory],
        key=lambda x: x["similarity"], reverse=True,
    )
    hits = [h for h in hits if h["similarity"] >= 0.16][:2]
```

**Threshold:** 0.16 cosine similarity (low — designed to catch broad topic matches)
**Max hits:** 2

### UI Display
The static memory store is also displayed in the sidebar (`Sidebar` component in `App.jsx`). Entries are highlighted when they match the current query's topic.

---

## Layer 2: Dynamic Failure Clusters

### Purpose
Learn from past failures. When the system fails on a topic, future similar queries receive a skepticism penalty.

### In-Memory Structure
```python
_failure_memory = {
    "clusters": [
        {
            "id": 1,
            "topic": "quantum / computing / entanglement",
            "centroid": {"quantum": 1.0, "computing": 0.8, ...},  # embedding dict
            "queries": ["query 1", "query 2"],
            "failures": 3,
            "skepticism": 0.21,  # 0.08 to 0.32
            "last_analysis": {...}
        }
    ],
    "next_id": 2
}
```

### Cluster Creation
```python
def record_failure_pattern(query: str, analysis: dict) -> None:
    emb = _text_to_embedding(query)
    
    # Find similar existing cluster
    candidates = sorted(
        [{"cluster": c, "similarity": cosine_similarity(emb, c["centroid"])}
         for c in _failure_memory["clusters"]],
        key=lambda x: x["similarity"], reverse=True,
    )
    
    if candidates and candidates[0]["similarity"] >= 0.62:
        # Update existing cluster
        c = candidates[0]["cluster"]
        c["queries"].append(query)
        c["failures"] += 1
        c["skepticism"] = clamp(c["skepticism"] + 0.05, 0.08, 0.32)
        c["last_analysis"] = analysis
    else:
        # Create new cluster
        initial_skepticism = 0.16 + analysis.get("avgSeverity", 0) * 0.12
        _failure_memory["clusters"].append({
            "id": _failure_memory["next_id"],
            "topic": _topic_label(query),
            "centroid": emb,
            "queries": [query],
            "failures": 1,
            "skepticism": initial_skepticism,
        })
        _failure_memory["next_id"] += 1
```

**Merge threshold:** 0.62 cosine similarity
**Skepticism increment:** +0.05 per failure
**Skepticism range:** 0.08 to 0.32
**Initial skepticism:** `0.16 + avgSeverity × 0.12`

### Skepticism Boost Computation
```python
cluster_hits = sorted(
    [{**c, "similarity": cosine_similarity(q_emb, c["centroid"])}
     for c in _failure_memory["clusters"]],
    key=lambda x: x["similarity"], reverse=True,
)
cluster_hits = [c for c in cluster_hits if c["similarity"] >= 0.3][:2]

skepticism_boost = round(
    clamp(average([c["similarity"] * c["skepticism"] for c in cluster_hits]), 0, 0.32) * 100
)
```

**Cluster retrieval threshold:** 0.30 cosine similarity
**Max clusters:** 2
**Boost range:** 0–32 (percentage points)

The skepticism boost is applied as a penalty in the confidence engine:
```python
memory_penalty = clamp(skepticism_boost / 100)
# Applied as: - memory_penalty * 0.06
```

---

## Layer 3: Persistent Query History (SQLite)

### Database Location
`alive-api/alive_memory.db` (auto-created on first run)

### Schema

#### `memory_entries` table
```sql
CREATE TABLE memory_entries (
    id TEXT PRIMARY KEY,              -- UUID
    query TEXT NOT NULL,
    reframed_question TEXT DEFAULT '',
    answer TEXT DEFAULT '',
    confidence INTEGER DEFAULT 0,
    status TEXT DEFAULT 'UNKNOWN',    -- SUCCESS|PARTIAL|FAILURE
    query_type TEXT DEFAULT 'factual',
    difficulty TEXT DEFAULT 'MEDIUM',
    epistemic_status TEXT DEFAULT 'model_inference',
    agreement_score INTEGER DEFAULT 0,
    confidence_stability INTEGER DEFAULT 0,
    failure_mode INTEGER DEFAULT 0,   -- 0 or 1
    debate_transcript TEXT DEFAULT '[]',  -- JSON
    iterations TEXT DEFAULT '[]',         -- JSON
    confidence_journey TEXT DEFAULT '{}', -- JSON
    embedding TEXT DEFAULT 'null',        -- JSON (optional)
    created_at TEXT NOT NULL              -- ISO datetime
);
```

#### `failure_clusters` table
```sql
CREATE TABLE failure_clusters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic TEXT DEFAULT '',
    queries TEXT DEFAULT '[]',        -- JSON array
    failures INTEGER DEFAULT 0,
    skepticism REAL DEFAULT 0.16,
    last_analysis TEXT DEFAULT '{}',  -- JSON
    centroid_json TEXT DEFAULT '{}',  -- JSON embedding dict
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
```

### Indexes
```sql
CREATE INDEX idx_entries_created ON memory_entries(created_at);
CREATE INDEX idx_entries_status ON memory_entries(status);
```

### Operations

#### Save Entry
```python
def save_entry(entry: dict, embedding: Any = None) -> str:
    # Inserts or replaces a memory entry
    # Returns UUID
```

#### Get Recent
```python
def get_recent(limit: int = 20) -> list[dict]:
    # Returns most recent entries, ordered by created_at DESC
```

#### Search Similar
```python
def search_similar(query_embedding, threshold=0.3, limit=5) -> list[dict]:
    # Loads entries with embeddings from DB
    # Computes similarity for each
    # Returns entries above threshold, sorted by similarity
    # Falls back to get_recent() if no embeddings stored
```

#### Get Stats
```python
def get_stats() -> dict:
    return {
        "total_queries": int,
        "avg_confidence": float,
        "failure_rate": float,  # percentage
        "failure_clusters": int,
    }
```

---

## Memory Bootstrap

On server startup, failure clusters are loaded from SQLite into the in-memory `_failure_memory`:

```python
@app.on_event("startup")
async def startup_event():
    from memory.memory_service import bootstrap_failure_memory
    bootstrap_failure_memory()

def bootstrap_failure_memory() -> None:
    clusters = _repo.load_failure_clusters()
    if clusters:
        engine._failure_memory["clusters"] = clusters
        engine._failure_memory["next_id"] = max(c["id"] for c in clusters) + 1
```

This ensures failure patterns persist across server restarts.

---

## Memory Save

After each query, the result is saved to SQLite:

```python
# In main.py, after run_pipeline():
try:
    from memory.memory_service import save_result
    save_result(result, request_body.query.strip())
except Exception as e:
    logger.warning(f"Memory save failed: {e}")
```

Memory save is non-blocking and best-effort — a save failure doesn't affect the response.

---

## Enhanced Memory Context

`get_memory_context_persistent()` in `memory_service.py` merges:
1. Static memory hits (from `engine.get_memory_context()`)
2. Persistent DB hits (from `_repo.search_similar()`)

Deduplication by query text prevents the same entry appearing twice.

---

## Memory API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/alive/memory/stats` | Returns total_queries, avg_confidence, failure_rate, failure_clusters |
| `GET /api/alive/memory/recent?limit=10` | Returns most recent query history (max 50) |
