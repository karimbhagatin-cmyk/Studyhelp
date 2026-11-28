# Initial API contract

The API exposes the same deterministic learning engine used by the domain tests. The API layer does not contain separate learning rules.

Base URL when running locally: `http://127.0.0.1:8000`

## Health

`GET /health`

Returns `{"status":"ok"}`.

## Start a study thread

`POST /api/threads`

Seeded request:

```json
{
  "entry_mode": "seeded",
  "target_id": "quadratic_factorisation"
}
```

Random request:

```json
{
  "entry_mode": "random"
}
```

The response includes the thread ID, current phase, recorded state and next action.

## Retrieve and resume

`GET /api/threads/{thread_id}`

Loads the saved thread and reconstructs its next action. It does not repeat completed diagnostic questions.

## Submit an answer

`POST /api/threads/{thread_id}/answers`

```json
{
  "response": "3x + 6"
}
```

The updated thread is persisted before the response is returned.

## Continue after an explanation

`POST /api/threads/{thread_id}/continue`

Moves from the explanation phase to the focused practice question and persists the new state.

## Persistence

The default SQLite file is `data/studyhelp.sqlite3`. Override it with the `STUDYHELP_DATABASE` environment variable. The current prototype stores complete thread snapshots as JSON in SQLite. Authentication, student ownership, concurrent-session controls and production database operations are not implemented yet.
