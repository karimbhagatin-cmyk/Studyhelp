from fastapi.testclient import TestClient

from app.main import create_app


def test_seeded_thread_is_saved_and_can_be_retrieved_after_app_restart(tmp_path):
    database = tmp_path / "api.sqlite3"
    client = TestClient(create_app(database))

    created = client.post("/api/threads", json={
        "entry_mode": "seeded",
        "target_id": "quadratic_factorisation",
    })
    assert created.status_code == 201
    thread_id = created.json()["thread_id"]

    answered = client.post(
        f"/api/threads/{thread_id}/answers", json={"response": "3x + 6"}
    )
    assert answered.status_code == 200
    assert answered.json()["item_index"] == 1

    # A new app instance represents a restarted application process.
    restarted = TestClient(create_app(database))
    resumed = restarted.get(f"/api/threads/{thread_id}")
    assert resumed.status_code == 200
    assert resumed.json()["item_index"] == 1
    assert resumed.json()["next_action"]["question"] == "Expand 2(x + 5)."


def test_random_mode_uses_the_same_thread_api(tmp_path):
    client = TestClient(create_app(tmp_path / "random.sqlite3"))
    response = client.post("/api/threads", json={"entry_mode": "random"})
    assert response.status_code == 201
    assert response.json()["entry_mode"] == "random"
    assert response.json()["phase"] == "diagnose"


def test_target_challenge_can_be_retried_and_completion_is_persisted(tmp_path):
    database = tmp_path / "target-retry.sqlite3"
    client = TestClient(create_app(database))
    created = client.post("/api/threads", json={
        "entry_mode": "seeded",
        "target_id": "quadratic_factorisation",
    })
    thread_id = created.json()["thread_id"]

    # Complete the configured prerequisite sequence through the API.
    for answer in ["3x + 6", "2x + 10", "x² + 5x + 6", "x² + 7x + 12"]:
        response = client.post(f"/api/threads/{thread_id}/answers", json={"response": answer})
    assert response.status_code == 200
    taught = client.post(f"/api/threads/{thread_id}/continue")
    assert taught.status_code == 200

    for answer in ["(x + 2)(x + 4)", "(x + 3)(x + 5)", "(x + 4)(x + 5)", "-2 and -3", "4 and -1"]:
        response = client.post(f"/api/threads/{thread_id}/answers", json={"response": answer})
        assert response.status_code == 200

    wrong = client.post(
        f"/api/threads/{thread_id}/answers",
        json={"response": "x = 2 and x = 3"},
    )
    assert wrong.status_code == 200
    assert wrong.json()["completed"] is False
    assert wrong.json()["phase"] == "target_challenge"
    assert wrong.json()["target_state"] == "partial"

    correct = client.post(
        f"/api/threads/{thread_id}/answers",
        json={"response": "x = -2 and x = -3"},
    )
    assert correct.status_code == 200
    assert correct.json()["completed"] is True
    assert correct.json()["target_state"] == "mastered"

    restarted = TestClient(create_app(database))
    resumed = restarted.get(f"/api/threads/{thread_id}")
    assert resumed.status_code == 200
    assert resumed.json()["completed"] is True
    assert resumed.json()["target_state"] == "mastered"


def test_api_preserves_remediation_state_and_explanation_history_after_restart(tmp_path):
    database = tmp_path / "remediation-resume.sqlite3"
    client = TestClient(create_app(database))
    created = client.post("/api/threads", json={
        "entry_mode": "seeded",
        "target_id": "quadratic_factorisation",
    })
    thread_id = created.json()["thread_id"]

    for answer in ["3x + 6", "2x + 10", "x² + 5x + 6", "x² + 7x + 12"]:
        response = client.post(f"/api/threads/{thread_id}/answers", json={"response": answer})
        assert response.status_code == 200
    assert response.json()["phase"] == "teach"

    response = client.post(f"/api/threads/{thread_id}/continue")
    assert response.status_code == 200
    assert response.json()["phase"] == "practice"

    restarted = TestClient(create_app(database))
    resumed = restarted.get(f"/api/threads/{thread_id}")
    assert resumed.status_code == 200
    state = resumed.json()
    assert state["phase"] == "practice"
    assert state["explanations_seen"] == ["factorisation"]
    assert state["history"][-1]["phase"] == "teach"
    assert state["next_action"]["kind"] == "practice_question"


def test_api_rejects_unknown_threads_and_empty_answers(tmp_path):
    client = TestClient(create_app(tmp_path / "validation.sqlite3"))

    missing = client.get("/api/threads/does-not-exist")
    assert missing.status_code == 404

    missing_answer = client.post(
        "/api/threads/does-not-exist/answers", json={"response": "answer"}
    )
    assert missing_answer.status_code == 404

    created = client.post("/api/threads", json={
        "entry_mode": "seeded",
        "target_id": "quadratic_factorisation",
    })
    thread_id = created.json()["thread_id"]

    empty = client.post(
        f"/api/threads/{thread_id}/answers", json={"response": ""}
    )
    assert empty.status_code == 422

    whitespace = client.post(
        f"/api/threads/{thread_id}/answers", json={"response": "   "}
    )
    assert whitespace.status_code == 422
