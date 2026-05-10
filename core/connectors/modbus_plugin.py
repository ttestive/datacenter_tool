from __future__ import annotations

import asyncio
import struct
from dataclasses import dataclass
from typing import Any

from pymodbus.client import AsyncModbusTcpClient
from pymodbus.exceptions import ModbusException

from .base import BaseConnector, PointSpec, Reading, TransientError
from .registry import register

# Width in 16-bit registers for each supported data type.
_TYPE_WIDTH: dict[str, int] = {
    "uint16": 1,
    "int16": 1,
    "uint32": 2,
    "int32": 2,
    "float32": 2,
}


@dataclass(frozen=True, slots=True)
class _Group:
    start: int
    count: int
    points: list[PointSpec]


def _decode(registers: list[int], data_type: str, byte_order: str) -> float | int:
    """Decode a slice of holding registers into a Python value.

    byte_order: "be" (default) or "le" (swaps high/low word for 32-bit types).
    """
    if data_type == "uint16":
        return registers[0]
    if data_type == "int16":
        raw = registers[0]
        return raw - 0x10000 if raw >= 0x8000 else raw

    hi, lo = registers[0], registers[1]
    if byte_order == "le":
        hi, lo = lo, hi
    packed = struct.pack(">HH", hi, lo)
    if data_type == "uint32":
        return struct.unpack(">I", packed)[0]
    if data_type == "int32":
        return struct.unpack(">i", packed)[0]
    if data_type == "float32":
        return struct.unpack(">f", packed)[0]
    raise ValueError(f"unsupported data_type {data_type!r}")


def _coalesce(points: list[PointSpec], max_gap: int = 4) -> list[_Group]:
    """Group points whose addresses are close enough to fetch in one read."""
    if not points:
        return []
    indexed = sorted(points, key=lambda p: int(p.address))
    groups: list[_Group] = []
    current: list[PointSpec] = [indexed[0]]
    start = int(indexed[0].address)
    end = start + _TYPE_WIDTH[indexed[0].data_type]

    for p in indexed[1:]:
        addr = int(p.address)
        width = _TYPE_WIDTH[p.data_type]
        if addr <= end + max_gap:
            current.append(p)
            end = max(end, addr + width)
        else:
            groups.append(_Group(start, end - start, current))
            current = [p]
            start = addr
            end = addr + width
    groups.append(_Group(start, end - start, current))
    return groups


@register("modbus_tcp")
class ModbusTCPConnector(BaseConnector):
    """Async Modbus TCP connector.

    Expected config keys:
      host: str                          (required)
      port: int = 502
      unit_id: int = 1
      timeout_sec: float = 3.0
      byte_order: "be" | "le" = "be"     (for 32-bit types)
      register_type: "holding" | "input" = "holding"
    """

    def __init__(self, device_id: str, config: dict[str, Any]) -> None:
        super().__init__(device_id, config)
        self._client: AsyncModbusTcpClient | None = None
        self._lock = asyncio.Lock()

    async def connect(self) -> None:
        client = AsyncModbusTcpClient(
            host=self.config["host"],
            port=int(self.config.get("port", 502)),
            timeout=float(self.config.get("timeout_sec", 3.0)),
        )
        ok = await client.connect()
        if not ok or not client.connected:
            raise TransientError(f"modbus connect failed for {self.device_id}")
        self._client = client

    async def disconnect(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None

    async def read(self, points: list[PointSpec]) -> list[Reading]:
        if self._client is None or not self._client.connected:
            raise TransientError("modbus client not connected")

        unit_id = int(self.config.get("unit_id", 1))
        byte_order = str(self.config.get("byte_order", "be")).lower()
        register_type = str(self.config.get("register_type", "holding")).lower()

        readings: list[Reading] = []
        async with self._lock:
            for group in _coalesce(points):
                try:
                    if register_type == "input":
                        rr = await self._client.read_input_registers(
                            address=group.start, count=group.count, slave=unit_id
                        )
                    else:
                        rr = await self._client.read_holding_registers(
                            address=group.start, count=group.count, slave=unit_id
                        )
                except ModbusException as e:
                    raise TransientError(f"modbus read error: {e}") from e

                if rr.isError():
                    raise TransientError(f"modbus error response: {rr}")

                regs = rr.registers
                ts = Reading.now_utc()
                for p in group.points:
                    offset = int(p.address) - group.start
                    width = _TYPE_WIDTH[p.data_type]
                    raw = _decode(regs[offset : offset + width], p.data_type, byte_order)
                    value = raw * p.scale if p.scale != 1.0 else raw
                    readings.append(
                        Reading(
                            device_id=self.device_id,
                            metric=p.metric,
                            value=value,
                            timestamp=ts,
                            unit=p.unit,
                        )
                    )
        return readings
