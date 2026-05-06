import json
from typing import Any


def dumps_list(items: list[str]) -> str:
    return json.dumps(items, ensure_ascii=False)


def loads_list(value: str | None) -> list[str]:
    if not value:
        return []
    try:
        loaded: Any = json.loads(value)
    except json.JSONDecodeError:
        return []
    if not isinstance(loaded, list):
        return []
    return [str(item) for item in loaded]
