// Follow-up messages after an approved change (PRD FR-14). Gemini drafts; the couple edits and approves.
// Nothing is ever delivered by the app yet (no provider), and the UI says so: approved = "not sent".
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { changeRecipients, templateMessage, validateMessages, type ChangeRecord, type Recipient } from "@/data/messages";
import type { AuthContext } from "./access";
import { callGemini, MODEL, type AiError, type ModelCall } from "./ai.server";
import { loadPlan } from "./plan.server";

type Db = SupabaseClient<Database>;
const RETRY_GAP_MS = 15_000;
const isCouple = (a: AuthContext | null) => a?.membership?.role === "Couple" || a?.membership?.role === "Partner";
const fail = (error: string) => ({ ok: false as const, error });

export type MessageDraft = Database["public"]["Tables"]["message_drafts"]["Row"];

async function changeRecord(admin: Db, weddingId: string, version: number): Promise<ChangeRecord | null> {
  const { data } = await admin.from("audit_events").select("entity_key, details, schedule_version").eq("wedding_id", weddingId).eq("action", "schedule_change_approved").eq("schedule_version", version).maybeSingle();
  if (!data) return null;
  const d = data.details as Omit<ChangeRecord, "version" | "taskKey">;
  return { version, taskKey: data.entity_key, taskTitle: d.taskTitle, from: d.from, to: d.to, delayDays: d.delayDays, optionTitle: d.optionTitle ?? null, tasks: d.tasks ?? [] };
}

/** One Gemini call drafts a message per recipient; returns only validated drafts. */
async function draftWithAi(admin: Db, weddingId: string, change: ChangeRecord, recipients: Recipient[], coupleNames: string, guestCount: number, call?: ModelCall): Promise<{ drafts: Record<string, { subject: string; body: string }>; error: AiError | null }> {
  const r = await (call ?? callGemini)({
    task: [
      `Draft a short follow-up email from the couple (${coupleNames}) to each recipient about an approved schedule change.`,
      "Each message: greet them by first name, say what changed, list only THEIR tasks with the new dates from DATA, ask them to confirm or flag problems. Warm, clear, under 150 words. Sign off as the couple.",
      "Use only dates and numbers from DATA, written like \"20 Jan\" (not 2027-01-20). No costs, no promises beyond DATA, no other recipients' details. Use each recipient's key. Use line breaks between greeting, body and sign-off.",
    ].join(" "),
    data: {
      couple: coupleNames,
      change: { task: change.taskTitle, from: change.from, to: change.to, delayDays: change.delayDays, chosenRecovery: change.optionTitle },
      recipients: recipients.map((x) => ({ key: x.key, name: x.name, role: x.role, kind: x.kind, theirTasks: x.tasks.map((t) => ({ title: t.title, dueBefore: t.dueBefore, newDue: t.dueAfter, latestSafeFinish: t.deadlineAfter })) })),
    },
    schema: { type: "object", properties: { messages: { type: "array", items: { type: "object", properties: { recipientKey: { type: "string" }, subject: { type: "string" }, body: { type: "string" } }, required: ["recipientKey", "subject", "body"] } } }, required: ["messages"] },
  });
  if (r.ok || r.error !== "not_configured") await admin.from("ai_usage").insert({ wedding_id: weddingId, feature: "message_drafts", outcome: r.ok ? "ok" : r.error, model: MODEL });
  if (!r.ok) return { drafts: {}, error: r.error };
  const drafts = validateMessages(r.json, recipients, change, [guestCount]);
  return { drafts, error: Object.keys(drafts).length ? null : "invalid_output" };
}

export interface ChangeMessages { change: ChangeRecord | null; drafts: MessageDraft[]; aiError: AiError | null }

/**
 * The follow-ups for one approved change. Created on first open (AI, falling back to the standard message),
 * then read back. `retryAi` re-drafts only standard messages the couple hasn't edited.
 */
