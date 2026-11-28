"""Deterministic adaptive learning loop.

This module deliberately has no web-framework or database dependency. A study
thread is a plain serialisable dictionary so it can be persisted by any adapter.
"""

from __future__ import annotations

from copy import deepcopy
import random
from uuid import uuid4

from app.domain.graph import prerequisite_order, validate_topic_map

KNOWLEDGE_STATES = {"not_assessed", "not_learned", "partial", "mastered"}


def _normalise(value: str) -> str:
    return " ".join(
        value.lower().replace("²", "2").replace("×", "*").replace(" ", "").split()
    ).replace(" ", "")


def _is_correct(response: str, accepted_answers: list[str]) -> bool:
    candidate = _normalise(str(response))
    return any(candidate == _normalise(answer) for answer in accepted_answers)


def _action(thread: dict, topic_map: dict) -> dict:
    phase = thread["phase"]
    concept_id = thread.get("current_concept_id")

    if phase == "diagnose":
        concept = topic_map["concepts"][concept_id]
        question = concept["diagnostic"][thread["item_index"]]
        return {
            "kind": "diagnostic_question",
            "concept_id": concept_id,
            "concept_title": concept["title"],
            "question": question["prompt"],
            "question_number": thread["item_index"] + 1,
            "question_count": len(concept["diagnostic"]),
        }
    if phase == "teach":
        concept = topic_map["concepts"][concept_id]
        return {
            "kind": "explanation",
            "concept_id": concept_id,
            "concept_title": concept["title"],
            "text": concept["explanation"],
        }
    if phase == "practice":
        concept = topic_map["concepts"][concept_id]
        question = concept["practice"]
        return {
            "kind": "practice_question",
            "concept_id": concept_id,
            "concept_title": concept["title"],
            "question": question["prompt"],
        }
    if phase == "retest":
        concept = topic_map["concepts"][concept_id]
        question = concept["retest"][thread["item_index"]]
        return {
            "kind": "retest_question",
            "concept_id": concept_id,
            "concept_title": concept["title"],
            "question": question["prompt"],
            "question_number": thread["item_index"] + 1,
            "question_count": len(concept["retest"]),
        }
    if phase == "target_challenge":
        target = topic_map["targets"][thread["original_target_id"]]
        return {
            "kind": "target_challenge",
            "target_id": thread["original_target_id"],
            "target_title": target["title"],
            "question": target["target_challenge"]["prompt"],
        }
    if phase == "completed":
        return {
            "kind": "completed",
            "message": "You have reached the original learning objective.",
            "target_id": thread["original_target_id"],
        }
    raise ValueError(f"Unsupported study phase: {phase}")


def _set_next_concept(thread: dict, topic_map: dict) -> None:
    order = thread["dependency_order"]
    for concept_id in order:
        if thread["concept_states"][concept_id] != "mastered":
            thread["current_concept_id"] = concept_id
            thread["phase"] = "diagnose"
            thread["item_index"] = 0
            thread["diagnostic_correct"] = []
            thread["retest_correct"] = []
            return
    thread["current_concept_id"] = None
    thread["phase"] = "target_challenge"


def start_thread(
    topic_map: dict,
    target_id: str,
    entry_mode: str = "seeded",
    thread_id: str | None = None,
) -> dict:
    validate_topic_map(topic_map)
    if entry_mode not in {"seeded", "random"}:
        raise ValueError("entry_mode must be 'seeded' or 'random'.")
    if target_id not in topic_map["targets"]:
        raise ValueError(f"Unknown target '{target_id}'.")

    order = prerequisite_order(topic_map, target_id)
    thread = {
        "thread_id": thread_id or str(uuid4()),
        "entry_mode": entry_mode,
        "original_target_id": target_id,
        "dependency_order": order,
        "concept_states": {
            concept_id: "not_assessed" for concept_id in topic_map["concepts"]
        },
        "target_state": "not_assessed",
        "evidence": {},
        "history": [],
        "explanations_seen": [],
        "phase": "diagnose" if order else "target_challenge",
        "current_concept_id": order[0] if order else None,
        "item_index": 0,
        "diagnostic_correct": [],
        "retest_correct": [],
        "intervention_count": {},
        "completed": False,
    }
    thread["next_action"] = _action(thread, topic_map)
    return thread



def start_random_thread(topic_map: dict, rng=None, thread_id: str | None = None) -> dict:
    """Select a configured target and start it through the shared learning engine."""
    validate_topic_map(topic_map)
    chooser = rng if rng is not None else random
    target_id = chooser.choice(sorted(topic_map["targets"]))
    return start_thread(
        topic_map, target_id, entry_mode="random", thread_id=thread_id
    )


