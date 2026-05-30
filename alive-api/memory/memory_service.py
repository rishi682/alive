from __future__ import annotations
"""
memory_service.py — Service layer for persistent memory (Upgrade 2)
Loads failure clusters from DB into engine._failure_memory on startup.
"""
import json
from memory.memory_repository import MemoryRepository

# Singleton repository
_repo = MemoryRepository()


def get_repository() -> MemoryRepository:
    return _repo


def bootstrap_failure_memory() -> None:
    """Load persisted failure clusters into engine._failure_memory at startup."""
    try:
        import engine
        clusters = _repo.load_failure_clusters()
        if clusters:
            engine._failure_memory["clusters"] = clusters
            engine._failure_memory["next_id"] = max(c["id"] for c in clusters) + 1
            print(f"[memory_service] Loaded {len(clusters)} failure clusters from DB")
    except Exception as e:
        print(f"[memory_service] Could not bootstrap failure memory: {e}")


def save_result(result: dict, query: str) -> str:
    """Save a pipeline result to persistent storage. Returns the entry ID."""
    try:
        from embedding_service import embed_text
        embedding = embed_text(query)
    except Exception:
        embedding = None

    entry = {**result, "query": query}
    return _repo.save_entry(entry, embedding=embedding)


def get_memory_context_persistent(query: str) -> dict:
    """
    Enhanced memory context that searches the persistent DB in addition to
    the static in-memory store. Merges results from both sources.
    """
    try:
        import engine
        # Get base context from engine (static store + in-memory failure clusters)
        base_context = engine.get_memory_context(query)
    except Exception:
        base_context = {"hits": [], "clusters": [], "skepticismBoost": 0}

    # Search persistent DB
    try:
        from embedding_service import embed_text, semantic_similarity
        q_emb = embed_text(query)
        db_hits = _repo.search_similar(q_emb, threshold=0.35, limit=3)
        # Convert DB hits to the same shape as engine memory hits
        for hit in db_hits:
            hit["id"] = hit.get("id", "db")
            hit["query"] = hit.get("query", "")
            hit["topic"] = hit.get("query_type", "general")
            hit["conf"] = hit.get("confidence", 0)
        # Merge — avoid duplicates by query text
        existing_queries = {h.get("query", "") for h in base_context["hits"]}
        for hit in db_hits:
            if hit["query"] not in existing_queries:
                base_context["hits"].append(hit)
    except Exception:
        pass

    return base_context


def get_stats() -> dict:
    return _repo.get_stats()
