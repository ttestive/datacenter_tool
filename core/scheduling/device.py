from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml

from core.connectors.base import PointSpec


@dataclass(frozen=True, slots=True)
class Device:
    id: str
    protocol: str
    config: dict[str, Any]
    points: list[PointSpec]
    interval_sec: float = 5.0
    name: str | None = None
    tags: dict[str, str] = field(default_factory=dict)


def _parse_point(raw: dict[str, Any]) -> PointSpec:
    return PointSpec(
        metric=raw["metric"],
        address=raw["address"],
        data_type=raw.get("data_type", "float32"),
        scale=float(raw.get("scale", 1.0)),
        unit=raw.get("unit"),
        extra=raw.get("extra", {}) or {},
    )


def _parse_device(raw: dict[str, Any]) -> Device:
    return Device(
        id=raw["id"],
        protocol=raw["protocol"],
        config=raw.get("config", {}) or {},
        points=[_parse_point(p) for p in raw.get("points", [])],
        interval_sec=float(raw.get("interval_sec", 5.0)),
        name=raw.get("name"),
        tags=raw.get("tags", {}) or {},
    )


def load_devices_from_file(path: str | Path) -> list[Device]:
    """Load a list of Device definitions from a YAML or JSON file."""
    p = Path(path)
    data = yaml.safe_load(p.read_text())
    if not isinstance(data, dict) or "devices" not in data:
        raise ValueError(f"{p}: expected top-level mapping with 'devices' key")
    return [_parse_device(d) for d in data["devices"]]