def continue_after_explanation(thread: dict, topic_map: dict) -> dict:
    if thread["phase"] != "teach":
        raise ValueError("An explanation can only be continued from the teach phase.")
    concept_id = thread["current_concept_id"]
    explanation = topic_map["concepts"][concept_id]["explanation"]
    thread.setdefault("explanations_seen", []).append(concept_id)
    thread["history"].append({
        "phase": "teach",
        "concept_id": concept_id,
        "explanation": explanation,
    })
    thread["phase"] = "practice"
    thread["next_action"] = _action(thread, topic_map)
    return thread


def submit_answer(thread: dict, topic_map: dict, response: str) -> dict:
    """Record one answer, update evidence and return the next action."""
    if thread.get("completed") or thread["phase"] == "completed":
        raise ValueError("This study thread is already completed.")

    phase = thread["phase"]
    concept_id = thread.get("current_concept_id")
    correct = False

    if phase == "diagnose":
        question = topic_map["concepts"][concept_id]["diagnostic"][thread["item_index"]]
        correct = _is_correct(response, question["answer"])
        thread["diagnostic_correct"].append(correct)
        thread["history"].append({
            "phase": phase, "concept_id": concept_id,
            "question": question["prompt"], "response": response, "correct": correct,
        })
        if thread["item_index"] + 1 < len(topic_map["concepts"][concept_id]["diagnostic"]):
            thread["item_index"] += 1
        else:
            score = sum(thread["diagnostic_correct"])
            total = len(thread["diagnostic_correct"])
            state = "mastered" if score == total else ("partial" if score else "not_learned")
            thread["concept_states"][concept_id] = state
            thread["evidence"][concept_id] = {
                "diagnostic_correct": score, "diagnostic_total": total,
            }
            if state == "mastered":
                _set_next_concept(thread, topic_map)
            else:
                thread["phase"] = "teach"
                thread["item_index"] = 0

    elif phase == "practice":
        concept = topic_map["concepts"][concept_id]
        question = concept["practice"]
        correct = _is_correct(response, question["answer"])
        thread["history"].append({
            "phase": phase, "concept_id": concept_id,
            "question": question["prompt"], "response": response, "correct": correct,
        })
        if correct:
            thread["phase"] = "retest"
            thread["item_index"] = 0

    elif phase == "retest":
        question = topic_map["concepts"][concept_id]["retest"][thread["item_index"]]
        correct = _is_correct(response, question["answer"])
        thread["retest_correct"].append(correct)
        thread["history"].append({
            "phase": phase, "concept_id": concept_id,
            "question": question["prompt"], "response": response, "correct": correct,
        })
        if thread["item_index"] + 1 < len(topic_map["concepts"][concept_id]["retest"]):
            thread["item_index"] += 1
        else:
            score = sum(thread["retest_correct"])
            total = len(thread["retest_correct"])
            thread["evidence"][concept_id]["retest_correct"] = score
            thread["evidence"][concept_id]["retest_total"] = total
            if score == total:
                thread["concept_states"][concept_id] = "mastered"
                _set_next_concept(thread, topic_map)
            else:
                # Retain the unresolved state and give another focused practice cycle.
                thread["concept_states"][concept_id] = "partial" if score else "not_learned"
                thread["intervention_count"][concept_id] = (
                    thread["intervention_count"].get(concept_id, 0) + 1
                )
                thread["phase"] = "teach"
                thread["item_index"] = 0
                thread["retest_correct"] = []

    elif phase == "target_challenge":
        target = topic_map["targets"][thread["original_target_id"]]
        question = target["target_challenge"]
        correct = _is_correct(response, question["answer"])
        thread["history"].append({
            "phase": phase, "target_id": thread["original_target_id"],
            "question": question["prompt"], "response": response, "correct": correct,
        })
        thread["target_state"] = "mastered" if correct else "partial"
        if correct:
            thread["completed"] = True
            thread["phase"] = "completed"

    else:
        raise ValueError(f"Cannot submit an answer during phase '{phase}'.")

    if correct:
        thread["last_feedback"] = "Correct."
    elif phase == "practice":
        thread["last_feedback"] = "Not quite yet. Review the explanation and try again."
    elif phase == "target_challenge":
        thread["last_feedback"] = "Not quite yet. Your prerequisite progress is saved; you can return to this challenge."
    elif thread["phase"] == "teach":
        thread["last_feedback"] = "This concept needs another explanation and practice round."
    else:
        thread["last_feedback"] = "Not quite. Continue with the next step; we will use your answers to guide the lesson."

    thread["next_action"] = _action(thread, topic_map)
    return thread


def resume_thread(thread: dict, topic_map: dict) -> dict:
    """Rebuild the next action from persisted state without restarting diagnosis."""
    restored = deepcopy(thread)
    # Backward-compatible default for threads saved before target_state existed.
    restored.setdefault("target_state", "not_assessed")
    restored["next_action"] = _action(restored, topic_map)
    return restored
