// Phase 6: vendors, guests, budget and event details. Validated, wedding-scoped, role-checked on the server.
// Couple/Partner + Planner edit vendors, guests and events; only Couple/Partner edit the budget; Family none.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { isISODate } from "@/data/engine";
import { timeSlots, venueAreas } from "@/data/events";
import type { AuthContext } from "./access";

type Db = SupabaseClient<Database>;
type R = { ok: true; id?: string } | { ok: false; error: string };
const fail = (error: string): R => ({ ok: false, error });
const role = (a: AuthContext | null) => a?.membership?.role;
const canEditRecords = (a: AuthContext | null) => ["Couple", "Partner", "Planner"].includes(role(a) ?? "");
const canEditBudget = (a: AuthContext | null) => ["Couple", "Partner"].includes(role(a) ?? "");
const first = (e: z.ZodError) => e.issues[0]?.message ?? "Check the details.";
const now = () => new Date().toISOString();
const text = (max: number) => z.string().trim().max(max);

const vendorSchema = z.object({
  key: z.string().max(64).optional(), // omit to create
  name: text(120).min(1, "Vendor name is required."),
  category: text(80), contactName: text(100), phone: text(30),
  email: z.union([z.literal(""), z.string().trim().email("Check the vendor email.").max(254)]),
  status: z.enum(["In discussion", "Contract sent", "Booked", "Delivered", "Cancelled"]),
  eventIds: z.array(z.string().max(64)).max(10),
  deliverables: z.array(text(200).min(1)).max(20),
  paymentAmount: z.number().int("Whole rupees only.").min(0).max(1_000_000_000).nullable(),
  paymentDue: z.string().refine(isISODate, "Choose a valid payment date.").nullable(),
  notes: text(2000),
}).refine((v) => (v.paymentAmount === null) === (v.paymentDue === null), { message: "Enter both the payment amount and its due date, or neither." });

export async function saveVendor(admin: Db, auth: AuthContext | null, raw: unknown): Promise<R> {
  if (!canEditRecords(auth) || !auth?.membership) return fail("Only the couple or planner can edit vendors.");
  const p = vendorSchema.safeParse(raw);
  if (!p.success) return fail(first(p.error));
  const v = p.data;
  const w = auth.membership.weddingId;
  const row = {
    name: v.name, category: v.category, contact_name: v.contactName, phone: v.phone, email: v.email, status: v.status,
    event_keys: v.eventIds, deliverables: v.deliverables, payment_amount_inr: v.paymentAmount, payment_due: v.paymentDue, notes: v.notes, updated_at: now(),
  };
  if (v.key) {
    const { data } = await admin.from("vendors").update(row).eq("wedding_id", w).eq("key", v.key).select("key");
    return data?.length ? { ok: true, id: v.key } : fail("That vendor isn't part of your wedding.");
  }
  const key = `${v.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "vendor"}-${Math.random().toString(36).slice(2, 6)}`;
  const { error } = await admin.from("vendors").insert({ ...row, wedding_id: w, key });
  return error ? fail("Couldn't save the vendor. Please try again.") : { ok: true, id: key };
}

export async function deleteVendor(admin: Db, auth: AuthContext | null, raw: unknown): Promise<R> {
  if (!canEditRecords(auth) || !auth?.membership) return fail("Only the couple or planner can remove vendors.");
  const p = z.object({ key: z.string().max(64) }).safeParse(raw);
  if (!p.success) return fail("Invalid vendor.");
  const w = auth.membership.weddingId;
  // Tasks keep working: their vendor link is simply cleared.
  await admin.from("tasks").update({ vendor_key: null }).eq("wedding_id", w).eq("vendor_key", p.data.key);
  const { data } = await admin.from("vendors").delete().eq("wedding_id", w).eq("key", p.data.key).select("key");
  return data?.length ? { ok: true } : fail("That vendor isn't part of your wedding.");
}

const guestSchema = z.object({
  id: z.string().uuid().optional(),
  name: text(120).min(1, "Guest name is required."), phone: text(30), city: text(80),
  rsvp: z.enum(["Pending", "Confirmed", "Declined"]),
  events: z.array(z.string().max(64)).max(10), groups: z.array(text(40).min(1)).max(10),
  partySize: z.number().int().min(1, "Party size is at least 1.").max(50), notes: text(1000),
});

