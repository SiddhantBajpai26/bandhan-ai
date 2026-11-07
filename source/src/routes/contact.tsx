import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/wedflow/status";
import { contactSchema } from "@/lib/contact-schema";
import { submitContact } from "@/lib/contact.functions";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [
    { title: "Contact Us — Bandhan AI" },
    { name: "description", content: "Talk to Bandhan AI about your wedding, planner workspace or a custom Big wedding plan." },
    { property: "og:title", content: "Contact Bandhan AI — Let's talk about your wedding" },
    { property: "og:description", content: "Send an enquiry about wedding planning or a custom plan for a bigger celebration." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Contact,
});

function Contact() {
  const send = useServerFn(submitContact);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = contactSchema.safeParse(fields);
    setError("");
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    setErrors({}); setBusy(true);
    try {
      const result = await send({ data: parsed.data });
      if (result.ok) setSent(true);
      else setError(result.error ?? "Please try again.");
    } catch { setError("Your enquiry wasn't saved. Please check your connection and try again."); }
    finally { setBusy(false); }
  }
  return <div className="min-h-screen bg-background">
    <header className="border-b bg-background"><div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3">
      <Link to="/"><Logo /></Link><nav className="flex flex-wrap items-center gap-5 text-sm font-medium"><Link to="/">Home</Link><Link to="/pricing">Pricing</Link><Link to="/about">About Us</Link><Link to="/contact" className="text-primary">Contact Us</Link></nav>
    </div></header>
    <main className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[0.8fr_1.2fr] md:py-20">
      <div><MessageCircle className="h-10 w-10 text-gold" aria-hidden="true" /><p className="mt-6 text-sm font-semibold uppercase tracking-wider text-primary">Let's talk</p><h1 className="mt-3 text-4xl font-semibold md:text-5xl">Contact Us</h1><p className="mt-5 max-w-sm text-lg leading-relaxed text-muted-foreground">A bigger celebration, a planner enquiry, or a question about Bandhan AI? Tell us what's on your mind.</p><Link to="/pricing" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" />Back to pricing</Link></div>
      {sent ? <div role="status" className="self-start rounded-lg border bg-card p-8 shadow-soft"><CheckCircle2 className="h-10 w-10 text-primary" /><h2 className="mt-5 text-2xl font-semibold">Your enquiry is received</h2><p className="mt-3 text-muted-foreground">Thank you for sharing your details with Bandhan AI.</p><Button asChild className="mt-6"><Link to="/">Back to home</Link></Button></div> : <form onSubmit={submit} noValidate className="space-y-5 rounded-lg border bg-card p-6 shadow-soft md:p-8">
        <div className="grid gap-5 sm:grid-cols-2">{[
          { key: "name", label: "Full name", type: "text", auto: "name", max: 100 },
          { key: "email", label: "Email address", type: "email", auto: "email", max: 254 },
        ].map((field) => <div key={field.key}><label htmlFor={field.key} className="mb-2 block text-sm font-medium">{field.label} <span className="text-primary">*</span></label><Input id={field.key} name={field.key} type={field.type} autoComplete={field.auto} maxLength={field.max} required aria-invalid={!!errors[field.key]} aria-describedby={errors[field.key] ? `${field.key}-error` : undefined} />{errors[field.key] && <p id={`${field.key}-error`} className="mt-1 text-sm text-destructive">{errors[field.key]}</p>}</div>)}</div>
        <div><label htmlFor="phone" className="mb-2 block text-sm font-medium">Phone number <span className="font-normal text-muted-foreground">(optional)</span></label><Input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={25} />{errors["phone"] && <p className="mt-1 text-sm text-destructive">{errors["phone"]}</p>}</div>
        <div><label htmlFor="enquiry_type" className="mb-2 block text-sm font-medium">What is your enquiry about?</label><select id="enquiry_type" name="enquiry_type" defaultValue="Big wedding" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:ring-1 focus:ring-ring">{["Big wedding", "Couple or family", "Planner", "Other"].map((v) => <option key={v}>{v}</option>)}</select></div>
        <div><label htmlFor="message" className="mb-2 block text-sm font-medium">Your message <span className="text-primary">*</span></label><Textarea id="message" name="message" rows={5} maxLength={2000} required placeholder="Tell us about your celebration or enquiry…" aria-invalid={!!errors["message"]} aria-describedby={errors["message"] ? "message-error" : undefined} />{errors["message"] && <p id="message-error" className="mt-1 text-sm text-destructive">{errors["message"]}</p>}</div>
        <div className="hidden" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" name="website" tabIndex={-1} autoComplete="off" defaultValue="" /></div>
        <p className="text-xs leading-relaxed text-muted-foreground">By submitting, you agree that Bandhan AI can contact you about this enquiry using the details provided.</p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" disabled={busy} className="w-full">{busy ? "Sending…" : "Send enquiry"}<ArrowRight /></Button>
      </form>}
    </main>
  </div>;
}