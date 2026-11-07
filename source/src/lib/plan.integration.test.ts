// @vitest-environment node
// Phase 2 end-to-end against live Supabase with real sessions: onboarding → wedding/events/invitations →
// persisted review decisions → atomic activation → same data in a second session → Family sees only its tasks.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { liveEnabled, liveHarness, type Session } from "@/test/live";
import type { AuthContext } from "./access";
import { loadAuthContext } from "./auth.server";
import {
  activatePlan, createWeddingFromOnboarding, decidePlanItems, editPlanItem, loadPlan, loadReview, previewTaskChange, type OnboardingInput,
} from "./plan.server";
import { buildPlanFromTemplate, OWNER_SLOTS, TEMPLATE_VERSION } from "@/data/plan-template";
import type { Json } from "@/integrations/supabase/types";

describe.skipIf(!liveEnabled)("wedding plan (live Supabase)", () => {
  const h = liveHarness("plan");
  const weddingIds: string[] = [];
  let couple: Session, couple2: Session, planner: Session, family: Session, outsider: Session;
  let coupleAuth: AuthContext;
  let weddingId = "";

  const auth = async (s: Session) => (await loadAuthContext(s.client))!;

  beforeAll(async () => {
    await h.createUser("couple", "Asha Verma");
    await h.createUser("planner"); // already has an account when invited
    await h.createUser("outsider");
    couple = await h.signIn("couple");
    planner = await h.signIn("planner");
    outsider = await h.signIn("outsider");
    coupleAuth = await auth(couple);

    const input: OnboardingInput = {
      partnerA: "Asha Verma", partnerB: "Dev Rao", city: "Pune", weddingDate: "2027-06-20",
      guestCount: 150, budgetInr: 1_500_000, eventKeys: ["haldi", "sangeet", "reception"],
      planningMode: "Professional Planner", hasPlanner: true,
      stakeholders: [
        { name: "Neha Verma", relation: "Mother", email: h.email("family") }, // signs up later
        { name: "Kiran Shah", relation: "Planner", email: h.email("planner") },
        { name: "Uncle Raj", relation: "Uncle", email: "" }, // listed, no invite
      ],
    };
    const created = await createWeddingFromOnboarding(h.admin, coupleAuth, input);
    if (!created.ok) throw new Error(created.error);
    weddingId = created.weddingId;
    weddingIds.push(weddingId);
    coupleAuth = await auth(couple); // now a member of the new wedding

    await h.createUser("family"); // signs up after being invited
    family = await h.signIn("family");
    couple2 = await h.signIn("couple"); // second session for the same couple
  }, 90_000);

  afterAll(() => h.cleanup(weddingIds));

  describe("onboarding", () => {
    it("saves the entered values as a real wedding", async () => {
      const { data } = await h.admin.from("weddings").select("*").eq("id", weddingId).single();
      expect(data).toMatchObject({ couple_names: "Asha & Dev", partner_a: "Asha Verma", partner_b: "Dev Rao", city: "Pune", wedding_date: "2027-06-20", guest_count: 150, budget_inr: 1_500_000, planning_mode: "Professional Planner", has_planner: true });
    });
    it("derives event dates from the wedding date with the seed's offsets, and always includes the Wedding", async () => {
      const { data } = await h.admin.from("events").select("key, event_date, guest_count").eq("wedding_id", weddingId).order("sort");
      expect(data).toEqual([
        { key: "haldi", event_date: "2027-06-17", guest_count: 40 },
        { key: "sangeet", event_date: "2027-06-18", guest_count: 110 },
        { key: "wedding", event_date: "2027-06-20", guest_count: 150 },
        { key: "reception", event_date: "2027-06-21", guest_count: 140 },
      ]);
    });
    it("turns stakeholder emails into invitations with the chosen role, attaching existing and new accounts", async () => {
      expect((await auth(planner)).membership).toMatchObject({ weddingId, role: "Planner", personKey: "meera" });
      expect((await auth(family)).membership).toMatchObject({ weddingId, role: "Family", personKey: "sunita" });
      const { data } = await h.admin.from("wedding_memberships").select("display_name, role, invited_email, user_id").eq("wedding_id", weddingId).eq("display_name", "Uncle Raj").single();
      expect(data).toMatchObject({ role: "Family", invited_email: null, user_id: null });
    });
    it("rejects bad input on the server and a second wedding for the same account", async () => {
      const bad = await createWeddingFromOnboarding(h.admin, { ...(await auth(outsider)) }, { partnerA: "", partnerB: "x" });
      expect(bad).toMatchObject({ ok: false });
      const again = await createWeddingFromOnboarding(h.admin, await auth(couple), {});
      expect(again).toMatchObject({ ok: false });
    });
  });

  describe("review decisions persist and only the couple can make them", () => {
    it("lists the template plan for review (tasks for unhosted Mehendi left out)", async () => {
      const review = await loadReview(couple.client, weddingId);
      expect(review?.items.filter((i) => i.kind === "task").map((i) => i.key)).not.toContain("mehendi-artist");
      expect(review?.items.filter((i) => i.kind === "task")).toHaveLength(16);
      expect(review?.items.filter((i) => i.kind === "dependency")).toHaveLength(10);
    });
    it("stores accept / reject / edit, readable from a second session", async () => {
      const review = (await loadReview(couple.client, weddingId))!;
      const id = (key: string) => review.items.find((i) => i.key === key)!.id;
      expect(await decidePlanItems(h.admin, coupleAuth, { itemIds: "all", decision: "accepted" })).toMatchObject({ ok: true });
      expect(await decidePlanItems(h.admin, coupleAuth, { itemIds: [id("room-block")], decision: "rejected" })).toMatchObject({ ok: true });
      expect(await decidePlanItems(h.admin, coupleAuth, { itemIds: [id("outfits")], decision: "pending" })).toMatchObject({ ok: true });
      expect(await editPlanItem(h.admin, coupleAuth, { itemId: id("printing"), title: "Print invitation suites", due: "2027-04-20" })).toMatchObject({ ok: true });
      expect(await editPlanItem(h.admin, coupleAuth, { itemId: id("printing"), due: "2020-01-01" })).toMatchObject({ ok: false });

      const seen = (await loadReview(couple2.client, weddingId))!;
      const get = (key: string) => seen.items.find((i) => i.key === key)!;
      expect(get("room-block").decision).toBe("rejected");
      expect(get("outfits").decision).toBe("pending");
      expect(get("printing").payload).toMatchObject({ title: "Print invitation suites", due: "2027-04-20" });
    });
    it("refuses decisions, edits and activation from the planner, family and outsiders", async () => {
      const review = (await loadReview(couple.client, weddingId))!;
      for (const s of [planner, family, outsider]) {
        const a = await auth(s);
        expect(await decidePlanItems(h.admin, a, { itemIds: "all", decision: "rejected" })).toMatchObject({ ok: false });
        expect(await editPlanItem(h.admin, a, { itemId: review.items[0]!.id, title: "hijack" })).toMatchObject({ ok: false });
        expect(await activatePlan(h.admin, a)).toMatchObject({ ok: false });
      }
      expect(await decidePlanItems(h.admin, coupleAuth, { itemIds: [crypto.randomUUID()], decision: "accepted" })).toMatchObject({ ok: false });
      const { count } = await h.admin.from("plan_items").select("id", { count: "exact", head: true }).eq("generation_id", review.generationId).eq("decision", "rejected");
      expect(count).toBe(1);
    });
  });

  describe("activation", () => {
    it("creates real tasks/dependencies from accepted items only, atomically, exactly once", async () => {
      const res = await activatePlan(h.admin, coupleAuth);
      // 16 tasks − rejected room-block − pending outfits; the rsvp→room-block edge is skipped.
      expect(res).toEqual({ ok: true, tasks: 14, dependencies: 9, skippedDependencies: 1 });
      expect(await activatePlan(h.admin, coupleAuth)).toMatchObject({ ok: false });
      const { data } = await h.admin.from("tasks").select("key, title, due_date").eq("wedding_id", weddingId).eq("key", "printing").single();
      expect(data).toEqual({ key: "printing", title: "Print invitation suites", due_date: "2027-04-20" });
    });
    it("shows the same plan to the couple's second session and to the planner", async () => {
      const a = await loadPlan(couple.client, weddingId);
      const b = await loadPlan(couple2.client, weddingId);
      const p = await loadPlan(planner.client, weddingId);
      expect(a.planStatus).toBe("active");
      expect(b.tasks.map((t) => t.id)).toEqual(a.tasks.map((t) => t.id));
      expect(p.tasks).toHaveLength(14);
      expect(p.dependencies).toHaveLength(9);
      expect(a.wedding).toMatchObject({ coupleNames: "Asha & Dev", city: "Pune" });
    });
    it("lets Family see only their own tasks, enforced by the database", async () => {
      const plan = await loadPlan(family.client, weddingId);
      expect(plan.tasks.length).toBeGreaterThan(0);
      expect(plan.tasks.every((t) => t.ownerId === "sunita")).toBe(true);
      expect(plan.dependencies).toEqual([]);
      const direct = await family.client.from("tasks").select("owner_key").eq("wedding_id", weddingId);
      expect(new Set(direct.data?.map((t) => t.owner_key))).toEqual(new Set(["sunita"]));
    });
  });

  describe("engine on the server", () => {
    it("keeps the golden printing-delay result on database data", async () => {
      const owners = Object.fromEntries(OWNER_SLOTS.map((s) => [s, { key: s, name: s }])) as Parameters<typeof buildPlanFromTemplate>[0]["owners"];
      const plan = buildPlanFromTemplate({ weddingDate: "2027-02-14", eventKeys: ["haldi", "mehendi", "sangeet", "reception"], guestCount: 300, owners, fixture: true });
      const { data } = await h.admin.rpc("create_wedding_with_plan", { p: {
        coupleNames: "Golden", partnerA: "A", partnerB: "B", city: "Jaipur", weddingDate: "2027-02-14", guestCount: 300, budgetInr: 0,
        planningMode: "DIY / Family-led", hasPlanner: false, templateVersion: TEMPLATE_VERSION,
        memberships: [{ userId: outsider.userId, role: "Couple", displayName: "A", personKey: "priya" }],
        events: plan.events, items: plan.items.map((i) => ({ ...i, decision: "accepted" })),
      } as unknown as Json });
      const { weddingId: golden, generationId } = data as { weddingId: string; generationId: string };
      weddingIds.push(golden);
      await h.admin.rpc("activate_plan", { p_generation: generationId, p_actor: outsider.userId });

      const res = await previewTaskChange(outsider.client, golden, { taskKey: "printing", newDate: "2026-12-17" });
      if (!res.ok) throw new Error(res.error);
      const t = (id: string) => res.change.impact.find((x) => x.id === id);
      expect([t("dispatch"), t("rsvp"), t("catering-count"), t("caterer-payment")].map((x) => [x?.slackDays, x?.status]))
        .toEqual([[-5, "Conflict"], [-4, "Conflict"], [-2, "Conflict"], [1, "At Risk"]]);
    });
    it("answers a malformed what-if with a clear error instead of crashing", async () => {
      expect(await previewTaskChange(couple.client, weddingId, { taskKey: "printing", newDate: "2031-01-01" })).toMatchObject({ ok: false, error: expect.stringMatching(/whole number of days/) });
      expect(await previewTaskChange(couple.client, weddingId, { taskKey: "printing", newDate: "2027-02-30" })).toMatchObject({ ok: false, error: expect.stringMatching(/valid date/) });
      expect(await previewTaskChange(couple.client, weddingId, { taskKey: "nope", newDate: "2027-03-01" })).toMatchObject({ ok: false, error: expect.stringMatching(/isn't part of your plan/) });
    });
  });

  describe("over HTTP", () => {
    let up = false;
    beforeAll(async () => { up = await h.appUp(); });
    it("serves Family their own task but 404s someone else's", async ({ skip }) => {
      if (!up) skip();
      const own = (await loadPlan(family.client, weddingId)).tasks[0]!.id;
      expect((await h.get(`/tasks/${own}`, family.cookie)).status).toBe(200);
      expect((await h.get("/tasks/printing", family.cookie)).status).toBe(404);
      expect((await h.get("/tasks/printing", couple.cookie)).status).toBe(200);
    });
    it("walks a new couple from onboarding to plan review until the plan is activated", async ({ skip }) => {
      if (!up) skip();
      await h.createUser("newbie");
      const newbie = await h.signIn("newbie");
      expect((await h.get("/onboarding", newbie.cookie)).status).toBe(200);
      expect((await h.get("/dashboard", newbie.cookie)).headers.get("location")).toContain("/welcome");
      const made = await createWeddingFromOnboarding(h.admin, await auth(newbie), {
        partnerA: "Meher Ali", partnerB: "Sam Roy", city: "Goa", weddingDate: "2028-01-10", guestCount: 80, budgetInr: 900_000,
        eventKeys: [], planningMode: "DIY / Family-led", hasPlanner: false, stakeholders: [],
      });
      if (!made.ok) throw new Error(made.error);
      weddingIds.push(made.weddingId);
      expect((await h.get("/dashboard", newbie.cookie)).headers.get("location")).toContain("/plan/review");
      expect((await h.get("/plan/review", newbie.cookie)).status).toBe(200);
      expect((await h.get("/onboarding", newbie.cookie)).headers.get("location")).toContain("/dashboard");
    });
  });
});
