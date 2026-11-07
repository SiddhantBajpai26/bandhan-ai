import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, GitBranch, Lightbulb, ShieldCheck, Sparkles } from "lucide-react";
import heroImg from "@/assets/hero-couple.jpg";
import toastImg from "@/assets/indian-wedding-toast.jpg";
import { useState } from "react";
import haldiImg from "@/assets/haldi.jpg";
import mehendiImg from "@/assets/mehendi.jpg";
import sangeetImg from "@/assets/sangeet.jpg";
import sikhCoupleImg from "@/assets/sikh-wedding-couple.jpg";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/wedflow/status";
import { SiteFooter } from "@/components/wedflow/SiteFooter";
import { HomeImpactCard } from "@/components/wedflow/HomeImpactCard";
import { useImpactPreview } from "@/data/store";
import { HomeVideo } from "@/components/wedflow/HomeVideo";
import { GarlandEntrance } from "@/components/wedflow/GarlandEntrance";
import { WeddingStats } from "@/components/wedflow/WeddingStats";
import { PainPoints } from "@/components/wedflow/PainPoints";
import { AudienceSplit, FeatureCarousel, PromptMarquee } from "@/components/wedflow/HomeShowcase";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bandhan AI — The wedding plan that changes when your wedding changes" },
      { name: "description", content: "Dependency-aware planning for Indian multi-event weddings. See what a delay breaks, why, and approve how to recover." },
      { property: "og:title", content: "Bandhan AI — Dependency-aware wedding planning" },
      { property: "og:description", content: "See what a delay breaks, why, and approve how to recover. Built for Indian multi-event weddings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const features = [
  {
    icon: GitBranch,
    kicker: "Dependency-aware planning",
    title: "Every task knows what it's waiting on",
    body: "Invitations, RSVPs, catering counts and payments are linked. When one slips, Bandhan AI traces exactly which tasks downstream lose their buffer, before anyone finds out the hard way.",
    img: mehendiImg,
    alt: "Bride's hands with intricate mehendi holding marigold petals",
  },
  {
    icon: Lightbulb,
    kicker: "AI explains impact",
    title: "Not just a list. The reason behind it.",
    body: "Instead of another red badge, you get a plain-language explanation: what changed, what it puts at risk, and 2–3 practical recovery options with their trade-offs.",
    img: haldiImg,
    alt: "Family applying haldi to a laughing bride",
  },
  {
    icon: ShieldCheck,
    kicker: "You stay in control",
    title: "AI proposes. You decide.",
    body: "Nothing changes on your timeline until you approve, modify or dismiss it. Even vendor follow-ups are drafted for your review, never sent on their own.",
    img: sangeetImg,
    alt: "Family dancing at a sangeet under string lights",
  },
];

const EVENTS = [
  { name: "Haldi", note: "Turmeric & laughter", icon: "🌼", from: "--ev-haldi-1", to: "--ev-haldi-2" },
  { name: "Mehendi", note: "Henna & songs", icon: "🌿", from: "--ev-mehendi-1", to: "--ev-mehendi-2" },
  { name: "Sangeet", note: "Music & dance", icon: "🎶", from: "--ev-sangeet-1", to: "--ev-sangeet-2" },
  { name: "Cocktail night", note: "Toasts & lights", icon: "🥂", from: "--ev-cocktail-1", to: "--ev-cocktail-2" },
  { name: "Wedding", note: "Vows & pheras", icon: "💍", from: "--ev-wedding-1", to: "--ev-wedding-2" },
  { name: "Reception", note: "Dinner & blessings", icon: "✨", from: "--ev-reception-1", to: "--ev-reception-2" },
];

