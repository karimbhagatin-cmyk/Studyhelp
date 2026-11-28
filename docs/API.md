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


## Student interface and GitHub Pages

The static student interface is in `site/index.html`. The Pages workflow deploys this directory when files under `site/` change on `main`, or when manually dispatched.

One-time repository setup: open **Settings → Pages** and set the build/deployment source to **GitHub Actions**. The deployment workflow then publishes the site at:

`https://karimbhagatin-cmyk.github.io/Studyhelp/`

The student page asks for the API base address. The Python API must be deployed separately; GitHub Pages does not run FastAPI or host the SQLite database. Configure `STUDYHELP_ALLOWED_ORIGINS` on the API host to include the exact website origin (without a path), and set `STUDYHELP_DATABASE` to a persistent disk path.

**Prototype security boundary:** the current API has no student authentication or account ownership checks. Do not expose it as a public student service or store real student personal data until authentication, authorization, rate limits and privacy controls are implemented.
