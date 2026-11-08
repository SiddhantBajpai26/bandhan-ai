// Seeds the Priya & Rahul demo wedding — events, all 17 tasks + 10 dependencies (activated), and its people —
// with Priya (Couple) and Meera (Planner) as real auth accounts. Rahul, Sunita and Arjun are listed people without logins.
// Usage: npm run seed:demo -- <priya-email> <meera-email>
// Re-running rebuilds the demo wedding from scratch. Values come from src/data/wedding.ts, never retyped here.
import { createClient } from "@supabase/supabase-js";
import { buildPlanFromTemplate, OWNER_SLOTS, TEMPLATE_VERSION, type OwnerSlot } from "../src/data/plan-template.ts";
import { budget, events, guests, people, plannerProposals, vendors, wedding } from "../src/data/wedding.ts";

const [priyaEmail, meeraEmail] = process.argv.slice(2).map((e) => e.trim().toLowerCase());
const emailOk = (e?: string) => !!e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
if (!emailOk(priyaEmail) || !emailOk(meeraEmail) || priyaEmail === meeraEmail) {
  console.error("Usage: npm run seed:demo -- <priya-email> <meera-email>  (two different real addresses)");
  process.exit(1);
}

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (source/.env.local).");
const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function ensureUser(email: string, fullName: string) {
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: fullName } });
  if (!created.error) return created.data.user.id;
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email);
    if (found) return found.id;
    if (data.users.length < 200) break;
  }
  throw created.error;
}

const logins: Record<string, { email: string; userId: string }> = {};
for (const [personId, email] of [["priya", priyaEmail], ["meera", meeraEmail]] as const) {
  logins[personId] = { email, userId: await ensureUser(email, people.find((p) => p.id === personId)!.name) };
}

// Start clean: the demo wedding (and everything under it) is rebuilt on every run.
const del = await admin.from("weddings").delete().eq("seed_key", wedding.id);
if (del.error) throw del.error;

const owners = Object.fromEntries(
  OWNER_SLOTS.map((slot) => [slot, { key: slot, name: people.find((p) => p.id === slot)!.name }]),
) as Record<OwnerSlot, { key: string; name: string }>;
const plan = buildPlanFromTemplate({ weddingDate: wedding.weddingDate, eventKeys: events.map((e) => e.id), guestCount: wedding.guestCount, owners, fixture: true });

const { data: created, error } = await admin.rpc("create_wedding_with_plan", {
  p: {
    seedKey: wedding.id, coupleNames: wedding.coupleNames, partnerA: wedding.partnerA, partnerB: wedding.partnerB,
    city: wedding.city, weddingDate: wedding.weddingDate, guestCount: wedding.guestCount, budgetInr: wedding.budget,
    planningMode: wedding.planningMode, hasPlanner: wedding.hasPlanner, createdBy: logins.priya!.userId,
    templateVersion: TEMPLATE_VERSION,
    memberships: people.map((p) => ({
      userId: logins[p.id]?.userId, invitedEmail: logins[p.id]?.email,
      role: p.role === "Vendor" ? "Family" : p.role, displayName: p.name, relation: p.relation, personKey: p.id,
    })),
    events: plan.events,
    items: plan.items.map((i) => ({ ...i, decision: "accepted" })),
  },
});
if (error) throw error;
const { weddingId, generationId } = created as { weddingId: string; generationId: string };
const activated = await admin.rpc("activate_plan", { p_generation: generationId, p_actor: null as unknown as string });
if (activated.error) throw activated.error;

// Meera's three example requests, as shared records (pending, for the couple to decide).
const seeded = await admin.from("planner_proposals").insert(plannerProposals.map((p) => ({
  wedding_id: weddingId, title: p.title, detail: p.detail, affects: p.affects, proposed_by: logins.meera!.userId,
  proposer_key: "meera", proposer_name: people.find((x) => x.id === "meera")!.name, submitted_on: p.submitted,
})));
if (seeded.error) throw seeded.error;

// Real vendor / guest / budget records for the demo (new weddings start empty).
const recs = await Promise.all([
  admin.from("vendors").insert(vendors.map((v) => {
    const [contactName, phone] = v.contact.split("·").map((x) => x.trim());
    return { wedding_id: weddingId, key: v.id, name: v.name, category: v.category, contact_name: contactName ?? "", phone: phone ?? "", status: v.status,
      event_keys: v.eventIds, deliverables: v.deliverables, notes: v.notes, payment_amount_inr: v.paymentDue?.amount ?? null, payment_due: v.paymentDue?.date ?? null };
  })),
  admin.from("guests").insert(guests.map((g) => ({ wedding_id: weddingId, name: g.name, phone: g.phone, city: g.city, rsvp: g.rsvp, event_keys: g.events, groups: g.groups, party_size: g.partySize, notes: g.notes ?? "" }))),
  admin.from("budget_lines").insert(budget.map((b, i) => ({ wedding_id: weddingId, category: b.category, estimated_inr: b.estimated, committed_inr: b.committed, paid_inr: b.paid, sort: i }))),
]);
for (const r of recs) if (r.error) throw r.error;

for (const p of people) console.log(`✓ ${p.name} (${p.role})${logins[p.id] ? ` → ${logins[p.id]!.email}` : " — listed, no login"}`);
console.log(`✓ Wedding "${wedding.coupleNames}" (id ${weddingId}): ${JSON.stringify(activated.data)}`);
