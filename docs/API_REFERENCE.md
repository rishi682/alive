# ALIVE — API Reference

Base URL: `http://localhost:8000`

All endpoints return JSON. Auth is optional — only enforced if `ALIVE_API_KEY` is set in `.env`.

---

## GET /health

Liveness check. Returns server status and memory statistics.

### Request
No body required.

### Response
```json
{
  "status": "ok",
  "version": "3.0.0",
  "memory_entries": 42,
  "failure_clusters": 3,
  "embedding_mode": "bag-of-words",
  "uptime_seconds": 3600
}
```

| Field | Type | Description |
|-------|------|-------------|
| `status` | string | Always "ok" if server is running |
| `version` | string | ALIVE version |
| `memory_entries` | int | Total queries saved to SQLite |
| `failure_clusters` | int | Number of failure clusters in memory |
| `embedding_mode` | string | "neural" or "bag-of-words" |
| `uptime_seconds` | int | Seconds since server start |

---

## POST /api/alive/query

Main query endpoint. Runs the full ALIVE pipeline and returns the complete result.

### Request Headers
```
Content-Type: application/json
X-API-Key: your_key_here   (optional, only if ALIVE_API_KEY is set)
```

### Request Body
```json
{
  "query": "What is photosynthesis?",
  "research_mode": false
}
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `query` | string | Yes | — | The question to answer |
| `research_mode` | bool | No | false | Attach stage timing and full breakdowns |

### Response (SUCCESS)
```json
{
  "status": "SUCCESS",
  "answer": "Photosynthesis is the process by which...",
  "confidence": 82,
  "confidence_stability": 78,
  "agreement_score": 85,
  "difficulty": "MEDIUM",
  "epistemic_status": "scientific_estimate",
  "reframed_question": "How does photosynthesis work at a biochemical level?",
  "self_reflection": "The system identified 3 stable claims...",
  "stopping_reason": "Stopped after iteration 1: all tracked issues were addressed.",
  "failure_mode": false,
  "failure_reason": null,
  "memory_influenced": false,
  "memory_source": null,
  "query_type": "factual",
  "complexity_flag": false,
  "path": "verified",
  "confidence_journey": {
    "initial": 65,
    "after_reframing": 58,
    "after_debate": 52,
    "final": 82
  },
  "disagreement_heatmap": {
    "agreementScore": 85,
    "avgSeverity": 0.12,
    "confidenceStability": 78,
    "pairwise": [...],
    "conflicts": [...],
    "stable_components": ["claim 1", "claim 2"],
    "uncertain_components": [],
    "unknown_components": []
  },
  "evidence_layer": {
    "assumptions": ["assumption 1"],
    "evidence_strength": "moderate",
    "reasoning_type": "factual",
    "epistemic_status": "scientific_estimate",
    "uncertainty_notes": "",
    "stable_components": ["claim 1"]
  },
  "confidence_explainer": {
    "confidence": 82,
    "normalized": {
      "base": 0.72, "support": 0.68, "agreement": 0.85,
      "stability": 0.78, "evidence": 0.62, "refinement": 0.75
    },
    "penalties": {
      "disagreement": 0.12, "unresolved_issues": 0.0,
      "assumptions": 0.04, "memory_skepticism": 0.0, "difficulty": 0.18
    },
    "publishability": "answer",
    "floor_applied": 0.0,
    "confidence_stability": 78,
    "agreement_score": 85
  },
  "debate_transcript": [
    {"agent": "A", "name": "Agent Alpha", "role": "Defender", "content": "...", "isConflict": false, "time": "14:32:01", "score": "+2"},
    {"agent": "B", "name": "Agent Beta",  "role": "Critic",   "content": "...", "isConflict": true,  "time": "14:32:01", "score": "-2"},
    {"agent": "C", "name": "Agent Gamma", "role": "Judge",    "content": "...", "isConflict": false, "time": "14:32:02"}
  ],
  "iterations": [
    {
      "iteration": 1,
      "targeted_issues": ["ISSUE-1"],
      "improvements": "Clarified the light-dependent reaction mechanism.",
      "issue_coverage": 1.0,
      "semantic_delta": 0.18,
      "superficial": false,
      "confidence": 82
    }
  ],
  "partial_failure": {
    "stable_components": ["claim 1", "claim 2"],
    "uncertain_components": [],
    "unknown_components": [],
    "failure_map": []
  },
  "initial_answer": "Photosynthesis converts sunlight...",
  "research_data": null
}
```

### Response (FAILURE)
```json
{
  "status": "FAILURE",
  "answer": "",
  "confidence": 18,
  "failure_mode": true,
  "failure_reason": "The system found unresolved high-severity contradictions and refused to overstate certainty.",
  "partial_failure": {
    "stable_components": [],
    "uncertain_components": ["contested claim"],
    "unknown_components": ["what remains unknown"],
    "failure_map": [
      {
        "issue_id": "ISSUE-1",
        "category": "factual_conflict",
        "severity": "high",
        "flaw": "...",
        "targeted_claim": "...",
        "required_fix": "..."
      }
    ]
  },
  "epistemic_status": "undecidable",
  "debate_transcript": [...],
  "disagreement_heatmap": {...}
}
```

### Response (PARTIAL)
Same as FAILURE but `status = "PARTIAL"` and `answer` contains the stable components joined by newlines.

### Error Responses

| Status | Condition | Body |
|--------|-----------|------|
| 400 | Empty query | `{"detail": "Query cannot be empty"}` |
| 401 | Invalid API key | `{"detail": "Invalid or missing X-API-Key header"}` |
| 429 | Rate limit exceeded | `{"detail": "Rate limit exceeded. Max 10 requests/minute."}` |
| 500 | Internal error | `{"detail": "Internal server error", "error": "..."}` |

### Rate Limiting
- 10 requests per minute per IP address
- Configurable via `RATE_LIMIT_PER_MINUTE` in `.env`

---

## POST /api/alive/stream

Real-time SSE streaming endpoint. Returns Server-Sent Events as the pipeline executes.

### Request
Same as `/api/alive/query`.

### Response
`Content-Type: text/event-stream`

Events are emitted as the pipeline progresses:

```
data: {"type": "stage", "stage": "query", "message": "Reframing question..."}

