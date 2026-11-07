import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { painPoints } from "@/data/feedback";

export function PainPoints() {
  const [index, setIndex] = useState(0);
  const current = painPoints[index];
  if (!current) return null;
  const move = (direction: number) => setIndex((value) => (value + direction + painPoints.length) % painPoints.length);

  return (
    <section aria-labelledby="family-feedback-title" className="relative isolate overflow-hidden bg-feedback-yellow py-12 text-feedback-ink md:py-16">
      <svg aria-hidden="true" viewBox="0 0 1200 600" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 -z-10 h-full w-full fill-feedback-orange">
        <path d="M0 0H370C260 80 115 60 30 30C230 210 240 420 40 570C160 490 300 510 410 600H0Z" />
        <path d="M1200 0H900C885 145 980 225 1170 230C980 285 875 440 925 600H1200Z" />
      </svg>
      <div className="mx-auto max-w-4xl px-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest">Built from real conversations</p>
        <h2 id="family-feedback-title" className="mx-auto mt-3 max-w-xl text-3xl font-extrabold md:text-4xl">What families told us</h2>
        <div className="mt-8 grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-3 sm:gap-8 md:mt-12">
          <Button variant="outline" size="icon" aria-label="Previous feedback" onClick={() => move(-1)} className="h-10 w-10 rounded-full border-0 bg-card text-feedback-ink hover:bg-card/90"><ChevronLeft /></Button>
          <article aria-live="polite" aria-atomic="true" className="flex min-h-64 flex-col items-center justify-center sm:min-h-52">
            <p className="max-w-xl text-lg leading-relaxed md:text-xl">{current.pain}</p>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-widest">Interview summary</p>
            <p className="mt-5 text-sm font-medium">Bandhan AI · {current.fix}</p>
          </article>
          <Button variant="outline" size="icon" aria-label="Next feedback" onClick={() => move(1)} className="h-10 w-10 rounded-full border-0 bg-card text-feedback-ink hover:bg-card/90"><ChevronRight /></Button>
        </div>
        <p className="mt-5 text-xs font-medium tabular-nums">{index + 1} / {painPoints.length}</p>
        <Button asChild className="mt-7 rounded-full bg-feedback-ink px-7 text-card hover:bg-feedback-ink/90"><Link to="/login" search={{ mode: "signup" }}>Get started</Link></Button>
      </div>
    </section>
  );
}
