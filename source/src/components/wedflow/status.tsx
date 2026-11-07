import { AlertTriangle, Ban, CheckCircle2, Circle, Clock, OctagonAlert } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { DisplayStatus } from "@/data/types";
import { cn } from "@/lib/utils";

const styles: Record<DisplayStatus, { cls: string; Icon: typeof Circle }> = {
  Done: { cls: "bg-muted text-muted-foreground border-border", Icon: CheckCircle2 },
  "On Track": { cls: "bg-ontrack-soft text-ontrack border-ontrack/30", Icon: Circle },
  "At Risk": { cls: "bg-atrisk-soft text-atrisk border-atrisk/40", Icon: AlertTriangle },
  Delayed: { cls: "bg-delayed-soft text-delayed border-delayed/30", Icon: Clock },
  Blocked: { cls: "bg-blocked-soft text-blocked border-blocked/30", Icon: Ban },
  Conflict: { cls: "bg-conflict-soft text-conflict border-conflict/30", Icon: OctagonAlert },
};

export function StatusBadge({ status, className }: { status: DisplayStatus; className?: string }) {
  const { cls, Icon } = styles[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", cls, className)}>
      <Icon className="h-3 w-3" />
      {status}
    </span>
  );
}

export const statusBorder: Record<DisplayStatus, string> = {
  Done: "border-border",
  "On Track": "border-ontrack/40",
  "At Risk": "border-atrisk",
  Delayed: "border-delayed",
  Blocked: "border-blocked/50",
  Conflict: "border-conflict",
};

export const statusFill: Record<DisplayStatus, string> = {
  Done: "fill-muted stroke-border",
  "On Track": "fill-card stroke-ontrack",
  "At Risk": "fill-atrisk-soft stroke-atrisk",
  Delayed: "fill-delayed-soft stroke-delayed",
  Blocked: "fill-blocked-soft stroke-blocked",
  Conflict: "fill-conflict-soft stroke-conflict",
};

export function AiLabel({ children = "AI suggests", className }: { children?: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-wine-deep", className)}>
      <span className="text-gold">✦</span>
      {children}
    </span>
  );
}

export function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span className={cn("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground", className)}>
      {initials}
    </span>
  );
}

export function Logo({ className, light }: { className?: string; light?: boolean; hindi?: boolean }) {
  return <BrandLogo variant="english" light={light} className={className} />;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-3xl font-semibold text-foreground md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl border bg-card p-5 shadow-soft", className)}>{children}</div>;
}
