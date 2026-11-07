import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/wedflow/status";
import { supabase } from "@/integrations/supabase/client";
import { homeFor } from "@/lib/access";
import { getSessionContext } from "@/lib/auth.functions";
import { appHead } from "@/lib/meta";

// Signed in, but not a member of any wedding yet.
export const Route = createFileRoute("/welcome")({
  head: appHead("Welcome", "You're signed in to Bandhan AI."),
  beforeLoad: async () => {
    const auth = await getSessionContext();
    if (!auth) throw redirect({ to: "/login", search: { mode: "signin" } });
    if (auth.membership) throw redirect({ to: homeFor(auth.membership.role) });
    return { auth };
  },
  component: Welcome,
});

function Welcome() {
  const { auth } = Route.useRouteContext();
  const navigate = useNavigate();
  const logOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };
  return (
    <div className="flex min-h-screen flex-col px-6 py-8 sm:px-12">
      <Link to="/"><Logo /></Link>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <h1 className="text-4xl font-semibold">You're not part of a wedding yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You're signed in as <span className="font-semibold text-foreground">{auth.email}</span>.
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          Invited as family or a planner? Ask the couple to add this email address to their wedding, then sign in again.
        </p>
        <Button asChild size="lg" className="mt-8 h-11 w-full rounded-full">
          <Link to="/onboarding">Start planning a wedding</Link>
        </Button>
        <button type="button" onClick={logOut} className="mt-4 text-sm text-muted-foreground hover:underline">Log out</button>
      </div>
    </div>
  );
}
