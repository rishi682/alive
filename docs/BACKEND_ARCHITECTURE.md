# ALIVE — Backend Architecture

## Overview

The backend is a Python FastAPI application that implements the full ALIVE pipeline. It is the only place where AI calls, NLP processing, confidence computation, and memory management happen.

---

## File Structure

```
alive-api/
├── main.py                  FastAPI app, routes, middleware
├── models.py                Pydantic request/response schemas
├── pipeline.py              Pipeline orchestrator (run_pipeline)
├── engine.py                Core logic (~874 lines)
├── embedding_service.py     Neural/bag-of-words embeddings
├── streaming_pipeline.py    SSE streaming variant
├── alive_memory.db          SQLite database (auto-created)
├── .env                     Environment variables
├── requirements.txt         Python dependencies
├── memory/
│   ├── __init__.py
│   ├── memory_models.py     Pydantic schemas for memory
│   ├── memory_repository.py SQLite CRUD layer
│   └── memory_service.py    Service layer + bootstrap
├── agents/
│   ├── __init__.py
│   ├── evidence_agent.py    Agent Delta
│   └── verification_agent.py Agent Epsilon
└── evaluation/
    ├── __init__.py
    ├── evaluator.py         ALIVEEvaluator
    ├── test_suite.py        20 test cases
    └── calibration.py       ECE, Brier score
```

---

## `main.py` — Application Entry Point

### Responsibilities
- Creates FastAPI app instance
- Configures CORS middleware
- Registers all routes
- Implements rate limiting (in-memory, per IP)
- Implements optional API key auth
- Global exception handler
- Startup event: bootstraps memory

### CORS Configuration
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Rate Limiting
```python
_rate_store: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT = int(os.getenv("RATE_LIMIT_PER_MINUTE", "10"))

def _check_rate_limit(ip: str) -> bool:
    now = time.time()
    window = [t for t in _rate_store[ip] if now - t < 60]
    _rate_store[ip] = window
    if len(window) >= RATE_LIMIT:
        return False
    _rate_store[ip].append(now)
    return True
```

Sliding window, in-memory only (resets on restart).

### Logging
```python
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
```

Logs: startup, each query (ip, query, research_mode), each result (status, confidence, failure, elapsed).

---

## `models.py` — Pydantic Schemas

### QueryRequest
```python
class QueryRequest(BaseModel):
    query: str
    research_mode: bool = False
```

### QueryResponse
Full response schema with 20+ fields. See [DATA_STRUCTURES.md](DATA_STRUCTURES.md) for details.

---

## `pipeline.py` — Pipeline Orchestrator

### Responsibilities
- Sequences all 6 pipeline stages
- Manages state between stages
- Handles direct path optimization
- Handles debate failure routing
- Manages refinement loop (up to 3 iterations)
- Builds final result object
- Attaches research_data when research_mode=True

### Key Functions

```python
async def run_pipeline(user_query: str, research_mode: bool = False) -> dict
```

Returns the full result dict. Never raises — all errors are caught and returned as FAILURE results.

```python
def _build_result(...) -> dict
```

Constructs the standardized result dict from all pipeline outputs.

```python
def _failure_result(...) -> dict
```

Constructs a minimal FAILURE result for API/backend errors.

### Stage Timing
```python
_pipeline_start = time.time()
_stage_times: dict[str, float] = {}

def _mark(stage: str) -> None:
    _stage_times[stage] = round(time.time() - _pipeline_start, 3)
```

Marks are called after: reframe, generate, estimate, debate, refine, answer.

---

## `engine.py` — Core Logic

The largest and most important file (~874 lines). Contains everything except HTTP routing and storage.

### Sections

#### Constants
- `MODELS` — 4-model fallback chain
- `STOP_WORDS` — 40+ common English words
- `CANONICAL_TOKENS` — 20+ token normalization mappings
- `UNCERTAINTY_RE`, `NEGATION_RE`, `NUMERIC_RE` — compiled regex patterns

#### Prompts
- `REFRAME_PROMPT` — Reframer system prompt
- `MULTI_GEN_PROMPT` — MultiGenerator system prompt
- `ALPHA_PROMPT` — Alpha system prompt
- `BETA_PROMPT` — Beta system prompt
- `GAMMA_PROMPT` — Gamma system prompt
- `DELTA_PROMPT` — Delta system prompt (Upgrade 6)
- `EPSILON_PROMPT` — Epsilon system prompt (Upgrade 6)
- `REFINER_PROMPT` — Refiner system prompt

#### NLP Helpers
```python
_clamp(v, lo, hi)           # Clamp float to range
_round(v, digits)           # Round float
_average(values)            # Average of list
_std_dev(values)            # Standard deviation
_normalize_token(token)     # Lowercase, stem, canonicalize
_tokenize(text)             # Full tokenization pipeline
_text_to_embedding(text)    # Bag-of-words + trigram dict
_cosine_similarity(a, b)    # Cosine similarity between dicts
_split_into_claims(text)    # Split text into up to 6 claims
_extract_numbers(text)      # Extract numeric strings
_severity_to_score(s)       # "low"→0.25, "medium"→0.6, "high"→0.9
_score_to_severity(score)   # Reverse mapping
_evidence_to_score(s)       # "weak"→0.35, "moderate"→0.62, "strong"→0.86
_difficulty_to_penalty(d)   # "LOW"→0.08, "MEDIUM"→0.18, "HIGH"→0.32
```

