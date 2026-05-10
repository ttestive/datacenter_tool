from __future__ import annotations

import asyncio
import logging
import signal
import sys
from pathlib import Path

import structlog

from core.publishing import QueuePublisher
from core.scheduling import PollScheduler, load_devices_from_file


def _setup_logging() -> None:
    logging.basicConfig(format="%(message)s", stream=sys.stdout, level=logging.INFO)
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.dev.ConsoleRenderer(),
        ],
    )


log = structlog.get_logger("dct.main")


async def _consume_readings(publisher: QueuePublisher, stop: asyncio.Event) -> None:
    while not stop.is_set():
        try:
            batch = await asyncio.wait_for(publisher.get(), timeout=1.0)
        except asyncio.TimeoutError:
            continue
        for r in batch:
            log.info(
                "reading",
                device=r.device_id,
                metric=r.metric,
                value=r.value,
                unit=r.unit,
                ts=r.timestamp.isoformat(),
                quality=r.quality,
            )


async def _amain() -> int:
    _setup_logging()

    devices_path = Path("devices.yaml")
    if not devices_path.exists():
        devices_path = Path("devices.example.yaml")
    log.info("loading_devices", path=str(devices_path))

    devices = load_devices_from_file(devices_path)
    if not devices:
        log.warning("no_devices_configured")
        return 1

    publisher = QueuePublisher()
    scheduler = PollScheduler(devices, publisher)
    stop = asyncio.Event()

    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        loop.add_signal_handler(sig, stop.set)

    consumer = asyncio.create_task(_consume_readings(publisher, stop), name="consumer")
    scheduler_task = asyncio.create_task(scheduler.run_forever(), name="scheduler")

    await stop.wait()
    log.info("shutdown_requested")

    await scheduler.stop()
    consumer.cancel()
    await asyncio.gather(scheduler_task, consumer, return_exceptions=True)
    return 0


def main() -> None:
    raise SystemExit(asyncio.run(_amain()))


if __name__ == "__main__":
    main()
