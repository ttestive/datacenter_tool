"""Tiny local Modbus TCP simulator for end-to-end testing.

Mirrors the register map declared in devices.example.yaml for device
"rack-01-pdu":
    holding[0:2]  -> float32 voltage  (V)
    holding[2:4]  -> float32 current  (A)
    holding[4:6]  -> uint32  power    (W)

Values vary over time so we can confirm the scheduler is actually polling
(not caching) and that the decoder handles both float32 and uint32 correctly.

Run with:
    uv run python tools/modbus_sim.py [--host 127.0.0.1] [--port 5020]
"""
from __future__ import annotations

import argparse
import asyncio
import math
import struct
import time

from pymodbus.datastore import (
    ModbusSequentialDataBlock,
    ModbusServerContext,
    ModbusSlaveContext,
)
from pymodbus.server import StartAsyncTcpServer


def _f32_to_registers(value: float) -> list[int]:
    packed = struct.pack(">f", value)
    hi, lo = struct.unpack(">HH", packed)
    return [hi, lo]


def _u32_to_registers(value: int) -> list[int]:
    value &= 0xFFFFFFFF
    return [(value >> 16) & 0xFFFF, value & 0xFFFF]


async def _drive_values(context: ModbusServerContext, slave_id: int = 1) -> None:
    """Mutate the holding registers every second so polls see fresh values."""
    t0 = time.monotonic()
    energy_wh = 0
    while True:
        t = time.monotonic() - t0

        voltage = 220.0 + 5.0 * math.sin(t / 4.0)         # ~215 .. 225 V
        current = 12.0 + 3.0 * math.sin(t / 7.0 + 1.2)    # ~9 .. 15 A
        power = max(0, int(voltage * current))            # instantaneous W
        energy_wh = (energy_wh + power // 3600) & 0xFFFFFFFF

        regs: list[int] = []
        regs += _f32_to_registers(voltage)   # addr 0..1
        regs += _f32_to_registers(current)   # addr 2..3
        regs += _u32_to_registers(power)     # addr 4..5

        # function code 3 = holding registers
        context[slave_id].setValues(3, 0, regs)
        await asyncio.sleep(1.0)


async def _amain(host: str, port: int) -> None:
    holding = ModbusSequentialDataBlock(0, [0] * 32)
    slave = ModbusSlaveContext(hr=holding)
    context = ModbusServerContext(slaves={1: slave}, single=False)

    asyncio.create_task(_drive_values(context, slave_id=1))
    print(f"[modbus_sim] listening on {host}:{port} (unit_id=1)")
    await StartAsyncTcpServer(context=context, address=(host, port))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=5020)
    args = parser.parse_args()
    try:
        asyncio.run(_amain(args.host, args.port))
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