export async function ensureChangeMessages(admin: Db, db: Db, auth: AuthContext | null, version: number, opts: { retryAi?: boolean; call?: ModelCall } = {}): Promise<ChangeMessages | null> {
  if (!isCouple(auth) || !auth?.membership) return null;
  const weddingId = auth.membership.weddingId;
  const change = await changeRecord(admin, weddingId, version);
  if (!change) return { change: null, drafts: [], aiError: null };
  const existing = (await admin.from("message_drafts").select("*").eq("wedding_id", weddingId).eq("change_version", version).order("created_at")).data ?? [];
  const retryable = existing.filter((d) => d.source === "template" && !d.edited && d.status === "draft");
  if (existing.length && !(opts.retryAi && retryable.length)) return { change, drafts: existing, aiError: retryable.length ? "unavailable" : null };
  if (opts.retryAi && retryable.some((d) => Date.now() - new Date(d.updated_at).getTime() < RETRY_GAP_MS)) return { change, drafts: existing, aiError: "unavailable" };

  const plan = await loadPlan(db, weddingId);
  const all = changeRecipients(change, plan.tasks, plan.people, plan.vendors);
  const recipients = existing.length ? all.filter((r) => retryable.some((d) => d.recipient_key === r.key)) : all;
  if (!recipients.length) return { change, drafts: existing, aiError: null };
  const { drafts, error } = await draftWithAi(admin, weddingId, change, recipients, plan.wedding.coupleNames, plan.wedding.guestCount, opts.call);

  const now = new Date().toISOString();
  const rows = recipients.map((r) => {
    const ai = drafts[r.key];
    const text = ai ?? templateMessage(r, change, plan.wedding.coupleNames);
    return {
      wedding_id: weddingId, change_version: version, recipient_key: r.key, recipient_kind: r.kind, recipient_name: r.name.slice(0, 100),
      recipient_role: r.role.slice(0, 100), recipient_email: r.email, subject: text.subject.slice(0, 160), body: text.body.slice(0, 3000),
      source: ai ? "ai" : "template", updated_at: now,
    };
  });
  // Upsert on (wedding, change, recipient): first creation, or replacing an unedited standard draft.
  await admin.from("message_drafts").upsert(rows, { onConflict: "wedding_id,change_version,recipient_key" });
  const fresh = (await admin.from("message_drafts").select("*").eq("wedding_id", weddingId).eq("change_version", version).order("created_at")).data ?? [];
  return { change, drafts: fresh, aiError: fresh.some((d) => d.source === "template" && !d.edited && d.status === "draft") ? (error ?? "unavailable") : null };
}

export const editSchema = z.object({ id: z.string().uuid(), subject: z.string().trim().min(1).max(160), body: z.string().trim().min(1).max(3000) });

export async function editMessage(admin: Db, auth: AuthContext | null, raw: unknown) {
  if (!isCouple(auth) || !auth?.membership) return fail("Only the couple can edit messages.");
  const p = editSchema.safeParse(raw);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Check the message.");
  const { data } = await admin.from("message_drafts").update({ subject: p.data.subject, body: p.data.body, edited: true, updated_at: new Date().toISOString() })
    .eq("id", p.data.id).eq("wedding_id", auth.membership.weddingId).eq("status", "draft").select("id");
  return data?.length ? { ok: true as const } : fail("That message can't be edited (already approved or dismissed).");
}

export const decideSchema = z.object({ id: z.string().uuid(), decision: z.enum(["approved", "dismissed", "draft"]) });

/** Couple approves (or dismisses / reopens) a draft. Approval records consent; it does NOT send anything. */
export async function decideMessage(admin: Db, auth: AuthContext | null, raw: unknown) {
  if (!isCouple(auth) || !auth?.membership) return fail("Only the couple can approve messages.");
  const p = decideSchema.safeParse(raw);
  if (!p.success) return fail("Invalid decision.");
  const approved = p.data.decision === "approved";
  const { data } = await admin.from("message_drafts").update({
    status: p.data.decision, approved_by: approved ? auth.userId : null, approved_at: approved ? new Date().toISOString() : null, updated_at: new Date().toISOString(),
  }).eq("id", p.data.id).eq("wedding_id", auth.membership.weddingId).select("recipient_key, change_version");
  const row = data?.[0];
  if (!row) return fail("That message isn't part of your wedding.");
  await admin.from("audit_events").insert({
    wedding_id: auth.membership.weddingId, actor_id: auth.userId, action: `message_${p.data.decision}`, entity_type: "message", entity_key: row.recipient_key.slice(0, 64),
    details: { changeVersion: row.change_version, delivered: false },
  });
  return { ok: true as const };
}
