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
import type { BaseStatus, BudgetLine, Dependency, Guest, Person, Priority, RecoveryOption, Task, Vendor, Wedding, WeddingEvent } from "@/data/types";
import { affectedReasons, changeUpdates, delayFor, modifiedAdjustments, recoveryOptionsFor, toChangeOption, type ChangeOption } from "@/data/change";
import type { OptionResult } from "@/data/ai-checks";
import { printingDelay, wedding as demoWedding } from "@/data/wedding";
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
  /** Bumped by every approved change; an approval must name the version it previewed. */
  scheduleVersion: number;
  /** The most recent approved change (hidden from Family, like the rest of the history). */
  lastChange: { version: number; taskKey: string; taskTitle: string; optionTitle: string | null; approvedAt: string } | null;
  /** The seeded Priya & Rahul demo wedding (its scripted printing-delay story may be shown). */
  isDemoWedding: boolean;
  /** Planner approval requests + the couple's decisions, shared by everyone in the wedding (not Family). */
  proposals: ProposalRecord[];
  /** Real wedding records (Phase 6). Empty for Family (RLS). */
  vendors: Vendor[];
  guests: Guest[];
  budget: BudgetLine[];
}

export type ProposalStatus = "pending" | "approved" | "rejected" | "changes_requested";
export interface ProposalRecord { id: string; title: string; detail: string; affects: string[]; proposedBy: string; proposerName: string; submitted: string; status: ProposalStatus; decidedAt: string | null; note: string | null; revision: number; change: { taskKey: string; newDate: string } | null; appliedVersion: number | null }

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";

/** Load everything the signed-in screens need. `db` must be the caller's own (RLS) client. */
export async function loadPlan(db: Db, weddingId: string): Promise<PlanData> {
  const [w, ev, tk, dp, mem, gen, audit, props, vend, gst, bud] = await Promise.all([
    db.from("weddings").select("*").eq("id", weddingId).single(),
    db.from("events").select("*").eq("wedding_id", weddingId).order("sort"),
    db.from("tasks").select("*").eq("wedding_id", weddingId).order("due_date"),
    db.from("dependencies").select("*").eq("wedding_id", weddingId),
    db.from("wedding_memberships").select("role, display_name, relation, person_key, invited_email").eq("wedding_id", weddingId).order("created_at"),
    db.from("plan_generations").select("status").eq("wedding_id", weddingId).eq("status", "draft").limit(1),
    db.from("audit_events").select("entity_key, details, created_at, schedule_version").eq("wedding_id", weddingId).eq("action", "schedule_change_approved").order("created_at", { ascending: false }).limit(1),
    db.from("planner_proposals").select("*").eq("wedding_id", weddingId).order("created_at"),
    db.from("vendors").select("*").eq("wedding_id", weddingId).order("created_at"),
    db.from("guests").select("*").eq("wedding_id", weddingId).order("name"),
    db.from("budget_lines").select("*").eq("wedding_id", weddingId).order("sort"),
  ]);
  const err = w.error ?? ev.error ?? tk.error ?? dp.error ?? mem.error ?? gen.error ?? audit.error ?? props.error ?? vend.error ?? gst.error ?? bud.error;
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
    ...(t.schedule_flag ? { scheduleFlag: t.schedule_flag as "delayed" | "affected" } : {}),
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
    scheduleVersion: row.schedule_version,
    lastChange: audit.data?.[0]
      ? {
          version: audit.data[0].schedule_version ?? 0,
          taskKey: audit.data[0].entity_key,
          taskTitle: String((audit.data[0].details as { taskTitle?: string }).taskTitle ?? audit.data[0].entity_key),
          optionTitle: ((audit.data[0].details as { optionTitle?: string | null }).optionTitle ?? null),
          approvedAt: audit.data[0].created_at,
        }
      : null,
    isDemoWedding: row.seed_key === demoWedding.id,
    proposals: (props.data ?? []).map((p) => ({
      id: p.id, title: p.title, detail: p.detail, affects: p.affects, proposedBy: p.proposer_key, proposerName: p.proposer_name,
      submitted: p.submitted_on, status: p.status as ProposalStatus, decidedAt: p.decided_at, note: p.decision_note, revision: p.revision,
      change: p.change_task_key && p.change_new_date ? { taskKey: p.change_task_key, newDate: p.change_new_date } : null, appliedVersion: p.applied_version,
    })),
    vendors: (vend.data ?? []).map((v) => ({
      id: v.key, name: v.name, category: v.category, contact: [v.contact_name, v.phone].filter(Boolean).join(" · "),
      contactName: v.contact_name, phone: v.phone, email: v.email, eventIds: v.event_keys, status: v.status as Vendor["status"],
      deliverables: v.deliverables, notes: v.notes,
      ...(v.payment_due ? { paymentDue: { amount: Number(v.payment_amount_inr ?? 0), date: v.payment_due } } : {}),
    })),
    guests: (gst.data ?? []).map((g) => ({
      id: g.id, name: g.name, phone: g.phone, city: g.city, rsvp: g.rsvp as Guest["rsvp"], events: g.event_keys, groups: g.groups, partySize: g.party_size,
      ...(g.notes ? { notes: g.notes } : {}),
    })),
    budget: (bud.data ?? []).map((b) => ({ id: b.id, category: b.category, estimated: Number(b.estimated_inr), committed: Number(b.committed_inr), paid: Number(b.paid_inr) })),
  };
}

