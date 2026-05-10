from __future__ import annotations

import asyncio
from typing import Any

import BAC0

from .base import BaseConnector, PointSpec, Reading, TransientError
from .registry import register


@register("bacnet_ip")
class BACnetIPConnector(BaseConnector):
    """BACnet/IP connector built on top of BAC0.

    Expected config keys:
      local_ip: str | None        local NIC IP (BAC0 default if None)
      bbmd: str | None            optional BBMD address ("ip:port")
      device_address: str         BACnet address of the target device (required)
      device_instance: int        BACnet instance number (required)

    PointSpec.address must be a BACnet identifier in the form
    "<object_type>:<instance>", e.g. "analogInput:1" or "binaryValue:3".
    PointSpec.extra may contain "property" (default "presentValue").
    """

    def __init__(self, device_id: str, config: dict[str, Any]) -> None:
        super().__init__(device_id, config)
        self._bus: Any = None
        self._lock = asyncio.Lock()

    async def connect(self) -> None:
        kwargs: dict[str, Any] = {}
        if self.config.get("local_ip"):
            kwargs["ip"] = self.config["local_ip"]
        if self.config.get("bbmd"):
            kwargs["bbmdAddress"] = self.config["bbmd"]
            kwargs["bbmdTTL"] = int(self.config.get("bbmd_ttl", 900))
        try:
            # BAC0.connect is sync — run it in a thread to keep the loop free.
            self._bus = await asyncio.to_thread(BAC0.connect, **kwargs)
        except Exception as e:
            raise TransientError(f"bacnet connect failed: {e}") from e

    async def disconnect(self) -> None:
        if self._bus is not None:
            try:
                await asyncio.to_thread(self._bus.disconnect)
            except Exception:
                pass
            self._bus = None

    def _build_request(self, points: list[PointSpec]) -> str:
        """Build a BAC0 readMultiple request string for the target device."""
        addr = self.config["device_address"]
        instance = self.config["device_instance"]
        parts: list[str] = [f"{addr} device {instance}"]
        for p in points:
            obj_type, obj_inst = str(p.address).split(":", 1)
            prop = p.extra.get("property", "presentValue") if p.extra else "presentValue"
            parts.append(f"{obj_type} {obj_inst} {prop}")
        return " ".join(parts)

    async def read(self, points: list[PointSpec]) -> list[Reading]:
        if self._bus is None:
            raise TransientError("bacnet bus not connected")

        request = self._build_request(points)
        async with self._lock:
            try:
                raw = await asyncio.to_thread(self._bus.readMultiple, request)
            except Exception as e:
                raise TransientError(f"bacnet readMultiple failed: {e}") from e

        # BAC0.readMultiple returns a list aligned with the requested properties.
        if not isinstance(raw, (list, tuple)) or len(raw) != len(points):
            raise TransientError(f"unexpected bacnet response: {raw!r}")

        ts = Reading.now_utc()
        readings: list[Reading] = []
        for p, value in zip(points, raw):
            scaled = value * p.scale if isinstance(value, (int, float)) and p.scale != 1.0 else value
            readings.append(
                Reading(
                    device_id=self.device_id,
                    metric=p.metric,
                    value=scaled,
                    timestamp=ts,
                    unit=p.unit,
                )
            )
        return readings
