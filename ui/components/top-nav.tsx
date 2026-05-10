"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, AlertTriangle, LayoutDashboard, Server, Settings, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";

const links = [
  { href: "/", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/devices", label: "Devices", icon: Server, exact: false },
  { href: "/alarms", label: "Alarms", icon: AlertTriangle, exact: false, badge: 7 },
  { href: "/rules", label: "Rules", icon: Zap, exact: false },
  { href: "/settings", label: "Settings", icon: Settings, exact: false },
];

export function TopNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Activity className="h-5 w-5 text-primary" />
          <span>DataCenter Tool</span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((l) => {
            const Icon = l.icon;
            const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{l.label}</span>
                {l.badge ? (
                  <Badge variant="destructive" className="ml-1 h-4 px-1.5 text-[10px]">
                    {l.badge}
                  </Badge>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            tenant: <span className="text-foreground">acme-corp</span>
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
