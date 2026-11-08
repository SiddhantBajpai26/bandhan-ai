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

/** The Priya & Rahul fixture wedding, built through the same template + activation path as the seed. */
export async function fixtureWedding(h: ReturnType<typeof liveHarness>, members: { userId: string; role: "Couple" | "Partner" | "Planner" | "Family"; personKey: string }[]) {
  const { buildPlanFromTemplate, OWNER_SLOTS, TEMPLATE_VERSION } = await import("@/data/plan-template");
  const owners = Object.fromEntries(OWNER_SLOTS.map((s) => [s, { key: s, name: s }])) as Parameters<typeof buildPlanFromTemplate>[0]["owners"];
  const plan = buildPlanFromTemplate({ weddingDate: "2027-02-14", eventKeys: ["haldi", "mehendi", "sangeet", "reception"], guestCount: 300, owners, fixture: true });
  const { data, error } = await h.admin.rpc("create_wedding_with_plan", { p: {
    coupleNames: "Test & Fixture", partnerA: "A", partnerB: "B", city: "Jaipur", weddingDate: "2027-02-14", guestCount: 300, budgetInr: 0,
    planningMode: "DIY / Family-led", hasPlanner: true, templateVersion: TEMPLATE_VERSION,
    memberships: members.map((m) => ({ ...m, displayName: m.personKey })),
    events: plan.events, items: plan.items.map((i) => ({ ...i, decision: "accepted" })),
  } as unknown as import("@/integrations/supabase/types").Json });
  if (error) throw error;
  const created = data as { weddingId: string; generationId: string };
  const act = await h.admin.rpc("activate_plan", { p_generation: created.generationId, p_actor: members[0]!.userId });
  if (act.error) throw act.error;
  // Real vendor records, as the seed creates them.
  const { vendors } = await import("@/data/wedding");
  const vr = await h.admin.from("vendors").insert(vendors.map((v) => {
    const [contactName, phone] = v.contact.split("·").map((x) => x.trim());
    return { wedding_id: created.weddingId, key: v.id, name: v.name, category: v.category, contact_name: contactName ?? "", phone: phone ?? "", status: v.status, event_keys: v.eventIds, deliverables: v.deliverables, notes: v.notes };
  }));
  if (vr.error) throw vr.error;
  return created.weddingId;
}
