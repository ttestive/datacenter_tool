export type Severity = "critical" | "warning" | "info";
export type DeviceState = "ok" | "warn" | "critical" | "offline";

export type Device = {
  id: string;
  name: string;
  room: string;
  rack: string;
  protocol: "modbus_tcp" | "snmp_v2c" | "bacnet_ip";
  state: DeviceState;
  address: string;
  pollIntervalSec: number;
  lastReadSecondsAgo: number;
  activeAlarms: number;
  metrics: { metric: string; value: number; unit: string; threshold?: number }[];
};

export type Alarm = {
  id: string;
  deviceId: string;
  deviceName: string;
  rule: string;
  severity: Severity;
  status: "active" | "acked" | "silenced" | "resolved";
  firedAt: string;
  durationLabel: string;
  currentValue?: string;
  ackedBy?: string;
  silencedUntil?: string;
};

export const summary = {
  devicesOnline: 42,
  devicesTotal: 45,
  alarmsCritical: 2,
  alarmsWarning: 5,
  alarmsInfo: 0,
  avgTempC: 23.4,
  tempTrendPerHour: 0.3,
  peakTempC: 28.1,
  powerLoadKw: 78,
  powerCapacityKw: 120,
  lastUpdateSecondsAgo: 2,
};

const labelsByState: Record<DeviceState, string> = {
  ok: "Healthy",
  warn: "Warning",
  critical: "Critical",
  offline: "Offline",
};

export const stateLabel = (s: DeviceState) => labelsByState[s];

export const rooms = [
  { id: "A", name: "Room A", avgTempC: 22.1, racks: 2, devicesPerRack: 5 },
  { id: "B", name: "Room B", avgTempC: 23.8, racks: 2, devicesPerRack: 5 },
  { id: "C", name: "Room C", avgTempC: 24.6, racks: 2, devicesPerRack: 4 },
];

export const devices: Device[] = [
  {
    id: "rack-A01-pdu",
    name: "Rack A01 PDU",
    room: "A",
    rack: "A01",
    protocol: "modbus_tcp",
    state: "ok",
    address: "10.20.1.11:502",
    pollIntervalSec: 2,
    lastReadSecondsAgo: 1,
    activeAlarms: 0,
    metrics: [
      { metric: "voltage", value: 221.3, unit: "V" },
      { metric: "current", value: 11.2, unit: "A" },
      { metric: "power", value: 2480, unit: "W" },
    ],
  },
  {
    id: "rack-A03-env",
    name: "Rack A03 Environmental",
    room: "A",
    rack: "A03",
    protocol: "modbus_tcp",
    state: "warn",
    address: "10.20.1.13:502",
    pollIntervalSec: 5,
    lastReadSecondsAgo: 3,
    activeAlarms: 1,
    metrics: [
      { metric: "inlet_temp", value: 26.1, unit: "°C", threshold: 25 },
      { metric: "humidity", value: 47, unit: "%" },
    ],
  },
  {
    id: "rack-B04-pdu",
    name: "Rack B04 PDU",
    room: "B",
    rack: "B04",
    protocol: "modbus_tcp",
    state: "critical",
    address: "10.20.4.41:502",
    pollIntervalSec: 2,
    lastReadSecondsAgo: 1,
    activeAlarms: 1,
    metrics: [
      { metric: "voltage", value: 221.4, unit: "V" },
      { metric: "current", value: 14.2, unit: "A" },
      { metric: "power", value: 8400, unit: "W", threshold: 8000 },
      { metric: "energy", value: 1420, unit: "kWh" },
    ],
  },
  {
    id: "switch-core-01",
    name: "Core switch 01",
    room: "B",
    rack: "B01",
    protocol: "snmp_v2c",
    state: "warn",
    address: "10.20.0.2:161",
    pollIntervalSec: 5,
    lastReadSecondsAgo: 4,
    activeAlarms: 1,
    metrics: [
      { metric: "uptime", value: 14_321_456, unit: "ticks" },
      { metric: "ifInErrors_rate", value: 137, unit: "/s", threshold: 100 },
    ],
  },
  {
    id: "chiller-01",
    name: "Chiller 01",
    room: "C",
    rack: "C-ext",
    protocol: "bacnet_ip",
    state: "critical",
    address: "10.20.9.50:47808",
    pollIntervalSec: 10,
    lastReadSecondsAgo: 6,
    activeAlarms: 1,
    metrics: [
      { metric: "supply_temp", value: 7.8, unit: "°C" },
      { metric: "return_temp", value: 14.6, unit: "°C", threshold: 14 },
    ],
  },
  {
    id: "ups-main",
    name: "UPS main",
    room: "A",
    rack: "A-util",
    protocol: "snmp_v2c",
    state: "warn",
    address: "10.20.0.10:161",
    pollIntervalSec: 5,
    lastReadSecondsAgo: 2,
    activeAlarms: 1,
    metrics: [
      { metric: "battery_pct", value: 62, unit: "%" },
      { metric: "runtime_est", value: 12, unit: "min", threshold: 15 },
    ],
  },
  {
    id: "rack-C03-env",
    name: "Rack C03 Environmental",
    room: "C",
    rack: "C03",
    protocol: "modbus_tcp",
    state: "offline",
    address: "10.20.3.13:502",
    pollIntervalSec: 5,
    lastReadSecondsAgo: 412,
    activeAlarms: 0,
    metrics: [],
  },
];

