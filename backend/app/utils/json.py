import json
from typing import Any


def dumps_list(items: list[Any]) -> str:
    """Convert list to JSON string, handling complex objects"""
    return json.dumps(items, ensure_ascii=False)


def loads_list(value: str | None) -> list[Any]:
    """Load JSON string back to list, preserving object structure"""
    if not value:
        return []
    try:
        loaded: Any = json.loads(value)
    except json.JSONDecodeError:
        return []
    if not isinstance(loaded, list):
        return []
    # Return items as-is (dicts/strings), don't force string conversion
    return loaded