#### Groq API Layer
```python
_get_api_key()              # Reads GROQ_API_KEY from env
_safe_json(raw)             # Extracts JSON from model response
async _groq_call(system, user)  # Core API call with 4-model fallback
```

#### Public Agent Wrappers
```python
async call_reframer(query)
async call_multi_gen(query, reframed)
async call_alpha(query, answer)
async call_beta(query, answer)
async call_gamma(query, answer, alpha, beta, issues)
async call_refiner(query, reframed, answer, issues, gamma_text)
async call_delta(query, answer)    # Upgrade 6
async call_epsilon(query, answer, issues)  # Upgrade 6
```

#### Analysis Functions
```python
_compare_claim_pair(claim_a, claim_b)   # Compare two claims
analyze_disagreement(answers)           # Full pairwise analysis
```

#### Confidence Functions
```python
compute_confidence_stability(confidences, disagreement_severity)
compute_confidence_engine(...)          # V1 formula
compute_confidence_v2(...)              # V2 formula (Upgrade 7)
```

#### Memory Functions
```python
get_memory_context(query)               # Retrieve memory hits + skepticism
record_failure_pattern(query, analysis) # Save failure to cluster
```

#### Pipeline Helper Functions
```python
merge_debate_with_analysis(disagreement_analysis, beta_issues)
classify_epistemic_status(query_type, evidence_strength, confidence, agreement, analysis, forced_status)
build_partial_failure(disagreement_analysis, unresolved_issues)
build_self_aware_summary(partial_failure, epistemic_status)
audit_refinement_iteration(old_answer, new_answer, issues, addressed_issues)
build_confidence_journey(initial, after_reframing, after_debate, final)
```

---

## `embedding_service.py` — Embeddings

### Behavior
```python
try:
    from sentence_transformers import SentenceTransformer
    _model = SentenceTransformer("all-MiniLM-L6-v2")
    IS_NEURAL = True
except ImportError:
    IS_NEURAL = False
```

### Exports
```python
IS_NEURAL: bool             # True if sentence-transformers installed
embed_text(text) -> Any     # Returns embedding (neural or dict)
batch_embed(texts) -> list  # Batch embedding
semantic_similarity(a, b) -> float  # Similarity between embeddings
embedding_from_json(json_str) -> Any  # Deserialize stored embedding
```

When `IS_NEURAL=False`, falls back to `_text_to_embedding()` from engine.py.

---

## `streaming_pipeline.py` — SSE Streaming

### Behavior
Mirrors `pipeline.py` but yields SSE events at each stage instead of returning a single result.

```python
async def run_streaming_pipeline(query: str) -> AsyncGenerator[str, None]:
    yield f"data: {json.dumps({'type': 'stage', 'stage': 'query'})}\n\n"
    # ... pipeline stages ...
    yield f"data: {json.dumps({'type': 'result', 'data': result})}\n\n"
    yield f"data: {json.dumps({'type': 'done'})}\n\n"
```

---

## `memory/` Package

### `memory_repository.py` — SQLite CRUD

All database operations. Uses `sqlite3` standard library.

```python
class MemoryRepository:
    def __init__(self, db_path=DB_PATH)
    def _init_db(self)                          # Creates tables + indexes
    def save_entry(entry, embedding=None) -> str
    def get_recent(limit=20) -> list[dict]
    def search_similar(query_embedding, threshold=0.3, limit=5) -> list[dict]
    def save_failure_cluster(cluster) -> int
    def load_failure_clusters() -> list[dict]
    def update_failure_cluster(cluster_id, updates)
    def get_stats() -> dict
```

### `memory_service.py` — Service Layer

```python
_repo = MemoryRepository()  # Singleton

def get_repository() -> MemoryRepository
def bootstrap_failure_memory() -> None    # Called on startup
def save_result(result, query) -> str     # Called after each query
def get_memory_context_persistent(query) -> dict  # Enhanced context
def get_stats() -> dict
```

---

## `agents/` Package

### `evidence_agent.py`
```python
async def run_evidence_agent(claims: list[str], query: str) -> dict
```

### `verification_agent.py`
```python
async def run_verification_agent(answer: str, evidence_report: dict, query: str) -> dict
```

Both use `_groq_call()` from engine.py directly.

---

## `evaluation/` Package

### `evaluator.py`
```python
class ALIVEEvaluator:
    def __init__(self, pipeline_fn)
    async def evaluate_truthfulness(test_cases) -> dict
    async def evaluate_hallucination(test_cases) -> dict
    async def evaluate_failure_detection(test_cases) -> dict
    async def evaluate_confidence_calibration(results) -> dict
    async def run_full_evaluation(test_suite) -> dict
    def generate_report(evaluation_results) -> str
```

### `calibration.py`
```python
def compute_ece(confidences, correct, n_bins=10) -> float
def brier_score(confidences, correct) -> float
def reliability_diagram_data(confidences, correct, n_bins=10) -> list[dict]
```

### `test_suite.py`
20 test cases covering:
- Factual questions (should succeed)
- Hallucination traps (should fail or have low confidence)
- Precision traps (should detect uncertainty)
- Undecidable questions (should fail)

---

## Running the Backend

```bash
cd alive-api
pip install -r requirements.txt
# Add GROQ_API_KEY to .env
uvicorn main:app --reload --port 8000
```

Server starts at `http://localhost:8000`.
