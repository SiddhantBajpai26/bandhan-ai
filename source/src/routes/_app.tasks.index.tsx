import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { tasksForEvent } from "@/data/events";
import { useEvents } from "@/data/store";
import { PageHeader } from "@/components/wedflow/status";
import { TaskRow } from "@/components/wedflow/TaskRow";
import { useSchedule } from "@/data/store";
import type { DisplayStatus } from "@/data/types";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/tasks/")({
  validateSearch: z.object({ event: z.string().optional() }),
  head: appHead("Tasks", "Every wedding task with owner, due date, status and priority."),
  component: TasksPage,
});

const filters: ("All" | DisplayStatus)[] = ["All", "Conflict", "At Risk", "Delayed", "Blocked", "On Track", "Done"];

function TasksPage() {
  const schedule = useSchedule();
  const events = useEvents();
  const { event } = Route.useSearch();
  const navigate = Route.useNavigate();
  const eventTasks = tasksForEvent(schedule, event);
  const [f, setF] = useState<(typeof filters)[number]>("All");
  const list = eventTasks.filter((t) => f === "All" || t.status === f).sort((a, b) => a.newDue.localeCompare(b.newDue));
  const milestones = [...new Set(list.map((t) => t.milestone))];
  return (
    <div>
      <PageHeader title="Tasks" subtitle={`${eventTasks.length} tasks · ${eventTasks.filter((t) => t.status === "Done").length} done${event ? ` · ${events.find((item) => item.id === event)?.name ?? "Unknown event"}` : ""}`} />
      <div className="mb-4 flex items-center gap-3"><label htmlFor="task-event" className="text-sm font-medium">Event</label><select id="task-event" className="h-9 max-w-full rounded-md border bg-card px-3 text-sm" value={event ?? ""} onChange={(e) => { setF("All"); navigate({ search: { event: e.target.value || undefined } }); }}><option value="">All events</option>{events.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
      <div className="mb-5 flex flex-wrap gap-2">
        {filters.map((x) => {
          const n = x === "All" ? eventTasks.length : eventTasks.filter((t) => t.status === x).length;
          return (
            <Button key={x} variant="outline" size="sm" onClick={() => setF(x)} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold", f === x ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}>
              {x} <span className="opacity-70">{n}</span>
            </Button>
          );
        })}
      </div>
      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
          <p className="font-serif text-4xl text-gold">✦</p>
          <p className="mt-2 text-muted-foreground">No tasks match these filters.</p>
          <Button onClick={() => { setF("All"); navigate({ search: {} }); }} className="mt-4 rounded-full">Show all tasks</Button>
        </div>
      ) : (
        <div className="space-y-6">
          {milestones.map((m) => (
            <section key={m}>
              <h2 className="mb-2 text-xl font-semibold">{m}</h2>
              <div className="space-y-2">{list.filter((t) => t.milestone === m).map((t) => <TaskRow key={t.id} t={t} />)}</div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
