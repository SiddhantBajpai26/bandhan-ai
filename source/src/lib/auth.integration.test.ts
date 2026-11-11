// @vitest-environment node
// Real Supabase + real sessions: proves protected data and routes are blocked server-side, not just hidden.
// Needs source/.env.local. The HTTP block also needs the app running (npm run dev -- --port 8080).
// Creates throwaway users/weddings (@example.com, no emails sent) and deletes them afterwards.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadEnv } from "vite";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { supabaseFetch } from "@/integrations/supabase/client";
import { decideAccess } from "./access";
import { loadAuthContext } from "./auth.server";

const env = loadEnv("development", process.cwd(), "");
const url = env["SUPABASE_URL"] ?? "";
const anonKey = env["SUPABASE_PUBLISHABLE_KEY"] ?? "";
const serviceKey = env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
const APP = env["APP_URL"] || "http://localhost:8080";
const enabled = Boolean(url && anonKey && serviceKey);

const run = Math.random().toString(36).slice(2, 8);
const email = (who: string) => `bandhan-test-${run}-${who}@example.com`;

interface Session { client: SupabaseClient; cookie: string }

describe.skipIf(!enabled)("auth + membership gate (live Supabase)", () => {
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const userIds: string[] = [];
  const weddingIds: string[] = [];
  let weddingA = "";
  let weddingB = "";
  let couple: Session, family: Session, planner: Session, outsider: Session;
  const anon = createClient(url, anonKey, { global: { fetch: supabaseFetch(anonKey) }, auth: { persistSession: false } });

  async function createUser(who: string) {
    const { data, error } = await admin.auth.admin.createUser({ email: email(who), email_confirm: true, user_metadata: { full_name: `Test ${who}` } });
    if (error) throw error;
    userIds.push(data.user.id);
    return data.user.id;
  }

  // Real OTP verification (code minted by the admin API instead of emailed); cookies captured like a browser.
  async function signIn(who: string): Promise<Session> {
    const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: email(who) });
    if (error) throw error;
    const jar = new Map<string, string>();
    const client = createServerClient(url, anonKey, {
      global: { fetch: supabaseFetch(anonKey) },
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (cs: { name: string; value: string }[]) => cs.forEach((c) => (c.value ? jar.set(c.name, c.value) : jar.delete(c.name))),
      },
    });
    const verified = await client.auth.verifyOtp({ email: email(who), token: data.properties.email_otp, type: "email" });
    if (verified.error) throw verified.error;
    await new Promise((r) => setTimeout(r, 50));
    return { client, cookie: [...jar].map(([n, v]) => `${n}=${v}`).join("; ") };
  }

  beforeAll(async () => {
    const weddings = await admin.from("weddings").insert([
      { seed_key: `test-${run}-a`, couple_names: "Test A", wedding_date: "2027-02-14", guest_count: 10, budget_inr: 0 },
      { seed_key: `test-${run}-b`, couple_names: "Test B", wedding_date: "2027-03-01", guest_count: 10, budget_inr: 0 },
    ]).select("id, seed_key");
    if (weddings.error) throw weddings.error;
    weddingA = weddings.data.find((w) => w.seed_key?.endsWith("-a"))!.id;
    weddingB = weddings.data.find((w) => w.seed_key?.endsWith("-b"))!.id;
    weddingIds.push(weddingA, weddingB);

    // Family is invited by email BEFORE signing up: the sign-up trigger must claim it.
    const invite = await admin.from("wedding_memberships").insert({ wedding_id: weddingA, invited_email: email("family"), role: "Family", person_key: "sunita" });
    if (invite.error) throw invite.error;

    const coupleId = await createUser("couple");
    await createUser("family");
    const plannerId = await createUser("planner");
    await createUser("outsider");
    const m = await admin.from("wedding_memberships").insert([
      { wedding_id: weddingA, user_id: coupleId, role: "Couple" },
      { wedding_id: weddingA, user_id: plannerId, role: "Planner", person_key: "meera" },
    ]);
    if (m.error) throw m.error;

    [couple, family, planner, outsider] = await Promise.all([signIn("couple"), signIn("family"), signIn("planner"), signIn("outsider")]);
  }, 60_000);

  afterAll(async () => {
    if (weddingIds.length) await admin.from("weddings").delete().in("id", weddingIds);
    await Promise.all(userIds.map((id) => admin.auth.admin.deleteUser(id)));
  });

  describe("sign-up trigger", () => {
    it("creates a profile with the real name and claims the email invitation", async () => {
      const { data } = await admin.from("profiles").select("full_name, email").eq("email", email("family")).single();
      expect(data).toEqual({ full_name: "Test family", email: email("family") });
      const ctx = await loadAuthContext(family.client);
      expect(ctx?.membership).toMatchObject({ weddingId: weddingA, role: "Family", personKey: "sunita" });
    });
  });

  describe("database API (RLS) called directly", () => {
    it("gives no session nothing", async () => {
      for (const table of ["weddings", "wedding_memberships", "profiles"] as const) {
        const { data } = await anon.from(table).select("*");
        expect(data ?? []).toHaveLength(0);
      }
    });
    it("shows members only their own wedding", async () => {
      const { data } = await family.client.from("weddings").select("id");
      expect(data?.map((w) => w.id)).toEqual([weddingA]);
      const other = await family.client.from("wedding_memberships").select("id").eq("wedding_id", weddingB);
      expect(other.data ?? []).toHaveLength(0);
      const none = await outsider.client.from("weddings").select("id");
      expect(none.data ?? []).toHaveLength(0);
    });
    it("refuses self-promotion and self-invites from the browser", async () => {
      const promote = await family.client.from("wedding_memberships").update({ role: "Couple" }).eq("wedding_id", weddingA);
      expect(promote.error).not.toBeNull();
      const join = await outsider.client.from("wedding_memberships").insert({ wedding_id: weddingA, user_id: userIds[2], role: "Couple" });
      expect(join.error).not.toBeNull();
      const { data } = await admin.from("wedding_memberships").select("role").eq("wedding_id", weddingA).eq("invited_email", email("family")).single();
      expect(data?.role).toBe("Family");
    });
  });

  describe("server gate decisions from real sessions", () => {
    it("blocks no session, forged tokens, outsiders and wrong roles", async () => {
      expect(decideAccess(await loadAuthContext(anon), "/dashboard")).toEqual({ status: "signin" });
      const forged = createClient(url, anonKey, { global: { fetch: supabaseFetch(anonKey), headers: { Authorization: "Bearer not.a.jwt" } }, auth: { persistSession: false } });
      expect(decideAccess(await loadAuthContext(forged), "/dashboard")).toEqual({ status: "signin" });
      expect(decideAccess(await loadAuthContext(outsider.client), "/dashboard")).toEqual({ status: "no-wedding" });
      expect(decideAccess(await loadAuthContext(family.client), "/dashboard")).toEqual({ status: "forbidden", home: "/my-tasks" });
      expect(decideAccess(await loadAuthContext(family.client), "/my-tasks").status).toBe("ok");
      expect(decideAccess(await loadAuthContext(couple.client), "/dashboard").status).toBe("ok");
    });
  });

  // Hits the running app over HTTP exactly as a browser (or attacker) would.
  describe("protected routes over HTTP", () => {
    let up = false;
    beforeAll(async () => { up = await fetch(APP).then((r) => r.ok, () => false); });
    const get = (path: string, cookie?: string) => fetch(`${APP}${path}`, { redirect: "manual", headers: cookie ? { cookie } : {} });

    it("redirects no session and a forged cookie to sign in", async ({ skip }) => {
      if (!up) skip();
      for (const cookie of [undefined, `sb-${new URL(url).hostname.split(".")[0]}-auth-token=forged`]) {
        const res = await get("/dashboard", cookie);
        expect(res.status).toBeGreaterThanOrEqual(300);
        expect(res.status).toBeLessThan(400);
        expect(res.headers.get("location")).toContain("/login");
      }
    });
    it("redirects a Family member away from the couple dashboard, but serves My Tasks", async ({ skip }) => {
      if (!up) skip();
      const blocked = await get("/dashboard", family.cookie);
      expect(blocked.headers.get("location")).toContain("/my-tasks");
      expect((await get("/my-tasks", family.cookie)).status).toBe(200);
    });
    // Regression: /planner once had its own demo-store role check that fought the server gate (redirect loop).
    it("serves /planner to the Planner and keeps them out of couple screens", async ({ skip }) => {
      if (!up) skip();
      expect((await get("/planner", planner.cookie)).status).toBe(200);
      expect((await get("/team", planner.cookie)).headers.get("location")).toContain("/planner");
      expect((await get("/budget", planner.cookie)).status).toBe(200); // view-only
      expect((await get("/planner", couple.cookie)).headers.get("location")).toContain("/dashboard");
    });
    it("serves the dashboard to the Couple and sends outsiders to /welcome", async ({ skip }) => {
      if (!up) skip();
      expect((await get("/dashboard", couple.cookie)).status).toBe(200);
      expect((await get("/dashboard", outsider.cookie)).headers.get("location")).toContain("/welcome");
    });
  });
});
