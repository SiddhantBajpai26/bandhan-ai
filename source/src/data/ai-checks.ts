// Validation for model output. The model only explains and proposes: everything it returns is checked against
// real IDs, and every number in its prose must be one the engine or the plan data actually produced.
import { z } from "zod";
import { computeSchedule, daysBetween, type ScheduledTask } from "./engine";
import type { Dependency, ISODate, RecoveryOption, ScheduleAdjustments, Task } from "./types";

const dateNumbers = (d: ISODate) => d.split("-").map(Number); // year, month, day

/** Numbers a sentence about this schedule may legitimately contain. */
export function scheduleNumbers(schedule: ScheduledTask[], today: ISODate, extra: number[] = []): Set<number> {
  const out = new Set<number>(extra.map(Math.abs));
  for (const t of schedule) {
    for (const d of [t.due, t.newDue, t.deadline, t.newDeadline]) {
      dateNumbers(d).forEach((n) => out.add(n));
      out.add(Math.abs(daysBetween(today, d)));
    }
    out.add(Math.abs(t.slackDays));
    out.add(Math.abs(t.shiftDays));
  }
  const by = (s: string) => schedule.filter((t) => t.status === s).length;
  ["Conflict", "At Risk", "Delayed", "Blocked", "Done", "On Track"].forEach((s) => out.add(by(s)));
  out.add(schedule.filter((t) => t.shiftDays > 0).length);
  return out;
}

/** True when every integer in the text is grounded in the engine's facts. */
export const numbersGrounded = (text: string, allowed: Set<number>) => (text.match(/\d+/g) ?? []).every((n) => allowed.has(Number(n)));

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

// ---------- Briefing ----------
export const briefingSchema = z.object({ items: z.array(z.object({ taskKey: z.string(), text: z.string() })).max(5) });
export interface BriefingItem { taskKey: string; text: string }

export function validateBriefing(raw: unknown, schedule: ScheduledTask[], allowed: Set<number>): BriefingItem[] {
  const parsed = briefingSchema.safeParse(raw);
  if (!parsed.success) return [];
  const keys = new Set(schedule.map((t) => t.id));
  const seen = new Set<string>();
  return parsed.data.items
    .map((i) => ({ taskKey: i.taskKey, text: clean(i.text) }))
    .filter((i) => keys.has(i.taskKey) && !seen.has(i.taskKey) && seen.add(i.taskKey) && i.text.length >= 10 && i.text.length <= 220 && numbersGrounded(i.text, allowed))
    .slice(0, 3);
}

// ---------- Impact explanation + recovery options ----------
export const insightSchema = z.object({
  explanation: z.string(),
  options: z.array(z.object({
    title: z.string(),
    summary: z.string(),
    tradeoff: z.string(),
    delayDays: z.number().nullable().optional(),
    deadlineShifts: z.array(z.object({ taskKey: z.string(), days: z.number() })).optional(),
    removedEdges: z.array(z.string()).optional(),
  })).optional(),
});

export function validateExplanation(raw: unknown, allowed: Set<number>): string | null {
  const parsed = insightSchema.safeParse(raw);
  if (!parsed.success) return null;
  const text = clean(parsed.data.explanation);
  return text.length >= 20 && text.length <= 600 && numbersGrounded(text, allowed) ? text : null;
}

export interface OptionResult { conflicts: number; atRisk: number }

/**
 * Turn proposed options into real ones: known task/edge IDs only, sane whole-number ranges, at least one
 * adjustment, prose numbers grounded, and every option run through the engine before it can be shown.
 */
