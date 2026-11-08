import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

async function ctx() {
  const { getSupabaseServerClient } = await import("@/integrations/supabase/server.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { loadAuthContext } = await import("./auth.server");
  const db = getSupabaseServerClient();
  return { db, admin: supabaseAdmin, auth: await loadAuthContext(db), m: await import("./messages.server") };
}

/** Follow-ups for an approved change: drafted on first open (AI or standard message), then read back. */
export const getChangeMessages = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ version: z.number().int().min(1), retryAi: z.boolean().optional() }).parse(d))
  .handler(async ({ data }) => {
    const { db, admin, auth, m } = await ctx();
    return m.ensureChangeMessages(admin, db, auth, data.version, { retryAi: !!data.retryAi });
  });

export const editMessage = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, m } = await ctx();
    return m.editMessage(admin, auth, data);
  });

/** Approve / dismiss / reopen. Approval records the couple's consent; nothing is sent. */
export const decideMessage = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, m } = await ctx();
    return m.decideMessage(admin, auth, data);
  });
