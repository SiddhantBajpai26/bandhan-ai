import { ArrowDown } from "lucide-react";
import type { ScheduledTask } from "@/data/engine";
import { fmtDate, slackLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status";

/** Vertical cascade: the changed task, then every task it pushes (computed, not hardcoded). */
export function ImpactCascade({ schedule, triggerId, reasons = {}, compact }: { schedule: ScheduledTask[]; triggerId: string; reasons?: Record<string, string>; compact?: boolean }) {
  const trigger = schedule.find((t) => t.id === triggerId);
  const pushed = schedule.filter((t) => t.id !== triggerId && t.shiftDays > 0).sort((a, b) => a.newDue.localeCompare(b.newDue));
  const rows = trigger ? [trigger, ...pushed] : pushed;
  return (
    <ol className="space-y-1.5">
      {rows.map((t, i) => (
        <li key={t.id}>
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-2.5",
              t.status === "Conflict" && "border-conflict/50 bg-conflict-soft/60",
              t.status === "At Risk" && "border-atrisk/60 bg-atrisk-soft/60",
              t.status === "Delayed" && "border-delayed/50 bg-delayed-soft/60",
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{t.title}</p>
              {!compact && t.id !== triggerId && reasons[t.id] && (
                <p className="mt-0.5 text-xs text-muted-foreground">{reasons[t.id]}</p>
              )}
              {t.id === triggerId ? (
                <p className="text-xs text-muted-foreground">
                  {fmtDate(t.due)} → {fmtDate(t.newDue)} · {t.shiftDays >= 0 ? "+" : ""}{t.shiftDays} days
                </p>
              ) : (
                compact && <p className="text-xs text-muted-foreground">Slack {slackLabel(t.slackDays)}</p>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <StatusBadge status={t.status} />
              {!compact && t.id !== triggerId && (
                <span className={cn("text-xs font-bold", t.slackDays < 0 ? "text-conflict" : t.slackDays <= 2 ? "text-atrisk" : "text-muted-foreground")}>
                  {slackLabel(t.slackDays)} slack
                </span>
              )}
            </div>
          </div>
          {i < rows.length - 1 && <ArrowDown className="mx-auto my-0.5 h-3.5 w-3.5 text-muted-foreground" />}
        </li>
      ))}
      {pushed.length === 0 && <li className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">No other task depends on this date.</li>}
    </ol>
  );
}
