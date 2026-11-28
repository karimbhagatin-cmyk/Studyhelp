# Milestone 1 — Acceptance Criteria

## Goal

A student can enter a learning target, have a missing prerequisite identified and repaired, return to the original target, and later resume the same saved study thread.

## Required demonstration

Use the seeded target **solving quadratic equations by factorisation**.

1. Start a new seeded study thread.
2. Preserve the student's original target in the thread.
3. Ask a diagnostic question that tests a prerequisite.
4. Use the learner's response as evidence to classify the concept.
5. When a gap is detected, provide a concise explanation and focused practice.
6. Ask a retest question.
7. Update the concept state using the retest evidence.
8. Continue through any remaining required dependencies.
9. Return to a challenge on the original quadratic-equation target.
10. If the learner answers the original target challenge incorrectly, keep the thread open and allow another attempt without restarting prerequisite diagnosis.
11. Mark the target mastered and complete the thread only after a correct target response.
12. Persist the thread and its complete interaction history.
13. Close/restart the application process.
14. Resume using the thread ID and continue from the saved next action, without repeating completed diagnostics.

## Random mode

- Random mode selects a valid target from the configured initial topic set.
- It creates the same kind of persistent thread.
- It uses the same diagnosis, remediation, retest and progression engine as seeded mode.

## Concept-state semantics

The system must represent all four states:
- `not_assessed`
- `not_learned`
- `partial`
- `mastered`

A concept must not be marked mastered merely because an explanation was displayed. A state change requires learner-response evidence.

## Persistence checks

The saved thread must retain:
- Original objective and entry mode.
- Dependency path and discovered gaps.
- Questions and submitted answers.
- Concept states and assessment evidence.
- Explanations already shown.
- Current phase and next recommended action.

## Completion gate

Milestone 1 is complete only when:
- The full seeded scenario passes automatically in tests.
- Random mode is verified to use the same engine.
- Persistence and exact resumption pass after repository reload.
- A human can complete the scenario through the browser interface.
- No manual database edits are needed to make the demonstration work.

A static mock-up, hard-coded success screen or non-persistent scripted walkthrough does not satisfy this milestone.
