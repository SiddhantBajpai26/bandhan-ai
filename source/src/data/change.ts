// A proposed date change on one task: which recovery options apply, how the couple may modify them,
// and what an approval writes. Pure (no I/O) so the server, tests and UI agree on one definition.
import { computeSchedule, daysBetween, type ScheduledTask } from "./engine";
import type { Dependency, ISODate, RecoveryOption, ScheduleAdjustments, Task } from "./types";
import { printingDelay } from "./wedding";

/** A number the couple may change on an option ("Modify"); everything else in the option is fixed. */
export interface EditableField { path: string; label: string; min: number; max: number; value: number }
export interface ChangeOption extends RecoveryOption { editable: EditableField[] }

const MAX_SHIFT = 30;

/**
 * The three approved options (expedite / digital-priority / move-rsvp) are contracts for a slipped
 * Invitation Printing task: same adjustments as the handoff. They're offered only when every task/edge
 * they touch exists in this plan. Other tasks have no options yet (AI options come later): the couple can
 * still approve the new date as it is.
 */
export function recoveryOptionsFor(tasks: Task[], deps: Dependency[], taskKey: string, delayDays: number): ChangeOption[] {
  if (taskKey !== printingDelay.taskId || delayDays <= 0) return [];
  const taskKeys = new Set(tasks.map((t) => t.id));
  const edgeKeys = new Set(deps.map((d) => d.id));
  return printingDelay.options.flatMap((o): ChangeOption[] => {
    const a = o.adjustments;
    const fits = (a.removedEdges ?? []).every((k) => edgeKeys.has(k)) && Object.keys(a.deadlineShifts ?? {}).every((k) => taskKeys.has(k));
    if (!fits) return [];
    if (a.delayDays !== undefined && a.delayDays >= delayDays) return []; // expediting can't help a short slip
    return [toChangeOption(o, tasks, delayDays)];
  });
}

/** Any option (fixed or AI-proposed): its delay and deadline-extension numbers are what "Modify" may change. */
export function toChangeOption(o: RecoveryOption, tasks: Task[], delayDays: number): ChangeOption {
  const a = o.adjustments;
  const title = (k: string) => tasks.find((t) => t.id === k)?.title ?? k;
  const editable: EditableField[] = [
    ...(a.delayDays !== undefined ? [{ path: "delayDays", label: "Delay after expediting (days)", min: 0, max: Math.max(0, delayDays - 1), value: a.delayDays }] : []),
    ...Object.entries(a.deadlineShifts ?? {}).map(([k, v]) => ({ path: `deadlineShifts.${k}`, label: `Extend “${title(k)}” deadline by (days)`, min: 0, max: MAX_SHIFT, value: v })),
  ];
  return { ...o, editable };
}

/** Apply the couple's modified numbers to an option. Only the option's own editable numbers may change. */
export function modifiedAdjustments(option: ChangeOption, values: Record<string, number> | undefined): { ok: true; adjustments: ScheduleAdjustments } | { ok: false; error: string } {
  const adj: ScheduleAdjustments = {
    ...option.adjustments,
    ...(option.adjustments.deadlineShifts ? { deadlineShifts: { ...option.adjustments.deadlineShifts } } : {}),
  };
  for (const [path, value] of Object.entries(values ?? {})) {
    const field = option.editable.find((f) => f.path === path);
    if (!field) return { ok: false, error: "That part of the option can't be modified." };
    if (!Number.isInteger(value) || value < field.min || value > field.max) return { ok: false, error: `${field.label} must be a whole number from ${field.min} to ${field.max}.` };
    if (path === "delayDays") adj.delayDays = value;
    else adj.deadlineShifts = { ...adj.deadlineShifts, [path.slice("deadlineShifts.".length)]: value };
  }
  return { ok: true, adjustments: adj };
}

export interface TaskUpdate { key: string; start: ISODate; due: ISODate; deadline: ISODate; flag?: "delayed" | "affected" }

/** What approving writes: new dates (and markers) for every task the change actually moves. */
export function changeUpdates(tasks: Task[], deps: Dependency[], taskKey: string, delayDays: number, adjustments: ScheduleAdjustments = {}) {
  const schedule = computeSchedule(tasks, deps, { taskId: taskKey, delayDays }, adjustments);
  const updates: TaskUpdate[] = schedule.flatMap((t) => {
    if (t.shiftDays === 0 && t.newDeadline === t.deadline) return [];
    const flag = t.id === taskKey ? (t.shiftDays > 0 ? "delayed" : undefined) : t.shiftDays > 0 ? "affected" : undefined;
    // An early finish can move the due date before the start; the task then starts no later than it's due.
    return [{ key: t.id, start: t.start <= t.newDue ? t.start : t.newDue, due: t.newDue, deadline: t.newDeadline, ...(flag ? { flag } : {}) }];
  });
  return { schedule, updates, removedEdges: adjustments.removedEdges ?? [] };
}

/** Why each moved task is affected: the confirmed dependency it waits on. */
export function affectedReasons(schedule: ScheduledTask[], deps: Dependency[], taskKey: string): Record<string, string> {
  const moved = new Set(schedule.filter((t) => t.shiftDays !== 0 || t.id === taskKey).map((t) => t.id));
  const title = (k: string) => schedule.find((t) => t.id === k)?.title ?? k;
  return Object.fromEntries(
    schedule.filter((t) => t.id !== taskKey && t.shiftDays > 0).flatMap((t) => {
      const edge = deps.find((d) => d.to === t.id && moved.has(d.from));
      return edge ? [[t.id, `Waits on “${title(edge.from)}”: ${edge.reason}`]] : [];
    }),
  );
}

export const delayFor = (task: Pick<Task, "due">, newDate: ISODate) => daysBetween(task.due, newDate);
