"""Prerequisite graph utilities for the adaptive learning engine."""

from __future__ import annotations


class TopicGraphError(ValueError):
    """Raised when topic content contains an invalid prerequisite graph."""


def validate_topic_map(topic_map: dict) -> None:
    concepts = topic_map.get("concepts", {})
    targets = topic_map.get("targets", {})
    if not concepts or not targets:
        raise TopicGraphError("Topic map must define concepts and targets.")

    for concept_id, concept in concepts.items():
        for prerequisite in concept.get("prerequisites", []):
            if prerequisite not in concepts:
                raise TopicGraphError(
                    f"Concept '{concept_id}' references unknown prerequisite '{prerequisite}'."
                )

    for target_id, target in targets.items():
        for prerequisite in target.get("prerequisites", []):
            if prerequisite not in concepts:
                raise TopicGraphError(
                    f"Target '{target_id}' references unknown prerequisite '{prerequisite}'."
                )

    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(concept_id: str) -> None:
        if concept_id in visiting:
            raise TopicGraphError(f"Prerequisite cycle detected at '{concept_id}'.")
        if concept_id in visited:
            return
        visiting.add(concept_id)
        for prerequisite in concepts[concept_id].get("prerequisites", []):
            visit(prerequisite)
        visiting.remove(concept_id)
        visited.add(concept_id)

    for concept_id in concepts:
        visit(concept_id)


def prerequisite_order(topic_map: dict, target_id: str) -> list[str]:
    """Return unique prerequisites in dependency-first order, excluding target."""
    validate_topic_map(topic_map)
    targets = topic_map["targets"]
    concepts = topic_map["concepts"]
    if target_id not in targets:
        raise TopicGraphError(f"Unknown learning target '{target_id}'.")

    ordered: list[str] = []
    visited: set[str] = set()

    def add(concept_id: str) -> None:
        if concept_id in visited:
            return
        visited.add(concept_id)
        for prerequisite in concepts[concept_id].get("prerequisites", []):
            add(prerequisite)
        ordered.append(concept_id)

    for prerequisite in targets[target_id].get("prerequisites", []):
        add(prerequisite)
    return ordered
