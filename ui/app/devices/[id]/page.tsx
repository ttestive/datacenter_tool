import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { SeverityBadge, StatusPill } from "@/components/status-pill";
import { Sparkline } from "@/components/sparkline";
import { alarms, devices, makeSeries, stateLabel } from "@/lib/mock";

const protocolLabel: Record<string, string> = {
  modbus_tcp: "Modbus TCP",
  snmp_v2c: "SNMP v2c",
  bacnet_ip: "BACnet/IP",
};

export function generateStaticParams() {
  return devices.map((d) => ({ id: d.id }));
}

export default async function DeviceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const device = devices.find((d) => d.id === id);
  if (!device) notFound();

  const deviceAlarms = alarms.filter(
    (a) => a.deviceId === device.id && (a.status === "active" || a.status === "acked")
  );

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/devices" className="hover:text-foreground">
          Devices
        </Link>
        <span>›</span>
        <span>Room {device.room}</span>
        <span>›</span>
        <span className="text-foreground">{device.name}</span>
      </nav>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold tracking-tight">{device.name}</h1>
              <StatusPill state={device.state} label={stateLabel(device.state)} />
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <Badge variant="secondary" className="font-mono text-[10px]">
                {protocolLabel[device.protocol] ?? device.protocol}
              </Badge>
              <span className="font-mono">{device.address}</span>
              <span>·</span>
              <span>poll {device.pollIntervalSec}s</span>
              <span>·</span>
              <span>last read {device.lastReadSecondsAgo}s ago</span>
              <span>·</span>
              <span>
                {deviceAlarms.length} active alarm{deviceAlarms.length === 1 ? "" : "s"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              Edit
            </Button>
            <Button variant="outline" size="sm">
              ⋯
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="live" className="space-y-4">
        <TabsList>
          <TabsTrigger value="live">Live metrics</TabsTrigger>
          <TabsTrigger value="points">Points</TabsTrigger>
          <TabsTrigger value="alarms">Alarms</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {device.metrics.map((m, i) => {
              const isOverThreshold = m.threshold != null && m.value > m.threshold;
              return (
                <Card
                  key={m.metric}
                  className={isOverThreshold ? "border-status-critical/50" : ""}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center justify-between text-sm font-medium">
                      <span className="capitalize text-muted-foreground">
                        {m.metric.replaceAll("_", " ")}
                      </span>
                      <span
                        className={`text-base font-semibold ${
                          isOverThreshold ? "text-status-critical" : "text-foreground"
                        }`}
                      >
                        {m.value.toLocaleString()} {m.unit}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Sparkline
                      data={makeSeries(40, m.value, m.value * 0.08, i + 1)}
                      color={`var(--chart-${(i % 5) + 1})`}
                      height={120}
                      showAxes
                    />
                    {m.threshold != null && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        threshold {m.threshold} {m.unit}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
            {device.metrics.length === 0 && (
              <Card className="md:col-span-2">
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No metric data — device is offline.
                </CardContent>
              </Card>
            )}
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-base">Active alarms on this device</CardTitle>
              <Link
                href="/alarms"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                All alarms →
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {deviceAlarms.length === 0 ? (
                <div className="px-6 py-6 text-sm text-muted-foreground">
                  No active alarms.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {deviceAlarms.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center gap-3 px-6 py-3 text-sm"
                    >
                      <SeverityBadge severity={a.severity} />
                      <span className="font-medium">{a.rule}</span>
                      <span className="text-xs text-muted-foreground">
                        fired {a.firedAt} · {a.durationLabel}
                      </span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {a.currentValue}
                      </span>
                      <Button size="xs" variant="outline">
                        Ack
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="points">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Configured points</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {device.metrics.map((m) => (
                  <li
                    key={m.metric}
                    className="flex items-center justify-between rounded border border-border bg-muted/30 px-3 py-2"
                  >
                    <span className="font-mono text-xs">{m.metric}</span>
                    <span className="text-muted-foreground">{m.unit}</span>
                  </li>
                ))}
              </ul>
              <Separator className="my-4" />
              <p className="text-xs text-muted-foreground">
                Editing points is part of the rule builder workflow (coming next).
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alarms">
          <Card>
            <CardContent className="py-6 text-sm text-muted-foreground">
              Historical alarms view — not yet wired.
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="py-6 text-sm text-muted-foreground">
              Long-range history charts — bound to TimescaleDB once persistence is wired.
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardContent className="py-6 text-sm text-muted-foreground">
              Connection settings, polling interval, credentials.
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
