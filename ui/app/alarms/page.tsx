"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { SeverityBadge } from "@/components/status-pill";
import { Sparkline } from "@/components/sparkline";
import { alarms as allAlarms, makeSeries, type Alarm } from "@/lib/mock";

const statusBadge: Record<Alarm["status"], { label: string; className: string }> = {
  active: { label: "ACT", className: "bg-status-critical/15 text-status-critical" },
  acked: { label: "ACK", className: "bg-status-warn/15 text-status-warn" },
  silenced: { label: "SIL", className: "bg-muted text-muted-foreground" },
  resolved: { label: "RES", className: "bg-status-ok/15 text-status-ok" },
};

export default function AlarmsPage() {
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Alarm | null>(null);

  const filtered = allAlarms.filter((a) => {
    if (statusFilter === "active" && a.status !== "active" && a.status !== "acked") {
      return false;
    }
    if (statusFilter === "resolved" && a.status !== "resolved") return false;
    if (statusFilter === "silenced" && a.status !== "silenced") return false;
    if (severityFilter !== "all" && a.severity !== severityFilter) return false;
    if (
      search &&
      !`${a.deviceName} ${a.rule}`.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Alarms</h1>
          <p className="text-sm text-muted-foreground">
            {filtered.length} of {allAlarms.length} shown
          </p>
        </div>
      </header>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Status</span>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="silenced">Silenced</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Severity</span>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="h-8 w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="info">Info</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Input
            placeholder="Search device or rule..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-64"
          />
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm">
              Ack selected
            </Button>
            <Button variant="outline" size="sm">
              Silence 1h
            </Button>
            <Button variant="outline" size="sm">
              Resolve
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Severity</TableHead>
                <TableHead className="w-[80px]">State</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Rule</TableHead>
                <TableHead className="text-right">Fired</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead className="text-right">Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((a) => {
                const s = statusBadge[a.status];
                return (
                  <TableRow
                    key={a.id}
                    className="cursor-pointer"
                    onClick={() => setSelected(a)}
                  >
                    <TableCell>
                      <SeverityBadge severity={a.severity} />
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={`text-[10px] ${s.className}`}>
                        {s.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/devices/${a.deviceId}`}
                        className="font-medium hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {a.deviceName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div>{a.rule}</div>
                      {a.ackedBy && (
                        <div className="text-xs italic text-muted-foreground/70">
                          acked by {a.ackedBy}
                        </div>
                      )}
                      {a.silencedUntil && (
                        <div className="text-xs italic text-muted-foreground/70">
                          silenced until {a.silencedUntil}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {a.firedAt}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {a.durationLabel}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {a.currentValue ?? "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-sm text-muted-foreground"
                  >
                    No alarms match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent side="right" className="sm:max-w-lg">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-base">
                  <SeverityBadge severity={selected.severity} />
                  {selected.deviceName}
                </SheetTitle>
                <SheetDescription>{selected.rule}</SheetDescription>
              </SheetHeader>
              <div className="space-y-5 p-6">
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div>
                    <div>Fired</div>
                    <div className="text-sm text-foreground">{selected.firedAt}</div>
                  </div>
                  <div>
                    <div>Duration</div>
                    <div className="text-sm text-foreground">{selected.durationLabel}</div>
                  </div>
                  <div>
                    <div>Status</div>
                    <div className="text-sm text-foreground capitalize">{selected.status}</div>
                  </div>
                  <div>
                    <div>Current</div>
                    <div className="text-sm text-foreground">
                      {selected.currentValue ?? "—"}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-muted-foreground">
                    Last 30 minutes
                  </div>
                  <Sparkline
                    data={makeSeries(40, 8, 0.8, selected.id.length)}
                    color="var(--chart-1)"
                    height={140}
                    showAxes
                  />
                </div>

                <Separator />

                <div>
                  <div className="mb-2 text-xs font-medium text-muted-foreground">
                    Timeline
                  </div>
                  <ul className="space-y-2 text-sm">
                    <li className="flex gap-3">
                      <span className="font-mono text-xs text-muted-foreground">14:23</span>
                      <span>fired (value above threshold)</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-mono text-xs text-muted-foreground">14:24</span>
                      <span>notification sent → ops@dc.local, slack #alerts</span>
                    </li>
                    {selected.ackedBy && (
                      <li className="flex gap-3">
                        <span className="font-mono text-xs text-muted-foreground">14:25</span>
                        <span>acked by {selected.ackedBy}</span>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button size="sm">Ack &amp; note</Button>
                  <Button size="sm" variant="outline">
                    Silence 1h
                  </Button>
                  <Button size="sm" variant="outline">
                    Resolve
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <Link href={`/devices/${selected.deviceId}`}>
                      Go to device →
                    </Link>
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
