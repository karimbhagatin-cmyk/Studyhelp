# Studyhelp — Adaptive Learning

Studyhelp is an adaptive learning system for school students. It helps a learner make progress through short, focused study sessions by diagnosing missing prerequisite knowledge, teaching only what is needed, checking understanding, and returning to the learner's original objective.

## Product mission

See [ADAPTIVE-LEARNING.md](ADAPTIVE-LEARNING.md) for the product mission and full product requirements.

## First milestone

Build and demonstrate one complete adaptive learning loop:

1. A student enters a topic or receives a randomly selected target.
2. The engine identifies a prerequisite that is not yet understood.
3. The system gives a short explanation and focused practice.
4. It retests the prerequisite.
5. It returns to the original target.
6. It saves the study thread and resumes it at the exact next step.

The first demonstrator will use a deliberately small, hand-authored topic map. It must demonstrate real state transitions and persistence; a static scripted presentation is not sufficient.

## Development

The implementation plan and milestone acceptance criteria are in [docs/](docs/).

The initial prototype is designed to run locally with Python 3.11 or later.

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest
```

On Windows, activate the environment with `.venv\\Scripts\\activate` instead of the `source` command.

The executable core now contains the topic map, prerequisite graph validation, deterministic adaptive diagnostic/remediation engine, and a SQLite repository for complete study-thread snapshots. The SQLite repository can save, reload and list threads; the engine can reconstruct the next action from a reloaded thread. Automated tests run through GitHub Actions on pushes to `main` and pull requests. The browser/API layer remains the next implementation step.

## Repository

This repository is the source of truth for product requirements, architecture decisions, implementation and progress. Existing product documents are retained; new decisions are recorded in version control.
