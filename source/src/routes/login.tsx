import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { WeddingAuthVideo } from "@/components/wedflow/WeddingAuthVideo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/wedflow/status";
import { cn } from "@/lib/utils";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { supabase, supabaseKey, supabaseUrl } from "@/integrations/supabase/client";
import { homeFor } from "@/lib/access";
import { getSessionContext } from "@/lib/auth.functions";

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const nameSchema = z.string().trim().min(2).max(100);

function otpSendError(error: { code?: string | undefined; status?: number | undefined }) {
  if (error.code === "otp_disabled" || error.code === "signup_disabled") return "We couldn't find an account for that email. Choose Sign up to create one.";
  if (error.status === 429 || error.code?.startsWith("over_")) return "Too many codes requested. Please wait a minute and try again.";
  return "We couldn't send a code right now. Please try again.";
}

type Mode = "signin" | "signup";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { mode?: Mode | undefined } => ({
    mode: s["mode"] === "signup" ? "signup" : s["mode"] === "signin" ? "signin" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in or sign up — Bandhan AI" },
      { name: "description", content: "Sign in to your Bandhan AI wedding plan, or create an account as a couple, family member or planner." },
      { property: "og:title", content: "Sign in — Bandhan AI" },
      { property: "og:description", content: "Access your dependency-aware wedding plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

const roles = ["Couple", "Family", "Planner"] as const;

function LoginPage() {
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<Mode>(initialMode ?? "signin");
  const [role, setRole] = useState<(typeof roles)[number]>("Couple");
  const [name, setName] = useState("");
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [code, setCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  // Where to go is decided from the server-side session + membership, never from what the form claimed.
  const goHome = async (signupRole?: (typeof roles)[number]) => {
    const auth = await getSessionContext();
    if (!auth) return false;
    if (auth.membership) navigate({ to: homeFor(auth.membership.role) });
    else navigate({ to: signupRole === "Couple" ? "/onboarding" : "/welcome" });
    return true;
  };

  // Returning from Google (PKCE ?code=…), or already signed in.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthCode = params.get("code");
    const oauthError = params.get("error_description");
    void (async () => {
      if (oauthError) return setFormError("Google sign-in didn't complete. Please try again or use your email.");
      if (oauthCode) {
        const { error } = await supabase.auth.exchangeCodeForSession(oauthCode);
        if (error) return setFormError("Google sign-in didn't complete. Please try again or use your email.");
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) await goHome();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendCode = async () => {
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) return "Enter a valid email address.";
    const parsedName = nameSchema.safeParse(name);
    if (mode === "signup" && !parsedName.success) return "Enter your full name (2–100 characters).";
    const { error } = await supabase.auth.signInWithOtp({
      email: parsedEmail.data,
      options: mode === "signup"
        ? { shouldCreateUser: true, data: { full_name: parsedName.data } }
        : { shouldCreateUser: false },
    });
    if (error) return otpSendError(error);
    setEmail(parsedEmail.data);
    return "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setBusy(true);
    const error = await sendCode();
    setBusy(false);
    if (error) return setFormError(error);
    setCode("");
    setOtpError("");
    setOtpStep(true);
  };

  const resend = async () => {
    setCode("");
    setOtpError("");
    setBusy(true);
    const error = await sendCode();
    setBusy(false);
    setOtpError(error || "");
  };

  const google = async () => {
    setFormError("");
    const settings = await fetch(`${supabaseUrl()}/auth/v1/settings`, { headers: { apikey: supabaseKey() } })
      .then((r) => r.json() as Promise<{ external?: { google?: boolean } }>)
      .catch(() => null);
    if (!settings?.external?.google) {
      return setFormError(import.meta.env.DEV
        ? "Google sign-in isn't switched on yet. Enable the Google provider in Supabase → Authentication → Sign In / Providers. Use your email for now."
        : "Google sign-in isn't available yet. Please use your email.");
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/login` },
    });
    if (error) setFormError("Couldn't start Google sign-in. Please try again.");
  };

  const verify = async () => {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) {
      setBusy(false);
      return setOtpError("That code is wrong or has expired. Check your latest email or resend a code.");
    }
    const ok = await goHome(mode === "signup" ? role : undefined);
    setBusy(false);
    if (!ok) setOtpError("You're verified, but we couldn't open your account. Please try again.");
  };

  if (otpStep) {
    return (
      <div className="flex min-h-screen flex-col px-6 py-8 sm:px-12">
        <Link to="/"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-4xl font-semibold">Confirm it's you</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We sent a 6-digit code to <span className="font-semibold text-foreground">{email || "your email"}</span>.
          </p>
          <div className="mt-8 flex justify-center">
            <InputOTP maxLength={6} value={code} onChange={(v) => { setCode(v); setOtpError(""); }} onComplete={() => undefined}>
              <InputOTPGroup>
                {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className="h-12 w-12 bg-card text-lg" />)}
              </InputOTPGroup>
            </InputOTP>
          </div>
          {otpError && <p className="mt-3 text-center text-sm text-destructive">{otpError}</p>}
          <Button onClick={verify} disabled={code.length < 6 || busy} size="lg" className="mt-6 h-11 w-full rounded-full">
            Verify and continue
          </Button>
          <div className="mt-4 flex justify-between text-sm">
            <button type="button" onClick={() => setOtpStep(false)} className="text-muted-foreground hover:underline">← Back</button>
            <button type="button" onClick={resend} disabled={busy} className="font-medium text-primary hover:underline">Resend code</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <WeddingAuthVideo />

      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-8 grid grid-cols-2 rounded-full border bg-muted p-1">
            {(["signin", "signup"] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn("rounded-full py-2 text-sm font-semibold transition", mode === m ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}
              >
                {m === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          <h1 className="text-4xl font-semibold">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "signin" ? "Sign in to continue planning." : "Start your dependency-aware wedding plan."}
          </p>

          <button
            type="button"
            onClick={google}
            className="mt-8 flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] transition hover:bg-[#F8F8F8]"
          >
            <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.540-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.090 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.080 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.070 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.090z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
            {mode === "signin" ? "Sign in with Google" : "Sign up with Google"}
          </button>
          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />or use email<span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Priya Sharma" className="h-11 bg-card" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 bg-card" />
            </div>
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label>I am planning as</Label>
                <div className="grid grid-cols-3 gap-2">
                  {roles.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={cn("rounded-xl border px-3 py-3 text-sm font-semibold transition", role === r ? "border-primary bg-accent text-primary" : "bg-card text-muted-foreground hover:border-primary/40")}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Vendors are added inside your plan; they don't need an account.</p>
              </div>
            )}
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <Button type="submit" disabled={busy} size="lg" className="h-11 w-full rounded-full">
              {mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
