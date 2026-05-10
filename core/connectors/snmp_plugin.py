from __future__ import annotations

import asyncio
from typing import Any

from pysnmp.hlapi.v3arch.asyncio import (
    CommunityData,
    ContextData,
    ObjectIdentity,
    ObjectType,
    SnmpEngine,
    UdpTransportTarget,
    get_cmd,
)

from .base import BaseConnector, PointSpec, Reading, TransientError
from .registry import register


def _coerce_value(snmp_value: Any, data_type: str) -> float | int | str | None:
    if snmp_value is None:
        return None
    try:
        py = snmp_value.prettyPrint() if hasattr(snmp_value, "prettyPrint") else snmp_value
    except Exception:
        py = str(snmp_value)
    if data_type in ("int", "uint32", "counter32", "counter64", "gauge32", "timeticks"):
        try:
            return int(py)
        except (TypeError, ValueError):
            return None
    if data_type == "float":
        try:
            return float(py)
        except (TypeError, ValueError):
            return None
    return str(py)


@register("snmp_v2c")
class SNMPv2Connector(BaseConnector):
    """SNMPv2c connector — reads scalar OIDs in parallel per poll cycle.

    Expected config keys:
      host: str                  (required)
      port: int = 161
      community: str = "public"
      timeout_sec: float = 2.0
      retries: int = 1
    """

    def __init__(self, device_id: str, config: dict[str, Any]) -> None:
        super().__init__(device_id, config)
        self._engine: SnmpEngine | None = None

    async def connect(self) -> None:
        # pysnmp is stateless at the engine level — we just create one.
        self._engine = SnmpEngine()

    async def disconnect(self) -> None:
        if self._engine is not None:
            try:
                self._engine.transport_dispatcher.close_dispatcher()
            except Exception:
                pass
            self._engine = None

    async def _get_one(self, point: PointSpec) -> Reading:
        assert self._engine is not None
        community = str(self.config.get("community", "public"))
        host = self.config["host"]
        port = int(self.config.get("port", 161))
        timeout = float(self.config.get("timeout_sec", 2.0))
        retries = int(self.config.get("retries", 1))

        transport = await UdpTransportTarget.create(
            (host, port), timeout=timeout, retries=retries
        )
        error_indication, error_status, _error_index, var_binds = await get_cmd(
            self._engine,
            CommunityData(community, mpModel=1),
            transport,
            ContextData(),
            ObjectType(ObjectIdentity(str(point.address))),
        )
        if error_indication:
            raise TransientError(f"snmp error: {error_indication}")
        if error_status:
            raise TransientError(f"snmp pdu error: {error_status.prettyPrint()}")

        _oid, raw = var_binds[0]
        value = _coerce_value(raw, point.data_type)
        if isinstance(value, (int, float)) and point.scale != 1.0:
            value = value * point.scale

        return Reading(
            device_id=self.device_id,
            metric=point.metric,
            value=value,
            timestamp=Reading.now_utc(),
            unit=point.unit,
        )

    async def read(self, points: list[PointSpec]) -> list[Reading]:
        if self._engine is None:
            raise TransientError("snmp engine not initialized")
        # Issue per-point GETs concurrently. A future optimization is GETBULK
        # for tabular data; for scalar polling, parallel GETs are simpler and
        # already collapse latency for N points to ~1 RTT.
        results = await asyncio.gather(
            *(self._get_one(p) for p in points), return_exceptions=True
        )
        out: list[Reading] = []
        for r in results:
            if isinstance(r, TransientError):
                raise r
            if isinstance(r, Exception):
                raise TransientError(str(r)) from r
            out.append(r)
        return out
