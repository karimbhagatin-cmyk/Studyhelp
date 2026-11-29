# Technical Plan — First Working Prototype

## 1. Objective

Implement the smallest testable system that proves the adaptive learning loop described in [ADAPTIVE-LEARNING.md](../ADAPTIVE-LEARNING.md).

The first milestone is an educational-engine prototype, not a production platform. It must perform prerequisite diagnosis, targeted remediation, retesting, return-to-target and persistent resumption.

## 2. Prototype scope

### Included

- Seeded entry: a student enters a target topic.
- Random entry: the system selects from a small configured set of learning targets.
- A small prerequisite graph with explicit directed dependencies.
- Diagnostic questions associated with concepts.
- Four concept states: `mastered`, `partial`, `not_learned`, and `not_assessed`.
- Targeted explanation and practice for a diagnosed gap.
- Retesting and adaptive progression.
- Return to the original target after prerequisite repair.
- Persistent study threads, including answers, explanations, concept states and next action.
- Resume by thread identifier without restarting completed diagnostics.
- Automated tests for the engine and persistence.

### Excluded from this milestone

Authentication, multi-user accounts, AI-generated curriculum, LLM integration, payments, credits, advertising, guardian flows, school dashboards, analytics infrastructure and production deployment.

These are intentionally deferred. They are not prerequisites for proving the learning model.

### Planned product modules after the first milestone

The product architecture will also provide for a **Student Contribution Studio and Knowledge Repository**. Its requirements are recorded in [STUDENT-CONTRIBUTIONS.md](STUDENT-CONTRIBUTIONS.md). This includes student-authored notes and explanations, presentation assistance with student approval, moderated publication, searchable topic organisation, correction history and carefully controlled academic peer exchange.

These are planned modules, not additions to the first milestone. They must not delay verification of the adaptive learning loop. Keep contribution storage, moderation and any later communication service separate from the learning-domain engine. The engine may consume reviewed repository resources as supplementary explanations, but repository popularity must never determine mastery.

## 3. Initial technical shape

Use a small Python application with clear separation between the learning domain and its delivery mechanisms.

- **Runtime:** Python 3.11 or later.
- **Application/API:** FastAPI.
- **Validation:** Pydantic models.
- **Persistence:** SQLite for the prototype.
- **Interface:** A lightweight mobile-first static browser interface in `site/`, published through GitHub Pages. It calls the FastAPI service; the API is hosted separately. Avoid a frontend build system initially.
- **Tests:** pytest.
- **Content:** Version-controlled, hand-authored topic and question definitions in JSON or Python data modules.

These are prototype choices, not permanent platform commitments. Keep interfaces modular so the engine can later be embedded or exposed as a standalone service.

## 4. Proposed module boundaries

```text
app/
  main.py                 # Application entry point and HTTP routes
  domain/
    models.py             # Concepts, questions, answers, thread state
    graph.py              # Prerequisite graph traversal and validation
    engine.py             # Diagnosis, remediation and progression
  content/
    topics.json           # Initial topic and prerequisite definitions
  storage/
    sqlite_repository.py  # SQLite implementation
site/
  index.html              # Static mobile-first student interface
tests/
  test_graph.py
  test_engine.py
  test_persistence.py
docs/
```

The exact layout may be adjusted during implementation, but domain logic must not depend on FastAPI, browser code or SQLite.

## 5. Learning model

### Concept graph

Represent each concept as a node. An edge from concept A to concept B means B requires A. The graph must be acyclic for the first prototype. Validate unknown references and cycles when loading content.

For the first demonstration, use a small chain/branch around the target **solving quadratic equations by factorisation**. Candidate prerequisites include:
- Multiplication of brackets (expansion)
- Factorisation
- Solving simple equations
- Understanding the zero-product property

The content author must specify the actual dependency edges and diagnostic evidence. Do not assume that every learner needs every prerequisite.

### Knowledge states

- `not_assessed`: insufficient evidence to classify.
- `not_learned`: diagnostic evidence indicates the concept is not yet understood.
- `partial`: some understanding is demonstrated, but application is unreliable.
- `mastered`: sufficient successful evidence is demonstrated.

A single wrong answer must not automatically be treated as proof that a concept is unlearnt. The prototype should support more than one diagnostic item or a retry where needed, and record the evidence behind a state change.

### Adaptive loop

1. Create a thread with an immutable original target and entry mode.
2. Resolve the target's prerequisite subgraph in dependency order.
3. Assess only concepts whose state is unknown or whose stored evidence is stale/insufficient.
4. Select the earliest unresolved prerequisite on the path to the target.
5. If evidence indicates a gap, present a short explanation and focused practice.
6. Retest that concept and update its state from the evidence.
7. If the concept is sufficiently secure, continue to the next unresolved dependency.
8. When required dependencies are sufficiently secure, present the original target challenge.
9. Save after each meaningful interaction so interruption does not lose progress.

The engine should expose a clear next action, such as `diagnose`, `teach`, `practice`, `retest`, or `target_challenge`. The interface renders that action; it does not decide the learning route.

## 6. Persistent study thread

A thread must retain at least:

- Stable thread ID and creation/update timestamps.
- Entry mode and original student objective.
- Resolved target concept.
- Current phase and next action.
- Dependency order/path used.
- Per-concept knowledge state and supporting assessment evidence.
- Ordered interaction history: prompt, response, correctness, feedback and explanation.
- Any unresolved gaps.

Use SQLite transactions for thread updates. Resumption must load the saved state and continue from its next action. Do not rerun completed diagnostics merely because the browser was closed.

For the prototype, no login is required; a thread ID is sufficient to demonstrate persistence. Production ownership and access controls are later work.

## 7. Content and question design

Keep content separate from engine logic. Each concept should define:
- Stable concept ID and student-facing title.
- Class/grade and subject metadata for later filtering.
- Prerequisite concept IDs.
- Short diagnostic question(s) with answer evaluation.
- Short explanation.
- Focused practice question(s) with answer evaluation.
- Retest question(s).
- Target challenge(s), where applicable.

Use authored, deterministic questions for the first milestone. This makes expected outcomes reproducible and allows the engine to be tested independently of a language model.

## 8. First demonstrator scenario

The primary acceptance scenario is a seeded student objective: **solve a quadratic equation by factorisation**.

The test learner demonstrates that a prerequisite is missing. The engine must:
- Preserve the quadratic-equation objective.
- Identify the missing prerequisite from diagnostic evidence.
- Teach and practise that prerequisite.
- Retest it.
- Update its knowledge state.
- Return to the original quadratic-equation objective.
- Save the thread at each step.
- Resume the thread after a simulated application restart without repeating completed steps.

Random mode must use the same engine and thread model, differing only in how the initial target is selected.

## 9. Quality gates

- Unit tests cover graph validation, dependency ordering, state transitions and progression.
- Persistence tests cover create, update, close/reopen and exact resumption.
- API tests cover seeded start, random start, answer submission and resume.
- The acceptance scenario is executable as a repeatable test.
- The browser interface is usable on a narrow mobile viewport.
- No feature is considered complete solely because it appears in the interface.

## 10. Next implementation sequence

1. Define the initial topic graph and deterministic question content.
2. Implement domain models and graph validation.
3. Implement the adaptive state machine and unit tests.
4. Implement SQLite thread persistence and resumption tests.
5. Expose the engine through a small FastAPI interface.
6. Add the minimal student interface.
7. Run the complete acceptance scenario and document observed results.

Do not expand the topic catalogue until this end-to-end scenario works.
