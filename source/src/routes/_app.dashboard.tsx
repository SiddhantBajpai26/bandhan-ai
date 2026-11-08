import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, CheckCircle2, Loader2, OctagonAlert, RotateCcw, Store, Users, Wallet, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AiLabel, Panel, StatusBadge } from "@/components/wedflow/status";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDemo, useEvents, usePlan, useSchedule } from "@/data/store";
import { getBriefing } from "@/lib/ai.functions";
import { AiUsage } from "@/components/wedflow/AiUsage";
import { printingDelay } from "@/data/wedding";
import { budgetTotals, guestTotals } from "@/data/records";
import { addDays, format, parseISO } from "date-fns";
import { daysFromToday, fmtDate, inrShort } from "@/lib/format";
import { appHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/dashboard")({
  head: appHead("Dashboard", "Wedding countdown, AI briefing, risk alerts and recommended actions."),
  component: Dashboard,
});

function Dashboard() {
  const events = useEvents();
  const demo = useDemo();
  const schedule = useSchedule();
  const { wedding, lastChange, isDemoWedding, tasks, people, scheduleVersion, vendors, guests, budget } = usePlan();
  const guestSummary = guestTotals(guests);
  const queryClient = useQueryClient();
  const days = daysFromToday(wedding.weddingDate);
  const open = schedule.filter((t) => t.status !== "Done");
  const done = schedule.length - open.length;
  const conflicts = schedule.filter((t) => t.status === "Conflict");
  const atRisk = schedule.filter((t) => t.status === "At Risk");
  // Real state: conflicts in the saved schedule, and the last change the couple approved.
  const activeAlert = conflicts.length > 0;
  const resolved = !!lastChange;
  const printingTask = tasks.find((t) => t.id === printingDelay.taskId);
  const readiness = Math.round(((done + (resolved ? 0.5 : 0)) / schedule.length) * 100 + 18);
  const { committed, paid } = budgetTotals(budget);
  const counts = (["On Track", "At Risk", "Delayed", "Blocked"] as const).map((s) => [s, schedule.filter((t) => t.status === s).length + (s === "At Risk" ? conflicts.length : 0)] as const);

  // AI briefing loads after the page; the computed numbers above never wait for it.
  const loadBriefing = async (force: boolean) => {
    const r = await getBriefing({ data: { force } });
    void queryClient.invalidateQueries({ queryKey: ["ai-usage"] });
    return r;
  };
  const briefing = useQuery({ queryKey: ["briefing", wedding.id, scheduleVersion], queryFn: () => loadBriefing(false), staleTime: Infinity });
  const retryBriefing = async () => queryClient.setQueryData(["briefing", wedding.id, scheduleVersion], await loadBriefing(true));
  // Recommended actions are calculated, not AI: the most urgent open tasks by status, then due date.
  const rank: Record<string, number> = { Conflict: 0, Delayed: 1, "At Risk": 2, Blocked: 3, "On Track": 4 };
  const actions = open.slice().sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9) || a.newDue.localeCompare(b.newDue)).slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-wine p-6 text-primary-foreground shadow-elegant md:p-8">
          <p className="text-sm text-primary-foreground/70">Good morning, {demo.userName}</p>
          <div className="mt-2 flex items-end gap-3">
            <span className="font-serif text-7xl font-semibold leading-none">{days}</span>
            <span className="pb-2 font-serif text-2xl">days to the wedding</span>
          </div>
          <p className="mt-2 text-sm text-primary-foreground/80">{format(parseISO(wedding.weddingDate), "d MMM yyyy")} · {wedding.city} · {wedding.guestCount} guests · {events.length} events</p>
          <div className="mt-6">
            <div className="mb-1.5 flex justify-between text-xs"><span>Wedding readiness</span><span className="font-semibold">{readiness}%</span></div>
            <Progress value={readiness} className="h-2 bg-primary-foreground/20 [&>div]:bg-gold" />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {counts.map(([s, n]) => (
              <span key={s} className="rounded-full bg-primary-foreground/10 px-3 py-1 text-xs">{s}: <b>{n}</b></span>
            ))}
          </div>
        </div>

        <Panel className="border-gold/40">
          <div className="flex items-center justify-between">
            <AiLabel>Today's briefing</AiLabel>
            <span className="text-xs text-muted-foreground">{briefing.data?.status === "ok" ? `Updated ${format(parseISO(briefing.data.generatedAt), "h:mm a")}` : ""}</span>
          </div>
          {!briefing.data ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Writing today's briefing…</p>
          ) : briefing.data.status === "unavailable" ? (
            <div className="mt-4 rounded-xl border border-dashed p-4 text-sm">
              <p className="font-semibold">Today's briefing is unavailable right now.</p>
              <p className="mt-1 text-muted-foreground">Everything else on this page is calculated without AI and is up to date.</p>
              <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={retryBriefing}><RotateCcw className="mr-1 h-3.5 w-3.5" />Try again</Button>
            </div>
          ) : briefing.data.items.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">Nothing needs your attention today.</p>
          ) : (<>
          <h2 className="mt-3 text-2xl font-semibold">{briefing.data.items.length} thing{briefing.data.items.length === 1 ? "" : "s"} need{briefing.data.items.length === 1 ? "s" : ""} your attention</h2>
          <ol className="mt-4 space-y-3">
            {briefing.data.items.map((b, i) => (
              <li key={b.taskKey}>
                <BriefingLink to={b.taskKey}>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary">{i + 1}</span>
                  <span className="text-sm">{b.text}</span>
                  <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
                </BriefingLink>
              </li>
            ))}
          </ol>
          </>)}
          <AiUsage />
        </Panel>
      </div>

      {activeAlert ? (
        <Link to="/timeline" className="block rounded-2xl border-2 border-conflict/40 bg-conflict-soft p-5 shadow-soft transition hover:border-conflict">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <OctagonAlert className="h-8 w-8 shrink-0 text-conflict" />
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-conflict">Dependency alert</p>
              <p className="font-serif text-2xl font-semibold">{conflicts.length} task{conflicts.length === 1 ? "" : "s"} will miss {conflicts.length === 1 ? "its" : "their"} deadline</p>
              <p className="mt-1 text-sm text-foreground/80">{conflicts.length} tasks in Conflict · {atRisk.length} At risk{lastChange ? ` · after the change to ${lastChange.taskTitle}` : ""}</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Review impact <ArrowRight className="h-4 w-4" /></span>
          </div>
        </Link>
      ) : resolved ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-ontrack/40 bg-ontrack-soft p-5 md:flex-row md:items-center">
          <CheckCircle2 className="h-7 w-7 shrink-0 text-ontrack" />
          <div className="flex-1">
            <p className="font-serif text-xl font-semibold">Timeline updated: {lastChange?.optionTitle ?? `new date for ${lastChange?.taskTitle}`}</p>
            <p className="text-sm text-foreground/80">No conflicts remain. Follow-ups for the people affected are drafted and need your approval before anything goes out.</p>
          </div>
          {lastChange && <Button asChild className="rounded-full"><Link to="/message/$id" params={{ id: String(lastChange.version) }}>Review follow-ups</Link></Button>}
        </div>
      ) : (
        <Panel className="flex flex-col gap-4 border-dashed md:flex-row md:items-center">
          <Zap className="h-7 w-7 shrink-0 text-gold" />
          <div className="flex-1">
            <p className="font-serif text-xl font-semibold">All dependencies healthy</p>
            <p className="text-sm text-muted-foreground">{printingTask ? "Try it: preview what happens if invitation printing slips by 7 days. Nothing changes until you approve." : "Open any task and pick a new date to preview its impact."}</p>
          </div>
          {printingTask ? <Button asChild variant="outline" className="rounded-full"><Link to="/replan/$id" params={{ id: printingTask.id }} search={{ date: format(addDays(parseISO(printingTask.due), printingDelay.delayDays), "yyyy-MM-dd") }}>Preview a printing delay</Link></Button>
            : <Button asChild variant="outline" className="rounded-full"><Link to="/graph">Open dependency graph</Link></Button>}
        </Panel>
      )}

      {lastChange && activeAlert && (
        <Link to="/message/$id" params={{ id: String(lastChange.version) }} className="flex items-center gap-3 rounded-2xl border bg-card p-4 text-sm shadow-soft transition hover:border-primary/40">
          <span className="flex-1">Follow-ups for the change to <b>{lastChange.taskTitle}</b> are drafted for the people affected and need your approval.</span>
          <span className="inline-flex items-center gap-1 font-semibold text-primary">Review follow-ups <ArrowRight className="h-4 w-4" /></span>
        </Link>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Recommended actions</h2>
            <span className="text-xs text-muted-foreground">Calculated from your schedule</span>
          </div>
          <div className="mt-4 divide-y">
            {actions.length === 0 && <p className="py-3 text-sm text-muted-foreground">No open tasks.</p>}
            {actions.map((t) => (
              <BriefingLink key={t.id} to={t.id} className="py-3">
                <div className="flex-1">
                  <p className="font-semibold">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{people.find((p) => p.id === t.ownerId)?.name ?? t.ownerName} · due {fmtDate(t.newDue)}</p>
                </div>
                <StatusBadge status={t.status} />
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </BriefingLink>
            ))}
          </div>
        </Panel>
        <Panel>
          <h2 className="text-2xl font-semibold">Upcoming events</h2>
          <ul className="mt-4 space-y-3">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3">
                <span className="flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-accent text-primary">
                  <span className="text-[10px] font-bold uppercase leading-none">{format(parseISO(e.date), "MMM")}</span>
                  <span className="font-serif text-lg font-bold leading-none">{e.date.slice(8)}</span>
                </span>
                <div>
                  <p className="font-semibold">{e.name}</p>
                  <p className="text-xs text-muted-foreground">{e.timeOfDay} · {e.venue} · {e.venueArea}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/timeline" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"><CalendarDays className="h-4 w-4" />Full timeline</Link>
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryTile to="/budget" icon={Wallet} label="Budget" value={inrShort(committed)} sub={`committed of ${inrShort(wedding.budget)} · ${inrShort(paid)} paid`} />
        <SummaryTile to="/vendors" icon={Store} label="Vendors" value={`${vendors.filter((v) => v.status === "Booked").length}/${vendors.length}`} sub={`booked · ${vendors.filter((v) => v.status === "Contract sent").length} contract${vendors.filter((v) => v.status === "Contract sent").length === 1 ? "" : "s"} pending`} />
        <SummaryTile to="/guests" icon={Users} label="Guests" value={`${guestSummary.confirmed}`} sub={`confirmed · ${guestSummary.pending} pending of ${guestSummary.invited}`} />
      </div>
    </div>
  );
}

function BriefingLink({ to, children, className = "" }: { to: string; children: React.ReactNode; className?: string }) {
  const cls = `flex items-center gap-3 rounded-xl transition hover:bg-muted/60 ${className || "p-2 -mx-2"}`;
  if (to === "replan") return <Link to="/replan/$id" params={{ id: "printing-delay" }} className={cls}>{children}</Link>;
  if (to === "guests") return <Link to="/guests" className={cls}>{children}</Link>;
  if (to === "approvals") return <Link to="/approvals" className={cls}>{children}</Link>;
  return <Link to="/tasks/$id" params={{ id: to }} className={cls}>{children}</Link>;
}

function SummaryTile({ to, icon: Icon, label, value, sub }: { to: "/budget" | "/vendors" | "/guests"; icon: typeof Wallet; label: string; value: string; sub: string }) {
  return (
    <Link to={to} className="group rounded-2xl border bg-card p-5 shadow-soft transition hover:border-primary/40">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-sm font-medium">{label}</span>
        <Icon className="h-4 w-4" />
      </div>
      <p className="mt-2 font-serif text-4xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </Link>
  );
}