function Home() {
  const preview = useImpactPreview();
  const [showSuggestions, setShowSuggestions] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <GarlandEntrance />
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <Link to="/"><Logo /></Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-foreground/80 md:flex">
            <a href="#features" className="hover:text-primary">Features</a>
            <a href="#how" className="hover:text-primary">How it works</a>
            <Link to="/pricing" className="hover:text-primary">Pricing</Link>
            <Link to="/about" className="hover:text-primary">About Us</Link>
            <Link to="/contact" className="hover:text-primary">Contact Us</Link>
            <Link to="/login" className="hover:text-primary">Log in</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="text-sm font-medium md:hidden">Log in</Link>
            <Button asChild className="rounded-full"><Link to="/login" search={{ mode: "signup" }}>Get Started</Link></Button>
          </div>
        </div>
        <nav aria-label="Mobile navigation" className="flex justify-center gap-6 border-t px-5 py-2 text-sm font-medium md:hidden"><Link to="/pricing">Pricing</Link><Link to="/about">About Us</Link><Link to="/contact">Contact Us</Link></nav>
      </header>

      {/* Hero */}
      <HomeVideo>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-background/80 [text-shadow:0_1px_8px_rgb(0_0_0/0.35)]">✦ For Indian multi-event weddings</p>
        <h1 className="mt-5 font-serif text-4xl font-extrabold leading-[1.05] tracking-tight text-background md:text-6xl lg:text-7xl">
          When one thing slips, <span className="text-gold">know what else</span> breaks.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-background/85 md:text-lg">
          Bandhan AI links every task, vendor and deadline across your Haldi, Mehendi, Sangeet, Wedding and Reception, and suggests fixes that you approve.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Button asChild size="lg" className="rounded-full px-7">
            <Link to="/login" search={{ mode: "signup" }}>Get Started <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
          <a href="#how" className="text-sm font-semibold text-background underline underline-offset-4">See how it works</a>
        </div>
      </HomeVideo>

      {/* Live impact preview */}
      <section className="mx-auto max-w-[1440px] px-5 py-10 lg:px-8">
          <div className="mb-6">
            <h2 className="flex items-center gap-3 text-2xl font-semibold text-primary md:text-3xl">
              <Sparkles className="h-6 w-6 shrink-0 text-gold" aria-hidden="true" />
              Bandhan AI in action
            </h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Sample scenario: printing is delayed by seven days. See what else gets affected—and how Bandhan AI helps you recover.
            </p>
          </div>
        <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)]">
          <img src={showSuggestions ? toastImg : heroImg} alt={showSuggestions ? "Two people in Indian wedding attire raising their glasses for a toast" : "Indian bride and groom walking hand in hand at a Jaipur palace wedding"} width={showSuggestions ? 1024 : 1600} height={showSuggestions ? 1536 : 1200} loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-elegant lg:aspect-auto lg:h-full lg:min-h-0" />
          <HomeImpactCard schedule={preview} onFlip={setShowSuggestions} />
        </div>
      </section>

      <PainPoints />

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-5 pb-6 pt-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">Features</p>
          <h2 className="mt-3 text-4xl font-semibold md:text-5xl">Not another wedding checklist</h2>
          <p className="mt-4 text-muted-foreground">An intelligent plan that changes when your wedding changes.</p>
        </div>
        <div className="mt-10 space-y-14">
          {features.map((f, i) => (
            <div key={f.title} className="grid items-center gap-10 md:grid-cols-2">
              <img src={f.img} alt={f.alt} loading="lazy" width={1200} height={912} className={`aspect-[4/3] w-full rounded-3xl object-cover shadow-soft ${i % 2 ? "md:order-2" : ""}`} />
              <div>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent text-primary"><f.icon className="h-5 w-5" /></span>
                <p className="mt-4 text-sm font-semibold uppercase tracking-wider text-gold">{f.kicker}</p>
                <h3 className="mt-2 text-3xl font-semibold md:text-4xl">{f.title}</h3>
                <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            </div>
          ))}
          <div className="grid items-center gap-8 md:grid-cols-2 md:gap-10">
            <img src={sikhCoupleImg} alt="Sikh bride and groom in red and ivory wedding attire holding hands in a meadow" loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full rounded-3xl object-cover shadow-soft" />
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-gold">Every tradition, together</p>
              <h3 className="mt-3 text-3xl font-semibold md:text-4xl">Multicultural weddings made easy</h3>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">From Anand Karaj to Sangeet and wedding vows, bring the traditions that matter to both families into one shared wedding plan.</p>
              <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/20 px-4 py-2 text-sm font-semibold text-wine-deep"><Sparkles className="h-4 w-4" aria-hidden="true" />Coming soon</p>
            </div>
          </div>
          <div className="rounded-3xl bg-gradient-wine p-8 text-primary-foreground shadow-elegant md:p-12">
            <p className="text-sm font-semibold uppercase tracking-wider text-gold">Built for Indian weddings</p>
            <h3 className="mt-2 max-w-2xl text-3xl font-semibold md:text-4xl">Six events, three hundred guests, two families: one plan.</h3>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {EVENTS.map((e) => (
                <div key={e.name} className="rounded-2xl p-4 text-foreground shadow-soft transition-transform duration-300 hover:-translate-y-1" style={{ background: `linear-gradient(160deg, var(${e.from}), var(${e.to}))` }}>
                  <span className="text-2xl" aria-hidden>{e.icon}</span>
                  <p className="mt-3 text-lg font-semibold">{e.name}</p>
                  <p className="text-xs text-foreground/70">{e.note}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-2xl text-primary-foreground/80">Couples, parents, siblings and your planner each see what they own. Vendors are tracked with deliverables and payment dates.</p>
          </div>
        </div>
      </section>

      <AudienceSplit />
      <PromptMarquee />
      <FeatureCarousel />

      {/* How it works */}
      <section id="how" className="scroll-mt-20 bg-muted/60 py-14">
        <div className="mx-auto max-w-7xl px-5">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">How it works</p>
            <h2 className="mt-3 text-4xl font-semibold md:text-5xl">From onboarding to recovery in minutes</h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-4">
            {[
              ["Tell us about your wedding", "Date, city, events, guests, budget and who's involved."],
              ["Review your AI plan", "Milestones, tasks, owners and dependencies, each with a reason. Accept or edit."],
              ["See risks early", "A daily briefing shows what needs attention and what a slip would break."],
              ["Approve the recovery", "Pick a recommended fix, update the timeline and approve the vendor follow-up."],
            ].map(([t, b], i) => (
              <div key={t} tabIndex={0} className="group relative cursor-default overflow-hidden rounded-2xl border bg-card p-6 shadow-soft transition-all duration-300 ease-out hover:z-10 hover:-translate-y-3 hover:scale-[1.06] hover:border-primary/40 hover:shadow-elegant focus-visible:-translate-y-3 focus-visible:scale-[1.06] focus-visible:outline-none">
                <div className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-wine transition-transform duration-500 group-hover:scale-x-100" />
                <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-accent opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
                <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/60 font-serif text-3xl font-semibold text-gold transition-all duration-300 group-hover:rotate-[-6deg] group-hover:bg-gradient-wine group-hover:text-primary-foreground">0{i + 1}</span>
                <h3 className="relative mt-4 text-xl font-semibold transition-colors group-hover:text-primary">{t}</h3>
                <p className="relative mt-2 text-sm text-muted-foreground">{b}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Button asChild size="lg" className="rounded-full px-8"><Link to="/login" search={{ mode: "signup" }}><Sparkles className="mr-1 h-4 w-4" /> Start planning</Link></Button>
          </div>
        </div>
      </section>

      <WeddingStats />

      <SiteFooter />
    </div>
  );
}
