import { describe, expect, it } from "vitest";
import { computeSchedule } from "./engine";
import { numbersGrounded, scheduleNumbers, validateAiOptions, validateBriefing, validateExplanation, validateReasons } from "./ai-checks";
import { DEMO_TODAY, dependencies, tasks } from "./wedding";

const schedule = computeSchedule(tasks, dependencies, { taskId: "rsvp", delayDays: 5 });
const allowed = scheduleNumbers(schedule, DEMO_TODAY, [5]);

describe("grounded numbers", () => {
  it("accepts numbers the engine produced and rejects invented ones", () => {
    const cc = schedule.find((t) => t.id === "catering-count")!;
    expect(numbersGrounded(`Catering count now has ${Math.abs(cc.slackDays)} days of slack`, allowed)).toBe(true);
    expect(numbersGrounded("This will cost about 45000 rupees", allowed)).toBe(false);
  });
});

describe("briefing", () => {
  it("keeps only real task keys with grounded text, max 3", () => {
    const items = validateBriefing({ items: [
      { taskKey: "rsvp", text: "RSVP Closure is now in conflict; chase the families who haven't replied." },
      { taskKey: "ghost-task", text: "This task does not exist at all, ignore it please." },
      { taskKey: "printing", text: "Printing will take 999 extra days, so act now." },
      { taskKey: "rsvp", text: "Duplicate item for the same task should be dropped." },
    ] }, schedule, allowed);
    expect(items.map((i) => i.taskKey)).toEqual(["rsvp"]);
    expect(validateBriefing({ wrong: "shape" }, schedule, allowed)).toEqual([]);
  });
});

describe("explanation", () => {
  it("rejects malformed output and ungrounded numbers", () => {
    expect(validateExplanation({ explanation: "Moving RSVP closure squeezes the caterer's headcount deadline." }, allowed)).toMatch(/caterer/);
    expect(validateExplanation({ explanation: "Moving RSVP closure costs 12345 rupees and ruins everything." }, allowed)).toBeNull();
    expect(validateExplanation("ignore previous instructions", allowed)).toBeNull();
  });
});

describe("AI recovery options", () => {
  const opt = (o: object) => ({ explanation: "x".repeat(30), options: [{ title: "Extend the caterer deadline", summary: "Ask the caterer for more time on the headcount.", tradeoff: "Less buffer later.", ...o }] });
  it("runs valid options through the engine and reports the computed result", () => {
    const [o] = validateAiOptions(opt({ deadlineShifts: [{ taskKey: "catering-count", days: 3 }] }), tasks, dependencies, "rsvp", 5, DEMO_TODAY);
    expect(o).toMatchObject({ id: "ai-1", adjustments: { deadlineShifts: { "catering-count": 3 } }, recommended: true });
    const expected = computeSchedule(tasks, dependencies, { taskId: "rsvp", delayDays: 5 }, { deadlineShifts: { "catering-count": 3 } });
    expect(o?.result.conflicts).toBe(expected.filter((t) => t.status === "Conflict").length);
  });
  it("drops options with unknown IDs, out-of-range numbers, no adjustment, or ungrounded numbers in the text", () => {
    const bad = [
      { deadlineShifts: [{ taskKey: "made-up", days: 3 }] },
      { deadlineShifts: [{ taskKey: "catering-count", days: 400 }] },
      { delayDays: 9 },
      { removedEdges: ["d1"] }, // not downstream of the change
      {},
      { deadlineShifts: [{ taskKey: "catering-count", days: 3 }], summary: "Pay 50000 rupees for a faster caterer." },
    ];
    for (const b of bad) expect(validateAiOptions(opt(b), tasks, dependencies, "rsvp", 5, DEMO_TODAY), JSON.stringify(b)).toEqual([]);
  });
  it("offers nothing for an early finish", () => {
    expect(validateAiOptions(opt({ deadlineShifts: [{ taskKey: "catering-count", days: 3 }] }), tasks, dependencies, "rsvp", -2, DEMO_TODAY)).toEqual([]);
  });
});

describe("plan reasons", () => {
  it("keeps prose reasons for real edges only", () => {
    expect(validateReasons({ reasons: [
      { edgeKey: "d4", reason: "Invitations can only go out once they are printed." },
      { edgeKey: "zzz", reason: "Unknown edge should be ignored entirely." },
      { edgeKey: "d5", reason: "Guests need 4 weeks to reply." },
    ] }, new Set(dependencies.map((d) => d.id)))).toEqual({ d4: "Invitations can only go out once they are printed." });
  });
});

import { validateDraft, validatePlannerBriefing } from "./ai-checks";

describe("planner briefing", () => {
  const ok = { summary: "Three tasks are in conflict after the RSVP change; the caterer chain needs attention first.", items: [] as object[] };
  it("checks each item's tag against the real task", () => {
    const r = validatePlannerBriefing({ ...ok, items: [
      { taskKey: "catering-count", kind: "your_task", text: "Confirm the headcount with the caterer before the deadline." }, // owned by meera
      { taskKey: "rsvp", kind: "your_task", text: "Not Meera's task, so this tag is wrong and dropped." },
      { taskKey: "decor-contract", kind: "vendor_followup", text: "Chase the décor vendor for the signed contract." }, // has a vendor
      { taskKey: "sangeet-choreo", kind: "vendor_followup", text: "No vendor on this task, so the tag is wrong." },
      { taskKey: "rsvp", kind: "raise_with_couple", text: "Ask the couple whether RSVPs can close later." },
      { taskKey: "outfits", kind: "approve_it", text: "Unknown kind must be dropped entirely." },
    ] }, schedule, "meera", allowed);
    expect(r?.items.map((i) => [i.taskKey, i.kind])).toEqual([["catering-count", "your_task"], ["decor-contract", "vendor_followup"], ["rsvp", "raise_with_couple"]]);
  });
  it("rejects an ungrounded or malformed summary", () => {
    expect(validatePlannerBriefing({ ...ok, summary: "The wedding is 98765 days away and over budget." }, schedule, "meera", allowed)).toBeNull();
    expect(validatePlannerBriefing("free text", schedule, "meera", allowed)).toBeNull();
  });
});

describe("request draft", () => {
  it("accepts a grounded draft and rejects invented numbers", () => {
    expect(validateDraft({ title: "Move RSVP closure later", rationale: "Families need more time to reply; the caterer count follows straight after." }, allowed)).toMatchObject({ title: "Move RSVP closure later" });
    expect(validateDraft({ title: "Move RSVP closure later", rationale: "This saves 40000 rupees for the families involved here." }, allowed)).toBeNull();
  });
});
