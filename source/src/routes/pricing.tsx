import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Sparkles, Heart, ClipboardList, Users, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/wedflow/status";
import { comparisonRows, pricingAudiences, proOriginalPrice, proPrice } from "@/data/pricing";
import { formatINR } from "@/data/checkout";
import { PlanningCTA } from "@/components/wedflow/PlanningCTA";
import { SiteFooter } from "@/components/wedflow/SiteFooter";
import pricingImage from "@/assets/wedding-budget-pricing.jpg";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing: Free, Pro and Big plans — Bandhan AI" },
      { name: "description", content: "Indian pricing in ₹ for Indian weddings. Start free, upgrade to Pro with one payment per wedding. No subscription." },
      { property: "og:title", content: "Bandhan AI Pricing — One wedding, one payment" },
      { property: "og:description", content: "Start free. Upgrade to Pro when you need it, with one payment per wedding." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pricing,
});

const plans = [
  {
    name: "Basic", price: "Free", sub: "to start, no card needed", cta: "Start Free",
    features: ["Starter AI usage for impact explanations", "Up to 50 guests and 4 events", "25 tasks with dependencies", "Change impact for every delay", "You plus one family member"],
  },
  {
    name: "Pro", badge: "Launch offer · First 200 weddings", was: formatINR(proOriginalPrice), price: proPrice, sub: "per wedding, one-time", cta: "Get Pro", featured: true,
    features: ["20x the AI usage of Basic", "Up to 500 guests, unlimited events and tasks", "Recovery options and drafted vendor follow-ups", "Budget and vendor payment tracking", "Planner approvals workflow", "Up to 10 team members", "Access until 2 months after the wedding"],
  },
  {
    name: "Big", kicker: "Indian Wedding", price: "Talk to us", sub: "custom limits, priced for you", cta: "Talk to us",
    features: ["Custom AI usage", "Everything in Pro, with limits set for your celebration", "500+ guests, unlimited events and tasks", "Custom team size", "Multiple weddings under one plan", "Access period as agreed with our team"],
  },
];

