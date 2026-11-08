import { createServerFn } from "@tanstack/react-start";

async function ctx() {
  const { getSupabaseServerClient } = await import("@/integrations/supabase/server.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { loadAuthContext } = await import("./auth.server");
  const db = getSupabaseServerClient();
  return { db, admin: supabaseAdmin, auth: await loadAuthContext(db), plan: await import("./plan.server") };
}

/** Onboarding answers → a real wedding, people/invitations, events and a draft plan. */
export const createWedding = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { admin, auth, plan } = await ctx();
    if (!auth) return { ok: false as const, error: "Please sign in again." };
    return plan.createWeddingFromOnboarding(admin, auth, data);
  });

export const getPlanReview = createServerFn({ method: "GET" }).handler(async () => {
  const { db, auth, plan } = await ctx();
  if (!auth?.membership || !["Couple", "Partner"].includes(auth.membership.role)) return null;
  return plan.loadReview(db, auth.membership.weddingId);
});

export const decidePlanItems = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { admin, auth, plan } = await ctx();
    return plan.decidePlanItems(admin, auth, data);
  });

export const editPlanItem = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { admin, auth, plan } = await ctx();
    return plan.editPlanItem(admin, auth, data);
  });

export const activatePlan = createServerFn({ method: "POST" }).handler(async () => {
  const { admin, auth, plan } = await ctx();
  return plan.activatePlan(admin, auth);
});

/** Preview a new date for any task: real impact from the database. Read-only. */
export const previewTaskChange = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { db, auth, plan } = await ctx();
    if (!auth?.membership || auth.membership.role === "Family") return { ok: false as const, error: "Please sign in again." };
    return plan.previewTaskChange(db, auth.membership.weddingId, data);
  });

/** Couple approves a previewed change: version-checked, atomic, audited. */
export const approveTaskChange = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { db, admin, auth, plan } = await ctx();
    return plan.approveTaskChange(admin, db, auth, data);
  });

/** Planner sends an approval request (shared with the couple via the database). */
export const submitPlannerProposal = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { admin, auth, plan } = await ctx();
    return plan.submitPlannerProposal(admin, auth, data);
  });

/** Couple decides on (or undoes) a planner request. */
export const decidePlannerProposal = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { admin, auth, plan } = await ctx();
    return plan.decidePlannerProposal(admin, auth, data);
  });

/** Planner revises a request the couple sent back; it returns to them as pending. */
export const revisePlannerProposal = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { admin, auth, plan } = await ctx();
    return plan.revisePlannerProposal(admin, auth, data);
  });

/** Mark a task done / reopen it. The database enforces: couple any task, others only their own. */
export const setTaskDone = createServerFn({ method: "POST" })
  .validator((data: unknown) => data)
  .handler(async ({ data }) => {
    const { admin, auth, plan } = await ctx();
    return plan.setTaskDone(admin, auth, data);
  });
