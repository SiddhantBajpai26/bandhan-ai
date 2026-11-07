import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/wedflow/status";
import { SiteFooter } from "@/components/wedflow/SiteFooter";
import weddingImage from "@/assets/about-bandhan-wedding.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [
    { title: "About Us — Bandhan AI" },
    { name: "description", content: "The story behind Bandhan AI, an India-based wedding planning prototype conceptualized by Siddhant Bajpai. Every bond. Every moment. Beautifully orchestrated." },
    { property: "og:title", content: "About Bandhan AI — Our story" },
    { property: "og:description", content: "Born from a wedding and a little chaos, Bandhan AI is being developed to make wedding planning intelligent, collaborative and human-led." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: About,
});

function About() {
  return <div className="min-h-screen bg-background">
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link to="/"><Logo /></Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-foreground/80 md:flex">
          <Link to="/">Home</Link>
          <Link to="/pricing" className="hover:text-primary">Pricing</Link>
          <Link to="/about" aria-current="page" className="text-primary">About Us</Link>
          <Link to="/contact" className="hover:text-primary">Contact Us</Link>
          <Link to="/login" className="hover:text-primary">Log in</Link>
        </nav>
        <Button asChild className="rounded-full"><Link to="/login" search={{ mode: "signup" }}>Get Started</Link></Button>
      </div>
      <nav aria-label="Mobile navigation" className="flex flex-wrap justify-center gap-x-5 gap-y-2 border-t px-5 py-3 text-sm font-medium md:hidden">
        <Link to="/">Home</Link><Link to="/pricing">Pricing</Link><Link to="/about" aria-current="page" className="text-primary">About Us</Link><Link to="/contact">Contact Us</Link>
      </nav>
    </header>
    <main>
      <section className="relative isolate flex min-h-[390px] items-end overflow-hidden px-5 pb-16 pt-28 md:min-h-[460px] md:pb-20">
        <img src={weddingImage} alt="An Indian bride and groom sharing a joyful moment with friends and family at a courtyard wedding" width={1536} height={1024} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover object-center" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-wine-deep/60" />
        <div className="mx-auto w-full max-w-6xl">
          <h1 className="text-4xl font-semibold leading-tight tracking-normal text-primary-foreground md:text-6xl">About Bandhan AI</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-primary-foreground md:text-xl">Every bond. Every moment. Beautifully orchestrated.</p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5">
        <section className="grid gap-6 border-b py-12 md:grid-cols-[0.8fr_1.2fr] md:gap-16 md:py-16">
          <h2 className="max-w-sm text-2xl font-semibold leading-snug tracking-normal text-primary md:text-3xl">It All Started With a Wedding (and a Little Chaos!)</h2>
          <div className="space-y-5 text-base leading-relaxed text-muted-foreground md:text-lg">
            <p>In 2026, when an old friend was getting married, we discovered something interesting: planning an Indian wedding sometimes requires more project management skills than running an actual project!</p>
            <p>Between endless WhatsApp groups, vendor follow-ups, changing guest lists, and last-minute surprises, one question came to mind:</p>
            <blockquote className="border-l-2 border-gold pl-5 text-xl font-medium leading-relaxed text-primary">“If AI can help us manage complex projects, why can't it help us manage the Big Fat Indian Wedding?”</blockquote>
            <p>And that's how Bandhan AI began taking shape.</p>
          </div>
        </section>
        <section className="grid gap-6 border-b py-12 md:grid-cols-[0.8fr_1.2fr] md:gap-16 md:py-14">
          <h2 className="text-2xl font-semibold tracking-normal text-primary md:text-3xl">Who Are We?</h2>
          <div className="space-y-5 text-base leading-relaxed text-muted-foreground md:text-lg">
            <p>Conceptualized and currently being developed by Siddhant Bajpai, Bandhan AI is an India-based, AI-native SaaS platform, currently in its MVP prototyping stage.</p>
            <p className="font-medium text-foreground">Our mission is simple: make wedding planning intelligent, collaborative, and a lot less chaotic.</p>
          </div>
        </section>
        <section className="grid gap-6 border-b py-12 md:grid-cols-[0.8fr_1.2fr] md:gap-16 md:py-14">
          <h2 className="text-2xl font-semibold tracking-normal text-primary md:text-3xl">Why Bandhan AI?</h2>
          <div className="space-y-5 text-base leading-relaxed text-muted-foreground md:text-lg">
            <p className="font-medium text-foreground">Most wedding planning platforms help you track tasks. Bandhan AI helps you orchestrate them.</p>
            <p>Our AI-powered engine connects timelines, task dependencies, vendors, budgets, and guests. When plans change, it identifies the ripple effects, suggests the next-best actions, and helps everyone stay coordinated—with humans always in control.</p>
            <p>Designed for everything from intimate celebrations to elaborate, multi-day weddings across India's diverse cultures and traditions.</p>
          </div>
        </section>
        <section className="grid gap-6 py-12 md:grid-cols-[0.8fr_1.2fr] md:gap-16 md:py-14">
          <h2 className="text-2xl font-semibold tracking-normal text-primary md:text-3xl">What's Next?</h2>
          <div className="space-y-5 text-base leading-relaxed text-muted-foreground md:text-lg">
            <p>We're starting with India, with ambitions to scale across major cities and eventually global wedding markets.</p>
            <p>Our planned SaaS model will offer accessible options for couples and advanced solutions for professional wedding planners. Pricing will be introduced as the product evolves beyond its MVP.</p>
          </div>
        </section>
      </div>
      <section className="bg-secondary px-5 py-10 md:py-12">
        <p className="mx-auto max-w-3xl text-center text-xl font-medium leading-relaxed text-primary md:text-2xl">Because the only thing that should be complicated at a wedding is deciding who gets the last gulab jamun!</p>
      </section>
    </main>
    <SiteFooter />
  </div>;
}