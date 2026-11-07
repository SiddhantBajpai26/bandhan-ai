// Per-request Supabase client that acts as the signed-in user (RLS applies), reading the session from cookies.
import { createServerClient } from "@supabase/ssr";
import { getCookies, setCookie } from "@tanstack/react-start/server";
import type { Database } from "./types";
import { supabaseFetch } from "./client";

export function getSupabaseServerClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY.");
  return createServerClient<Database>(url, key, {
    global: { fetch: supabaseFetch(key) },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (cookies) => cookies.forEach(({ name, value, options }) => setCookie(name, value, options)),
    },
  });
}
