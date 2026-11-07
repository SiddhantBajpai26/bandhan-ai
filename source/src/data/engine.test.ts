import { describe, expect, it } from "vitest";
import { computeSchedule } from "./engine";
import { dependencies, printingDelay, tasks } from "./wedding";

const get = (s: ReturnType<typeof computeSchedule>, id: string) => s.find((t) => t.id === id)!;

describe("printing delay of 7 days (PRD seeded scenario)", () => {
  const s = computeSchedule(tasks, dependencies, { taskId: "printing", delayDays: 7 });

  it("Invitation Dispatch is Conflict with -5 days slack", () => {
    expect(get(s, "dispatch")).toMatchObject({ status: "Conflict", slackDays: -5 });
  });
  it("RSVP Closure is Conflict with -4 days slack", () => {
    expect(get(s, "rsvp")).toMatchObject({ status: "Conflict", slackDays: -4 });
  });
  it("Final Catering Count is Conflict with -2 days slack", () => {
    expect(get(s, "catering-count")).toMatchObject({ status: "Conflict", slackDays: -2 });
  });
  it("Caterer Final Payment is At Risk with +1 day slack", () => {
    expect(get(s, "caterer-payment")).toMatchObject({ status: "At Risk", slackDays: 1 });
  });
  it("Printing itself is Delayed", () => {
    expect(get(s, "printing").status).toBe("Delayed");
  });
});

describe("baseline plan has no conflicts", () => {
  it("no task is Conflict or At Risk before any change", () => {
    const s = computeSchedule(tasks, dependencies);
    expect(s.filter((t) => t.status === "Conflict" || t.status === "At Risk")).toEqual([]);
  });
});

describe("approving the digital-invitations option", () => {
  it("removes all conflicts", () => {
    const opt = printingDelay.options.find((o) => o.id === "digital-priority")!;
    const s = computeSchedule(tasks, dependencies, { taskId: "printing", delayDays: 7 }, opt.adjustments);
    expect(s.filter((t) => t.status === "Conflict")).toEqual([]);
  });
});

// ---- Hardening: malformed graphs fail with a clear GraphError; edge cases behave predictably ----
import { GraphError, validateGraph } from "./engine";
import type { Dependency, Task } from "./types";

const task = (id: string, start: string, due: string, deadline: string, extra: Partial<Task> = {}): Task => ({
  id, title: id, category: "Test", milestone: "Test", ownerId: "priya", start, due, deadline,
  baseStatus: "not_started", priority: "Medium", description: "", ...extra,
});
const edge = (id: string, from: string, to: string): Dependency => ({ id, from, to, reason: "test" });
const code = (fn: () => unknown) => {
  try { fn(); } catch (e) { return e instanceof GraphError ? e.code : `not a GraphError: ${String(e)}`; }
  return "no error";
};

