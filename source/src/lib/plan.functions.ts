import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Kept here (not in plan.server.ts) so the browser bundle never imports server-only code.
const scenarioSchema = z.object({
  change: z.object({ taskId: z.string().max(64), delayDays: z.number() }).optional(),
  optionId: z.string().max(64).optional(),
});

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

/** What-if schedule, computed on the server. Read-only. */
export const getSchedule = createServerFn({ method: "GET" })
  .validator((data: unknown) => scenarioSchema.parse(data))
  .handler(async ({ data }) => {
    const { db, auth, plan } = await ctx();
    if (!auth?.membership) return { ok: false as const, error: "Please sign in again." };
    return plan.previewSchedule(db, auth.membership.weddingId, data);
  });
