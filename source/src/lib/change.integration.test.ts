// @vitest-environment node
// Phase 3 end-to-end against live Supabase: preview is read-only, approval is couple-only, version-checked,
// atomic and audited; every reader sees the same saved schedule; the golden scenario holds on real data.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { liveEnabled, liveHarness, type Session } from "@/test/live";
import { buildPlanFromTemplate, OWNER_SLOTS, TEMPLATE_VERSION } from "@/data/plan-template";
import type { Json } from "@/integrations/supabase/types";
import { loadAuthContext } from "./auth.server";
import { approveTaskChange, loadPlan, previewTaskChange } from "./plan.server";

describe.skipIf(!liveEnabled)("change & approval (live Supabase)", () => {
  const h = liveHarness("chg");
  const weddingIds: string[] = [];
  let couple: Session, couple2: Session, planner: Session, family: Session;
  let w = "";
  const auth = async (s: Session) => (await loadAuthContext(s.client))!;

  // Everything that must not move on a preview: task dates/flags, edges, version, audit.
  async function snapshot() {
    const [t, d, v, a] = await Promise.all([
      h.admin.from("tasks").select("key, start_date, due_date, deadline, schedule_flag, version").eq("wedding_id", w).order("key"),
      h.admin.from("dependencies").select("key").eq("wedding_id", w).order("key"),
      h.admin.from("weddings").select("schedule_version").eq("id", w).single(),
      h.admin.from("audit_events").select("id", { count: "exact", head: true }).eq("wedding_id", w),
    ]);
    return JSON.stringify([t.data, d.data, v.data, a.count]);
  }
  const statusView = (s: { id: string; newDue: string; slackDays: number; status: string }[]) =>
    s.map((t) => [t.id, t.newDue, t.slackDays, t.status]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));

  beforeAll(async () => {
    const ids = { couple: await h.createUser("couple"), planner: await h.createUser("planner"), family: await h.createUser("family") };
    // The Priya & Rahul fixture, built through the same template + activation path as the seed.
    const owners = Object.fromEntries(OWNER_SLOTS.map((s) => [s, { key: s, name: s }])) as Parameters<typeof buildPlanFromTemplate>[0]["owners"];
    const plan = buildPlanFromTemplate({ weddingDate: "2027-02-14", eventKeys: ["haldi", "mehendi", "sangeet", "reception"], guestCount: 300, owners, fixture: true });
    const { data, error } = await h.admin.rpc("create_wedding_with_plan", { p: {
      coupleNames: "Test & Fixture", partnerA: "A", partnerB: "B", city: "Jaipur", weddingDate: "2027-02-14", guestCount: 300, budgetInr: 0,
      planningMode: "DIY / Family-led", hasPlanner: true, templateVersion: TEMPLATE_VERSION,
      memberships: [
        { userId: ids.couple, role: "Couple", displayName: "A", personKey: "priya" },
        { userId: ids.planner, role: "Planner", displayName: "P", personKey: "meera" },
        { userId: ids.family, role: "Family", displayName: "F", personKey: "sunita" },
      ],
      events: plan.events, items: plan.items.map((i) => ({ ...i, decision: "accepted" })),
    } as unknown as Json });
    if (error) throw error;
    const created = data as { weddingId: string; generationId: string };
    w = created.weddingId;
    weddingIds.push(w);
    const act = await h.admin.rpc("activate_plan", { p_generation: created.generationId, p_actor: ids.couple });
    if (act.error) throw act.error;
    [couple, planner, family] = await Promise.all([h.signIn("couple"), h.signIn("planner"), h.signIn("family")]);
    couple2 = await h.signIn("couple"); // a second session for the same couple (one code at a time per user)
  }, 90_000);

  afterAll(() => h.cleanup(weddingIds));

  it("previews ANY task's real impact from the database, and writes nothing", async () => {
    const before = await snapshot();
    const r = await previewTaskChange(couple.client, w, { taskKey: "rsvp", newDate: "2027-01-15" }); // +5
    if (!r.ok) throw new Error(r.error);
    const moved = r.change.impact.filter((t) => t.shiftDays > 0).map((t) => t.id).sort();
    expect(moved).toEqual(["caterer-payment", "catering-count", "rsvp"]); // rsvp's own dependents, not the printing chain
    expect(r.change.options).toEqual([]); // honest fallback: no options for this task yet
    expect(r.change.reasons["catering-count"]).toMatch(/Waits on “RSVP Closure”/);
    expect(await snapshot()).toBe(before);
  });

  it("golden: printing 10 → 17 Dec gives −5 / −4 / −2 / +1 from database data, with the three options", async () => {
    const r = await previewTaskChange(couple.client, w, { taskKey: "printing", newDate: "2026-12-17" });
    if (!r.ok) throw new Error(r.error);
    const t = (id: string) => r.change.impact.find((x) => x.id === id);
    expect([t("dispatch"), t("rsvp"), t("catering-count"), t("caterer-payment")].map((x) => [x?.slackDays, x?.status]))
      .toEqual([[-5, "Conflict"], [-4, "Conflict"], [-2, "Conflict"], [1, "At Risk"]]);
    expect(t("printing")?.status).toBe("Delayed");
    expect(r.change.options.map((o) => o.id)).toEqual(["expedite", "digital-priority", "move-rsvp"]);
  });

  it("refuses approval from the planner and family, and a stale version from the couple; nothing changes", async () => {
    const before = await snapshot();
    const input = { taskKey: "printing", newDate: "2026-12-17", optionId: "digital-priority", expectedVersion: 1 };
    expect(await approveTaskChange(h.admin, planner.client, await auth(planner), input)).toMatchObject({ ok: false });
    expect(await approveTaskChange(h.admin, family.client, await auth(family), input)).toMatchObject({ ok: false });
    expect(await approveTaskChange(h.admin, couple.client, await auth(couple), { ...input, expectedVersion: 99 })).toMatchObject({ ok: false, error: expect.stringMatching(/changed since you previewed/) });
    expect(await approveTaskChange(h.admin, couple.client, await auth(couple), { ...input, optionId: "made-up" })).toMatchObject({ ok: false });
    expect(await snapshot()).toBe(before);
  });

  let preview: Awaited<ReturnType<typeof previewTaskChange>>;
  let winner = "";
  it("two conflicting approvals at once: exactly one applies, the other is told it's stale", async () => {
    const previews = {
      "digital-priority": await previewTaskChange(couple.client, w, { taskKey: "printing", newDate: "2026-12-17", optionId: "digital-priority" }),
      expedite: await previewTaskChange(couple.client, w, { taskKey: "printing", newDate: "2026-12-17", optionId: "expedite" }),
    };
    const [a, b] = await Promise.all([
      approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "printing", newDate: "2026-12-17", optionId: "digital-priority", expectedVersion: 1 }),
      approveTaskChange(h.admin, couple2.client, await auth(couple2), { taskKey: "printing", newDate: "2026-12-17", optionId: "expedite", expectedVersion: 1 }),
    ]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    winner = a.ok ? "digital-priority" : "expedite";
    preview = previews[winner as keyof typeof previews];
    const loser = a.ok ? b : a;
    expect(loser).toMatchObject({ ok: false, error: expect.stringMatching(/changed since you previewed/) });
    const { data } = await h.admin.from("audit_events").select("action, entity_key, schedule_version, details").eq("wedding_id", w);
    expect(data).toHaveLength(1);
    expect(data?.[0]).toMatchObject({ action: "schedule_change_approved", entity_key: "printing", schedule_version: 2, details: { optionId: winner, from: "2026-12-10", to: "2026-12-17" } });
  });

  it("after approval every reader (both couple sessions, planner) sees exactly the previewed schedule", async () => {
    if (!preview.ok) throw new Error(preview.error);
    const option = preview.change.options.find((o) => o.id === winner)!;
    for (const s of [couple, couple2, planner]) {
      const plan = await loadPlan(s.client, w);
      expect(statusView(plan.schedule)).toEqual(statusView(preview.change.preview));
      if (winner === "digital-priority") {
        expect(plan.schedule.filter((t) => t.status === "Conflict")).toEqual([]); // clears every conflict
        expect(plan.dependencies.map((d) => d.id)).not.toContain("d5"); // its removed edge is gone
      } else {
        expect(plan.schedule.find((t) => t.id === "printing")?.newDue).toBe("2026-12-12"); // expedited to a 2-day slip
      }
      expect(plan.scheduleVersion).toBe(2);
      expect(plan.lastChange).toMatchObject({ taskKey: "printing", optionTitle: option.title });
    }
    const fam = await loadPlan(family.client, w);
    expect(fam.lastChange).toBeNull(); // Family doesn't see wedding-wide history
  });

  it("Modify: changed numbers are validated, previewed, and the approval records them as modified", async () => {
    const version = (await loadPlan(couple.client, w)).scheduleVersion;
    const bad = await previewTaskChange(couple.client, w, { taskKey: "printing", newDate: "2026-12-24", optionId: "expedite", modification: { delayDays: 50 } });
    expect(bad).toMatchObject({ ok: false });
    const modified = await previewTaskChange(couple.client, w, { taskKey: "printing", newDate: "2026-12-24", optionId: "expedite", modification: { delayDays: 3 } });
    if (!modified.ok) throw new Error(modified.error);
    expect(modified.change).toMatchObject({ modified: true });
    const savedDue = modified.change.task.due; // 17 Dec or 12 Dec depending on who won the race
    expect(modified.change.preview.find((t) => t.id === "printing")?.newDue).toBe(savedDue === "2026-12-17" ? "2026-12-20" : "2026-12-15"); // + expedited 3 days
    const ok = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "printing", newDate: "2026-12-24", optionId: "expedite", modification: { delayDays: 3 }, expectedVersion: version });
    expect(ok).toMatchObject({ ok: true, scheduleVersion: version + 1 });
    const { data } = await h.admin.from("audit_events").select("details").eq("wedding_id", w).eq("schedule_version", version + 1).single();
    expect(data?.details).toMatchObject({ optionId: "expedite", modified: true, adjustments: { delayDays: 3 } });
  });

  it("a task without options can still be approved as-is", async () => {
    const version = (await loadPlan(couple.client, w)).scheduleVersion;
    const r = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "photographer", newDate: "2026-11-27", optionId: null, expectedVersion: version });
    expect(r).toMatchObject({ ok: true });
    expect((await loadPlan(couple.client, w)).tasks.find((t) => t.id === "photographer")?.due).toBe("2026-11-27");
  });

  describe("over HTTP", () => {
    let up = false;
    beforeAll(async () => { up = await h.appUp(); });
    it("serves the preview to the couple (and view-only to the planner), redirects the old demo link, and every screen renders the saved dates", async ({ skip }) => {
      if (!up) skip();
      expect((await h.get("/replan/rsvp?date=2027-01-15", couple.cookie)).status).toBe(200);
      expect((await h.get("/replan/rsvp?date=2027-01-15", planner.cookie)).status).toBe(200); // view-only (approval is refused server-side, tested above)
      expect((await h.get("/replan/rsvp?date=2027-01-15", family.cookie)).headers.get("location")).toContain("/my-tasks");
      expect((await h.get("/replan/printing-delay", couple.cookie)).headers.get("location")).toMatch(/\/replan\/printing\?date=2026-12-2\d/);
      for (const path of ["/dashboard", "/timeline", "/graph", "/tasks", "/tasks/printing"]) {
        const res = await h.get(path, couple.cookie);
        expect(res.status, path).toBe(200);
        const html = await res.text();
        expect(html.includes("20 Dec") || html.includes("15 Dec"), path).toBe(true); // printing's saved date after the expedited change
      }
    });
  });
});
