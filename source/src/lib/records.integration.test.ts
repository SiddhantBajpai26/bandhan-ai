// @vitest-environment node
// Phase 6 against live Supabase: vendors, guests, budget and events persist, read back in a second session,
// are scoped per wedding and per role, and vendor follow-ups use the real vendor record.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixtureWedding, liveEnabled, liveHarness, type Session } from "@/test/live";
import type { ModelCall } from "./ai.server";
import { loadAuthContext } from "./auth.server";
import { ensureChangeMessages } from "./messages.server";
import { approveTaskChange, loadPlan } from "./plan.server";
import { deleteBudgetLine, deleteGuest, deleteVendor, saveBudgetLine, saveEventDetails, saveGuest, saveVendor } from "./records.server";

const noAi: ModelCall = async () => ({ ok: false, error: "unavailable" });
const vendorInput = { name: "Bloom Florals", category: "Décor & Florals", contactName: "Asha Rao", phone: "+91 90000 11111", email: "asha@bloom.example", status: "In discussion" as const, eventIds: ["haldi"], deliverables: ["Marigold arch"], paymentAmount: 50000, paymentDue: "2027-01-20", notes: "Quote pending" };

describe.skipIf(!liveEnabled)("Phase 6: supporting records (live)", () => {
  const h = liveHarness("p6");
  const weddingIds: string[] = [];
  let couple: Session, couple2: Session, planner: Session, family: Session, other: Session;
  let w = "";
  const auth = async (s: Session) => (await loadAuthContext(s.client))!;

  beforeAll(async () => {
    const ids = { couple: await h.createUser("couple"), planner: await h.createUser("planner"), family: await h.createUser("family"), other: await h.createUser("other") };
    w = await fixtureWedding(h, [
      { userId: ids.couple, role: "Couple", personKey: "priya" },
      { userId: ids.planner, role: "Planner", personKey: "meera" },
      { userId: ids.family, role: "Family", personKey: "sunita" },
    ]);
    weddingIds.push(w, await fixtureWedding(h, [{ userId: ids.other, role: "Couple", personKey: "priya" }]));
    [couple, planner, family, other] = await Promise.all([h.signIn("couple"), h.signIn("planner"), h.signIn("family"), h.signIn("other")]);
    couple2 = await h.signIn("couple");
  }, 120_000);
  afterAll(() => h.cleanup(weddingIds));

  it("vendors: planner creates, couple edits; a second session reads it back; another wedding can't touch it", async () => {
    const made = await saveVendor(h.admin, await auth(planner), vendorInput);
    if (!made.ok) throw new Error(made.error);
    expect(await saveVendor(h.admin, await auth(couple), { ...vendorInput, key: made.id, status: "Booked" })).toMatchObject({ ok: true });
    const seen = (await loadPlan(couple2.client, w)).vendors.find((v) => v.id === made.id);
    expect(seen).toMatchObject({ name: "Bloom Florals", status: "Booked", contactName: "Asha Rao", email: "asha@bloom.example", paymentDue: { amount: 50000, date: "2027-01-20" } });
    expect(await saveVendor(h.admin, await auth(other), { ...vendorInput, key: made.id, name: "Hijacked" })).toMatchObject({ ok: false });
    expect(await saveVendor(h.admin, await auth(planner), { ...vendorInput, paymentDue: null })).toMatchObject({ ok: false }); // amount without date
    expect(await deleteVendor(h.admin, await auth(couple), { key: made.id })).toMatchObject({ ok: true });
    expect((await loadPlan(planner.client, w)).vendors.some((v) => v.id === made.id)).toBe(false);
  });

  it("guests: create / edit RSVP / delete persist; totals come from the rows", async () => {
    const g = await saveGuest(h.admin, await auth(couple), { name: "Kiran Joshi", phone: "", city: "Pune", rsvp: "Pending", events: ["wedding"], groups: ["Friends"], partySize: 3, notes: "" });
    if (!g.ok) throw new Error(g.error);
    expect(await saveGuest(h.admin, await auth(planner), { id: g.id, name: "Kiran Joshi", phone: "", city: "Pune", rsvp: "Confirmed", events: ["wedding"], groups: ["Friends"], partySize: 3, notes: "Vegetarian" })).toMatchObject({ ok: true });
    expect((await loadPlan(couple2.client, w)).guests.find((x) => x.id === g.id)).toMatchObject({ rsvp: "Confirmed", partySize: 3, notes: "Vegetarian" });
    expect(await saveGuest(h.admin, await auth(couple), { name: "", phone: "", city: "", rsvp: "Pending", events: [], groups: [], partySize: 0, notes: "" })).toMatchObject({ ok: false });
    expect(await deleteGuest(h.admin, await auth(couple), { id: g.id })).toMatchObject({ ok: true });
  });

  it("budget: couple edits; planner can view but not edit; family sees nothing", async () => {
    const b = await saveBudgetLine(h.admin, await auth(couple), { category: "Mehendi favours", estimated: 40000, committed: 30000, paid: 10000 });
    if (!b.ok) throw new Error(b.error);
    expect(await saveBudgetLine(h.admin, await auth(planner), { id: b.id, category: "Mehendi favours", estimated: 1, committed: 1, paid: 1 })).toMatchObject({ ok: false });
    expect(await deleteBudgetLine(h.admin, await auth(planner), { id: b.id })).toMatchObject({ ok: false });
    expect(await saveBudgetLine(h.admin, await auth(couple), { category: "Overpaid", estimated: 10, committed: 10, paid: 20 })).toMatchObject({ ok: false });
    expect((await loadPlan(planner.client, w)).budget.find((x) => x.id === b.id)).toMatchObject({ estimated: 40000, committed: 30000, paid: 10000 });
    const fam = await loadPlan(family.client, w);
    expect([fam.budget, fam.guests, fam.vendors]).toEqual([[], [], []]);
    for (const fn of [() => saveBudgetLine(h.admin, null as never, {}), async () => saveGuest(h.admin, await auth(family), { name: "x", phone: "", city: "", rsvp: "Pending", events: [], groups: [], partySize: 1, notes: "" }), async () => saveVendor(h.admin, await auth(family), vendorInput)]) {
      expect(await fn()).toMatchObject({ ok: false });
    }
  });

  it("events: edits persist and every reader sees them; family can't edit", async () => {
    expect(await saveEventDetails(h.admin, await auth(planner), { key: "haldi", date: "2027-02-10", timeOfDay: "Afternoon", venueArea: "Courtyard", guestCount: 95, notes: "Shade needed" })).toMatchObject({ ok: true });
    expect((await loadPlan(couple2.client, w)).events.find((e) => e.id === "haldi")).toMatchObject({ date: "2027-02-10", timeOfDay: "Afternoon", venueArea: "Courtyard", guestCount: 95, notes: "Shade needed" });
    expect(await saveEventDetails(h.admin, await auth(family), { key: "haldi", date: "2027-02-11", timeOfDay: "Morning", venueArea: "Lawns", guestCount: 80, notes: "" })).toMatchObject({ ok: false });
    expect(await saveEventDetails(h.admin, await auth(couple), { key: "haldi", date: "2027-02-30", timeOfDay: "Morning", venueArea: "Lawns", guestCount: 80, notes: "" })).toMatchObject({ ok: false });
  });

  it("vendor follow-ups use the real vendor record (name, contact, email)", async () => {
    expect(await saveVendor(h.admin, await auth(couple), { ...vendorInput, key: "press", name: "Kalamkari Press", category: "Invitations & Printing", contactName: "Imran Khan", email: "imran@kalamkari.example", eventIds: ["wedding"], deliverables: [], paymentAmount: null, paymentDue: null })).toMatchObject({ ok: true });
    const v = (await h.admin.from("weddings").select("schedule_version").eq("id", w).single()).data!.schedule_version;
    const r = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "printing", newDate: "2026-12-17", optionId: "digital-priority", expectedVersion: v });
    if (!r.ok) throw new Error(r.error);
    const msgs = (await ensureChangeMessages(h.admin, couple.client, await auth(couple), r.scheduleVersion, { call: noAi }))!;
    expect(msgs.drafts.find((d) => d.recipient_kind === "vendor")).toMatchObject({ recipient_name: "Imran Khan, Kalamkari Press", recipient_email: "imran@kalamkari.example" });
  });
});
