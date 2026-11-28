import pytest

from app.domain.graph import TopicGraphError, prerequisite_order, validate_topic_map


def sample_map():
    return {
        "concepts": {
            "a": {"prerequisites": []},
            "b": {"prerequisites": ["a"]},
            "c": {"prerequisites": ["a"]},
        },
        "targets": {"goal": {"prerequisites": ["b", "c"]}},
    }


def test_prerequisites_are_dependency_ordered_and_unique():
    assert prerequisite_order(sample_map(), "goal") == ["a", "b", "c"]


def test_unknown_prerequisite_is_rejected():
    data = sample_map()
    data["concepts"]["b"]["prerequisites"] = ["missing"]
    with pytest.raises(TopicGraphError):
        validate_topic_map(data)


def test_cycles_are_rejected():
    data = sample_map()
    data["concepts"]["a"]["prerequisites"] = ["b"]
    with pytest.raises(TopicGraphError):
        validate_topic_map(data)
