// Deterministic dependency engine (NOT AI).
// AI proposes dependencies and recovery options; this module calculates schedule impact and slack.
// Runs on the server (src/lib/plan.server.ts); also used by the homepage's fixed sample.

import { addDays, differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import type { Dependency, DisplayStatus, ISODate, ScheduleAdjustments, Task } from "./types";

export interface ScheduledTask extends Task {
  shiftDays: number;
  newDue: ISODate;
  newDeadline: ISODate;
  slackDays: number;
  status: DisplayStatus;
  affected: boolean;
}

export type GraphErrorCode =
  | "DUPLICATE_TASK"
  | "INVALID_DATE"
  | "START_AFTER_DUE"
  | "WRONG_WEDDING"
  | "UNKNOWN_TASK"
  | "SELF_EDGE"
  | "DUPLICATE_EDGE"
  | "CYCLE"
  | "INVALID_DELAY";

/** A malformed graph or change. Thrown instead of crashing or returning a silently wrong schedule. */
export class GraphError extends Error {
  constructor(public code: GraphErrorCode, message: string) {
    super(message);
    this.name = "GraphError";
  }
}

const MAX_DELAY_DAYS = 365;
const shift = (d: ISODate, days: number) => format(addDays(parseISO(d), days), "yyyy-MM-dd");
export const daysBetween = (a: ISODate, b: ISODate) =>
  differenceInCalendarDays(parseISO(b), parseISO(a));
export const isISODate = (d: unknown): d is ISODate =>
  typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && isValid(parseISO(d)) && format(parseISO(d), "yyyy-MM-dd") === d;

/** Severity rule: slack < 0 → Conflict, 0..2 → At Risk. */
export function severityFromSlack(slack: number): DisplayStatus | null {
  if (slack < 0) return "Conflict";
  if (slack <= 2) return "At Risk";
  return null;
}

type Scoped = { weddingId?: string };

/**
 * Validate tasks + confirmed edges: unique tasks, real dates, start ≤ due, one wedding,
 * known endpoints, no self/duplicate edges, and no cycles. Throws GraphError.
 */
export function validateGraph(tasks: (Task & Scoped)[], deps: (Dependency & Scoped)[], weddingId?: string): void {
  const ids = new Set<string>();
  for (const t of tasks) {
    if (ids.has(t.id)) throw new GraphError("DUPLICATE_TASK", `Task "${t.id}" appears more than once.`);
    ids.add(t.id);
    for (const field of ["start", "due", "deadline"] as const) {
      if (!isISODate(t[field])) throw new GraphError("INVALID_DATE", `Task "${t.id}" has an invalid ${field} date.`);
    }
    if (t.start > t.due) throw new GraphError("START_AFTER_DUE", `Task "${t.id}" starts after it is due.`);
    if (weddingId && t.weddingId !== weddingId) throw new GraphError("WRONG_WEDDING", `Task "${t.id}" belongs to another wedding.`);
  }

  const edgeIds = new Set<string>();
  const pairs = new Set<string>();
  const out = new Map<string, string[]>();
  const indegree = new Map([...ids].map((id) => [id, 0]));
  for (const d of deps) {
    if (weddingId && d.weddingId !== weddingId) throw new GraphError("WRONG_WEDDING", `Dependency "${d.id}" belongs to another wedding.`);
    if (!ids.has(d.from) || !ids.has(d.to)) {
      throw new GraphError("UNKNOWN_TASK", `Dependency "${d.id}" points to a task that doesn't exist (${ids.has(d.from) ? d.to : d.from}).`);
    }
    if (d.from === d.to) throw new GraphError("SELF_EDGE", `Dependency "${d.id}" makes "${d.from}" depend on itself.`);
    const pair = `${d.from}→${d.to}`;
    if (edgeIds.has(d.id) || pairs.has(pair)) throw new GraphError("DUPLICATE_EDGE", `Dependency ${pair} is listed more than once.`);
    edgeIds.add(d.id);
    pairs.add(pair);
    out.set(d.from, [...(out.get(d.from) ?? []), d.to]);
    indegree.set(d.to, (indegree.get(d.to) ?? 0) + 1);
  }

  // Kahn's algorithm: anything left unvisited sits on a cycle.
  const ready = [...indegree].filter(([, n]) => n === 0).map(([id]) => id);
  let visited = 0;
  for (let i = 0; i < ready.length; i++) {
    visited++;
    for (const next of out.get(ready[i] as string) ?? []) {
      const n = (indegree.get(next) ?? 0) - 1;
      indegree.set(next, n);
      if (n === 0) ready.push(next);
    }
  }
  if (visited !== ids.size) {
    const onCycle = [...indegree].filter(([, n]) => n > 0).map(([id]) => id);
    throw new GraphError("CYCLE", `Dependencies form a loop involving: ${onCycle.join(", ")}.`);
  }
}

const isDelay = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && Math.abs(n) <= MAX_DELAY_DAYS;

/**
 * Propagate a delay on one task through confirmed finish-to-start dependencies.
 * A successor absorbs any gap between its start and its predecessor's due date.
 * A negative delay (finishing early) moves only that task; successors never move earlier.
 */
export function computeSchedule(
  tasks: Task[],
  deps: Dependency[],
  change?: { taskId: string; delayDays: number },
  adjustments: ScheduleAdjustments = {},
): ScheduledTask[] {
  validateGraph(tasks, deps);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  if (change) {
    if (!byId.has(change.taskId)) throw new GraphError("UNKNOWN_TASK", `Can't change "${change.taskId}": no such task.`);
    if (!isDelay(change.delayDays)) throw new GraphError("INVALID_DELAY", `Delay must be a whole number of days within ±${MAX_DELAY_DAYS}.`);
  }
  if (adjustments.delayDays !== undefined && !isDelay(adjustments.delayDays)) {
    throw new GraphError("INVALID_DELAY", `Adjusted delay must be a whole number of days within ±${MAX_DELAY_DAYS}.`);
  }
  for (const [id, days] of Object.entries(adjustments.deadlineShifts ?? {})) {
    if (!byId.has(id)) throw new GraphError("UNKNOWN_TASK", `Deadline shift names unknown task "${id}".`);
    if (!isDelay(days)) throw new GraphError("INVALID_DELAY", `Deadline shift for "${id}" must be a whole number of days.`);
  }

  const removed = new Set(adjustments.removedEdges ?? []);
  const active = deps.filter((d) => !removed.has(d.id));
  const shifts = new Map<string, number>(tasks.map((t) => [t.id, 0]));

  if (change) {
    const delay = adjustments.delayDays ?? change.delayDays;
    shifts.set(change.taskId, delay);
    // BFS over successors, keeping the max incoming shift (graph validated as a DAG above).
    const queue = [change.taskId];
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i] as string;
      const parent = byId.get(id);
      if (!parent) continue;
      const parentShift = shifts.get(id) ?? 0;
      for (const e of active) {
        if (e.from !== id) continue;
        const child = byId.get(e.to);
        if (!child) continue;
        const gap = Math.max(0, daysBetween(parent.due, child.start));
        const childShift = Math.max(0, parentShift - gap);
        if (childShift > (shifts.get(child.id) ?? 0)) {
          shifts.set(child.id, childShift);
          queue.push(child.id);
        }
      }
    }
  }

  return tasks.map((t) => {
    const s = shifts.get(t.id) ?? 0;
    const newDue = shift(t.due, s);
    const newDeadline = shift(t.deadline, adjustments.deadlineShifts?.[t.id] ?? 0);
    const slackDays = daysBetween(newDue, newDeadline);
    // An approved change's marker keeps the preview's status after the new dates are saved.
    const affected = s > 0 || !!t.scheduleFlag;
    let status: DisplayStatus;
    if (t.baseStatus === "done") status = "Done";
    else if ((change && t.id === change.taskId && s > 0) || t.scheduleFlag === "delayed") status = "Delayed";
    else if (t.baseStatus === "blocked") status = "Blocked";
    else if (affected) status = severityFromSlack(slackDays) ?? "On Track";
    else status = slackDays < 0 ? "Conflict" : "On Track";
    return { ...t, shiftDays: s, newDue, newDeadline, slackDays, status, affected };
  });
}
