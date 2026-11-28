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
