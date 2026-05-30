from __future__ import annotations
"""
memory_repository.py — SQLite-backed persistent storage for ALIVE 3.0
"""
import sqlite3
import json
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any


DB_PATH = Path(__file__).parent.parent / "alive_memory.db"


class MemoryRepository:
    def __init__(self, db_path: str | Path = DB_PATH):
        self.db_path = str(db_path)
        self._init_db()

    def _conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._conn() as conn:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS memory_entries (
                    id TEXT PRIMARY KEY,
                    query TEXT NOT NULL,
                    reframed_question TEXT DEFAULT '',
                    answer TEXT DEFAULT '',
                    confidence INTEGER DEFAULT 0,
                    status TEXT DEFAULT 'UNKNOWN',
                    query_type TEXT DEFAULT 'factual',
                    difficulty TEXT DEFAULT 'MEDIUM',
                    epistemic_status TEXT DEFAULT 'model_inference',
                    agreement_score INTEGER DEFAULT 0,
                    confidence_stability INTEGER DEFAULT 0,
                    failure_mode INTEGER DEFAULT 0,
                    debate_transcript TEXT DEFAULT '[]',
                    iterations TEXT DEFAULT '[]',
                    confidence_journey TEXT DEFAULT '{}',
                    embedding TEXT DEFAULT 'null',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS failure_clusters (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    topic TEXT DEFAULT '',
                    queries TEXT DEFAULT '[]',
                    failures INTEGER DEFAULT 0,
                    skepticism REAL DEFAULT 0.16,
                    last_analysis TEXT DEFAULT '{}',
                    centroid_json TEXT DEFAULT '{}',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_entries_created ON memory_entries(created_at);
                CREATE INDEX IF NOT EXISTS idx_entries_status ON memory_entries(status);
            """)

    def save_entry(self, entry: dict, embedding: Any = None) -> str:
        entry_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()
        with self._conn() as conn:
            conn.execute("""
                INSERT OR REPLACE INTO memory_entries
                (id, query, reframed_question, answer, confidence, status,
                 query_type, difficulty, epistemic_status, agreement_score,
                 confidence_stability, failure_mode, debate_transcript,
                 iterations, confidence_journey, embedding, created_at)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            """, (
                entry_id,
                entry.get("query", ""),
                entry.get("reframed_question", ""),
                entry.get("answer", ""),
                entry.get("confidence", 0),
                entry.get("status", "UNKNOWN"),
                entry.get("query_type", "factual"),
                entry.get("difficulty", "MEDIUM"),
                entry.get("epistemic_status", "model_inference"),
                entry.get("agreement_score", 0),
                entry.get("confidence_stability", 0),
                1 if entry.get("failure_mode") else 0,
                json.dumps(entry.get("debate_transcript", [])),
                json.dumps(entry.get("iterations", [])),
                json.dumps(entry.get("confidence_journey", {})),
                json.dumps(embedding) if embedding is not None else "null",
                now,
            ))
        return entry_id

    def get_recent(self, limit: int = 20) -> list[dict]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM memory_entries ORDER BY created_at DESC LIMIT ?", (limit,)
            ).fetchall()
        return [self._row_to_dict(r) for r in rows]

    def search_similar(self, query_embedding: Any, threshold: float = 0.3, limit: int = 5) -> list[dict]:
        """Search by embedding similarity. Falls back to recent if no embeddings stored."""
        try:
            from embedding_service import semantic_similarity, embedding_from_json
        except ImportError:
            return self.get_recent(limit)

        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM memory_entries WHERE embedding != 'null' ORDER BY created_at DESC LIMIT 200"
            ).fetchall()

        results = []
        for row in rows:
            try:
                stored_emb = embedding_from_json(row["embedding"])
                sim = semantic_similarity(query_embedding, stored_emb)
                if sim >= threshold:
                    d = self._row_to_dict(row)
                    d["similarity"] = sim
                    results.append(d)
            except Exception:
                continue

        results.sort(key=lambda x: x["similarity"], reverse=True)
        return results[:limit]

    def save_failure_cluster(self, cluster: dict) -> int:
        now = datetime.utcnow().isoformat()
        centroid = cluster.get("centroid", cluster.get("centroid_json", {}))
        with self._conn() as conn:
            cur = conn.execute("""
                INSERT INTO failure_clusters
                (topic, queries, failures, skepticism, last_analysis, centroid_json, created_at, updated_at)
                VALUES (?,?,?,?,?,?,?,?)
            """, (
                cluster.get("topic", ""),
                json.dumps(cluster.get("queries", [])),
                cluster.get("failures", 0),
                cluster.get("skepticism", 0.16),
                json.dumps(cluster.get("last_analysis", {})),
                json.dumps(centroid),
                now, now,
            ))
            return cur.lastrowid

    def load_failure_clusters(self) -> list[dict]:
        with self._conn() as conn:
            rows = conn.execute("SELECT * FROM failure_clusters ORDER BY id").fetchall()
        clusters = []
        for row in rows:
            try:
                from embedding_service import embedding_from_json
                centroid = embedding_from_json(row["centroid_json"])
            except Exception:
                centroid = {}
            clusters.append({
                "id": row["id"],
                "topic": row["topic"],
                "queries": json.loads(row["queries"] or "[]"),
                "failures": row["failures"],
                "skepticism": row["skepticism"],
                "last_analysis": json.loads(row["last_analysis"] or "{}"),
                "centroid": centroid,
            })
        return clusters

    def update_failure_cluster(self, cluster_id: int, updates: dict) -> None:
        now = datetime.utcnow().isoformat()
        fields = []
        values = []
        if "queries" in updates:
            fields.append("queries = ?")
            values.append(json.dumps(updates["queries"]))
        if "failures" in updates:
            fields.append("failures = ?")
            values.append(updates["failures"])
        if "skepticism" in updates:
            fields.append("skepticism = ?")
            values.append(updates["skepticism"])
        if "last_analysis" in updates:
            fields.append("last_analysis = ?")
            values.append(json.dumps(updates["last_analysis"]))
        if not fields:
            return
        fields.append("updated_at = ?")
        values.append(now)
        values.append(cluster_id)
        with self._conn() as conn:
            conn.execute(
                f"UPDATE failure_clusters SET {', '.join(fields)} WHERE id = ?",
                values,
            )

    def get_stats(self) -> dict:
        with self._conn() as conn:
            total = conn.execute("SELECT COUNT(*) FROM memory_entries").fetchone()[0]
            avg_conf = conn.execute("SELECT AVG(confidence) FROM memory_entries").fetchone()[0] or 0
            failures = conn.execute("SELECT COUNT(*) FROM memory_entries WHERE failure_mode=1").fetchone()[0]
            clusters = conn.execute("SELECT COUNT(*) FROM failure_clusters").fetchone()[0]
        return {
            "total_queries": total,
            "avg_confidence": round(avg_conf, 1),
            "failure_rate": round(failures / max(total, 1) * 100, 1),
            "failure_clusters": clusters,
        }

    @staticmethod
    def _row_to_dict(row: sqlite3.Row) -> dict:
        d = dict(row)
        for field in ("debate_transcript", "iterations", "confidence_journey"):
            try:
                d[field] = json.loads(d.get(field) or "[]" if field != "confidence_journey" else "{}")
            except Exception:
                d[field] = [] if field != "confidence_journey" else {}
        d["failure_mode"] = bool(d.get("failure_mode", 0))
        return d
