"""FastAPI application for the Adaptive Learning prototype."""

from __future__ import annotations

import json
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from app.domain.engine import (
    continue_after_explanation,
    resume_thread,
    start_random_thread,
    start_thread,
    submit_answer,
)
from app.storage.sqlite_repository import SQLiteThreadRepository


class StartThreadRequest(BaseModel):
    target_id: str | None = None
    entry_mode: str = Field(default="seeded", pattern="^(seeded|random)$")


class AnswerRequest(BaseModel):
    response: str = Field(min_length=1, max_length=2000)

    @field_validator("response", mode="before")
    @classmethod
    def strip_response(cls, value):
        return value.strip() if isinstance(value, str) else value


def create_app(database_path: str | Path | None = None) -> FastAPI:
    app = FastAPI(title="Adaptive Learning API", version="0.1.0")
    allowed_origins = [
        origin.strip()
        for origin in os.environ.get(
            "STUDYHELP_ALLOWED_ORIGINS",
            "https://karimbhagatin-cmyk.github.io,http://localhost:8000,http://127.0.0.1:8000",
        ).split(",")
        if origin.strip()
    ]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )
    content_path = Path(__file__).parent / "content" / "topics.json"
    topic_map = json.loads(content_path.read_text(encoding="utf-8"))
    db_path = database_path or os.environ.get(
        "STUDYHELP_DATABASE", "data/studyhelp.sqlite3"
    )
    repository = SQLiteThreadRepository(db_path)

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.post("/api/threads", status_code=201)
    def create_thread(request: StartThreadRequest):
        if request.entry_mode == "random":
            thread = start_random_thread(topic_map)
        else:
            if not request.target_id:
                raise HTTPException(status_code=422, detail="target_id is required in seeded mode")
            try:
                thread = start_thread(topic_map, request.target_id, entry_mode="seeded")
            except ValueError as exc:
                raise HTTPException(status_code=404, detail=str(exc)) from exc
        repository.save(thread)
        return thread

    @app.get("/api/threads/{thread_id}")
    def get_thread(thread_id: str):
        thread = repository.get(thread_id)
        if thread is None:
            raise HTTPException(status_code=404, detail="Study thread not found")
        return resume_thread(thread, topic_map)

    @app.post("/api/threads/{thread_id}/answers")
    def answer_thread(thread_id: str, request: AnswerRequest):
        thread = repository.get(thread_id)
        if thread is None:
            raise HTTPException(status_code=404, detail="Study thread not found")
        try:
            updated = submit_answer(thread, topic_map, request.response)
        except ValueError as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc
        repository.save(updated)
        return updated

    @app.post("/api/threads/{thread_id}/continue")
    def continue_thread(thread_id: str):
        thread = repository.get(thread_id)
        if thread is None:
            raise HTTPException(status_code=404, detail="Study thread not found")
        try:
            updated = continue_after_explanation(thread, topic_map)
        except ValueError as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc
        repository.save(updated)
        return updated

    return app


app = create_app()
