// Server-only wedding plan logic. Reads use the caller's own client (RLS decides what they see);
// writes use the service-role client only after the role checks here. The engine runs here, not in the browser.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database, Json } from "@/integrations/supabase/types";
import { computeSchedule, GraphError, isISODate, validateGraph, type ScheduledTask } from "@/data/engine";
import {
  buildPlanFromTemplate, EVENT_KEYS, TEMPLATE_VERSION,
  type OwnerSlot, type PlanItem, type ProposedEdge, type ProposedMilestone, type ProposedTask,
} from "@/data/plan-template";
import type { BaseStatus, Dependency, Person, Priority, Task, Wedding, WeddingEvent } from "@/data/types";
import { printingDelay } from "@/data/wedding";
import type { AuthContext, WeddingRole } from "./access";

type Db = SupabaseClient<Database>;
export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
const COUPLE: WeddingRole[] = ["Couple", "Partner"];
const isCouple = (auth: AuthContext | null) => !!auth?.membership && COUPLE.includes(auth.membership.role);

// ---------- Reading the plan ----------

export interface PlanData {
  wedding: Wedding;
  events: WeddingEvent[];
  tasks: Task[];
  dependencies: Dependency[];
  people: Person[];
  schedule: ScheduledTask[];
  /** active = tasks exist; draft = a plan is waiting for review; none = nothing yet (or not visible to this role). */
  planStatus: "active" | "draft" | "none";
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";

/** Load everything the signed-in screens need. `db` must be the caller's own (RLS) client. */
export async function loadPlan(db: Db, weddingId: string): Promise<PlanData> {
  const [w, ev, tk, dp, mem, gen] = await Promise.all([
    db.from("weddings").select("*").eq("id", weddingId).single(),
    db.from("events").select("*").eq("wedding_id", weddingId).order("sort"),
    db.from("tasks").select("*").eq("wedding_id", weddingId).order("due_date"),
    db.from("dependencies").select("*").eq("wedding_id", weddingId),
    db.from("wedding_memberships").select("role, display_name, relation, person_key, invited_email").eq("wedding_id", weddingId).order("created_at"),
    db.from("plan_generations").select("status").eq("wedding_id", weddingId).eq("status", "draft").limit(1),
  ]);
  const err = w.error ?? ev.error ?? tk.error ?? dp.error ?? mem.error ?? gen.error;
  if (err || !w.data) throw new Error("Could not load your wedding. Please try again.");

  const eventKey = new Map((ev.data ?? []).map((e) => [e.id, e.key]));
  const tasks: (Task & { weddingId: string })[] = (tk.data ?? []).map((t) => {
    const eventId = t.event_id ? eventKey.get(t.event_id) : undefined;
    return {
    id: t.key, weddingId: t.wedding_id, title: t.title, category: t.category, milestone: t.milestone,
    ...(eventId ? { eventId } : {}),
    ownerId: t.owner_key, ownerName: t.owner_name, ...(t.vendor_key ? { vendorId: t.vendor_key } : {}),
    start: t.start_date, due: t.due_date, deadline: t.deadline,
    baseStatus: t.base_status as BaseStatus, priority: t.priority as Priority, description: t.description,
    };
  });
  const taskKey = new Map((tk.data ?? []).map((t) => [t.id, t.key]));
  // Edges between tasks this caller can't see are dropped (Family sees no edges at all, by RLS).
  const dependencies = (dp.data ?? []).flatMap((d) => {
    const from = taskKey.get(d.from_task_id);
    const to = taskKey.get(d.to_task_id);
    return from && to ? [{ id: d.key, weddingId: d.wedding_id, from, to, reason: d.reason }] : [];
  });
  validateGraph(tasks, dependencies, weddingId);

  const row = w.data;
  return {
    wedding: {
      id: row.id, coupleNames: row.couple_names, partnerA: row.partner_a, partnerB: row.partner_b, city: row.city,
      weddingDate: row.wedding_date, guestCount: row.guest_count, budget: Number(row.budget_inr),
      planningMode: row.planning_mode as Wedding["planningMode"], hasPlanner: row.has_planner,
    },
    events: (ev.data ?? []).map((e) => ({
      id: e.key, name: e.name, date: e.event_date, timeOfDay: e.time_of_day, venue: e.venue,
      venueArea: e.venue_area, guestCount: e.guest_count, notes: e.notes,
    })),
    tasks,
    dependencies,
    people: (mem.data ?? []).filter((m) => m.person_key).map((m) => ({
      id: m.person_key as string, name: m.display_name, role: m.role, relation: m.relation,
      email: m.invited_email ?? "", phone: "", initials: initials(m.display_name),
    })),
    schedule: computeSchedule(tasks, dependencies),
    planStatus: tasks.length ? "active" : gen.data?.length ? "draft" : "none",
  };
}

export interface Scenario { change?: { taskId: string; delayDays: number } | undefined; optionId?: string | undefined }

/** Schedule with a what-if change applied. Read-only: nothing is written. */
export async function previewSchedule(db: Db, weddingId: string, scenario: Scenario): Promise<Result<{ schedule: ScheduledTask[] }>> {
  const plan = await loadPlan(db, weddingId);
  const option = printingDelay.options.find((o) => o.id === scenario.optionId);
  if (scenario.optionId && !option) return fail("Unknown recovery option.");
  try {
    return { ok: true, schedule: computeSchedule(plan.tasks, plan.dependencies, scenario.change, option?.adjustments) };
  } catch (e) {
    if (e instanceof GraphError) return fail(e.message);
    throw e;
  }
}

// ---------- Onboarding → wedding + people + events + draft plan ----------

const nameField = z.string().trim().min(1, "Enter both partners' names.").max(100);
export const onboardingSchema = z.object({
  partnerA: nameField,
  partnerB: nameField,
  city: z.string().trim().min(1, "Enter the city.").max(100),
  weddingDate: z.string().refine(isISODate, "Choose a valid wedding date.").refine((d) => d >= "2020-01-01" && d <= "2100-12-31", "Choose a valid wedding date."),
  guestCount: z.number().int("Guests must be a whole number.").min(1, "Enter at least 1 guest.").max(100_000),
  budgetInr: z.number().int("Budget must be in whole rupees.").min(0).max(100_000_000_000),
  eventKeys: z.array(z.enum(EVENT_KEYS as [string, ...string[]])).max(EVENT_KEYS.length),
  planningMode: z.enum(["DIY / Family-led", "Professional Planner"]),
  hasPlanner: z.boolean(),
  stakeholders: z.array(z.object({
    name: z.string().trim().min(1, "Every stakeholder needs a name.").max(100),
    relation: z.string().trim().max(100),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Check the stakeholder email addresses.").max(254)]),
  })).max(30, "Add at most 30 stakeholders."),
}).superRefine((v, ctx) => {
  const emails = v.stakeholders.map((s) => s.email).filter(Boolean);
  if (new Set(emails).size !== emails.length) ctx.addIssue({ code: "custom", message: "Each stakeholder email can only be used once.", path: ["stakeholders"] });
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

const isPlanner = (relation: string) => /planner/i.test(relation);

export async function createWeddingFromOnboarding(admin: Db, auth: AuthContext, raw: unknown): Promise<Result<{ weddingId: string }>> {
  const parsed = onboardingSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check your answers and try again.");
  const v = parsed.data;
  // ponytail: one wedding per account until the wedding switcher exists.
  if (auth.membership) return fail("You're already part of a wedding. Multiple weddings per account aren't supported yet.");
  if (v.stakeholders.some((s) => s.email && s.email === auth.email.toLowerCase())) return fail("You don't need to invite yourself.");

  // People: the signed-in user is Partner 1; Partner 2 is listed (no login yet); stakeholders get invitations.
  const planners = v.stakeholders.filter((s) => isPlanner(s.relation));
  const family = v.stakeholders.filter((s) => !isPlanner(s.relation));
  const memberships = [
    { userId: auth.userId, role: "Couple", displayName: v.partnerA, relation: "Partner 1", personKey: "priya" },
    { role: "Partner", displayName: v.partnerB, relation: "Partner 2", personKey: "rahul" },
    ...planners.map((s, i) => ({ invitedEmail: s.email, role: "Planner", displayName: s.name, relation: s.relation, personKey: i === 0 ? "meera" : `planner-${i + 1}` })),
    ...family.map((s, i) => ({ invitedEmail: s.email, role: "Family", displayName: s.name, relation: s.relation, personKey: ["sunita", "arjun"][i] ?? `family-${i + 1}` })),
  ];
  const slot = (key: string) => memberships.find((m) => m.personKey === key);
  const owner = (key: string) => {
    const m = slot(key) ?? slot("priya");
    return { key: m?.personKey ?? "priya", name: m?.displayName ?? v.partnerA };
  };
  // Template slots without a matching person fall back to Partner 1.
  const owners = { priya: owner("priya"), rahul: owner("rahul"), sunita: owner("sunita"), arjun: owner(slot("arjun") ? "arjun" : "sunita"), meera: owner("meera") } as Record<OwnerSlot, { key: string; name: string }>;

  const { events, items } = buildPlanFromTemplate({ weddingDate: v.weddingDate, eventKeys: v.eventKeys, guestCount: v.guestCount, owners });
  validateGraph(...taskAndEdges(items));

  const { data, error } = await admin.rpc("create_wedding_with_plan", {
    p: {
      coupleNames: `${v.partnerA.split(/\s+/)[0]} & ${v.partnerB.split(/\s+/)[0]}`,
      partnerA: v.partnerA, partnerB: v.partnerB, city: v.city, weddingDate: v.weddingDate,
      guestCount: v.guestCount, budgetInr: v.budgetInr, planningMode: v.planningMode,
      hasPlanner: v.hasPlanner || planners.length > 0, createdBy: auth.userId,
      templateVersion: TEMPLATE_VERSION, memberships, events, items,
    } as unknown as Json,
  });
  if (error) return fail("We couldn't save your wedding. Please try again.");
  return { ok: true, weddingId: (data as { weddingId: string }).weddingId };
}

function taskAndEdges(items: PlanItem[]): [Task[], Dependency[]] {
  const tasks = items.flatMap((i) => (i.kind === "task" ? [toTask(i.payload)] : []));
  const edges = items.flatMap((i) => (i.kind === "dependency" ? [{ id: i.payload.key, from: i.payload.from, to: i.payload.to, reason: i.payload.reason }] : []));
  return [tasks, edges];
}
const toTask = (p: ProposedTask): Task => ({
  id: p.key, title: p.title, category: p.category, milestone: p.milestone, ownerId: p.ownerKey,
  start: p.start, due: p.due, deadline: p.deadline, baseStatus: p.baseStatus, priority: p.priority, description: p.description,
});

// ---------- Plan review: decide, edit, activate ----------

export type Decision = "pending" | "accepted" | "rejected";
export interface ReviewItem { id: string; kind: PlanItem["kind"]; key: string; decision: Decision; payload: ProposedMilestone | ProposedTask | ProposedEdge }
export interface ReviewData { generationId: string; wedding: Pick<Wedding, "coupleNames" | "city" | "weddingDate" | "guestCount">; eventCount: number; items: ReviewItem[] }

/** The current draft plan for the couple to review, via their own (RLS) client. */
export async function loadReview(db: Db, weddingId: string): Promise<ReviewData | null> {
  const { data: gen } = await db.from("plan_generations").select("id").eq("wedding_id", weddingId).eq("status", "draft").maybeSingle();
  if (!gen) return null;
  const [items, w, ev] = await Promise.all([
    db.from("plan_items").select("id, kind, item_key, decision, payload").eq("generation_id", gen.id).order("sort"),
    db.from("weddings").select("couple_names, city, wedding_date, guest_count").eq("id", weddingId).single(),
    db.from("events").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
  ]);
  if (items.error || w.error || !w.data) throw new Error("Could not load your plan. Please try again.");
  return {
    generationId: gen.id,
    wedding: { coupleNames: w.data.couple_names, city: w.data.city, weddingDate: w.data.wedding_date, guestCount: w.data.guest_count },
    eventCount: ev.count ?? 0,
    items: (items.data ?? []).map((i) => ({ id: i.id, kind: i.kind as PlanItem["kind"], key: i.item_key, decision: i.decision as Decision, payload: i.payload as unknown as ReviewItem["payload"] })),
  };
}

async function draftFor(admin: Db, auth: AuthContext | null) {
  if (!isCouple(auth) || !auth?.membership) return null;
  const { data } = await admin.from("plan_generations").select("id, wedding_id").eq("wedding_id", auth.membership.weddingId).eq("status", "draft").maybeSingle();
  return data;
}

export const decideSchema = z.object({
  itemIds: z.union([z.literal("all"), z.array(z.string().uuid()).min(1).max(200)]),
  decision: z.enum(["pending", "accepted", "rejected"]),
});

export async function decidePlanItems(admin: Db, auth: AuthContext | null, raw: unknown): Promise<Result<{ updated: number }>> {
  const parsed = decideSchema.safeParse(raw);
  if (!parsed.success) return fail("Invalid decision.");
  const draft = await draftFor(admin, auth);
  if (!draft) return fail("Only the couple can review this plan, and there is no plan waiting for review.");
  let q = admin.from("plan_items")
    .update({ decision: parsed.data.decision, decided_by: auth?.userId ?? null, decided_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("wedding_id", draft.wedding_id).eq("generation_id", draft.id);
  if (parsed.data.itemIds !== "all") q = q.in("id", parsed.data.itemIds);
  const { data, error } = await q.select("id");
  if (error) return fail("Couldn't save your decision. Please try again.");
  if (parsed.data.itemIds !== "all" && (data?.length ?? 0) !== parsed.data.itemIds.length) return fail("That item isn't part of your plan.");
  return { ok: true, updated: data?.length ?? 0 };
}

export const editSchema = z.object({
  itemId: z.string().uuid(),
  title: z.string().trim().min(1, "Title can't be empty.").max(200).optional(),
  detail: z.string().trim().max(2000).optional(),
  due: z.string().refine(isISODate, "Choose a valid date.").optional(),
});

export async function editPlanItem(admin: Db, auth: AuthContext | null, raw: unknown): Promise<Result> {
  const parsed = editSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check your edit.");
  const e = parsed.data;
  const draft = await draftFor(admin, auth);
  if (!draft) return fail("Only the couple can edit this plan, and there is no plan waiting for review.");
  const { data: item } = await admin.from("plan_items").select("id, kind, payload").eq("id", e.itemId).eq("generation_id", draft.id).maybeSingle();
  if (!item) return fail("That item isn't part of your plan.");

  const payload = item.payload as Record<string, unknown>;
  let next: Record<string, unknown>;
  if (item.kind === "dependency") {
    if (e.detail === undefined || !e.detail) return fail("Explain why this dependency exists.");
    if (e.detail.length > 500) return fail("Keep the reason under 500 characters.");
    next = { ...payload, reason: e.detail };
  } else if (item.kind === "task") {
    const due = e.due ?? (payload["due"] as string);
    if (due < (payload["start"] as string)) return fail("The due date can't be before the task starts.");
    next = { ...payload, ...(e.title ? { title: e.title } : {}), ...(e.detail !== undefined ? { description: e.detail } : {}), due };
  } else {
    next = { ...payload, ...(e.title ? { title: e.title } : {}), ...(e.detail !== undefined ? { detail: e.detail } : {}), ...(e.due ? { due: e.due } : {}) };
  }
  const { error } = await admin.from("plan_items").update({ payload: next as Json, updated_at: new Date().toISOString() }).eq("id", item.id).eq("generation_id", draft.id);
  return error ? fail("Couldn't save your edit. Please try again.") : { ok: true };
}

const ACTIVATE_ERRORS: Record<string, string> = {
  NO_ACCEPTED_TASKS: "Accept at least one task before activating your plan.",
  PLAN_ALREADY_ACTIVE: "This wedding already has an active plan.",
  PLAN_NOT_DRAFT: "This plan was already activated.",
  FORBIDDEN: "Only the couple can activate the plan.",
};

/** Create real tasks + dependencies from accepted items only, in one transaction. */
export async function activatePlan(admin: Db, auth: AuthContext | null): Promise<Result<{ tasks: number; dependencies: number; skippedDependencies: number }>> {
  const draft = await draftFor(admin, auth);
  if (!draft || !auth) return fail("Only the couple can activate the plan, and there is no plan waiting for review.");
  const { data: rows, error } = await admin.from("plan_items").select("kind, item_key, payload, decision").eq("generation_id", draft.id);
  if (error) return fail("Couldn't load your plan. Please try again.");
  const accepted = (rows ?? []).filter((r) => r.decision === "accepted").map((r) => ({ kind: r.kind, key: r.item_key, payload: r.payload }) as unknown as PlanItem);
  const [tasks, edges] = taskAndEdges(accepted);
  const keep = new Set(tasks.map((t) => t.id));
  try {
    validateGraph(tasks, edges.filter((d) => keep.has(d.from) && keep.has(d.to)));
  } catch (e) {
    if (e instanceof GraphError) return fail(`Your plan can't be activated: ${e.message}`);
    throw e;
  }
  const { data, error: rpcError } = await admin.rpc("activate_plan", { p_generation: draft.id, p_actor: auth.userId });
  if (rpcError) return fail(ACTIVATE_ERRORS[rpcError.message] ?? "Couldn't activate your plan. Please try again.");
  return { ok: true, ...(data as { tasks: number; dependencies: number; skippedDependencies: number }) };
}