function Pricing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <Link to="/"><Logo /></Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-foreground/80 md:flex">
            <Link to="/" hash="features" className="hover:text-primary">Features</Link>
            <Link to="/" hash="how" className="hover:text-primary">How it works</Link>
            <Link to="/pricing" className="text-primary">Pricing</Link>
            <Link to="/about" className="hover:text-primary">About Us</Link>
            <Link to="/contact" className="hover:text-primary">Contact Us</Link>
            <Link to="/login" className="hover:text-primary">Log in</Link>
          </nav>
          <Button asChild className="rounded-full"><Link to="/login" search={{ mode: "signup" }}>Get Started</Link></Button>
        </div>
      </header>
      <nav aria-label="Mobile navigation" className="flex justify-center gap-5 border-b px-5 py-3 text-sm font-medium md:hidden"><Link to="/">Home</Link><Link to="/pricing" className="text-primary">Pricing</Link><Link to="/about">About Us</Link><Link to="/contact">Contact Us</Link></nav>

      <section className="relative isolate overflow-hidden px-5 pb-28 pt-16 text-center md:pb-32 md:pt-20">
        <img src={pricingImage} alt="Wedding invitations, Indian rupee notes and a calculator beside a budget notebook" width={1920} height={1024} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-wine-deep/35" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent via-background/60 to-background blur-sm md:h-40" />
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Pricing · For couples and planners</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-semibold leading-tight text-primary-foreground md:text-6xl">Indian Pricing in ₹ <br className="hidden md:block" /><em className="text-gold">for Indian Weddings Across the World.</em></h1>
        <p className="mx-auto mt-5 max-w-xl text-primary-foreground/85">Shaped by real couples, families and planners. Now open to everyone.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm">
          <span className="rounded-full border border-gold/50 bg-wine-deep/70 px-4 py-1.5 font-semibold text-gold">Launch offer: Pro at {proPrice}</span>
          <span className="rounded-full border bg-card px-4 py-1.5">One payment per wedding</span>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="rounded-full px-7"><Link to="/checkout/$plan" params={{ plan: "pro" }}><Sparkles className="mr-1 h-4 w-4" />Get Pro for {proPrice}</Link></Button>
          <Button asChild size="lg" variant="outline" className="rounded-full px-7"><Link to="/login" search={{ mode: "signup" }}>Start free</Link></Button>
        </div>
        <p className="mt-3 text-xs text-primary-foreground/85">Launch offer, valid for the first 200 weddings</p>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Plans</p>
          <h2 className="mt-2 text-4xl font-semibold md:text-5xl">One Wedding. One Payment.</h2>
          <p className="mt-3 text-muted-foreground">Start free. Upgrade to Pro when you need it, no subscription.</p>
        </div>
        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className={`relative flex flex-col rounded-3xl border p-8 transition duration-300 hover:-translate-y-2 hover:shadow-elegant ${p.featured ? "bg-gradient-wine text-primary-foreground shadow-elegant lg:scale-105" : "bg-card shadow-soft"}`}>
              {p.badge && <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-3 py-1 text-xs font-semibold text-gold-foreground">{p.badge}</span>}
              <p className={`text-sm font-semibold uppercase tracking-wider ${p.featured ? "text-gold" : "text-primary"}`}>{p.name}</p>
              {p.kicker && <p className="font-serif text-xl">{p.kicker}</p>}
              <div className="mt-4 flex flex-wrap items-baseline gap-2">
                {p.was && <span className="text-lg line-through opacity-60">{p.was}</span>}
                <span className={`font-serif font-semibold ${p.name === "Big" ? "text-4xl" : "text-5xl"}`}>{p.price}</span>
              </div>
              <p className={`mt-1 text-sm ${p.featured ? "text-primary-foreground/75" : "text-muted-foreground"}`}>{p.sub}</p>
              <ul className="mt-6 flex-1 space-y-3 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${p.featured ? "text-gold" : "text-primary"}`} />{f}</li>
                ))}
              </ul>
              <Button asChild size="lg" variant={p.featured ? "secondary" : "outline"} className="mt-8 rounded-full">
                {p.name === "Pro" ? (
                  <Link to="/checkout/$plan" params={{ plan: "pro" }}>{p.cta}</Link>
                ) : p.name === "Big" ? (
                  <Link to="/contact" target="_blank" rel="noopener noreferrer">{p.cta}<ArrowUpRight className="h-4 w-4" /></Link>
                ) : (
                  <Link to="/login" search={{ mode: "signup" }}>{p.cta}</Link>
                )}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-accent/40 px-5 py-14">
        <div className="mx-auto max-w-6xl">
          <div className="text-center"><p className="text-xs font-semibold uppercase tracking-wider text-primary">One wedding, everyone in</p><h2 className="mt-3 text-3xl font-semibold md:text-4xl">Planners, couples and guests. <span className="text-primary">One platform.</span></h2><p className="mx-auto mt-4 max-w-2xl text-muted-foreground">Bring your families and planner together around the same wedding. A dedicated guest experience is coming soon.</p></div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">{pricingAudiences.map((audience, i) => {
            const Icon = [Heart, ClipboardList, Users][i] ?? Users;
            return <article key={audience.name} className="overflow-hidden rounded-lg border bg-card shadow-soft">
              <div className={`min-h-40 px-6 py-6 ${i === 0 ? "bg-rose text-primary-foreground" : i === 1 ? "bg-primary text-primary-foreground" : "bg-foreground text-background"}`}>
                <div className="flex flex-wrap items-center gap-2"><p className="text-xs font-semibold uppercase tracking-wider">{audience.name}</p>{audience.comingSoon && <span className="rounded-full bg-gold px-2 py-1 text-xs font-semibold text-gold-foreground">Coming soon</span>}</div>
                <h3 className="mt-3 text-xl font-medium">{audience.title}</h3>
              </div>
              <div className="px-6 pb-7"><div className="relative -mt-6 flex h-12 w-12 items-center justify-center rounded-full border-2 border-accent bg-card text-primary"><Icon className="h-6 w-6" aria-hidden="true" /></div><ul className="mt-5 space-y-4 text-sm text-muted-foreground">{audience.features.map((feature) => <li key={feature} className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{feature}</li>)}</ul></div>
            </article>;
          })}</div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-center text-3xl font-semibold md:text-4xl">Compare plans</h2>
        <div className="mt-8 overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <caption className="sr-only">Basic, Pro and Big wedding plan comparison</caption>
            <thead><tr className="border-b"><th scope="col" className="p-4 font-medium">Feature</th>{["Basic", "Pro", "Big"].map((name) => <th key={name} scope="col" className="p-4 font-semibold text-primary">{name}</th>)}</tr></thead>
            <tbody><tr className="border-b"><th scope="row" className="p-4 font-medium">Price</th><td className="p-4">Free</td><td className="p-4"><span className="font-semibold text-primary">{proPrice}</span> <del className="ml-1 text-muted-foreground">{formatINR(proOriginalPrice)}</del><p className="mt-1 text-xs text-muted-foreground">One-time · launch offer</p></td><td className="p-4"><Link to="/contact" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary">Talk to us<ArrowUpRight className="h-3 w-3" /></Link></td></tr>
              {comparisonRows.map(([feature, basic, pro, big]) => <tr key={feature} className="border-b last:border-0"><th scope="row" className="p-4 font-medium">{feature}</th><td className="p-4 text-muted-foreground">{basic}</td><td className="bg-accent/20 p-4 text-muted-foreground">{pro}</td><td className="p-4 text-muted-foreground">{big}</td></tr>)}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Items marked coming soon are planned and not available yet. Payments remain in sample test mode.</p>
      </section>
      <PlanningCTA />
      <SiteFooter />
    </div>
  );
}
