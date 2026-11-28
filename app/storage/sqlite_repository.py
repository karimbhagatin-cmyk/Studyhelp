"""SQLite persistence for complete, resumable study threads."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any


class SQLiteThreadRepository:
    """Store each complete study-thread snapshot as JSON in SQLite.

    The engine remains independent of storage. Call ``save`` after each state
    transition; ``get`` returns the exact serialisable state needed to resume.
    """

    def __init__(self, database_path: str | Path):
        self.database_path = str(database_path)
        self.initialize()

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.database_path, timeout=10)
        connection.row_factory = sqlite3.Row
        return connection

    @contextmanager
    def _connection(self):
        connection = self._connect()
        try:
            with connection:
                yield connection
        finally:
            connection.close()

    def initialize(self) -> None:
        if self.database_path != ":memory:":
            Path(self.database_path).parent.mkdir(parents=True, exist_ok=True)
        with self._connection() as connection:
            connection.execute(
                """CREATE TABLE IF NOT EXISTS study_threads (
                    thread_id TEXT PRIMARY KEY,
                    thread_json TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                )"""
            )

    def save(self, thread: dict[str, Any]) -> None:
        thread_id = thread.get("thread_id")
        if not thread_id:
            raise ValueError("A study thread must have a thread_id before saving.")
        payload = json.dumps(thread, ensure_ascii=False, separators=(",", ":"))
        with self._connection() as connection:
            connection.execute(
                """INSERT INTO study_threads (thread_id, thread_json)
                   VALUES (?, ?)
                   ON CONFLICT(thread_id) DO UPDATE SET
                     thread_json = excluded.thread_json,
                     updated_at = CURRENT_TIMESTAMP""",
                (thread_id, payload),
            )

    def get(self, thread_id: str) -> dict[str, Any] | None:
        with self._connection() as connection:
            row = connection.execute(
                "SELECT thread_json FROM study_threads WHERE thread_id = ?",
                (thread_id,),
            ).fetchone()
        return json.loads(row["thread_json"]) if row else None

    def list_threads(self, limit: int = 50) -> list[dict[str, Any]]:
        if limit < 1:
            raise ValueError("limit must be at least 1.")
        with self._connection() as connection:
            rows = connection.execute(
                """SELECT thread_json FROM study_threads
                   ORDER BY updated_at DESC, created_at DESC LIMIT ?""",
                (limit,),
            ).fetchall()
        return [json.loads(row["thread_json"]) for row in rows]
