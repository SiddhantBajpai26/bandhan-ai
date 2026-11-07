import { ArrowDown } from "lucide-react";
import type { ScheduledTask } from "@/data/engine";
import { affectedReasons } from "@/data/wedding";
import { fmtDate, slackLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./status";

/** Vertical cascade: trigger task followed by affected downstream tasks. */
export function ImpactCascade({ schedule, compact }: { schedule: ScheduledTask[]; compact?: boolean }) {
  const ids = ["printing", "dispatch", "rsvp", "catering-count", "caterer-payment"];
  const rows = ids.map((id) => schedule.find((t) => t.id === id)!).filter(Boolean);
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
              {!compact && t.id !== "printing" && (
                <p className="mt-0.5 text-xs text-muted-foreground">{affectedReasons[t.id]}</p>
              )}
              {t.id === "printing" ? (
                <p className="text-xs text-muted-foreground">
                  {fmtDate(t.due)} → {fmtDate(t.newDue)} · +{t.shiftDays} days
                </p>
              ) : (
                compact && <p className="text-xs text-muted-foreground">Slack {slackLabel(t.slackDays)}</p>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <StatusBadge status={t.status} />
              {!compact && t.id !== "printing" && (
                <span className={cn("text-xs font-bold", t.slackDays < 0 ? "text-conflict" : "text-atrisk")}>
                  {slackLabel(t.slackDays)} slack
                </span>
              )}
            </div>
          </div>
          {i < rows.length - 1 && <ArrowDown className="mx-auto my-0.5 h-3.5 w-3.5 text-muted-foreground" />}
        </li>
      ))}
    </ol>
  );
}
