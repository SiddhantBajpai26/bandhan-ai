import { createFileRoute, Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, StatusBadge } from "@/components/wedflow/status";
import { setDemo, useDemo, useEvents, usePlan, useSchedule } from "@/data/store";
import { DEMO_TODAY, printingDelay } from "@/data/wedding";
import { fmtDate } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/timeline")({
  head: appHead("Timeline", "Multi-event wedding schedule with milestone and task dates and risk indicators."),
  component: Timeline,
});

function Timeline() {
  const events = useEvents();
  const { people } = usePlan();
  const schedule = useSchedule();
  const demo = useDemo();
  const months = new Map<string, typeof schedule>();
  [...schedule].sort((a, b) => a.newDue.localeCompare(b.newDue)).forEach((t) => {
    const k = format(parseISO(t.newDue), "MMMM yyyy");
    months.set(k, [...(months.get(k) ?? []), t]);
  });
  const active = demo.delaySimulated && !demo.dismissed;

  return (
    <div>
      <PageHeader
        title="Timeline"
        subtitle="Sep 2026 → Feb 2027 · tasks leading up to five events"
        actions={active && !demo.appliedOptionId ? (
          <Button asChild className="rounded-full"><Link to="/replan/$id" params={{ id: printingDelay.id }}>Review change impact</Link></Button>
        ) : !active ? (
          <Button variant="outline" className="rounded-full" onClick={() => setDemo({ delaySimulated: true, appliedOptionId: null, dismissed: false, messageSent: false, messageBody: null })}><Zap className="mr-1 h-4 w-4" />Simulate printing delay</Button>
        ) : null}
      />

      <div className="mb-8 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {events.map((e) => (
          <div key={e.id} className="rounded-2xl border bg-gradient-wine p-4 text-primary-foreground shadow-soft">
            <p className="text-xs uppercase tracking-wider text-gold">{format(parseISO(e.date), "EEE d MMM")}</p>
            <p className="font-serif text-2xl font-semibold">{e.name}</p>
            <p className="text-xs text-primary-foreground/70">{e.timeOfDay}</p>
          </div>
        ))}
      </div>

      <div className="relative space-y-8 border-l-2 border-border pl-6 md:ml-2">
        {[...months.entries()].map(([m, list]) => (
          <section key={m}>
            <span className="absolute -left-[9px] mt-2 h-4 w-4 rounded-full border-2 border-gold bg-background" />
            <h2 className="text-2xl font-semibold">{m}</h2>
            <div className="mt-3 space-y-2">
              {list.map((t) => {
                const overdue = t.status !== "Done" && t.newDue < DEMO_TODAY;
                const owner = people.find((p) => p.id === t.ownerId) ?? { name: t.ownerName };
                return (
                  <Link key={t.id} to="/tasks/$id" params={{ id: t.id }}
                    className={cn("flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 shadow-soft transition hover:border-primary/40",
                      t.status === "Conflict" && "border-l-4 border-l-conflict", t.status === "At Risk" && "border-l-4 border-l-atrisk", t.status === "Delayed" && "border-l-4 border-l-delayed", t.status === "Blocked" && "border-l-4 border-l-blocked")}>
                    <span className="w-16 text-sm font-semibold">{fmtDate(t.newDue)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{t.title}</p>
                      <p className="text-xs text-muted-foreground">{owner?.name}{t.newDue !== t.due && <> · <span className="text-delayed">moved from {fmtDate(t.due)}</span></>}</p>
                    </div>
                    {overdue && <span className="text-xs font-semibold text-conflict">Overdue</span>}
                    {t.newDue >= DEMO_TODAY && t.status === "On Track" && t.newDue < "2026-11-30" && <span className="text-xs font-semibold text-muted-foreground">Upcoming</span>}
                    <StatusBadge status={t.status} />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
