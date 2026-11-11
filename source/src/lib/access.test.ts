import { describe, expect, it } from "vitest";
import { canAccess, decideAccess, homeFor, type AuthContext, type WeddingRole } from "./access";

const member = (role: WeddingRole): AuthContext => ({
  userId: "u1", email: "a@b.co", fullName: "A B",
  membership: { weddingId: "w1", role, displayName: "A B", personKey: null },
});

describe("decideAccess", () => {
  it("sends anyone without a session to sign in", () => {
    expect(decideAccess(null, "/dashboard")).toEqual({ status: "signin" });
  });
  it("sends a signed-in user with no wedding to the no-wedding page", () => {
    expect(decideAccess({ ...member("Couple"), membership: null }, "/dashboard")).toEqual({ status: "no-wedding" });
  });
  it("blocks wrong-role paths and points to the role's home", () => {
    expect(decideAccess(member("Family"), "/dashboard")).toEqual({ status: "forbidden", home: "/my-tasks" });
    expect(decideAccess(member("Planner"), "/dashboard")).toEqual({ status: "forbidden", home: "/planner" });
    expect(decideAccess(member("Planner"), "/budget").status).toBe("ok"); // view-only
    expect(decideAccess(member("Couple"), "/planner")).toEqual({ status: "forbidden", home: "/dashboard" });
  });
  it("allows the role's own screens", () => {
    expect(decideAccess(member("Family"), "/my-tasks").status).toBe("ok");
    expect(decideAccess(member("Planner"), "/planner").status).toBe("ok");
    expect(decideAccess(member("Partner"), "/approvals").status).toBe("ok");
  });
});

describe("canAccess", () => {
  it("treats /tasks/ as detail pages only and ignores trailing slashes", () => {
    expect(canAccess("Family", "/tasks/printing")).toBe(true);
    expect(canAccess("Family", "/tasks")).toBe(false);
    expect(canAccess("Planner", "/graph/")).toBe(true);
    expect(canAccess("Planner", "/graphs")).toBe(false);
    expect(canAccess("Planner", "/replan/rsvp")).toBe(true); // view-only impact preview
    expect(canAccess("Family", "/replan/rsvp")).toBe(false);
  });
  it("homes each role", () => {
    expect([homeFor("Couple"), homeFor("Partner"), homeFor("Family"), homeFor("Planner")]).toEqual(["/dashboard", "/dashboard", "/my-tasks", "/planner"]);
  });
});
