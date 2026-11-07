import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MinimalHeader } from "./MinimalHeader";
import { SiteFooter } from "./SiteFooter";

export function PolicyPage({ title, intro, sections }: { title: string; intro: string; sections: { title: string; text: string }[] }) {
  return <div className="min-h-screen bg-background">
    <MinimalHeader right={<Button asChild variant="ghost"><Link to="/contact">Contact Us</Link></Button>} />
    <main className="mx-auto max-w-3xl px-5 py-12 md:py-16">
      <Button asChild variant="link" className="mb-8 h-auto p-0"><Link to="/"><ArrowLeft className="h-4 w-4" />Back to home</Link></Button>
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">Bandhan AI · Policies</p>
      <h1 className="mt-3 text-4xl font-semibold md:text-5xl">{title}</h1>
      <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{intro}</p>
      <p className="mt-6 border-l-2 border-gold bg-gold/10 px-4 py-3 text-sm leading-relaxed text-foreground">Early-stage prototype · Updated 7 November 2026. We're testing this idea and building towards a broader service. These policies are drafts and require review before a commercial launch.</p>
      <div className="mt-10 space-y-8">{sections.map(section => <section key={section.title}><h2 className="text-xl font-semibold">{section.title}</h2><p className="mt-3 leading-relaxed text-muted-foreground">{section.text}</p></section>)}</div>
      <div className="mt-10 border-t pt-6"><p className="text-sm text-muted-foreground">Questions about this policy?</p><Button asChild variant="link" className="mt-2 h-auto p-0"><Link to="/contact">Contact Bandhan AI</Link></Button></div>
    </main>
    <SiteFooter />
  </div>;
}