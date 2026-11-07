import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { proOriginalPrice, proPrice } from "@/data/pricing";
import { formatINR } from "@/data/checkout";

export function PlanningCTA() {
  return (
    <section className="bg-gradient-wine px-5 py-16 text-center text-primary-foreground md:py-20">
      <h2 className="text-3xl font-semibold md:text-4xl">Start planning with Bandhan AI</h2>
      <p className="mx-auto mt-4 max-w-2xl text-primary-foreground/85">One shared wedding plan. See what a delay affects, review recovery suggestions, and stay in control of every change.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
        <Button asChild size="lg" variant="secondary" className="rounded-full px-7"><Link to="/checkout/$plan" params={{ plan: "pro" }}><Sparkles className="h-4 w-4" />Get Pro for {proPrice}</Link></Button>
        <Button asChild variant="link" className="text-primary-foreground underline underline-offset-4"><Link to="/login" search={{ mode: "signup" }}>Or start free, no card needed</Link></Button>
      </div>
      <p className="mt-6 text-sm text-primary-foreground/75"><del>{formatINR(proOriginalPrice)}</del> → {proPrice} · One payment per wedding</p>
    </section>
  );
}