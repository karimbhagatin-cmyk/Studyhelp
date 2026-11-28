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

The initial prototype is designed to run locally with Python. Detailed setup instructions will be added with the first executable implementation.

## Repository

This repository is the source of truth for product requirements, architecture decisions, implementation and progress. Existing product documents are retained; new decisions are recorded in version control.
