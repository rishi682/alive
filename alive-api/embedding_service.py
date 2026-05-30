from __future__ import annotations
"""
embedding_service.py — Upgrade 1: Real Semantic Embeddings
Falls back to bag-of-words cosine similarity if sentence-transformers is unavailable.
"""
import math
import os
from typing import Union

# ---------------------------------------------------------------------------
# Try to load sentence-transformers only when explicitly enabled.
# ---------------------------------------------------------------------------
IS_NEURAL = False
_model = None

if os.getenv("ALIVE_ENABLE_NEURAL_EMBEDDINGS", "").lower() in {"1", "true", "yes"}:
    try:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer("all-MiniLM-L6-v2")
        IS_NEURAL = True
        print("[embedding_service] Neural embeddings active: all-MiniLM-L6-v2")
    except Exception:
        try:
            from sentence_transformers import SentenceTransformer
            _model = SentenceTransformer("BAAI/bge-small-en-v1.5")
            IS_NEURAL = True
            print("[embedding_service] Neural embeddings active: BAAI/bge-small-en-v1.5")
        except Exception:
            print("[embedding_service] sentence-transformers unavailable — using bag-of-words fallback")
else:
    print("[embedding_service] Neural embeddings disabled — using bag-of-words fallback")

# ---------------------------------------------------------------------------
# Fallback: import bag-of-words helpers from engine
# ---------------------------------------------------------------------------
try:
    from engine import _text_to_embedding, _cosine_similarity as _bow_cosine
except ImportError:
    def _text_to_embedding(text: str) -> dict:  # type: ignore
        return {}
    def _bow_cosine(a: dict, b: dict) -> float:  # type: ignore
        return 0.0

# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

EmbeddingType = Union[list[float], dict[str, float]]


def embed_text(text: str) -> EmbeddingType:
    """Return a dense float list (neural) or sparse dict (fallback)."""
    if IS_NEURAL and _model is not None:
        vec = _model.encode(text, normalize_embeddings=True)
        return vec.tolist()
    return _text_to_embedding(text)


def batch_embed(texts: list[str]) -> list[EmbeddingType]:
    """Embed multiple texts efficiently."""
    if IS_NEURAL and _model is not None:
        vecs = _model.encode(texts, normalize_embeddings=True, batch_size=32)
        return [v.tolist() for v in vecs]
    return [_text_to_embedding(t) for t in texts]


def semantic_similarity(a: EmbeddingType, b: EmbeddingType) -> float:
    """Compute similarity between two embeddings (dense or sparse)."""
    if IS_NEURAL and isinstance(a, list) and isinstance(b, list):
        return _dense_cosine(a, b)
    if isinstance(a, dict) and isinstance(b, dict):
        return _bow_cosine(a, b)
    # Mixed — convert dense to sparse approximation
    if isinstance(a, list):
        a = {str(i): v for i, v in enumerate(a) if abs(v) > 0.01}
    if isinstance(b, list):
        b = {str(i): v for i, v in enumerate(b) if abs(v) > 0.01}
    return _bow_cosine(a, b)


def embedding_to_json(emb: EmbeddingType) -> str:
    """Serialize embedding for storage."""
    import json
    return json.dumps(emb)


def embedding_from_json(s: str) -> EmbeddingType:
    """Deserialize embedding from storage."""
    import json
    return json.loads(s)


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _dense_cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    mag_a = math.sqrt(sum(x * x for x in a))
    mag_b = math.sqrt(sum(y * y for y in b))
    if not mag_a or not mag_b:
        return 0.0
    return dot / (mag_a * mag_b)