// ---------- Planner approval requests (shared, server-enforced) ----------

export const proposalSchema = z.object({
  title: z.string().trim().min(1, "Add a one-line description.").max(160),
  detail: z.string().trim().min(1, "Add a rationale for the couple.").max(1500),
  affects: z.array(z.string().max(64)).min(1, "Choose at least one affected task.").max(20),
  /** Optional concrete change ("move task X to date D") that, once approved, really moves the schedule. */
  change: z.object({ taskKey: z.string().max(64), newDate: z.string().refine(isISODate, "Choose a valid date.") }).nullable().optional(),
});
const changeColumns = (c: { taskKey: string; newDate: string } | null | undefined) => ({ change_task_key: c?.taskKey ?? null, change_new_date: c?.newDate ?? null });

/** Planner-only: a request the couple will decide on. Affected tasks must be real tasks of this wedding. */
export async function submitPlannerProposal(admin: Db, auth: AuthContext | null, raw: unknown): Promise<Result<{ id: string }>> {
  if (auth?.membership?.role !== "Planner") return fail("Only the planner can send approval requests.");
  const p = proposalSchema.safeParse(raw);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Check your request.");
  const weddingId = auth.membership.weddingId;
  const affects = [...new Set([...p.data.affects, ...(p.data.change ? [p.data.change.taskKey] : [])])];
  const { data: known } = await admin.from("tasks").select("key").eq("wedding_id", weddingId).in("key", affects);
  if ((known?.length ?? 0) !== affects.length) return fail("Choose tasks from this wedding's plan.");
  const { data, error } = await admin.from("planner_proposals").insert({
    wedding_id: weddingId, title: p.data.title, detail: p.data.detail, affects, proposed_by: auth.userId, ...changeColumns(p.data.change),
    proposer_key: auth.membership.personKey ?? "", proposer_name: auth.membership.displayName || auth.fullName,
  }).select("id").single();
  if (error || !data) return fail("Couldn't send your request. Please try again.");
  await admin.from("audit_events").insert({ wedding_id: weddingId, actor_id: auth.userId, action: "proposal_submitted", entity_type: "proposal", entity_key: data.id.slice(0, 64), details: { title: p.data.title, affects } });
  return { ok: true, id: data.id };
}

export const proposalDecisionSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["pending", "approved", "rejected", "changes_requested"]),
  note: z.string().trim().max(500).optional(),
}).refine((d) => d.decision !== "changes_requested" || !!d.note, { message: "Tell the planner what to change." });

