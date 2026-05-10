import Link from "next/link";
import { AlertTriangle, CheckCircle2, Server, Thermometer, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RackDot, SeverityBadge } from "@/components/status-pill";
import { Sparkline } from "@/components/sparkline";
import {
  alarms,
  devices,
  makePowerSeries,
  makeTempSeries,
  rooms,
  summary,
} from "@/lib/mock";

export default function DashboardPage() {
  const activeAlarms = alarms.filter(
    (a) => a.status === "active" || a.status === "acked"
  );
  const topAlarms = activeAlarms.slice(0, 5);

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Site health at a glance · last update {summary.lastUpdateSecondsAgo}s ago
          </p>
        </div>
        <Button variant="outline" size="sm">
          Refresh
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Server className="h-4 w-4" /> Devices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {summary.devicesOnline} / {summary.devicesTotal}
            </div>
            <div className="mt-2 h-1.5 w-full rounded bg-muted">
              <div
                className="h-1.5 rounded bg-status-ok"
                style={{
                  width: `${(summary.devicesOnline / summary.devicesTotal) * 100}%`,
                }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {summary.devicesTotal - summary.devicesOnline} offline
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <AlertTriangle className="h-4 w-4" /> Active alarms
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="rounded bg-status-critical/15 px-2 py-1 text-sm font-semibold text-status-critical">
                {summary.alarmsCritical} CRIT
              </span>
              <span className="rounded bg-status-warn/15 px-2 py-1 text-sm font-semibold text-status-warn">
                {summary.alarmsWarning} WARN
              </span>
              <span className="rounded bg-muted px-2 py-1 text-sm font-semibold text-muted-foreground">
                {summary.alarmsInfo} INFO
              </span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {summary.alarmsCritical + summary.alarmsWarning} require attention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Thermometer className="h-4 w-4" /> Avg temperature
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{summary.avgTempC} °C</div>
            <p className="mt-2 text-xs text-muted-foreground">
              ↑ +{summary.tempTrendPerHour} °C/h · peak {summary.peakTempC} °C
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Zap className="h-4 w-4" /> Power load
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {summary.powerLoadKw} / {summary.powerCapacityKw} kW
            </div>
            <div className="mt-2 h-1.5 w-full rounded bg-muted">
              <div
                className="h-1.5 rounded bg-chart-2"
                style={{
                  width: `${(summary.powerLoadKw / summary.powerCapacityKw) * 100}%`,
                }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {Math.round((summary.powerLoadKw / summary.powerCapacityKw) * 100)}% of capacity
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-base">Rooms &amp; racks</CardTitle>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-status-ok" /> ok
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-status-warn" /> warn
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-status-critical" /> critical
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-status-offline" /> offline
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {rooms.map((r) => {
              const roomDevices = devices.filter((d) => d.room === r.id);
              const display = roomDevices.map((d) => d.state).slice(0, 10);
              while (display.length < 10) display.push("ok");
              return (
                <div key={r.id} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{r.name}</div>
                    <span className="text-xs text-muted-foreground">{r.avgTempC} °C avg</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {display.map((s, i) => (
                      <RackDot key={i} state={s} />
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {roomDevices.length} devices
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Active alarms</CardTitle>
            <Link
              href="/alarms"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              View all ({activeAlarms.length}) →
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {topAlarms.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-6 py-3 text-sm">
                  <SeverityBadge severity={a.severity} />
                  <Link
                    href={`/devices/${a.deviceId}`}
                    className="font-medium hover:underline"
                  >
                    {a.deviceName}
                  </Link>
                  <span className="text-muted-foreground">{a.rule}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{a.firedAt}</span>
                  <Button size="xs" variant="outline">
                    Ack
                  </Button>
                </li>
              ))}
              {topAlarms.length === 0 && (
                <li className="flex items-center gap-2 px-6 py-6 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-status-ok" /> no active alarms
                </li>
              )}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Power load — last 6h</CardTitle>
          </CardHeader>
          <CardContent>
            <Sparkline data={makePowerSeries()} color="var(--chart-2)" height={140} showAxes />
            <p className="mt-2 text-xs text-muted-foreground">site total, kW</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Temperature by room — last 6h</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {rooms.map((r, i) => (
            <div key={r.id}>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>{r.name}</span>
                <span>{r.avgTempC} °C</span>
              </div>
              <Sparkline
                data={makeTempSeries(r.id)}
                color={`var(--chart-${(i % 5) + 1})`}
                height={100}
                showAxes
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
