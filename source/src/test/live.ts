// Helpers for live tests against the real Supabase project: throwaway users with real sessions (OTP minted
// by the admin API, so no email is sent), cookies captured like a browser, and cleanup afterwards.
import { loadEnv } from "vite";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { supabaseFetch } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

const env = loadEnv("development", process.cwd(), "");
export const live = {
  url: env["SUPABASE_URL"] ?? "",
  anonKey: env["SUPABASE_PUBLISHABLE_KEY"] ?? "",
  serviceKey: env["SUPABASE_SERVICE_ROLE_KEY"] ?? "",
  app: env["APP_URL"] || "http://localhost:8080",
};
export const liveEnabled = Boolean(live.url && live.anonKey && live.serviceKey);

export interface Session { client: SupabaseClient<Database>; cookie: string; userId: string; email: string }

export function liveHarness(prefix: string) {
  const run = Math.random().toString(36).slice(2, 8);
  const admin = createClient<Database>(live.url, live.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const userIds: string[] = [];
  const email = (who: string) => `bandhan-${prefix}-${run}-${who}@example.com`;

  async function createUser(who: string, fullName = `Test ${who}`) {
    const { data, error } = await admin.auth.admin.createUser({ email: email(who), email_confirm: true, user_metadata: { full_name: fullName } });
    if (error) throw error;
    userIds.push(data.user.id);
    return data.user.id;
  }

  async function signIn(who: string): Promise<Session> {
    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: email(who) });
    if (error) throw error;
    const jar = new Map<string, string>();
    const client = createServerClient<Database>(live.url, live.anonKey, {
      global: { fetch: supabaseFetch(live.anonKey) },
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (cs: { name: string; value: string }[]) => cs.forEach((c) => (c.value ? jar.set(c.name, c.value) : jar.delete(c.name))),
      },
    });
    const verified = await client.auth.verifyOtp({ email: email(who), token: data.properties.email_otp, type: "email" });
    if (verified.error || !verified.data.user) throw verified.error ?? new Error("no user");
    await new Promise((r) => setTimeout(r, 50));
    return { client, cookie: [...jar].map(([n, v]) => `${n}=${v}`).join("; "), userId: verified.data.user.id, email: email(who) };
  }

  async function cleanup(weddingIds: string[]) {
    if (weddingIds.length) await admin.from("weddings").delete().in("id", weddingIds);
    await Promise.all(userIds.map((id) => admin.auth.admin.deleteUser(id)));
  }

  const appUp = () => fetch(live.app).then((r) => r.ok, () => false);
  const get = (path: string, cookie?: string) => fetch(`${live.app}${path}`, { redirect: "manual", headers: cookie ? { cookie } : {} });

  return { admin, email, createUser, signIn, cleanup, appUp, get };
}
