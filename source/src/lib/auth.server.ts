// Resolve the signed-in user and their wedding role from a user-scoped Supabase client (RLS applies).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthContext, WeddingRole } from "./access";

export async function loadAuthContext(supabase: SupabaseClient): Promise<AuthContext | null> {
  // getUser() asks Supabase Auth to validate the token; a forged or expired cookie returns no user.
  const { data, error } = await supabase.auth.getUser();
  const user = data?.user;
  if (error || !user) return null;

  const [profile, memberships] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", user.id).maybeSingle(),
    // ponytail: one wedding per user for now; the wedding switcher comes when users can own several.
    supabase
      .from("wedding_memberships")
      .select("wedding_id, role, display_name, person_key")
      .eq("user_id", user.id)
      .order("created_at")
      .limit(1),
  ]);
  if (profile.error || memberships.error) throw new Error("Could not load your account. Please try again.");

  const m = memberships.data?.[0];
  return {
    userId: user.id,
    email: profile.data?.email ?? user.email ?? "",
    fullName: profile.data?.full_name ?? user.email ?? "",
    membership: m
      ? { weddingId: m.wedding_id, role: m.role as WeddingRole, displayName: m.display_name, personKey: m.person_key }
      : null,
  };
}