describe("engine rejects malformed graphs instead of crashing", () => {
  const a = task("a", "2027-01-01", "2027-01-05", "2027-01-10");
  const b = task("b", "2027-01-05", "2027-01-08", "2027-01-12");
  const c = task("c", "2027-01-08", "2027-01-10", "2027-01-15");

  it("cycle", () => {
    expect(code(() => computeSchedule([a, b, c], [edge("1", "a", "b"), edge("2", "b", "c"), edge("3", "c", "a")]))).toBe("CYCLE");
  });
  it("missing node (edge endpoint not in the plan)", () => {
    expect(code(() => computeSchedule([a, b], [edge("1", "a", "ghost")]))).toBe("UNKNOWN_TASK");
  });
  it("change on an unknown task", () => {
    expect(code(() => computeSchedule([a, b], [], { taskId: "ghost", delayDays: 3 }))).toBe("UNKNOWN_TASK");
  });
  it("self-edge and duplicate edges", () => {
    expect(code(() => validateGraph([a], [edge("1", "a", "a")]))).toBe("SELF_EDGE");
    expect(code(() => validateGraph([a, b], [edge("1", "a", "b"), edge("2", "a", "b")]))).toBe("DUPLICATE_EDGE");
  });
  it("duplicate task ids and invalid dates", () => {
    expect(code(() => validateGraph([a, a], []))).toBe("DUPLICATE_TASK");
    expect(code(() => validateGraph([task("x", "2027-02-30", "2027-03-01", "2027-03-02")], []))).toBe("INVALID_DATE");
    expect(code(() => validateGraph([task("x", "2027-03-05", "2027-03-01", "2027-03-09")], []))).toBe("START_AFTER_DUE");
  });
  it("non-integer, non-finite or huge delays", () => {
    for (const delayDays of [1.5, Number.NaN, Number.POSITIVE_INFINITY, 400]) {
      expect(code(() => computeSchedule([a, b], [edge("1", "a", "b")], { taskId: "a", delayDays }))).toBe("INVALID_DELAY");
    }
  });
  it("rows from another wedding", () => {
    expect(code(() => validateGraph([{ ...a, weddingId: "w1" }, { ...b, weddingId: "w2" }], [], "w1"))).toBe("WRONG_WEDDING");
  });
  it("gives a readable message naming the problem", () => {
    expect(() => computeSchedule([a, b], [edge("1", "a", "b"), edge("2", "b", "a")])).toThrow(/loop involving: a, b/);
  });
});

describe("engine edge cases", () => {
  it("gap: a successor absorbs the slack between its start and the predecessor's due date", () => {
    const p = task("p", "2027-01-01", "2027-01-05", "2027-01-30");
    const q = task("q", "2027-01-08", "2027-01-10", "2027-01-30"); // 3-day gap after p
    const s = computeSchedule([p, q], [edge("1", "p", "q")], { taskId: "p", delayDays: 5 });
    expect(s.find((t) => t.id === "q")).toMatchObject({ shiftDays: 2, newDue: "2027-01-12" });
  });
  it("branch + join: a task fed by two delayed paths takes the larger shift", () => {
    const root = task("root", "2027-01-01", "2027-01-05", "2027-02-28");
    const fast = task("fast", "2027-01-05", "2027-01-06", "2027-02-28");
    const slow = task("slow", "2027-01-09", "2027-01-10", "2027-02-28"); // 4-day gap absorbs part of the delay
    const join = task("join", "2027-01-08", "2027-01-12", "2027-02-28");
    const s = computeSchedule([root, fast, slow, join], [edge("1", "root", "fast"), edge("2", "root", "slow"), edge("3", "fast", "join"), edge("4", "slow", "join")], { taskId: "root", delayDays: 6 });
    const get = (id: string) => s.find((t) => t.id === id);
    expect(get("fast")?.shiftDays).toBe(6);
    expect(get("slow")?.shiftDays).toBe(2);
    expect(get("join")?.shiftDays).toBe(4); // via fast: 6 − 2-day gap = 4; via slow: 2 − 0 = 2 → keeps 4
  });
  it("negative delay (finished early) moves only that task; successors never move earlier", () => {
    const p = task("p", "2027-01-01", "2027-01-05", "2027-01-30");
    const q = task("q", "2027-01-05", "2027-01-10", "2027-01-30");
    const s = computeSchedule([p, q], [edge("1", "p", "q")], { taskId: "p", delayDays: -2 });
    expect(s.find((t) => t.id === "p")).toMatchObject({ newDue: "2027-01-03", status: "On Track" });
    expect(s.find((t) => t.id === "q")).toMatchObject({ shiftDays: 0, newDue: "2027-01-10", affected: false });
  });
  it("completed tasks stay Done even when a delay flows through them", () => {
    const p = task("p", "2027-01-01", "2027-01-05", "2027-01-06");
    const q = task("q", "2027-01-05", "2027-01-10", "2027-01-11", { baseStatus: "done" });
    const s = computeSchedule([p, q], [edge("1", "p", "q")], { taskId: "p", delayDays: 5 });
    expect(s.find((t) => t.id === "q")?.status).toBe("Done");
  });
});