/** Couple-only: approve / reject / request changes, or undo back to pending. Records the decision (no plan edits). */
export async function decidePlannerProposal(admin: Db, auth: AuthContext | null, raw: unknown): Promise<Result> {
  if (!isCouple(auth) || !auth?.membership) return fail("Only the couple can decide on requests.");
  const p = proposalDecisionSchema.safeParse(raw);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid decision.");
  const pending = p.data.decision === "pending";
  if (p.data.decision === "approved") {
    const { data: row } = await admin.from("planner_proposals").select("change_task_key").eq("id", p.data.id).eq("wedding_id", auth.membership.weddingId).maybeSingle();
    if (row?.change_task_key) return fail("This request changes a date. Review its impact and approve it there, so the schedule really updates.");
  }
  const { data } = await admin.from("planner_proposals").update({
    status: p.data.decision, decided_by: pending ? null : auth.userId, decided_at: pending ? null : new Date().toISOString(), updated_at: new Date().toISOString(),
    // Undo keeps the earlier note for context; a new decision replaces it.
    ...(pending ? {} : { decision_note: p.data.note || null }),
  }).eq("id", p.data.id).eq("wedding_id", auth.membership.weddingId).select("id");
  if (!data?.length) return fail("That request isn't part of your wedding.");
  await admin.from("audit_events").insert({ wedding_id: auth.membership.weddingId, actor_id: auth.userId, action: pending ? "proposal_undone" : `proposal_${p.data.decision}`, entity_type: "proposal", entity_key: p.data.id.slice(0, 64), details: p.data.note ? { note: p.data.note } : {} });
  return { ok: true };
}

export const reviseSchema = proposalSchema.extend({ id: z.string().uuid() });

/** Planner-only: answer "changes requested" by revising the request; it goes back to the couple as pending. */
export async function revisePlannerProposal(admin: Db, auth: AuthContext | null, raw: unknown): Promise<Result<{ revision: number }>> {
  if (auth?.membership?.role !== "Planner") return fail("Only the planner can revise a request.");
  const p = reviseSchema.safeParse(raw);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Check your request.");
  const weddingId = auth.membership.weddingId;
  const { data: current } = await admin.from("planner_proposals").select("status, revision").eq("id", p.data.id).eq("wedding_id", weddingId).maybeSingle();
  if (!current) return fail("That request isn't part of your wedding.");
  if (current.status !== "changes_requested") return fail("Only requests the couple sent back for changes can be revised.");
  const affects = [...new Set([...p.data.affects, ...(p.data.change ? [p.data.change.taskKey] : [])])];
  const { data: known } = await admin.from("tasks").select("key").eq("wedding_id", weddingId).in("key", affects);
  if ((known?.length ?? 0) !== affects.length) return fail("Choose tasks from this wedding's plan.");
  // Status guard in the update itself, so a revise racing a couple's decision can't overwrite it.
  const { data } = await admin.from("planner_proposals").update({
    title: p.data.title, detail: p.data.detail, affects, ...changeColumns(p.data.change), status: "pending", revision: current.revision + 1,
    decided_by: null, decided_at: null, submitted_on: new Date().toISOString().slice(0, 10), updated_at: new Date().toISOString(),
  }).eq("id", p.data.id).eq("wedding_id", weddingId).eq("status", "changes_requested").select("revision");
  if (!data?.length) return fail("The couple changed this request while you were editing. Refresh and try again.");
  await admin.from("audit_events").insert({ wedding_id: weddingId, actor_id: auth.userId, action: "proposal_revised", entity_type: "proposal", entity_key: p.data.id.slice(0, 64), details: { revision: current.revision + 1, title: p.data.title } });
  return { ok: true, revision: current.revision + 1 };
}

// ---------- Changing a task's date: preview (read-only) and approve (transactional) ----------

/** AI-proposed options, already validated and engine-checked when generated (src/lib/ai.server.ts). */
export type AiOption = RecoveryOption & { result: OptionResult };
export const impactCacheKey = (version: number, taskKey: string, newDate: string) => `${version}:${taskKey}:${newDate}`;

/** Cached AI options for a change. Read-only: never calls the model (preview and approval stay instant). */
async function cachedAiOptions(db: Db, weddingId: string, cacheKey: string): Promise<AiOption[]> {
  const { data } = await db.from("ai_outputs").select("status, output").eq("wedding_id", weddingId).eq("kind", "impact").eq("cache_key", cacheKey).maybeSingle();
  return data?.status === "ok" ? ((data.output as { options?: AiOption[] }).options ?? []) : [];
}

