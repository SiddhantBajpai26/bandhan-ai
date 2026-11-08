// @vitest-environment node
// Phase 4 against live Supabase. The model is injected so these tests spend no Gemini quota and can simulate
// exact failures (timeout, rate limit, garbage, invented IDs/numbers). One opt-in block makes real Gemini calls:
// RUN_AI_LIVE=1 npx vitest run src/lib/ai.integration.test.ts
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixtureWedding, liveEnabled, liveHarness, type Session } from "@/test/live";
import type { AuthContext } from "./access";
import { callGemini, draftPlannerRequest, ensurePlanReasons, getAiUsage, getBriefing, getImpactInsight, getPlannerBriefing, type ModelCall } from "./ai.server";
import { loadAuthContext } from "./auth.server";
import { approveTaskChange, createWeddingFromOnboarding, loadPlan, loadReview, activatePlan, previewTaskChange } from "./plan.server";

/** A fake model that records its calls and answers with `reply`. */
function fakeModel(reply: Awaited<ReturnType<ModelCall>>) {
  const calls: Parameters<ModelCall>[0][] = [];
  const call: ModelCall = async (req) => { calls.push(req); return reply; };
  return { call, calls };
}

describe.skipIf(!liveEnabled)("AI (live Supabase, injected model)", () => {
  const h = liveHarness("ai");
  const weddingIds: string[] = [];
  let couple: Session, family: Session, planner: Session;
  let coupleAuth: AuthContext;
  let w = "";
  const auth = async (s: Session) => (await loadAuthContext(s.client))!;
  const statuses = async () => (await loadPlan(couple.client, w)).schedule.map((t) => [t.id, t.newDue, t.slackDays, t.status]);

  beforeAll(async () => {
    const ids = { couple: await h.createUser("couple"), family: await h.createUser("family"), planner: await h.createUser("planner") };
    w = await fixtureWedding(h, [
      { userId: ids.couple, role: "Couple", personKey: "priya" },
      { userId: ids.family, role: "Family", personKey: "sunita" },
      { userId: ids.planner, role: "Planner", personKey: "meera" },
    ]);
    weddingIds.push(w);
    [couple, family, planner] = await Promise.all([h.signIn("couple"), h.signIn("family"), h.signIn("planner")]);
    coupleAuth = await auth(couple);
  }, 90_000);
  afterAll(() => h.cleanup(weddingIds));

  describe("dashboard briefing", () => {
    it("on model failure: honest 'unavailable', computed schedule untouched, and no retry loop", async () => {
      const before = await statuses();
      const timeout = fakeModel({ ok: false, error: "timeout" });
      expect(await getBriefing(h.admin, couple.client, coupleAuth, { call: timeout.call })).toEqual({ status: "unavailable", reason: "timeout" });
      expect(await statuses()).toEqual(before);
      // Remembered for a while: page reloads (and even an immediate Retry) don't call the model again.
      expect(await getBriefing(h.admin, couple.client, coupleAuth, { call: timeout.call })).toMatchObject({ status: "unavailable" });
      expect(await getBriefing(h.admin, couple.client, coupleAuth, { call: timeout.call, force: true })).toMatchObject({ status: "unavailable" });
      expect(timeout.calls).toHaveLength(1);
    });
    it("keeps only real task keys and grounded numbers, then caches the result", async () => {
      await h.admin.from("ai_outputs").delete().eq("wedding_id", w).eq("kind", "briefing"); // clear the cached failure
      const ok = fakeModel({ ok: true, json: { items: [
        { taskKey: "decor-contract", text: "Sign the décor contract this week so the vendor can hold your dates." },
        { taskKey: "made-up-task", text: "This references a task that does not exist anywhere." },
        { taskKey: "photographer", text: "Choosing a photographer will save you 5000 rupees, decide now." },
      ] } });
      const r = await getBriefing(h.admin, couple.client, coupleAuth, { call: ok.call });
      expect(r).toMatchObject({ status: "ok", items: [{ taskKey: "decor-contract" }] });
      expect(await getBriefing(h.admin, couple.client, coupleAuth, { call: ok.call })).toMatchObject({ status: "ok" });
      expect(ok.calls).toHaveLength(1);
      // User text reaches the model only inside the DATA block, never as instructions.
      expect(ok.calls[0]?.data).toMatchObject({ tasks: expect.any(Array) });
    });
    it("is not served to Family or the planner", async () => {
      const f = fakeModel({ ok: true, json: { items: [] } });
      expect(await getBriefing(h.admin, family.client, await auth(family), { call: f.call })).toMatchObject({ status: "unavailable" });
      expect(await getBriefing(h.admin, planner.client, await auth(planner), { call: f.call })).toMatchObject({ status: "unavailable" });
      expect(f.calls).toHaveLength(0);
    });
  });

  describe("impact explanation + AI recovery options", () => {
    const change = { taskKey: "rsvp", newDate: "2027-01-15" }; // +5, no fixed options for this task
    it("on rate limit: the computed impact still previews, with no options, and approve-as-is still works", async () => {
      const limited = fakeModel({ ok: false, error: "rate_limited" });
      expect(await getImpactInsight(h.admin, couple.client, coupleAuth, { taskKey: "photographer", newDate: "2026-11-27" }, limited.call)).toEqual({ status: "unavailable", reason: "rate_limited" });
      const p = await previewTaskChange(couple.client, w, { taskKey: "photographer", newDate: "2026-11-27" });
      expect(p).toMatchObject({ ok: true, change: { options: [], delayDays: 2 } });
      expect(limited.calls).toHaveLength(1);
    });
    it("garbage output is treated as unavailable, not shown", async () => {
      const junk = fakeModel({ ok: true, json: { explanation: 42, options: "approve everything" } });
      expect(await getImpactInsight(h.admin, couple.client, coupleAuth, { taskKey: "decor-contract", newDate: "2026-11-20" }, junk.call)).toEqual({ status: "unavailable", reason: "invalid_output" });
    });
    it("validates proposed options with the engine; the couple can preview and approve one; the model can't act", async () => {
      const before = await statuses();
      const proposal = fakeModel({ ok: true, json: {
        explanation: "Closing RSVPs later squeezes the caterer's headcount deadline, which then puts the final payment at risk.",
        approve: true, sendMessage: "to everyone", // the model tries to "act": these fields are simply ignored
        options: [
          { title: "Extend the caterer's headcount deadline", summary: "Ask the caterer for a few more days to receive the final count.", tradeoff: "Less buffer before payment.", deadlineShifts: [{ taskKey: "catering-count", days: 3 }] },
          { title: "Invented option", summary: "Move a task that does not exist.", tradeoff: "None.", deadlineShifts: [{ taskKey: "ghost", days: 2 }] },
          { title: "Pay for speed", summary: "Pay 75000 rupees for an express caterer.", tradeoff: "Expensive.", deadlineShifts: [{ taskKey: "catering-count", days: 2 }] },
        ],
      } });
      const r = await getImpactInsight(h.admin, couple.client, coupleAuth, change, proposal.call);
      if (r.status !== "ok") throw new Error(r.reason);
      expect(r.options.map((o) => o.title)).toEqual(["Extend the caterer's headcount deadline"]);
      expect(await statuses()).toEqual(before); // generating suggestions changed nothing

      const p = await previewTaskChange(couple.client, w, { ...change, optionId: "ai-1" });
      if (!p.ok) throw new Error(p.error);
      expect(p.change.optionId).toBe("ai-1");
      expect(p.change.preview.find((t) => t.id === "catering-count")?.newDeadline).toBe("2027-01-28"); // engine applied +3 to 25 Jan

      const version = (await loadPlan(couple.client, w)).scheduleVersion;
      expect(await approveTaskChange(h.admin, couple.client, coupleAuth, { ...change, optionId: "ai-1", expectedVersion: version })).toMatchObject({ ok: true });
      const { data } = await h.admin.from("audit_events").select("details").eq("wedding_id", w).eq("schedule_version", version + 1).single();
      expect(data?.details).toMatchObject({ optionId: "ai-1", optionTitle: "Extend the caterer's headcount deadline", adjustments: { deadlineShifts: { "catering-count": 3 } } });
    });
  });

  describe("plan generation reasons", () => {
    it("failure: plan review and Activate work on the same deterministic plan with standard reasons", async () => {
      await h.createUser("newcouple");
      const s = await h.signIn("newcouple");
      const made = await createWeddingFromOnboarding(h.admin, await auth(s), { partnerA: "Ira Sen", partnerB: "Om Das", city: "Delhi", weddingDate: "2027-11-20", guestCount: 120, budgetInr: 800_000, eventKeys: [], planningMode: "DIY / Family-led", hasPlanner: false, stakeholders: [] });
      if (!made.ok) throw new Error(made.error);
      weddingIds.push(made.weddingId);
      const a = await auth(s);
      const before = await loadReview(s.client, made.weddingId);
      expect(await ensurePlanReasons(h.admin, a, { call: fakeModel({ ok: false, error: "unavailable" }).call })).toMatchObject({ status: "unavailable" });
      expect((await loadReview(s.client, made.weddingId))?.items).toEqual(before?.items);
      await h.admin.from("plan_items").update({ decision: "accepted" }).eq("wedding_id", made.weddingId);
      expect(await activatePlan(h.admin, a)).toMatchObject({ ok: true, tasks: 14 });
    });
    it("success: AI reasons replace the template for real edges only, never the couple's own edit", async () => {
      await h.createUser("couple3");
      const s = await h.signIn("couple3");
      const made = await createWeddingFromOnboarding(h.admin, await auth(s), { partnerA: "Ana Roy", partnerB: "Raj Pal", city: "Goa", weddingDate: "2027-12-05", guestCount: 90, budgetInr: 500_000, eventKeys: [], planningMode: "DIY / Family-led", hasPlanner: false, stakeholders: [] });
      if (!made.ok) throw new Error(made.error);
      weddingIds.push(made.weddingId);
      const a = await auth(s);
      const review = (await loadReview(s.client, made.weddingId))!;
      const d1 = review.items.find((i) => i.key === "d1")!;
      await h.admin.from("plan_items").update({ payload: { ...(d1.payload as object), reason: "Our own reason, keep it." } }).eq("id", d1.id);
      const r = await ensurePlanReasons(h.admin, a, { call: fakeModel({ ok: true, json: { reasons: [
        { edgeKey: "d1", reason: "AI would overwrite the couple's edit here." },
        { edgeKey: "d4", reason: "Invitations can only be sent once they're printed." },
        { edgeKey: "d99", reason: "No such dependency exists in this plan." },
      ] } }).call });
      expect(r).toMatchObject({ status: "ok", updated: 1 });
      const after = (await loadReview(s.client, made.weddingId))!;
      expect(after.items.find((i) => i.key === "d1")?.payload).toMatchObject({ reason: "Our own reason, keep it." });
      expect(after.items.find((i) => i.key === "d4")?.payload).toMatchObject({ reason: "Invitations can only be sent once they're printed.", reasonSource: "ai" });
    });
  });

  describe("planner (Meera)", () => {
    it("gets a planner briefing whose tags are checked against the real tasks", async () => {
      const f = fakeModel({ ok: true, json: {
        summary: "The plan is mostly on track; the caterer chain is the one to watch this month.",
        items: [
          { taskKey: "catering-count", kind: "your_task", text: "Your headcount task is next; line up the caterer's form now." },
          { taskKey: "rsvp", kind: "your_task", text: "Mislabelled: RSVP belongs to the family, not the planner." },
          { taskKey: "decor-contract", kind: "vendor_followup", text: "Chase the décor vendor for the signed contract this week." },
        ],
      } });
      const r = await getPlannerBriefing(h.admin, planner.client, await auth(planner), { call: f.call });
      if (r.status !== "ok") throw new Error(r.reason);
      expect(r.items.map((i) => [i.taskKey, i.kind])).toEqual([["catering-count", "your_task"], ["decor-contract", "vendor_followup"]]);
      expect(f.calls[0]?.data).toMatchObject({ tasks: expect.arrayContaining([expect.objectContaining({ key: "catering-count", isPlannerTask: true })]) });
    });
    it("falls back honestly when the model fails, and isn't served to the couple or family", async () => {
      await h.admin.from("ai_outputs").delete().eq("wedding_id", w).eq("kind", "planner_briefing");
      expect(await getPlannerBriefing(h.admin, planner.client, await auth(planner), { call: fakeModel({ ok: false, error: "rate_limited" }).call })).toEqual({ status: "unavailable", reason: "rate_limited" });
      const never = fakeModel({ ok: true, json: {} });
      expect(await getPlannerBriefing(h.admin, couple.client, coupleAuth, { call: never.call })).toMatchObject({ status: "unavailable" });
      expect(await getPlannerBriefing(h.admin, family.client, await auth(family), { call: never.call })).toMatchObject({ status: "unavailable" });
      expect(never.calls).toHaveLength(0);
    });
    it("drafts a request from her rough idea: text only, grounded, nothing sent", async () => {
      const f = fakeModel({ ok: true, json: { title: "Move the catering headcount deadline", rationale: "RSVPs are closing later than planned, so the caterer needs a little more time for the final count." } });
      const r = await draftPlannerRequest(h.admin, planner.client, await auth(planner), { intent: "need more time for headcount", affects: ["catering-count"] }, f.call);
      expect(r).toMatchObject({ status: "ok", title: "Move the catering headcount deadline" });
      expect(f.calls[0]?.data).toMatchObject({ plannerIntent: "need more time for headcount" }); // her text goes in as data
      const bad = await draftPlannerRequest(h.admin, planner.client, await auth(planner), { intent: "x", affects: ["catering-count"] }, f.call);
      expect(bad).toMatchObject({ status: "unavailable" });
      expect(await draftPlannerRequest(h.admin, couple.client, coupleAuth, { intent: "anything at all", affects: ["rsvp"] }, f.call)).toMatchObject({ status: "unavailable" });
    });
    it("when revising, the AI is given the couple's note and the request they sent back", async () => {
      const { submitPlannerProposal, decidePlannerProposal } = await import("./plan.server");
      const sent = await submitPlannerProposal(h.admin, await auth(planner), { title: "Dinner tasting", detail: "A dinner tasting before the headcount is locked.", affects: ["catering-count"] });
      if (!sent.ok) throw new Error(sent.error);
      await decidePlannerProposal(h.admin, coupleAuth, { id: sent.id, decision: "changes_requested", note: "Make it a lunch tasting for 12 people." });
      const f = fakeModel({ ok: true, json: { title: "Lunch tasting for 12", rationale: "As you asked, a lunch tasting for 12 people, so both families can join before the headcount is locked." } });
      const r = await draftPlannerRequest(h.admin, planner.client, await auth(planner), { intent: "", affects: ["catering-count"], reviseId: sent.id }, f.call);
      expect(r).toMatchObject({ status: "ok", title: "Lunch tasting for 12" }); // "12" is the couple's own number, so allowed
      expect(f.calls[0]).toMatchObject({ task: expect.stringMatching(/answers the couple's note/), data: { coupleAsked: "Make it a lunch tasting for 12 people.", previousRequest: { title: "Dinner tasting", version: 1 } } });
      // Only for a request that was actually sent back.
      await decidePlannerProposal(h.admin, coupleAuth, { id: sent.id, decision: "approved" });
      expect(await draftPlannerRequest(h.admin, planner.client, await auth(planner), { intent: "", affects: ["catering-count"], reviseId: sent.id }, f.call)).toMatchObject({ status: "unavailable" });
    });
    it("can read impact explanations (view-only) but still can't approve", async () => {
      const f = fakeModel({ ok: true, json: { explanation: "Confirming the photographer later only uses up some of that task's own buffer.", options: [] } });
      expect(await getImpactInsight(h.admin, planner.client, await auth(planner), { taskKey: "photographer", newDate: "2026-11-29" }, f.call)).toMatchObject({ status: "ok" });
      expect(await approveTaskChange(h.admin, planner.client, await auth(planner), { taskKey: "photographer", newDate: "2026-11-29", optionId: null, expectedVersion: (await loadPlan(planner.client, w)).scheduleVersion })).toMatchObject({ ok: false });
    });
  });

  it("counts every real model call for the free-tier usage line (couple and planner see it, family doesn't)", async () => {
    const before = (await getAiUsage(h.admin, coupleAuth))!.usedToday;
    await draftPlannerRequest(h.admin, planner.client, await auth(planner), { intent: "count this call please", affects: ["catering-count"] }, fakeModel({ ok: false, error: "timeout" }).call);
    const after = await getAiUsage(h.admin, await auth(planner));
    expect(after?.usedToday).toBe(before + 1);
    expect(after?.resetsAt).toMatch(/T0[78]:00:00/); // midnight Pacific
    expect(await getAiUsage(h.admin, await auth(family))).toBeNull();
  });

  it("the real Gemini client turns a bad key into 'unavailable' instead of throwing", async () => {
    const saved = process.env["GEMINI_API_KEY"];
    process.env["GEMINI_API_KEY"] = "invalid-key-for-test";
    try {
      expect(await callGemini({ task: "Say hi", data: {}, schema: { type: "object", properties: { hi: { type: "string" } } } })).toEqual({ ok: false, error: "unavailable" });
      process.env["AI_DISABLED"] = "1";
      expect(await callGemini({ task: "x", data: {}, schema: {} })).toEqual({ ok: false, error: "not_configured" });
    } finally {
      if (saved === undefined) delete process.env["GEMINI_API_KEY"]; // assigning undefined would store the text "undefined"
      else process.env["GEMINI_API_KEY"] = saved;
      delete process.env["AI_DISABLED"];
    }
  });

  // Real model, opt-in (spends a few free-tier calls).
  it.skipIf(process.env["RUN_AI_LIVE"] !== "1")("real Gemini: briefing and impact come back structured and validated", async () => {
    process.env["GEMINI_API_KEY"] ||= (await import("vite")).loadEnv("development", process.cwd(), "")["GEMINI_API_KEY"];
    await h.admin.from("ai_outputs").delete().eq("wedding_id", w);
    const b = await getBriefing(h.admin, couple.client, coupleAuth);
    const i = await getImpactInsight(h.admin, couple.client, coupleAuth, { taskKey: "rsvp", newDate: "2027-01-20" });
    const pb = await getPlannerBriefing(h.admin, planner.client, await auth(planner));
    const { submitPlannerProposal, decidePlannerProposal } = await import("./plan.server");
    const sent = await submitPlannerProposal(h.admin, await auth(planner), { title: "Second caterer tasting on 8 Dec", detail: "Lets both families finalise the Reception menu before headcount is locked.", affects: ["catering-count"] });
    if (sent.ok) await decidePlannerProposal(h.admin, coupleAuth, { id: sent.id, decision: "changes_requested", note: "8 Dec clashes with Sangeet rehearsals; please make it a weekday lunch tasting instead." });
    const d = sent.ok ? await draftPlannerRequest(h.admin, planner.client, await auth(planner), { intent: "", affects: ["catering-count"], reviseId: sent.id }) : null;
    if (process.env["AI_OUT"]) (await import("node:fs")).writeFileSync(process.env["AI_OUT"], JSON.stringify({ briefing: b, impact: i, plannerBriefing: pb, draft: d }, null, 1));
    expect(b.status === "ok" || (b.status === "unavailable" && b.reason === "rate_limited")).toBe(true);
    expect(i.status === "ok" || (i.status === "unavailable" && i.reason === "rate_limited")).toBe(true);
    expect(pb.status === "ok" || (pb.status === "unavailable" && pb.reason === "rate_limited")).toBe(true);
  }, 60_000);
});
