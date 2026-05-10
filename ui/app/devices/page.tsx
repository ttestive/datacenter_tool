import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { StatusPill } from "@/components/status-pill";
import { devices, stateLabel } from "@/lib/mock";

const protocolLabel: Record<string, string> = {
  modbus_tcp: "Modbus TCP",
  snmp_v2c: "SNMP v2c",
  bacnet_ip: "BACnet/IP",
};

function formatLastRead(secAgo: number) {
  if (secAgo < 60) return `${secAgo}s ago`;
  if (secAgo < 3600) return `${Math.floor(secAgo / 60)}m ago`;
  return `${Math.floor(secAgo / 3600)}h ago`;
}

export default function DevicesPage() {
  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Devices</h1>
          <p className="text-sm text-muted-foreground">
            {devices.length} configured across {new Set(devices.map((d) => d.room)).size} rooms
          </p>
        </div>
      </header>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">All devices</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Room / Rack</TableHead>
                <TableHead>Protocol</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="text-right">Poll</TableHead>
                <TableHead className="text-right">Last read</TableHead>
                <TableHead className="text-right">Alarms</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {devices.map((d) => (
                <TableRow key={d.id} className="group">
                  <TableCell>
                    <StatusPill state={d.state} label={stateLabel(d.state)} />
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/devices/${d.id}`}
                      className="font-medium hover:underline"
                    >
                      {d.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">{d.id}</div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    Room {d.room} · {d.rack}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {protocolLabel[d.protocol] ?? d.protocol}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {d.address}
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {d.pollIntervalSec}s
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {formatLastRead(d.lastReadSecondsAgo)}
                  </TableCell>
                  <TableCell className="text-right">
                    {d.activeAlarms > 0 ? (
                      <Badge variant="destructive" className="h-5 px-1.5 text-[10px]">
                        {d.activeAlarms}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/devices/${d.id}`}
                      className="inline-flex items-center text-muted-foreground hover:text-foreground"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
