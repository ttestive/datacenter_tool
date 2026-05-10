from __future__ import annotations

import asyncio
from typing import Protocol, runtime_checkable

from core.connectors.base import Reading


@runtime_checkable
class Publisher(Protocol):
    """Anything the scheduler can hand a batch of readings to."""

    async def publish(self, readings: list[Reading]) -> None: ...


class QueuePublisher:
    """In-process publisher backed by an asyncio.Queue.

    Useful as a stand-in until the NATS bridge is wired up. Consumers can call
    `await pub.get()` to drain readings one batch at a time.
    """

    def __init__(self, maxsize: int = 1000) -> None:
        self.queue: asyncio.Queue[list[Reading]] = asyncio.Queue(maxsize=maxsize)

    async def publish(self, readings: list[Reading]) -> None:
        await self.queue.put(readings)

    async def get(self) -> list[Reading]:
        return await self.queue.get()


class NATSPublisher:
    """Placeholder for the future NATS-backed publisher.

    The container is already provisioned in docker-compose; wiring the client
    (using `nats-py`) is intentionally deferred to the next iteration so this
    phase stays focused on the collection layer.
    """

    def __init__(self, url: str, subject_prefix: str = "readings") -> None:
        self.url = url
        self.subject_prefix = subject_prefix

    async def publish(self, readings: list[Reading]) -> None:
        raise NotImplementedError(
            "NATSPublisher not yet implemented — use QueuePublisher for now"
        )
