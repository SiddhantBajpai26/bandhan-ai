// Browser Supabase client. The session lives in cookies (via @supabase/ssr) so the server can read it.
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

// New sb_publishable_ keys are opaque, not JWTs: never send them as a Bearer token.
export function supabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    if (headers.get("Authorization") === `Bearer ${supabaseKey}`) headers.delete("Authorization");
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

export const supabaseUrl = () => import.meta.env["VITE_SUPABASE_URL"] as string;
export const supabaseKey = () => import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string;

function createSupabaseClient() {
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.");
  return createBrowserClient<Database>(url, key, {
    global: { fetch: supabaseFetch(key) },
    // The login page exchanges OAuth codes itself, so it controls errors and redirects.
    auth: { detectSessionInUrl: false },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

// Browser only. Server code uses getSupabaseServerClient() from ./server.server.
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
