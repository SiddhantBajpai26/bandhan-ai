import { createServerFn } from "@tanstack/react-start";

// Thin wrappers: identity from the session cookie, all checks in records.server.ts.
async function ctx() {
  const { getSupabaseServerClient } = await import("@/integrations/supabase/server.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { loadAuthContext } = await import("./auth.server");
  return { admin: supabaseAdmin, auth: await loadAuthContext(getSupabaseServerClient()), r: await import("./records.server") };
}

export const saveVendor = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, r } = await ctx();
    return r.saveVendor(admin, auth, data);
  });

export const deleteVendor = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, r } = await ctx();
    return r.deleteVendor(admin, auth, data);
  });

export const saveGuest = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, r } = await ctx();
    return r.saveGuest(admin, auth, data);
  });

export const deleteGuest = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, r } = await ctx();
    return r.deleteGuest(admin, auth, data);
  });

export const saveBudgetLine = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, r } = await ctx();
    return r.saveBudgetLine(admin, auth, data);
  });

export const deleteBudgetLine = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, r } = await ctx();
    return r.deleteBudgetLine(admin, auth, data);
  });

export const saveEventDetails = createServerFn({ method: "POST" })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { admin, auth, r } = await ctx();
    return r.saveEventDetails(admin, auth, data);
  });
