import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Pages call these after their computed data is already on screen; a slow or failed model never blocks them.
async function ctx() {
  const { getSupabaseServerClient } = await import("@/integrations/supabase/server.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { loadAuthContext } = await import("./auth.server");
  const db = getSupabaseServerClient();
  return { db, admin: supabaseAdmin, auth: await loadAuthContext(db), ai: await import("./ai.server") };
}
const force = z.object({ force: z.boolean().optional() });

export const getBriefing = createServerFn({ method: "POST" })
  .validator((d: unknown) => force.parse(d ?? {}))
  .handler(async ({ data }) => {
    const { db, admin, auth, ai } = await ctx();
    return ai.getBriefing(admin, db, auth, { force: !!data.force });
  });

export const getImpactInsight = createServerFn({ method: "POST" })
  .validator((d: unknown) => force.extend({ taskKey: z.string().max(64), newDate: z.string().max(10) }).parse(d))
  .handler(async ({ data }) => {
    const { db, admin, auth, ai } = await ctx();
    return ai.getImpactInsight(admin, db, auth, data);
  });

export const ensurePlanReasons = createServerFn({ method: "POST" })
  .validator((d: unknown) => force.parse(d ?? {}))
  .handler(async ({ data }) => {
    const { admin, auth, ai } = await ctx();
    return ai.ensurePlanReasons(admin, auth, { force: !!data.force });
  });

export const getPlannerBriefing = createServerFn({ method: "POST" })
  .validator((d: unknown) => force.parse(d ?? {}))
  .handler(async ({ data }) => {
    const { db, admin, auth, ai } = await ctx();
    return ai.getPlannerBriefing(admin, db, auth, { force: !!data.force });
  });

/** Planner asks Gemini to draft a request. Returns text only; the planner edits and sends it herself. */
export const draftPlannerRequest = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ intent: z.string().max(300), affects: z.array(z.string().max(64)).max(20), reviseId: z.string().uuid().optional() }).parse(d))
  .handler(async ({ data }) => {
    const { db, admin, auth, ai } = await ctx();
    return ai.draftPlannerRequest(admin, db, auth, data);
  });

export const getAiUsage = createServerFn({ method: "GET" }).handler(async () => {
  const { admin, auth, ai } = await ctx();
  return ai.getAiUsage(admin, auth);
});
