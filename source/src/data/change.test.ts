import { describe, expect, it } from "vitest";
import { changeUpdates, modifiedAdjustments, recoveryOptionsFor } from "./change";
import { computeSchedule } from "./engine";
import { dependencies, printingDelay, tasks } from "./wedding";

describe("recovery options", () => {
  it("offers the three approved options, unchanged, for a slipped printing task", () => {
    const opts = recoveryOptionsFor(tasks, dependencies, "printing", 7);
    expect(opts.map((o) => [o.id, o.adjustments])).toEqual(printingDelay.options.map((o) => [o.id, o.adjustments]));
  });
  it("gives no options (honest fallback) for any other task, an early finish, or a missing edge", () => {
    expect(recoveryOptionsFor(tasks, dependencies, "rsvp", 5)).toEqual([]);
    expect(recoveryOptionsFor(tasks, dependencies, "printing", -3)).toEqual([]);
    expect(recoveryOptionsFor(tasks, dependencies.filter((d) => d.id !== "d5"), "printing", 7).map((o) => o.id)).toEqual(["expedite", "move-rsvp"]);
  });
  it("drops expedite when the slip is already no longer than the expedited delay", () => {
    expect(recoveryOptionsFor(tasks, dependencies, "printing", 2).map((o) => o.id)).toEqual(["digital-priority", "move-rsvp"]);
  });
});

describe("modify", () => {
  const [expedite, digital] = recoveryOptionsFor(tasks, dependencies, "printing", 7);
  it("changes only the option's own numbers, within range", () => {
    expect(modifiedAdjustments(expedite!, { delayDays: 4 })).toEqual({ ok: true, adjustments: { delayDays: 4 } });
    expect(modifiedAdjustments(digital!, { "deadlineShifts.dispatch": 10 })).toEqual({ ok: true, adjustments: { removedEdges: ["d5"], deadlineShifts: { dispatch: 10 } } });
    expect(modifiedAdjustments(expedite!, { delayDays: 9 })).toMatchObject({ ok: false });
    expect(modifiedAdjustments(digital!, { removedEdges: 1 })).toMatchObject({ ok: false });
    expect(modifiedAdjustments(digital!, { "deadlineShifts.rsvp": 3 })).toMatchObject({ ok: false });
    expect(printingDelay.options[1]!.adjustments).toEqual({ removedEdges: ["d5"], deadlineShifts: { dispatch: 7 } }); // contract untouched
  });
});

describe("approval writes", () => {
  it("after saving the new dates, the plain schedule shows exactly what the preview showed", () => {
    for (const option of [undefined, ...printingDelay.options]) {
      const { schedule: preview, updates, removedEdges } = changeUpdates(tasks, dependencies, "printing", 7, option?.adjustments);
      const saved = tasks.map((t) => {
        const u = updates.find((x) => x.key === t.id);
        return u ? { ...t, start: u.start, due: u.due, deadline: u.deadline, ...(u.flag ? { scheduleFlag: u.flag } : {}) } : t;
      });
      const after = computeSchedule(saved, dependencies.filter((d) => !removedEdges.includes(d.id)));
      expect(after.map((t) => [t.id, t.newDue, t.slackDays, t.status])).toEqual(preview.map((t) => [t.id, t.newDue, t.slackDays, t.status]));
    }
  });
  it("only writes tasks the change actually moves", () => {
    const { updates } = changeUpdates(tasks, dependencies, "printing", 7);
    expect(updates.map((u) => u.key).sort()).toEqual(["caterer-payment", "catering-count", "dispatch", "printing", "rsvp"]); // room-block: its 10-day gap absorbs the slip
  });
});
