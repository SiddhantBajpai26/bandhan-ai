import { Link } from "@tanstack/react-router";
import type { ScheduledTask } from "@/data/engine";
import { useOwner } from "@/data/store";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar, StatusBadge } from "./status";

export function TaskRow({ t }: { t: ScheduledTask }) {
  const owner = useOwner(t.ownerId, t.ownerName);
  const moved = t.newDue !== t.due;
  return (
    <Link to="/tasks/$id" params={{ id: t.id }} className="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-soft transition hover:border-primary/40">
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-semibold", t.status === "Done" && "text-muted-foreground line-through")}>{t.title}</p>
        <p className="text-xs text-muted-foreground">
          <span className="rounded bg-muted px-1.5 py-0.5 font-medium">{t.category}</span> · {t.priority} priority
        </p>
      </div>
      <div className="hidden text-right text-xs sm:block">
        <p className={cn("font-semibold", moved && "text-delayed")}>{fmtDate(t.newDue)}</p>
        {moved && <p className="text-muted-foreground line-through">{fmtDate(t.due)}</p>}
      </div>
      {owner && <Avatar initials={owner.initials} />}
      <StatusBadge status={t.status} />
    </Link>
  );
}
