import sqlite3

import pytest

from app.domain.engine import continue_after_explanation, resume_thread, start_thread, submit_answer
from app.storage.sqlite_repository import SQLiteThreadRepository


def load_topic_map():
    import json
    from pathlib import Path

    return json.loads((Path(__file__).parents[1] / "app/content/topics.json").read_text())


def test_thread_survives_repository_reopen_and_resumes_exact_step(tmp_path):
    topic_map = load_topic_map()
    database = tmp_path / "studyhelp.sqlite3"
    repository = SQLiteThreadRepository(database)

    thread = start_thread(topic_map, "quadratic_factorisation", thread_id="resume-check")
    thread = submit_answer(thread, topic_map, "3x + 6")
    repository.save(thread)

    # Simulate the application process closing and a new repository opening.
    reopened = SQLiteThreadRepository(database)
    restored = reopened.get("resume-check")

    assert restored is not None
    assert restored["phase"] == "diagnose"
    assert restored["item_index"] == 1
    assert len(restored["history"]) == 1
    resumed = resume_thread(restored, topic_map)
    assert resumed["next_action"]["question"] == "Expand 2(x + 5)."


def test_repository_updates_existing_thread_without_duplicate(tmp_path):
    topic_map = load_topic_map()
    repository = SQLiteThreadRepository(tmp_path / "studyhelp.sqlite3")
    thread = start_thread(topic_map, "quadratic_factorisation", thread_id="same-thread")
    repository.save(thread)
    thread = submit_answer(thread, topic_map, "3x + 6")
    repository.save(thread)

    assert repository.get("same-thread")["item_index"] == 1
    assert len(repository.list_threads()) == 1


def test_repository_rejects_thread_without_id(tmp_path):
    repository = SQLiteThreadRepository(tmp_path / "studyhelp.sqlite3")
    with pytest.raises(ValueError):
        repository.save({"phase": "diagnose"})



def test_repository_closes_each_database_connection(tmp_path, monkeypatch):
    repository = SQLiteThreadRepository(tmp_path / "connections.sqlite3")
    opened = []
    original_connect = repository._connect

    def tracked_connect():
        connection = original_connect()
        opened.append(connection)
        return connection

    monkeypatch.setattr(repository, "_connect", tracked_connect)
    thread = start_thread(
        load_topic_map(), "quadratic_factorisation", thread_id="connection-check"
    )
    repository.save(thread)
    repository.get("connection-check")
    repository.list_threads()

    assert len(opened) == 3
    for connection in opened:
        with pytest.raises(sqlite3.ProgrammingError):
            connection.execute("SELECT 1")



def test_explanation_and_its_history_survive_repository_reload(tmp_path):
    topic_map = load_topic_map()
    database = tmp_path / "explanation.sqlite3"
    repository = SQLiteThreadRepository(database)
    thread = start_thread(
        topic_map, "quadratic_factorisation", thread_id="explanation-check"
    )

    submit_answer(thread, topic_map, "not correct")
    submit_answer(thread, topic_map, "still not correct")
    assert thread["phase"] == "teach"

    continue_after_explanation(thread, topic_map)
    repository.save(thread)

    restored = SQLiteThreadRepository(database).get("explanation-check")
    assert restored is not None
    assert restored["explanations_seen"] == ["expanding_brackets"]
    assert restored["history"][-1]["phase"] == "teach"
    assert restored["history"][-1]["explanation"] == topic_map["concepts"]["expanding_brackets"]["explanation"]
    assert restored["phase"] == "practice"
