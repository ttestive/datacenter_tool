from __future__ import annotations

import asyncio
import random
from typing import TYPE_CHECKING

import structlog

from core.connectors import TransientError, build

if TYPE_CHECKING:
    from core.publishing.publisher import Publisher
    from .device import Device


log = structlog.get_logger(__name__)


class PollScheduler:
    """Runs one async task per device, polling at the device's configured interval.

    Errors are categorized:
      - TransientError: log warning and back off (exponential, capped).
      - Cancellation: clean shutdown.
      - Anything else: logged as exception and treated as transient.
    """

    def __init__(
        self,
        devices: list["Device"],
        publisher: "Publisher",
        *,
        max_backoff_sec: float = 60.0,
    ) -> None:
        self._devices = devices
        self._publisher = publisher
        self._max_backoff = max_backoff_sec
        self._tasks: list[asyncio.Task[None]] = []
        self._stop = asyncio.Event()

    async def start(self) -> None:
        if self._tasks:
            raise RuntimeError("scheduler already started")
        for device in self._devices:
            task = asyncio.create_task(
                self._run_device(device), name=f"poll:{device.id}"
            )
            self._tasks.append(task)
        log.info("scheduler.started", device_count=len(self._devices))

    async def stop(self) -> None:
        self._stop.set()
        for t in self._tasks:
            t.cancel()
        results = await asyncio.gather(*self._tasks, return_exceptions=True)
        for r in results:
            if isinstance(r, Exception) and not isinstance(r, asyncio.CancelledError):
                log.warning("scheduler.task_exit_error", error=str(r))
        self._tasks.clear()
        log.info("scheduler.stopped")

    async def run_forever(self) -> None:
        await self.start()
        try:
            await self._stop.wait()
        finally:
            await self.stop()

    async def _run_device(self, device: "Device") -> None:
        backoff = 1.0
        bound_log = log.bind(device_id=device.id, protocol=device.protocol)

        while not self._stop.is_set():
            connector = build(device.protocol, device.id, device.config)
            try:
                async with connector:
                    bound_log.info("device.connected")
                    backoff = 1.0
                    while not self._stop.is_set():
                        try:
                            readings = await connector.read(device.points)
                        except TransientError as e:
                            bound_log.warning("device.read_transient", error=str(e))
                            break  # reconnect
                        except Exception as e:
                            bound_log.exception("device.read_unexpected", error=str(e))
                            break  # reconnect

                        if readings:
                            await self._publisher.publish(readings)

                        try:
                            await asyncio.wait_for(
                                self._stop.wait(), timeout=device.interval_sec
                            )
                            return  # stop requested during sleep
                        except asyncio.TimeoutError:
                            pass  # normal: interval elapsed, poll again
            except TransientError as e:
                bound_log.warning("device.connect_transient", error=str(e))
            except asyncio.CancelledError:
                raise
            except Exception as e:
                bound_log.exception("device.loop_unexpected", error=str(e))

            # Back off before reconnecting; jitter avoids thundering-herd reconnects.
            delay = min(self._max_backoff, backoff) * (0.8 + random.random() * 0.4)
            bound_log.info("device.backoff", seconds=round(delay, 2))
            try:
                await asyncio.wait_for(self._stop.wait(), timeout=delay)
                return
            except asyncio.TimeoutError:
                backoff = min(self._max_backoff, backoff * 2)
