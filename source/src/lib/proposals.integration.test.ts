// @vitest-environment node
// Planner requests and couple decisions are shared through the database: what Meera sends, Priya sees;
// what Priya decides, Meera sees. Separate real sessions, like two people on two devices.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixtureWedding, liveEnabled, liveHarness, type Session } from "@/test/live";
import { loadAuthContext } from "./auth.server";
import { decidePlannerProposal, loadPlan, revisePlannerProposal, submitPlannerProposal } from "./plan.server";

describe.skipIf(!liveEnabled)("planner requests ↔ couple decisions (live Supabase)", () => {
  const h = liveHarness("prop");
  const weddingIds: string[] = [];
  let couple: Session, planner: Session, family: Session;
  let w = "";
  let id = "";
  const auth = async (s: Session) => (await loadAuthContext(s.client))!;

  beforeAll(async () => {
    const ids = { couple: await h.createUser("couple"), planner: await h.createUser("planner"), family: await h.createUser("family") };
    w = await fixtureWedding(h, [
      { userId: ids.couple, role: "Couple", personKey: "priya" },
      { userId: ids.planner, role: "Planner", personKey: "meera" },
      { userId: ids.family, role: "Family", personKey: "sunita" },
    ]);
    weddingIds.push(w);
    [couple, planner, family] = await Promise.all([h.signIn("couple"), h.signIn("planner"), h.signIn("family")]);
  }, 90_000);
  afterAll(() => h.cleanup(weddingIds));

  it("the planner's request appears in the couple's session", async () => {
    const r = await submitPlannerProposal(h.admin, await auth(planner), { title: "Second caterer tasting", detail: "Lets both families finalise the menu before the headcount is locked.", affects: ["catering-count"] });
    if (!r.ok) throw new Error(r.error);
    id = r.id;
    const seen = (await loadPlan(couple.client, w)).proposals.find((p) => p.id === id);
    expect(seen).toMatchObject({ title: "Second caterer tasting", status: "pending", proposedBy: "meera", affects: ["catering-count"] });
  });

  it("the couple's decision appears in the planner's session, and undo works both ways", async () => {
    expect(await decidePlannerProposal(h.admin, await auth(couple), { id, decision: "approved" })).toMatchObject({ ok: true });
    expect((await loadPlan(planner.client, w)).proposals.find((p) => p.id === id)?.status).toBe("approved");
    expect(await decidePlannerProposal(h.admin, await auth(couple), { id, decision: "pending" })).toMatchObject({ ok: true });
    expect((await loadPlan(planner.client, w)).proposals.find((p) => p.id === id)).toMatchObject({ status: "pending", decidedAt: null });
    const { data } = await h.admin.from("audit_events").select("action").eq("wedding_id", w).eq("entity_type", "proposal").order("created_at");
    expect(data?.map((a) => a.action)).toEqual(["proposal_submitted", "proposal_approved", "proposal_undone"]);
  });

  it("only the planner can send, only the couple can decide, tasks must be real, family sees nothing", async () => {
    expect(await submitPlannerProposal(h.admin, await auth(couple), { title: "x", detail: "y", affects: ["rsvp"] })).toMatchObject({ ok: false });
    expect(await submitPlannerProposal(h.admin, await auth(planner), { title: "Ghost", detail: "Affects a made-up task.", affects: ["ghost-task"] })).toMatchObject({ ok: false });
    expect(await decidePlannerProposal(h.admin, await auth(planner), { id, decision: "approved" })).toMatchObject({ ok: false });
    expect(await decidePlannerProposal(h.admin, await auth(family), { id, decision: "rejected" })).toMatchObject({ ok: false });
    expect((await loadPlan(family.client, w)).proposals).toEqual([]);
    const direct = await family.client.from("planner_proposals").select("id").eq("wedding_id", w);
    expect(direct.data ?? []).toEqual([]);
  });

  it("request change → the planner sees the note, revises and resends → the couple sees version 2", async () => {
    expect(await decidePlannerProposal(h.admin, await auth(couple), { id, decision: "changes_requested" })).toMatchObject({ ok: false, error: expect.stringMatching(/what to change/) });
    expect(await decidePlannerProposal(h.admin, await auth(couple), { id, decision: "changes_requested", note: "Make it a lunch tasting, not dinner." })).toMatchObject({ ok: true });
    const forPlanner = (await loadPlan(planner.client, w)).proposals.find((p) => p.id === id);
    expect(forPlanner).toMatchObject({ status: "changes_requested", note: "Make it a lunch tasting, not dinner.", revision: 1 });

    expect(await revisePlannerProposal(h.admin, await auth(couple), { id, title: "x", detail: "y", affects: ["catering-count"] })).toMatchObject({ ok: false });
    const r = await revisePlannerProposal(h.admin, await auth(planner), { id, title: "Second caterer tasting (lunch)", detail: "A lunch tasting so both families can join before the headcount is locked.", affects: ["catering-count"] });
    expect(r).toEqual({ ok: true, revision: 2 });

    const forCouple = (await loadPlan(couple.client, w)).proposals.find((p) => p.id === id);
    expect(forCouple).toMatchObject({ status: "pending", revision: 2, title: "Second caterer tasting (lunch)", note: "Make it a lunch tasting, not dinner.", decidedAt: null });
    // Can't revise again until the couple sends it back again.
    expect(await revisePlannerProposal(h.admin, await auth(planner), { id, title: "again", detail: "again and again", affects: ["catering-count"] })).toMatchObject({ ok: false });
    const { data } = await h.admin.from("audit_events").select("action").eq("wedding_id", w).eq("entity_type", "proposal").order("created_at");
    expect(data?.map((a) => a.action).slice(-2)).toEqual(["proposal_changes_requested", "proposal_revised"]);
  });

  describe("over HTTP", () => {
    let up = false;
    beforeAll(async () => { up = await h.appUp(); });
    it("both accounts' Approvals pages render the same request and its latest status", async ({ skip }) => {
      if (!up) skip();
      await decidePlannerProposal(h.admin, await auth(couple), { id, decision: "changes_requested", note: "Please move it to a weekend." });
      for (const s of [couple, planner]) {
        const html = await (await h.get("/approvals", s.cookie)).text();
        expect(html).toContain("Second caterer tasting");
        expect(html).toContain("Please move it to a weekend.");
      }
      expect(await (await h.get("/approvals", planner.cookie)).text()).toContain("Revise and resend");
    });
  });
});
