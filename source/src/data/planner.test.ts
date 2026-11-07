import { describe, expect, it } from "vitest";
import { canApprove, canUpdateTask, createProposal, demoAccounts, plannerTasks, roleHome, validateProposal } from "./planner";
import { tasks } from "./wedding";

describe("planner role", () => {
  it("Meera is a Planner on Priya and Rahul's wedding", () => {
    expect(demoAccounts.find((a) => a.personId === "meera")).toMatchObject({ role: "Planner", weddingId: "priya-rahul", userName: "Meera" });
  });
  it("routes planners to planner and couple/family to dashboard", () => {
    expect(roleHome("Planner")).toBe("/planner");
    expect(roleHome("Couple")).toBe("/dashboard");
    expect(roleHome("Family")).toBe("/dashboard");
  });
  it("only the couple can approve proposals", () => {
    expect(canApprove("Planner")).toBe(false);
    expect(canApprove("Family")).toBe(false);
    expect(canApprove("Couple")).toBe(true);
  });
  it("Meera's only outstanding seeded task is Final Catering Count", () => {
    expect(plannerTasks(tasks).map((t) => t.id)).toEqual(["catering-count"]);
  });
  it("Meera can update her own task but not Priya's", () => {
    expect(canUpdateTask("Planner", "meera", { ownerId: "meera" })).toBe(true);
    expect(canUpdateTask("Planner", "meera", { ownerId: "priya" })).toBe(false);
  });
  it("completed catering task is no longer outstanding", () => {
    expect(plannerTasks(tasks, ["catering-count"])).toEqual([]);
  });
  it("requires description rationale and valid affected tasks", () => {
    expect(validateProposal({ title: "", detail: "Reason", affects: ["catering-count"] })).toBeDefined();
    expect(validateProposal({ title: "Change", detail: "", affects: ["catering-count"] })).toBeDefined();
    expect(validateProposal({ title: "Change", detail: "Reason", affects: [] })).toBeDefined();
    expect(validateProposal({ title: "Change", detail: "Reason", affects: ["missing"] })).toBeDefined();
  });
  it("creates a Meera proposal without changing source tasks", () => {
    const before = JSON.stringify(tasks);
    const draft = { title: "Add tasting", detail: "Confirm menu", affects: ["catering-count"] };
    expect(validateProposal(draft)).toBeUndefined();
    expect(createProposal(draft, "test-request", "2026-11-06")).toMatchObject({ proposedBy: "meera", affects: ["catering-count"], id: "test-request" });
    expect(JSON.stringify(tasks)).toBe(before);
  });
});