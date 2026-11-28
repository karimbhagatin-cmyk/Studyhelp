import json
from pathlib import Path

from app.domain.engine import (
    continue_after_explanation,
    resume_thread,
    start_random_thread,
    start_thread,
    submit_answer,
)

TOPICS = json.loads(
    (Path(__file__).parents[1] / "app" / "content" / "topics.json").read_text()
)


def answer_all_diagnostics(thread, answers):
    for answer in answers:
        submit_answer(thread, TOPICS, answer)
    return thread


def test_gap_is_taught_retested_and_original_target_is_restored():
    thread = start_thread(TOPICS, "quadratic_factorisation")

    # The learner knows bracket expansion.
    answer_all_diagnostics(thread, ["3x + 6", "2x + 10"])
    assert thread["concept_states"]["expanding_brackets"] == "mastered"
    assert thread["last_feedback"] == "Correct."
    assert thread["current_concept_id"] == "factorisation"

    # The learner cannot yet factorise.
    answer_all_diagnostics(thread, ["x² + 5x + 6", "x² + 7x + 12"])
    assert thread["concept_states"]["factorisation"] == "not_learned"
    assert thread["phase"] == "teach"
    assert thread["last_feedback"] == "Not quite. Continue with the next step; we will use your answers to guide the lesson."
    assert thread["next_action"]["kind"] == "explanation"

    # Explanation, focused practice, then two successful retest answers.
    continue_after_explanation(thread, TOPICS)
    assert "factorisation" in thread["explanations_seen"]
    assert thread["history"][-1]["phase"] == "teach"
    assert thread["history"][-1]["explanation"] == TOPICS["concepts"]["factorisation"]["explanation"]
    submit_answer(thread, TOPICS, "(x + 2)(x + 4)")
    submit_answer(thread, TOPICS, "(x + 3)(x + 5)")
    submit_answer(thread, TOPICS, "(x + 4)(x + 5)")

    assert thread["concept_states"]["factorisation"] == "mastered"
    assert thread["current_concept_id"] == "zero_product_property"

    # Complete the remaining prerequisite.
    answer_all_diagnostics(thread, ["-2 and -3", "4 and -1"])
    assert thread["phase"] == "target_challenge"
    assert thread["next_action"]["kind"] == "target_challenge"
    assert thread["original_target_id"] == "quadratic_factorisation"

    # The learner returns to and solves the original objective.
    submit_answer(thread, TOPICS, "x = -2 and x = -3")
    assert thread["completed"] is True
    assert thread["phase"] == "completed"
    assert thread["target_state"] == "mastered"
    assert "quadratic_factorisation" not in thread["concept_states"]


def test_resume_preserves_current_step_and_history():
    thread = start_thread(TOPICS, "quadratic_factorisation")
    submit_answer(thread, TOPICS, "3x + 6")
    restored = resume_thread(thread, TOPICS)

    assert restored["thread_id"] == thread["thread_id"]
    assert restored["item_index"] == 1
    assert restored["phase"] == "diagnose"
    assert restored["next_action"]["question_number"] == 2
    assert len(restored["history"]) == 1


def test_random_entry_selects_a_target_and_uses_same_learning_engine():
    class FirstChoice:
        @staticmethod
        def choice(options):
            return options[0]

    thread = start_random_thread(TOPICS, rng=FirstChoice())
    assert thread["entry_mode"] == "random"
    assert thread["original_target_id"] == "quadratic_factorisation"
    assert thread["next_action"]["kind"] == "diagnostic_question"



def test_wrong_target_answer_keeps_original_challenge_open_for_retry():
    thread = start_thread(TOPICS, "quadratic_factorisation")

    # Move through the prerequisite chain using the successful path.
    answer_all_diagnostics(thread, ["3x + 6", "2x + 10"])
    answer_all_diagnostics(thread, ["x² + 5x + 6", "x² + 7x + 12"])
    continue_after_explanation(thread, TOPICS)
    submit_answer(thread, TOPICS, "(x + 2)(x + 4)")
    submit_answer(thread, TOPICS, "(x + 3)(x + 5)")
    submit_answer(thread, TOPICS, "(x + 4)(x + 5)")
    answer_all_diagnostics(thread, ["-2 and -3", "4 and -1"])

    assert thread["phase"] == "target_challenge"
    submit_answer(thread, TOPICS, "x = 2 and x = 3")

    assert thread["completed"] is False
    assert thread["phase"] == "target_challenge"
    assert thread["target_state"] == "partial"
    assert thread["next_action"]["kind"] == "target_challenge"
    assert thread["last_feedback"] == "Not quite yet. Your prerequisite progress is saved; try the original challenge again."
    assert "quadratic_factorisation" not in thread["concept_states"]

    submit_answer(thread, TOPICS, "x = -2 and x = -3")
    assert thread["completed"] is True
    assert thread["target_state"] == "mastered"