export function validateAiOptions(raw: unknown, tasks: Task[], deps: Dependency[], taskKey: string, delayDays: number, today: ISODate): (RecoveryOption & { result: OptionResult })[] {
  const parsed = insightSchema.safeParse(raw);
  if (!parsed.success || delayDays <= 0) return [];
  const taskKeys = new Set(tasks.map((t) => t.id));
  const base = computeSchedule(tasks, deps, { taskId: taskKey, delayDays });
  const moved = new Set(base.filter((t) => t.shiftDays > 0 || t.id === taskKey).map((t) => t.id));
  const seen = new Set<string>();
  const valid: (RecoveryOption & { result: OptionResult })[] = [];

  for (const o of parsed.data.options ?? []) {
    const adjustments: ScheduleAdjustments = {};
    if (o.delayDays !== null && o.delayDays !== undefined) {
      if (!Number.isInteger(o.delayDays) || o.delayDays < 0 || o.delayDays >= delayDays) continue;
      adjustments.delayDays = o.delayDays;
    }
    const shifts = o.deadlineShifts ?? [];
    if (shifts.some((s) => !taskKeys.has(s.taskKey) || !Number.isInteger(s.days) || s.days < 1 || s.days > 30)) continue;
    if (shifts.length) adjustments.deadlineShifts = Object.fromEntries(shifts.map((s) => [s.taskKey, s.days]));
    const edges = o.removedEdges ?? [];
    if (edges.some((k) => { const d = deps.find((x) => x.id === k); return !d || !moved.has(d.from); })) continue;
    if (edges.length) adjustments.removedEdges = [...new Set(edges)];
    if (!Object.keys(adjustments).length) continue;
    const sig = JSON.stringify(adjustments);
    if (seen.has(sig)) continue;

    let after: ScheduledTask[];
    try { after = computeSchedule(tasks, deps, { taskId: taskKey, delayDays }, adjustments); } catch { continue; }
    const allowed = scheduleNumbers([...base, ...after], today, [delayDays, adjustments.delayDays ?? 0, ...shifts.map((s) => s.days)]);
    const [title, summary, tradeoff] = [clean(o.title), clean(o.summary), clean(o.tradeoff)];
    if (title.length < 3 || title.length > 90 || summary.length < 10 || summary.length > 280 || tradeoff.length > 200) continue;
    if (![title, summary, tradeoff].every((s) => numbersGrounded(s, allowed))) continue;
    seen.add(sig);
    valid.push({
      id: `ai-${valid.length + 1}`, title, summary, tradeoff, adjustments,
      result: { conflicts: after.filter((t) => t.status === "Conflict").length, atRisk: after.filter((t) => t.status === "At Risk").length },
    });
    if (valid.length === 3) break;
  }
  // The engine, not the model, picks the recommendation: fewest conflicts, then fewest at risk.
  const best = [...valid].sort((a, b) => a.result.conflicts - b.result.conflicts || a.result.atRisk - b.result.atRisk)[0];
  return valid.map((o) => (o === best ? { ...o, recommended: true } : o));
}

// ---------- Plan generation: dependency reasons ----------
export const reasonsSchema = z.object({ reasons: z.array(z.object({ edgeKey: z.string(), reason: z.string() })) });

/** Reasons are prose only: unknown edges and any reason containing a number are dropped (template stays). */
export function validateReasons(raw: unknown, edgeKeys: Set<string>): Record<string, string> {
  const parsed = reasonsSchema.safeParse(raw);
  if (!parsed.success) return {};
  return Object.fromEntries(
    parsed.data.reasons
      .map((r) => [r.edgeKey, clean(r.reason)] as const)
      .filter(([k, r]) => edgeKeys.has(k) && r.length >= 10 && r.length <= 200 && !/\d/.test(r)),
  );
}

// ---------- Planner briefing ----------
export const PLANNER_ITEM_KINDS = ["your_task", "raise_with_couple", "vendor_followup"] as const;
export type PlannerItemKind = (typeof PLANNER_ITEM_KINDS)[number];
export interface PlannerItem { taskKey: string; kind: PlannerItemKind; text: string }
export const plannerBriefingSchema = z.object({
  summary: z.string(),
  items: z.array(z.object({ taskKey: z.string(), kind: z.string(), text: z.string() })).max(6),
});

/** "Your task" must really be the planner's; "vendor follow-up" must really have a vendor; numbers grounded. */
export function validatePlannerBriefing(raw: unknown, schedule: ScheduledTask[], plannerKey: string, allowed: Set<number>): { summary: string; items: PlannerItem[] } | null {
  const parsed = plannerBriefingSchema.safeParse(raw);
  if (!parsed.success) return null;
  const summary = clean(parsed.data.summary);
  if (summary.length < 20 || summary.length > 500 || !numbersGrounded(summary, allowed)) return null;
  const byKey = new Map(schedule.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const items = parsed.data.items.flatMap((i): PlannerItem[] => {
    const t = byKey.get(i.taskKey);
    const kind = PLANNER_ITEM_KINDS.find((k) => k === i.kind);
    const text = clean(i.text);
    if (!t || !kind || seen.has(t.id) || text.length < 10 || text.length > 220 || !numbersGrounded(text, allowed)) return [];
    if (kind === "your_task" && t.ownerId !== plannerKey) return [];
    if (kind === "vendor_followup" && !t.vendorId) return [];
    seen.add(t.id);
    return [{ taskKey: t.id, kind, text }];
  });
  return { summary, items: items.slice(0, 3) };
}

// ---------- Planner's approval-request draft ----------
export const draftSchema = z.object({ title: z.string(), rationale: z.string() });

export function validateDraft(raw: unknown, allowed: Set<number>): { title: string; rationale: string } | null {
  const parsed = draftSchema.safeParse(raw);
  if (!parsed.success) return null;
  const title = clean(parsed.data.title);
  const rationale = parsed.data.rationale.trim();
  if (title.length < 5 || title.length > 160 || rationale.length < 20 || rationale.length > 1500) return null;
  return numbersGrounded(title, allowed) && numbersGrounded(rationale, allowed) ? { title, rationale } : null;
}
