import { describe, expect, it } from "vitest";
import { computeSchedule, validateGraph } from "./engine";
import { buildPlanFromTemplate, OWNER_SLOTS, type ProposedEdge, type ProposedTask } from "./plan-template";
import type { Dependency, Task } from "./types";
import { dependencies, events, tasks } from "./wedding";

const owners = Object.fromEntries(OWNER_SLOTS.map((s) => [s, { key: s, name: s }])) as Parameters<typeof buildPlanFromTemplate>[0]["owners"];
const toTasks = (items: ReturnType<typeof buildPlanFromTemplate>["items"]): Task[] =>
  items.filter((i) => i.kind === "task").map((i) => {
    const p = i.payload as ProposedTask;
    return { id: p.key, title: p.title, category: p.category, milestone: p.milestone, ownerId: p.ownerKey, start: p.start, due: p.due, deadline: p.deadline, baseStatus: p.baseStatus, priority: p.priority, description: p.description };
  });
const toEdges = (items: ReturnType<typeof buildPlanFromTemplate>["items"]): Dependency[] =>
  items.filter((i) => i.kind === "dependency").map((i) => { const p = i.payload as ProposedEdge; return { id: p.key, from: p.from, to: p.to, reason: p.reason }; });

describe("plan template", () => {
  it("fixture mode reproduces the seed exactly, so the golden scenario holds on generated data", () => {
    const { events: ev, items } = buildPlanFromTemplate({ weddingDate: "2027-02-14", eventKeys: events.map((e) => e.id), guestCount: 300, owners, fixture: true });
    expect(ev.map((e) => [e.key, e.date, e.guestCount, e.venue])).toEqual(events.map((e) => [e.id, e.date, e.guestCount, e.venue]));
    const t = toTasks(items);
    expect(t).toHaveLength(17);
    expect(toEdges(items)).toHaveLength(10);
    const s = computeSchedule(t, toEdges(items), { taskId: "printing", delayDays: 7 });
    const slack = (id: string) => s.find((x) => x.id === id)?.slackDays;
    expect([slack("dispatch"), slack("rsvp"), slack("catering-count"), slack("caterer-payment")]).toEqual([-5, -4, -2, 1]);
    expect(t.map((x) => x.baseStatus)).toEqual(tasks.map((x) => x.baseStatus));
    expect(t.map((x) => x.description)).toEqual(tasks.map((x) => x.description));
  });

  it("shifts every event, task and milestone by the wedding-date offset", () => {
    const { events: ev, items } = buildPlanFromTemplate({ weddingDate: "2027-03-14", eventKeys: events.map((e) => e.id), guestCount: 150, owners });
    expect(ev.find((e) => e.key === "wedding")).toMatchObject({ date: "2027-03-14", guestCount: 150, venue: "" });
    expect(ev.find((e) => e.key === "haldi")).toMatchObject({ date: "2027-03-11", guestCount: 40 }); // seed: 3 days before, 80/300 guests
    expect(ev.find((e) => e.key === "reception")?.date).toBe("2027-03-15");
    const printing = toTasks(items).find((t) => t.id === "printing");
    expect(printing).toMatchObject({ due: "2027-01-07", baseStatus: "not_started" }); // seed 10 Dec + 28 days
    expect(items.find((i) => i.key === "m2")?.payload).toMatchObject({ due: "2027-01-12" });
  });

  it("uses vendor-neutral wording with the couple's own numbers for new weddings", () => {
    const { items } = buildPlanFromTemplate({ weddingDate: "2027-03-14", eventKeys: events.map((e) => e.id), guestCount: 150, owners });
    const text = JSON.stringify(items);
    for (const seedOnly of ["Kalamkari", "Rajwada", "Genda Phool", "Lens & Light", "Sheesh Bagh", "Heena", "300", "Blocked until"]) {
      expect(text).not.toContain(seedOnly);
    }
    expect(items.find((i) => i.key === "guest-list")?.payload).toMatchObject({ description: "Consolidate both families' lists into one master list of ~150 guests." });
  });

  it("drops tasks for events not hosted, always keeps the Wedding event, and stays a valid graph", () => {
    const { events: ev, items } = buildPlanFromTemplate({ weddingDate: "2027-12-01", eventKeys: ["sangeet"], guestCount: 100, owners });
    expect(ev.map((e) => e.key)).toEqual(["sangeet", "wedding"]);
    const keys = toTasks(items).map((t) => t.id);
    expect(keys).toContain("sangeet-choreo");
    expect(keys).not.toContain("haldi-setup");
    expect(keys).not.toContain("mehendi-artist");
    expect(() => validateGraph(toTasks(items), toEdges(items))).not.toThrow();
  });

  it("assigns each template owner slot to the wedding's own person", () => {
    const { items } = buildPlanFromTemplate({ weddingDate: "2027-02-14", eventKeys: [], guestCount: 300, owners: { ...owners, meera: { key: "priya", name: "Asha (couple)" } } });
    expect(items.find((i) => i.key === "catering-count")?.payload).toMatchObject({ ownerKey: "priya", ownerName: "Asha (couple)" });
    expect(dependencies.length).toBe(10);
  });
});