export const alarms: Alarm[] = [
  {
    id: "al-1",
    deviceId: "rack-B04-pdu",
    deviceName: "Rack B04 PDU",
    rule: "power > 8 kW for 5m",
    severity: "critical",
    status: "active",
    firedAt: "3m ago",
    durationLabel: "4m",
    currentValue: "8.4 kW",
  },
  {
    id: "al-2",
    deviceId: "chiller-01",
    deviceName: "Chiller 01",
    rule: "return_temp > 14°C",
    severity: "critical",
    status: "acked",
    firedAt: "12m ago",
    durationLabel: "11m",
    currentValue: "14.6 °C",
    ackedBy: "elmaia",
  },
  {
    id: "al-3",
    deviceId: "rack-A03-env",
    deviceName: "Rack A03 Environmental",
    rule: "inlet_temp > 25°C for 5m",
    severity: "warning",
    status: "active",
    firedAt: "1h ago",
    durationLabel: "58m",
    currentValue: "26.1 °C",
  },
  {
    id: "al-4",
    deviceId: "switch-core-01",
    deviceName: "Core switch 01",
    rule: "ifInErrors rate > 100/s",
    severity: "warning",
    status: "active",
    firedAt: "1h ago",
    durationLabel: "1h 2m",
    currentValue: "137 /s",
  },
  {
    id: "al-5",
    deviceId: "ups-main",
    deviceName: "UPS main",
    rule: "runtime_est < 15min",
    severity: "warning",
    status: "silenced",
    firedAt: "2h ago",
    durationLabel: "1h 50m",
    currentValue: "12 min",
    silencedUntil: "14:30",
  },
  {
    id: "al-6",
    deviceId: "rack-A03-env",
    deviceName: "Rack A03 Environmental",
    rule: "humidity < 30%",
    severity: "info",
    status: "resolved",
    firedAt: "yesterday",
    durationLabel: "20m",
  },
  {
    id: "al-7",
    deviceId: "rack-B04-pdu",
    deviceName: "Rack B04 PDU",
    rule: "voltage out-of-range 200..240V",
    severity: "warning",
    status: "active",
    firedAt: "30m ago",
    durationLabel: "28m",
    currentValue: "221.4 V",
  },
];

// Time series helpers — produce deterministic-ish wobbly data for charts.
export function makeSeries(
  points: number,
  base: number,
  amplitude: number,
  seed = 1
): { t: number; value: number }[] {
  const out: { t: number; value: number }[] = [];
  let v = base;
  for (let i = 0; i < points; i++) {
    const drift = Math.sin(i / 6 + seed) * amplitude;
    const noise = ((Math.sin(i * 13.7 + seed * 31) + 1) / 2 - 0.5) * amplitude * 0.4;
    v = base + drift + noise;
    out.push({ t: i, value: +v.toFixed(2) });
  }
  return out;
}

export function makeTempSeries(roomId: string) {
  const seed = roomId.charCodeAt(0);
  const base = roomId === "A" ? 22 : roomId === "B" ? 24 : 25;
  return makeSeries(40, base, 1.5, seed);
}

export function makePowerSeries() {
  return makeSeries(40, 75, 12, 5);
}
