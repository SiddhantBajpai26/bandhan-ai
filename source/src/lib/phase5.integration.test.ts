// @vitest-environment node
// Phase 5 against live Supabase: direct calls as planner/family are rejected server-side (no UI involved),
// task completion follows couple-any / others-own, and an approved proposal with a date change moves the schedule.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixtureWedding, liveEnabled, liveHarness, type Session } from "@/test/live";
import type { ModelCall } from "./ai.server";
import { loadAuthContext } from "./auth.server";
import { decideMessage, ensureChangeMessages } from "./messages.server";
import { approveTaskChange, decidePlannerProposal, loadPlan, setTaskDone, submitPlannerProposal } from "./plan.server";

const noAi: ModelCall = async () => ({ ok: false, error: "unavailable" });

describe.skipIf(!liveEnabled)("Phase 5: permissions, completion, applied proposals (live)", () => {
  const h = liveHarness("p5");
  const weddingIds: string[] = [];
  let couple: Session, planner: Session, family: Session;
  let w = "";
  const auth = async (s: Session) => (await loadAuthContext(s.client))!;
  const version = async () => (await h.admin.from("weddings").select("schedule_version").eq("id", w).single()).data!.schedule_version;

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

  describe("only the couple can decide proposals and approve messages (direct calls)", () => {
    it("planner and family cannot decide a proposal; nothing changes", async () => {
      const sent = await submitPlannerProposal(h.admin, await auth(planner), { title: "Earlier mehendi", detail: "More time for the artists.", affects: ["mehendi-artist"] });
      if (!sent.ok) throw new Error(sent.error);
      for (const s of [planner, family]) {
        for (const decision of ["approved", "rejected", "changes_requested", "pending"] as const) {
          expect(await decidePlannerProposal(h.admin, await auth(s), { id: sent.id, decision, note: "x" })).toMatchObject({ ok: false });
        }
      }
      expect((await h.admin.from("planner_proposals").select("status").eq("id", sent.id).single()).data?.status).toBe("pending");
    });
    it("planner and family cannot approve, dismiss or edit a follow-up message", async () => {
      const r = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "photographer", newDate: "2026-11-27", optionId: null, expectedVersion: await version() });
      if (!r.ok) throw new Error(r.error);
      // photographer is owned by the couple (rahul), so give the change a non-couple recipient: use rsvp instead
      const r2 = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "rsvp", newDate: "2027-01-12", optionId: null, expectedVersion: await version() });
      if (!r2.ok) throw new Error(r2.error);
      const msgs = (await ensureChangeMessages(h.admin, couple.client, await auth(couple), r2.scheduleVersion, { call: noAi }))!;
      const draft = msgs.drafts[0]!;
      for (const s of [planner, family]) {
        expect(await decideMessage(h.admin, await auth(s), { id: draft.id, decision: "approved" })).toMatchObject({ ok: false });
        expect(await decideMessage(h.admin, await auth(s), { id: draft.id, decision: "dismissed" })).toMatchObject({ ok: false });
      }
      expect((await h.admin.from("message_drafts").select("status").eq("id", draft.id).single()).data?.status).toBe("draft");
    });
  });

  describe("task completion: couple any task, planner/family only their own", () => {
    it("enforces the rule in the database and every session sees the result", async () => {
      expect(await setTaskDone(h.admin, await auth(planner), { taskKey: "rsvp", done: true })).toMatchObject({ ok: false });     // sunita's
      expect(await setTaskDone(h.admin, await auth(family), { taskKey: "catering-count", done: true })).toMatchObject({ ok: false }); // meera's
      expect(await setTaskDone(h.admin, await auth(family), { taskKey: "ghost", done: true })).toMatchObject({ ok: false });
      expect(await setTaskDone(h.admin, await auth(planner), { taskKey: "catering-count", done: true })).toMatchObject({ ok: true });
      expect(await setTaskDone(h.admin, await auth(family), { taskKey: "rsvp", done: true })).toMatchObject({ ok: true });
      expect(await setTaskDone(h.admin, await auth(couple), { taskKey: "dispatch", done: true })).toMatchObject({ ok: true });   // arjun's: couple may
      const status = (plan: Awaited<ReturnType<typeof loadPlan>>, k: string) => plan.schedule.find((t) => t.id === k)?.status;
      const seenByCouple = await loadPlan(couple.client, w);
      expect(["catering-count", "rsvp", "dispatch"].map((k) => status(seenByCouple, k))).toEqual(["Done", "Done", "Done"]);
      expect(await setTaskDone(h.admin, await auth(planner), { taskKey: "catering-count", done: false })).toMatchObject({ ok: true }); // reopen
      expect(status(await loadPlan(planner.client, w), "catering-count")).not.toBe("Done");
      const { data } = await h.admin.from("audit_events").select("action").eq("wedding_id", w).in("action", ["task_completed", "task_reopened"]);
      expect(data).toHaveLength(4);
    });
  });

  describe("an approved proposal with a date change moves the real schedule", () => {
    it("can't be 'approved' without applying; applying through the preview moves it and settles the request atomically", async () => {
      const sent = await submitPlannerProposal(h.admin, await auth(planner), { title: "Move printing to 17 Dec", detail: "Paper stock delay at the press.", affects: ["printing"], change: { taskKey: "printing", newDate: "2026-12-17" } });
      if (!sent.ok) throw new Error(sent.error);
      expect(await decidePlannerProposal(h.admin, await auth(couple), { id: sent.id, decision: "approved" })).toMatchObject({ ok: false, error: expect.stringMatching(/Review its impact/) });
      // A different date than the planner asked for can't settle her request.
      expect(await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "printing", newDate: "2026-12-20", optionId: "digital-priority", expectedVersion: await version(), proposalId: sent.id })).toMatchObject({ ok: false, error: expect.stringMatching(/doesn't match/) });
      const applied = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "printing", newDate: "2026-12-17", optionId: "digital-priority", expectedVersion: await version(), proposalId: sent.id });
      if (!applied.ok) throw new Error(applied.error);
      const forPlanner = await loadPlan(planner.client, w);
      expect(forPlanner.schedule.find((t) => t.id === "printing")).toMatchObject({ newDue: "2026-12-17", status: "Delayed" });
      expect(forPlanner.proposals.find((p) => p.id === sent.id)).toMatchObject({ status: "approved", appliedVersion: applied.scheduleVersion, change: { taskKey: "printing", newDate: "2026-12-17" } });
      // Once applied it can't be undone by flipping the status.
      expect(await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "printing", newDate: "2026-12-24", optionId: "expedite", expectedVersion: await version(), proposalId: sent.id })).toMatchObject({ ok: false });
    });
    it("a request without a date change is recorded only (honestly labelled in the UI)", async () => {
      const sent = await submitPlannerProposal(h.admin, await auth(planner), { title: "Second caterer tasting", detail: "Lets both families finalise the menu.", affects: ["catering-count"] });
      if (!sent.ok) throw new Error(sent.error);
      const before = await version();
      expect(await decidePlannerProposal(h.admin, await auth(couple), { id: sent.id, decision: "approved" })).toMatchObject({ ok: true });
      expect((await loadPlan(couple.client, w)).proposals.find((p) => p.id === sent.id)).toMatchObject({ status: "approved", appliedVersion: null, change: null });
      expect(await version()).toBe(before); // nothing moved
    });
  });
});
