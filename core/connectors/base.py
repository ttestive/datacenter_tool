from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Literal

Quality = Literal["good", "uncertain", "bad"]


@dataclass(frozen=True, slots=True)
class PointSpec:
    """Describes a single point to be polled from a device, independent of protocol."""

    metric: str
    address: Any
    data_type: str = "float32"
    scale: float = 1.0
    unit: str | None = None
    extra: dict[str, Any] = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class Reading:
    device_id: str
    metric: str
    value: float | int | bool | str | None
    timestamp: datetime
    quality: Quality = "good"
    unit: str | None = None

    @staticmethod
    def now_utc() -> datetime:
        return datetime.now(timezone.utc)


class ConnectorError(Exception):
    """Base class for connector-level failures."""


class TransientError(ConnectorError):
    """Recoverable failure — the scheduler should back off and retry."""


class PermanentError(ConnectorError):
    """Non-recoverable failure — the device should be quarantined or alarmed."""


class BaseConnector(ABC):
    """Single contract every protocol plugin implements.

    Lifecycle: connect() -> read() (many times) -> disconnect().
    Use as `async with build(...) as conn` for safe cleanup.
    """

    def __init__(self, device_id: str, config: dict[str, Any]) -> None:
        self.device_id = device_id
        self.config = config

    @abstractmethod
    async def connect(self) -> None: ...

    @abstractmethod
    async def disconnect(self) -> None: ...

    @abstractmethod
    async def read(self, points: list[PointSpec]) -> list[Reading]:
        """Read many points in as few round-trips as possible."""

    async def __aenter__(self) -> "BaseConnector":
        await self.connect()
        return self

    async def __aexit__(self, exc_type, exc, tb) -> None:
        await self.disconnect()