export const changeSchema = z.object({
  taskKey: z.string().min(1).max(64),
  newDate: z.string().refine(isISODate, "Choose a valid date."),
  optionId: z.string().max(64).nullable().optional(),
  /** Couple's "Modify" numbers for the chosen option, keyed by EditableField.path. */
  modification: z.record(z.string().max(80), z.number()).optional(),
});
export type ChangeInput = z.infer<typeof changeSchema>;

export interface ChangePreview {
  scheduleVersion: number;
  task: { key: string; title: string; ownerName: string; vendorId: string | null; due: string; newDate: string };
  delayDays: number;
  /** Impact of the new date alone, then with the chosen option applied. */
  impact: ScheduledTask[];
  preview: ScheduledTask[];
  reasons: Record<string, string>;
  options: ChangeOption[];
  optionId: string | null;
  modified: boolean;
  /** Only for the seeded demo's exact printing +7 story: its scripted narrative may be shown. */
  demoStory: boolean;
}

async function computeChange(db: Db, weddingId: string, raw: unknown): Promise<Result<{ change: ChangePreview; adjustments: object; updates: ReturnType<typeof changeUpdates> }>> {
  const parsed = changeSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid change.");
  const input = parsed.data;
  const plan = await loadPlan(db, weddingId);
  const task = plan.tasks.find((t) => t.id === input.taskKey);
  if (!task) return fail("That task isn't part of your plan.");
  const delayDays = delayFor(task, input.newDate);
  try {
    let options: ChangeOption[] = recoveryOptionsFor(plan.tasks, plan.dependencies, task.id, delayDays);
    if (!options.length && delayDays > 0) {
      const ai = await cachedAiOptions(db, weddingId, impactCacheKey(plan.scheduleVersion, task.id, input.newDate));
      options = ai.map((o) => toChangeOption(o, plan.tasks, delayDays));
    }
    const option = options.find((o) => o.id === input.optionId) ?? null;
    if (input.optionId && !option) return fail("That recovery option doesn't apply to this change.");
    let adjustments = option?.adjustments ?? {};
    const modified = !!option && Object.keys(input.modification ?? {}).length > 0;
    if (modified && option) {
      const m = modifiedAdjustments(option, input.modification);
      if (!m.ok) return fail(m.error);
      adjustments = m.adjustments;
    }
    const impact = computeSchedule(plan.tasks, plan.dependencies, { taskId: task.id, delayDays });
    const updates = changeUpdates(plan.tasks, plan.dependencies, task.id, delayDays, adjustments);
    return {
      ok: true,
      adjustments,
      updates,
      change: {
        scheduleVersion: plan.scheduleVersion,
        task: { key: task.id, title: task.title, ownerName: task.ownerName ?? "", vendorId: task.vendorId ?? null, due: task.due, newDate: input.newDate },
        delayDays, impact, preview: updates.schedule, reasons: affectedReasons(impact, plan.dependencies, task.id),
        options, optionId: option?.id ?? null, modified,
        demoStory: plan.isDemoWedding && task.id === printingDelay.taskId && delayDays === printingDelay.delayDays,
      },
    };
  } catch (e) {
    if (e instanceof GraphError) return fail(e.message);
    throw e;
  }
}

/** What a new date would do. Read-only: nothing is written, nothing changes for anyone. */
export async function previewTaskChange(db: Db, weddingId: string, raw: unknown): Promise<Result<{ change: ChangePreview }>> {
  const r = await computeChange(db, weddingId, raw);
  return r.ok ? { ok: true, change: r.change } : r;
}

export const approveSchema = changeSchema.extend({ expectedVersion: z.number().int().min(1), proposalId: z.string().uuid().optional() });