export async function saveGuest(admin: Db, auth: AuthContext | null, raw: unknown): Promise<R> {
  if (!canEditRecords(auth) || !auth?.membership) return fail("Only the couple or planner can edit guests.");
  const p = guestSchema.safeParse(raw);
  if (!p.success) return fail(first(p.error));
  const g = p.data;
  const w = auth.membership.weddingId;
  const row = { name: g.name, phone: g.phone, city: g.city, rsvp: g.rsvp, event_keys: g.events, groups: g.groups, party_size: g.partySize, notes: g.notes, updated_at: now() };
  if (g.id) {
    const { data } = await admin.from("guests").update(row).eq("wedding_id", w).eq("id", g.id).select("id");
    return data?.length ? { ok: true, id: g.id } : fail("That guest isn't part of your wedding.");
  }
  const { data, error } = await admin.from("guests").insert({ ...row, wedding_id: w }).select("id").single();
  return error || !data ? fail("Couldn't save the guest. Please try again.") : { ok: true, id: data.id };
}

export async function deleteGuest(admin: Db, auth: AuthContext | null, raw: unknown): Promise<R> {
  if (!canEditRecords(auth) || !auth?.membership) return fail("Only the couple or planner can remove guests.");
  const p = z.object({ id: z.string().uuid() }).safeParse(raw);
  if (!p.success) return fail("Invalid guest.");
  const { data } = await admin.from("guests").delete().eq("wedding_id", auth.membership.weddingId).eq("id", p.data.id).select("id");
  return data?.length ? { ok: true } : fail("That guest isn't part of your wedding.");
}

const money = z.number().int("Whole rupees only.").min(0, "Amounts can't be negative.").max(10_000_000_000);
const budgetSchema = z.object({ id: z.string().uuid().optional(), category: text(80).min(1, "Category is required."), estimated: money, committed: money, paid: money })
  .refine((b) => b.paid <= b.committed || b.committed === 0, { message: "Paid can't be more than committed." });

export async function saveBudgetLine(admin: Db, auth: AuthContext | null, raw: unknown): Promise<R> {
  if (!canEditBudget(auth) || !auth?.membership) return fail("Only the couple can edit the budget.");
  const p = budgetSchema.safeParse(raw);
  if (!p.success) return fail(first(p.error));
  const b = p.data;
  const w = auth.membership.weddingId;
  const row = { category: b.category, estimated_inr: b.estimated, committed_inr: b.committed, paid_inr: b.paid, updated_at: now() };
  if (b.id) {
    const { data, error } = await admin.from("budget_lines").update(row).eq("wedding_id", w).eq("id", b.id).select("id");
    if (error) return fail(error.code === "23505" ? "That category already exists." : "Couldn't save the budget line.");
    return data?.length ? { ok: true, id: b.id } : fail("That budget line isn't part of your wedding.");
  }
  const { data, error } = await admin.from("budget_lines").insert({ ...row, wedding_id: w, sort: 999 }).select("id").single();
  if (error || !data) return fail(error?.code === "23505" ? "That category already exists." : "Couldn't save the budget line.");
  return { ok: true, id: data.id };
}

export async function deleteBudgetLine(admin: Db, auth: AuthContext | null, raw: unknown): Promise<R> {
  if (!canEditBudget(auth) || !auth?.membership) return fail("Only the couple can edit the budget.");
  const p = z.object({ id: z.string().uuid() }).safeParse(raw);
  if (!p.success) return fail("Invalid budget line.");
  const { data } = await admin.from("budget_lines").delete().eq("wedding_id", auth.membership.weddingId).eq("id", p.data.id).select("id");
  return data?.length ? { ok: true } : fail("That budget line isn't part of your wedding.");
}

const eventSchema = z.object({
  key: z.string().max(64),
  date: z.string().refine(isISODate, "Choose a valid event date."),
  timeOfDay: z.enum(timeSlots), venueArea: z.enum(venueAreas),
  guestCount: z.number().int("Enter a whole, non-negative guest count.").min(0, "Enter a whole, non-negative guest count.").max(100_000),
  notes: text(2000),
});

/** Event details (date, time, area, guests, notes). Name and venue aren't editable here, as before. */
export async function saveEventDetails(admin: Db, auth: AuthContext | null, raw: unknown): Promise<R> {
  if (!canEditRecords(auth) || !auth?.membership) return fail("Only the couple or planner can edit events.");
  const p = eventSchema.safeParse(raw);
  if (!p.success) return fail(first(p.error));
  const e = p.data;
  const { data } = await admin.from("events").update({ event_date: e.date, time_of_day: e.timeOfDay, venue_area: e.venueArea, guest_count: e.guestCount, notes: e.notes, updated_at: now() })
    .eq("wedding_id", auth.membership.weddingId).eq("key", e.key).select("key");
  return data?.length ? { ok: true } : fail("Event not found.");
}
