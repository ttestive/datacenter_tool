from __future__ import annotations

from typing import Any, Callable, TypeVar

from .base import BaseConnector

_REGISTRY: dict[str, type[BaseConnector]] = {}

T = TypeVar("T", bound=BaseConnector)


def register(name: str) -> Callable[[type[T]], type[T]]:
    """Decorator to register a connector implementation under a protocol name."""

    def deco(cls: type[T]) -> type[T]:
        if name in _REGISTRY:
            raise ValueError(f"connector {name!r} already registered")
        _REGISTRY[name] = cls
        return cls

    return deco


def build(protocol: str, device_id: str, config: dict[str, Any]) -> BaseConnector:
    try:
        cls = _REGISTRY[protocol]
    except KeyError as e:
        raise ValueError(
            f"unknown protocol {protocol!r}. registered: {sorted(_REGISTRY)}"
        ) from e
    return cls(device_id, config)


def available_protocols() -> list[str]:
    return sorted(_REGISTRY)
