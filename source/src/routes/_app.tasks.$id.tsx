import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarClock, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/wedflow/DatePicker";
import { Avatar, Panel, StatusBadge } from "@/components/wedflow/status";
import { useDemo, useOwner, usePlan, useSchedule } from "@/data/store";
import { setTaskDone } from "@/lib/plan.functions";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { canUpdateTask } from "@/data/planner";
import { vendorById } from "@/data/wedding";
import { fmtDate, fmtDateLong, slackLabel } from "@/lib/format";
import { appHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/tasks/$id")({
  // context.plan comes from the server, RLS-filtered: a Family member's plan holds only their own tasks.
  loader: ({ params, context }) => {
    const t = context.plan.tasks.find((x) => x.id === params.id);
    if (!t) throw notFound();
    return { id: t.id, title: t.title };
  },
  head: appHead("Task detail", "Task owner, due date, status, priority and dependencies."),
  component: TaskDetail,
  notFoundComponent: () => <p className="p-8">Task not found. <Link to="/tasks" className="text-primary underline">Back to tasks</Link></p>,
});

function TaskDetail() {
  const { id } = Route.useLoaderData();
  const schedule = useSchedule();
  const demo = useDemo();
  const navigate = useNavigate();
  const { dependencies, events, isDemoWedding, lastChange } = usePlan();
  const t = schedule.find((x) => x.id === id);
  const owner = useOwner(t?.ownerId ?? "", t?.ownerName);
  const [newDate, setNewDate] = useState(isDemoWedding && id === "printing" && t?.due === "2026-12-10" ? "2026-12-17" : t?.due ?? "");
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  if (!t) return <p className="p-8">Task not found. <Link to="/tasks" className="text-primary underline">Back to tasks</Link></p>;
  const vendor = vendorById(t.vendorId);
  const event = events.find((e) => e.id === t.eventId);
  const before = dependencies.filter((d) => d.to === id);
  const after = dependencies.filter((d) => d.from === id);
  const done = t.baseStatus === "done";
  // The server enforces who may do this (couple: any task; others: their own).
  const toggleDone = async () => {
    setSaving(true);
    const r = await setTaskDone({ data: { taskKey: id, done: !done } });
    await router.invalidate();
    setSaving(false);
    if (!r.ok) toast.error(r.error);
  };
  const canUpdate = canUpdateTask(demo.role, demo.personId, t);

  // Preview only: the impact page computes it on the server and nothing changes until approval.
  const changeDate = () => navigate({ to: "/replan/$id", params: { id }, search: { date: newDate } });

  return (
    <div className="space-y-5">
      <Link to="/tasks" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" />All tasks</Link>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-gold">{t.milestone}</p>
          <h1 className="text-4xl font-semibold">{t.title}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{t.description}</p>
        </div>
        <StatusBadge status={t.status} className="self-start text-sm" />
      </div>

      {t.affected && lastChange && lastChange.taskKey !== id && (
        <Link to="/tasks/$id" params={{ id: lastChange.taskKey }} className="block rounded-xl border border-conflict/40 bg-conflict-soft p-4 text-sm hover:border-conflict">
          <b>Moved by the approved change to {lastChange.taskTitle}.</b> Slack {slackLabel(t.slackDays)}. <span className="font-semibold text-primary">Open that task →</span>
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Item label="Owner">{owner && <span className="flex items-center gap-2"><Avatar initials={owner.initials} />{owner.name} <span className="text-xs text-muted-foreground">({owner.relation})</span></span>}</Item>
            <Item label="Due date">
              {fmtDateLong(t.newDue)}
              {t.newDue !== t.due && <span className="block text-xs text-delayed">was {fmtDate(t.due)}</span>}
            </Item>
            <Item label="Priority">{t.priority}</Item>
            <Item label="Latest safe finish">{fmtDate(t.newDeadline)} · slack {slackLabel(t.slackDays)}</Item>
            {vendor && <Item label="Vendor"><Link to="/vendors" className="text-primary hover:underline">{vendor.name}</Link></Item>}
            {event && <Item label="Event">{event.name}</Item>}
          </dl>

          <div className="mt-6 border-t pt-5">
            <h2 className="text-xl font-semibold">Dependencies</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <DepList title="Waits on" items={before.map((d) => ({ id: d.from, reason: d.reason }))} schedule={schedule} />
              <DepList title="Unlocks" items={after.map((d) => ({ id: d.to, reason: d.reason }))} schedule={schedule} />
            </div>
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel>
            <h2 className="flex items-center gap-2 text-xl font-semibold"><CalendarClock className="h-5 w-5 text-gold" />{demo.role === "Planner" ? "Check a new date" : "Change this task's date"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{demo.role === "Planner" ? "See what a new date would affect. Only the couple can approve changes; you can send them a request." : "Bandhan AI will show what this affects before anything changes."}</p>
            <DatePicker value={newDate} onChange={setNewDate} className="mt-4" />
            <Button className="mt-3 w-full rounded-full" onClick={changeDate}>{demo.role === "Planner" ? "Check impact (view only)" : "Preview impact"} <ArrowRight className="ml-1 h-4 w-4" /></Button>
            {isDemoWedding && id === "printing" && <p className="mt-2 text-xs text-muted-foreground">Demo: 17 Dec = the 7-day delay reported by Kalamkari Press.</p>}
            {demo.role === "Planner" && <Button asChild variant="outline" className="mt-2 w-full rounded-full"><Link to="/planner" hash="requests" search={{ task: id }}>Raise an approval request</Link></Button>}
          </Panel>
          {canUpdate && <Panel>
            <Button variant={done ? "secondary" : "outline"} className="w-full rounded-full" disabled={saving} onClick={toggleDone}>
              <CheckCircle2 className="mr-1 h-4 w-4" />{done ? "Done · reopen task" : "Mark as done"}
            </Button>
          </Panel>}
        </div>
      </div>
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{children}</dd></div>;
}

function DepList({ title, items, schedule }: { title: string; items: { id: string; reason: string }[]; schedule: ReturnType<typeof useSchedule> }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      {items.length === 0 ? <p className="text-sm text-muted-foreground">Nothing</p> : (
        <ul className="space-y-2">
          {items.map((i) => {
            const t = schedule.find((x) => x.id === i.id);
            if (!t) return null;
            return (
              <li key={i.id}>
                <Link to="/tasks/$id" params={{ id: i.id }} className="block rounded-xl border p-3 hover:border-primary/40">
                  <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">{t.title}</span><StatusBadge status={t.status} /></div>
                  <p className="mt-1 text-xs text-muted-foreground">{i.reason}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