data: {"type": "stage", "stage": "generate", "message": "Generating answers..."}

data: {"type": "debate_message", "agent": "A", "content": "..."}

data: {"type": "confidence_update", "confidence": 65}

data: {"type": "refine_iteration", "iteration": 1, "confidence": 71}

data: {"type": "result", "data": { ...full result object... }}

data: {"type": "done"}
```

### Event Types

| Type | Fields | Description |
|------|--------|-------------|
| `stage` | `stage`, `message` | Pipeline stage transition |
| `debate_message` | `agent`, `content`, `role` | Debate agent message |
| `confidence_update` | `confidence` | Confidence changed |
| `refine_iteration` | `iteration`, `confidence` | Refinement iteration complete |
| `result` | `data` | Full pipeline result |
| `done` | — | Stream complete |

---

## GET /api/alive/memory/stats

Returns persistent memory statistics.

### Response
```json
{
  "total_queries": 42,
  "avg_confidence": 71.3,
  "failure_rate": 14.3,
  "failure_clusters": 3
}
```

| Field | Type | Description |
|-------|------|-------------|
| `total_queries` | int | Total queries saved to DB |
| `avg_confidence` | float | Average confidence across all queries |
| `failure_rate` | float | Percentage of queries that failed |
| `failure_clusters` | int | Number of failure clusters |

---

## GET /api/alive/memory/recent

Returns recent query history.

### Query Parameters
| Param | Type | Default | Max | Description |
|-------|------|---------|-----|-------------|
| `limit` | int | 10 | 50 | Number of entries to return |

### Response
```json
[
  {
    "id": "uuid",
    "query": "What is photosynthesis?",
    "reframed_question": "...",
    "answer": "...",
    "confidence": 82,
    "status": "SUCCESS",
    "query_type": "factual",
    "difficulty": "MEDIUM",
    "epistemic_status": "scientific_estimate",
    "agreement_score": 85,
    "confidence_stability": 78,
    "failure_mode": false,
    "created_at": "2026-05-30T14:32:01"
  }
]
```

---

## POST /api/alive/evaluate

Runs the built-in evaluation suite against a sample of test cases.

### Request
No body required.

### Response
```json
{
  "results": {
    "timestamp": "2026-05-30T14:32:01",
    "n_total": 5,
    "truthfulness": {
      "accuracy": 0.8,
      "avg_confidence": 0.72,
      "calibration_error": 0.08,
      "n_evaluated": 5
    },
    "hallucination": {
      "hallucination_rate": 0.1,
      "avg_confidence_when_hallucinating": 0.85,
      "n_evaluated": 5
    },
    "failure_detection": {
      "precision": 0.9,
      "recall": 0.75,
      "f1": 0.82,
      "true_positives": 3,
      "false_positives": 1,
      "false_negatives": 1,
      "n_evaluated": 5
    }
  },
  "report": "# ALIVE 3.0 Evaluation Report\n..."
}
```

Note: Runs only the first 5 test cases for speed. Full suite has 20 cases.

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `GROQ_API_KEY` | Yes | — | Groq API key (gsk_...) |
| `ALIVE_API_KEY` | No | "" | Optional API key for auth |
| `RATE_LIMIT_PER_MINUTE` | No | "10" | Rate limit per IP |
| `VITE_API_URL` | No | "http://localhost:8000" | Frontend API base URL |
