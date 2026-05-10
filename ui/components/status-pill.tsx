import { cn } from "@/lib/utils";
import type { DeviceState, Severity } from "@/lib/mock";

const stateColor: Record<DeviceState, string> = {
  ok: "bg-status-ok/15 text-status-ok ring-status-ok/30",
  warn: "bg-status-warn/15 text-status-warn ring-status-warn/30",
  critical: "bg-status-critical/15 text-status-critical ring-status-critical/30",
  offline: "bg-status-offline/15 text-status-offline ring-status-offline/30",
};

const stateDot: Record<DeviceState, string> = {
  ok: "bg-status-ok",
  warn: "bg-status-warn",
  critical: "bg-status-critical",
  offline: "bg-status-offline",
};

export function StatusPill({
  state,
  label,
  className,
}: {
  state: DeviceState;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        stateColor[state],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", stateDot[state])} />
      {label ?? state.toUpperCase()}
    </span>
  );
}

const severityColor: Record<Severity, string> = {
  critical: "bg-status-critical text-white",
  warning: "bg-status-warn text-white",
  info: "bg-muted text-muted-foreground",
};

export function SeverityBadge({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        severityColor[severity],
        className
      )}
    >
      {severity}
    </span>
  );
}

export function RackDot({ state }: { state: DeviceState }) {
  return (
    <span
      className={cn(
        "block h-6 w-6 rounded-sm ring-1 ring-inset ring-border",
        stateDot[state]
      )}
      title={state}
    />
  );
}
