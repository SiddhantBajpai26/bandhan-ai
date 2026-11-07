import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { decideAccess } from "./access";

async function currentAuth() {
  const { getSupabaseServerClient } = await import("@/integrations/supabase/server.server");
  const { loadAuthContext } = await import("./auth.server");
  return loadAuthContext(getSupabaseServerClient());
}

/** The signed-in user and their wedding role, or null. Identity comes only from the session cookie. */
export const getSessionContext = createServerFn({ method: "GET" }).handler(() => currentAuth());

/** Server-side gate for every signed-in (_app) screen. */
export const guardAppRoute = createServerFn({ method: "GET" })
  .validator((data: unknown) => z.object({ pathname: z.string().max(300) }).parse(data))
  .handler(async ({ data }) => {
    const access = decideAccess(await currentAuth(), data.pathname);
    if (access.status !== "ok") return access;
    // Same request: load the wedding plan with the caller's own client, so RLS filters what this role sees.
    const { getSupabaseServerClient } = await import("@/integrations/supabase/server.server");
    const { loadPlan } = await import("./plan.server");
    const plan = await loadPlan(getSupabaseServerClient(), access.auth.membership.weddingId);
    const couple = access.auth.membership.role === "Couple" || access.auth.membership.role === "Partner";
    if (couple && plan.planStatus === "draft") return { status: "review" as const };
    return { ...access, plan };
  });