const APPROVE_ERRORS: Record<string, string> = {
  STALE_VERSION: "The schedule changed since you previewed this (someone else approved a change). Review the new impact and approve again.",
  FORBIDDEN: "Only the couple can approve schedule changes.",
  UNKNOWN_TASK: "The plan changed while you were approving. Review the impact again.",
  PROPOSAL_MISMATCH: "This doesn't match the planner's request any more (it was changed or already decided). Open it again from Approvals.",
};

/** Couple-only. Recomputes on the server, refuses stale previews, applies atomically and audits. */
export async function approveTaskChange(admin: Db, db: Db, auth: AuthContext | null, raw: unknown): Promise<Result<{ scheduleVersion: number }>> {
  if (!auth?.membership || !isCouple(auth)) return fail("Only the couple can approve schedule changes.");
  const parsed = approveSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid approval.");
  // Stale preview first, so a losing concurrent approval gets the accurate message (the RPC re-checks under a lock).
  const versionNow = async () => (await db.from("weddings").select("schedule_version").eq("id", auth.membership!.weddingId).single()).data?.schedule_version;
  if ((await versionNow()) !== parsed.data.expectedVersion) return fail(APPROVE_ERRORS["STALE_VERSION"] as string);
  const r = await computeChange(db, auth.membership.weddingId, parsed.data);
  // A concurrent approval can land mid-calculation; if the schedule moved, say so rather than a confusing error.
  if (!r.ok) return (await versionNow()) !== parsed.data.expectedVersion ? fail(APPROVE_ERRORS["STALE_VERSION"] as string) : r;
  const { change, updates } = r;
  if (change.scheduleVersion !== parsed.data.expectedVersion) return fail(APPROVE_ERRORS["STALE_VERSION"] as string);
  // The fixed printing options require a choice; with AI-proposed options the couple may still approve the date as-is.
  if (change.options.some((o) => !o.id.startsWith("ai-")) && !change.optionId) return fail("Choose one of the recovery options first.");
  if (updates.updates.length === 0 && updates.removedEdges.length === 0) return fail("This doesn't change anything in your schedule.");

  const option = change.options.find((o) => o.id === change.optionId);
  const before = new Map(change.impact.map((t) => [t.id, t]));
  const { data, error } = await admin.rpc("apply_schedule_change", {
    p: {
      weddingId: auth.membership.weddingId, actorId: auth.userId, expectedVersion: parsed.data.expectedVersion,
      taskKey: change.task.key, updates: updates.updates, removedEdges: updates.removedEdges, proposalId: parsed.data.proposalId ?? null,
      audit: {
        taskTitle: change.task.title, from: change.task.due, to: change.task.newDate, delayDays: change.delayDays,
        optionId: option?.id ?? null, optionTitle: option?.title ?? null, adjustments: r.adjustments, modified: change.modified,
        tasks: updates.updates.map((u) => ({ key: u.key, dueBefore: before.get(u.key)?.due, dueAfter: u.due, deadlineAfter: u.deadline })),
      },
    } as unknown as Json,
  });
  if (error) return fail(APPROVE_ERRORS[error.message] ?? "Couldn't approve the change. Please try again.");
  return { ok: true, scheduleVersion: (data as { scheduleVersion: number }).scheduleVersion };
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

// ---------- Task completion (couple: any task; planner/family: own tasks), enforced in the database ----------

export const taskDoneSchema = z.object({ taskKey: z.string().min(1).max(64), done: z.boolean() });

export async function setTaskDone(admin: Db, auth: AuthContext | null, raw: unknown): Promise<Result<{ scheduleVersion: number }>> {
  if (!auth?.membership) return fail("Please sign in again.");
  const p = taskDoneSchema.safeParse(raw);
  if (!p.success) return fail("Invalid task update.");
  const { data, error } = await admin.rpc("set_task_done", { p_wedding: auth.membership.weddingId, p_task_key: p.data.taskKey, p_done: p.data.done, p_actor: auth.userId });
  if (error) return fail(error.message === "FORBIDDEN" ? "You can only mark your own tasks as done." : error.message === "UNKNOWN_TASK" ? "That task isn't part of your plan." : "Couldn't update the task. Please try again.");
  return { ok: true, scheduleVersion: (data as { scheduleVersion: number }).scheduleVersion };
}
