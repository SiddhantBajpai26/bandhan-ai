import { Link } from "@tanstack/react-router";
import {
  ArrowRight, BellRing, CalendarRange, CheckCircle2, ChevronLeft, ChevronRight, GitBranch, Lightbulb, ListChecks,
  MessageSquareText, ShieldCheck, Sparkles, Users, Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";

/* ---------- 1. Audience split cards ---------- */
const couples = [
  [GitBranch, "See What Every Delay Breaks", "Tasks are linked, so a slip shows its knock-on effect instantly."],
  [Lightbulb, "Plain-Language Explanations", "What changed, what's at risk and why, without jargon."],
  [CheckCircle2, "2–3 Ways to Recover", "Practical fixes with trade-offs. You pick one."],
  [Wallet, "Every Task and Rupee, in One Place", "Track the budget, vendor payments and due dates."],
  [Users, "The Whole Family, One Plan", "Parents and siblings see exactly what they own."],
] as const;
const planners = [
  [CalendarRange, "Five Events, One Timeline", "Haldi to Reception, with every dependency mapped."],
  [ShieldCheck, "Approvals Before Anything Changes", "Propose a change; the couple approves it."],
  [MessageSquareText, "Vendor Follow-ups, Drafted", "Messages are written for you to review, never auto-sent."],
  [BellRing, "Risks Flagged Early", "A daily briefing shows what needs attention first."],
  [ListChecks, "Clear Owners for Every Task", "No more chasing who was meant to do what."],
] as const;

function AudienceCard({ dark, kicker, title, items, foot }: { dark?: boolean; kicker: string; title: string; items: typeof couples | typeof planners; foot: string }) {
  return (
    <div className={`flex flex-col rounded-3xl p-8 shadow-elegant md:p-10 ${dark ? "bg-wine-deep" : "bg-gradient-wine"} text-primary-foreground`}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{kicker}</p>
      <h3 className="mt-3 text-3xl font-semibold md:text-4xl">{title}</h3>
      <ul className="mt-8 flex-1 space-y-2">
        {items.map(([Icon, t, b]) => (
          <li key={t}>
            <Link to="/login" search={{ mode: "signup" }} className="group flex gap-4 rounded-2xl p-3 transition hover:bg-primary-foreground/10">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-card text-primary"><Icon className="h-5 w-5" /></span>
              <span className="flex-1">
                <span className="block font-semibold">{t}</span>
                <span className="block text-sm text-primary-foreground/75">{b}</span>
              </span>
              <ArrowRight className="mt-1 h-4 w-4 opacity-60 transition group-hover:translate-x-1 group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex items-center justify-between gap-4 border-t border-primary-foreground/15 pt-6">
        <span className="text-sm text-primary-foreground/80">{foot}</span>
        <Button asChild variant="secondary" className="rounded-full"><Link to="/login" search={{ mode: "signup" }}>Start planning</Link></Button>
      </div>
    </div>
  );
}

export function AudienceSplit() {
  return (
    <section className="mx-auto grid max-w-7xl gap-6 px-5 py-12 lg:grid-cols-2">
      <AudienceCard kicker="For couples & families" title="Your Shaadi, Minus the Chaos." items={couples} foot="Start free, no card needed" />
      <AudienceCard dark kicker="For wedding planners" title="Every Event, One Dashboard." items={planners} foot="Scale without losing the personal touch" />
    </section>
  );
}

/* ---------- 2. Prompt marquee ---------- */
const rows = [
  ["The printer is 7 days late. What else breaks?", "Which tasks are blocked right now?", "What's left to pay the caterer, and when?", "Who owns the sangeet decor?"],
  ["Show me every task due before the Mehendi", "If RSVPs close late, does the catering count slip?", "Draft a follow-up to Kalamkari Press", "Which events have the least buffer?"],
  ["What needs my approval today?", "Move the haldi décor and show the impact", "How much of my budget is committed?", "What did the planner change this week?"],
];

export function PromptMarquee() {
  return (
    <section className="overflow-hidden bg-gradient-to-b from-accent/40 via-background to-muted/60 py-12">
      <div className="mx-auto max-w-3xl px-5 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Ask Bandhan AI</p>
        <h2 className="mt-3 text-4xl font-semibold md:text-5xl">Ask About a Change. Get the Knock-On Effect.</h2>
        <p className="mt-4 text-muted-foreground">Bandhan AI knows your tasks, events, vendors and dependencies, so its answers are about your wedding, and every change still waits for your approval.</p>
      </div>
      <div className="mt-12 space-y-4 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        {rows.map((r, i) => (
          <div key={i} className={`flex w-max gap-4 hover:[animation-play-state:paused] ${i % 2 ? "animate-marquee-reverse" : "animate-marquee"}`}>
            {[...r, ...r, ...r, ...r].map((q, j) => (
              <span key={j} className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border bg-card px-5 py-3 text-sm shadow-soft">
                <Sparkles className="h-4 w-4 text-gold" />{q}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="mt-10 text-center text-muted-foreground">…and much more. Vendors, payments, owners, timelines: just ask.</p>
      <div className="mt-5 text-center"><Button asChild className="rounded-full"><Link to="/login" search={{ mode: "signup" }}>Try it free</Link></Button></div>
    </section>
  );
}

/* ---------- 3. Feature carousel with mini mock-ups ---------- */
const Chip = ({ children, tone = "card" }: { children: React.ReactNode; tone?: "card" | "conflict" | "atrisk" | "ontrack" }) => {
  const cls = { card: "bg-card", conflict: "bg-conflict-soft text-conflict", atrisk: "bg-atrisk-soft text-atrisk", ontrack: "bg-ontrack-soft text-ontrack" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-soft ${cls}`}>{children}</span>;
};

const slides = [
  {
    title: "Delays That Explain Themselves",
    body: "Printing slips 7 days and Bandhan AI shows exactly what loses its buffer.",
    blob: "bg-conflict/20",
    mock: (
      <div className="w-56 rotate-[-3deg] rounded-xl border bg-card p-3 text-[11px] shadow-elegant">
        <p className="font-semibold">Printing +7 days</p>
        {[["Dispatch", "−5", "conflict"], ["RSVP", "−4", "conflict"], ["Catering count", "−2", "conflict"], ["Caterer payment", "+1", "atrisk"]].map(([t, d, tone]) => (
          <div key={t} className="mt-1.5 flex items-center justify-between rounded-md bg-muted/60 px-2 py-1"><span>{t}</span><Chip tone={tone as "conflict"}>{d}d</Chip></div>
        ))}
      </div>
    ),
  },
  {
    title: "Recovery Options You Choose From",
    body: "Two or three practical fixes, each with its trade-off spelled out.",
    blob: "bg-gold/30",
    mock: (
      <div className="w-56 space-y-2 text-[11px]">
        {["Rush print (+₹8k)", "Digital invite first", "Shift RSVP deadline"].map((o, i) => (
          <div key={o} className={`rounded-xl border bg-card p-2.5 shadow-soft ${i === 0 ? "translate-x-3 border-primary ring-2 ring-primary/20" : ""}`}>
            <p className="font-semibold">{o}</p>
            {i === 0 && <p className="mt-0.5 text-[10px] text-primary">Recommended</p>}
          </div>
        ))}
      </div>
    ),
  },
  {
    title: "Vendor Follow-ups, Drafted for You",
    body: "A polite, specific message is ready to review. Nothing goes out on its own.",
    blob: "bg-ontrack/20",
    mock: (
      <div className="w-56 rotate-2 rounded-xl border bg-ontrack-soft p-3 text-[11px] shadow-elegant">
        <p>Dear Kalamkari Press,</p>
        <p className="mt-1">Could you confirm the revised delivery date for the invitations by Friday?</p>
        <p className="mt-2 text-right text-[10px] text-muted-foreground">Draft · awaiting your review</p>
        <div className="mt-2 rounded-md bg-primary px-2 py-1 text-center text-[10px] font-semibold text-primary-foreground">Approve & copy</div>
      </div>
    ),
  },
  {
    title: "Approve, Modify or Dismiss",
    body: "AI proposes. You decide. Your timeline changes only when you say so.",
    blob: "bg-primary/15",
    mock: (
      <div className="w-56 rounded-xl border bg-card p-3 text-[11px] shadow-elegant">
        <p className="font-semibold">Move RSVP deadline to 4 Jan?</p>
        <p className="mt-1 text-muted-foreground">Proposed by Meera (planner)</p>
        <div className="mt-3 flex gap-1.5">
          <span className="flex-1 rounded-md bg-primary py-1 text-center font-semibold text-primary-foreground">Approve</span>
          <span className="flex-1 rounded-md border py-1 text-center">Modify</span>
          <span className="flex-1 rounded-md border py-1 text-center">Dismiss</span>
        </div>
      </div>
    ),
  },
  {
    title: "Everyone Knows What They Own",
    body: "Parents, siblings and planners each see their tasks and deadlines.",
    blob: "bg-atrisk/20",
    mock: (
      <div className="w-56 space-y-1.5 rounded-xl border bg-card p-3 text-[11px] shadow-elegant">
        {[["SS", "Sunita · Mehendi artist", "ontrack", "On track"], ["AM", "Arjun · Dispatch", "conflict", "Conflict"], ["MK", "Meera · Caterer", "atrisk", "At risk"]].map(([i, t, tone, l]) => (
          <div key={t} className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-primary">{i}</span>
            <span className="flex-1">{t}</span><Chip tone={tone as "ontrack"}>{l}</Chip>
          </div>
        ))}
      </div>
    ),
  },
];

export function FeatureCarousel() {
  const [api, setApi] = useState<CarouselApi>();
  const [idx, setIdx] = useState(0);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!api) return;
    setCount(api.scrollSnapList().length);
    const on = () => setIdx(api.selectedScrollSnap());
    on();
    api.on("select", on);
    return () => { api.off("select", on); };
  }, [api]);

  return (
    <section className="mx-auto max-w-7xl px-5 py-12">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Change impact</p>
        <h2 className="mt-3 text-4xl font-semibold md:text-5xl">One Slip. Every Answer You Need.</h2>
        <p className="mt-4 text-muted-foreground">What broke, why, how to recover and who to tell, sorted for you. No more finding out the hard way.</p>
      </div>
      <Carousel setApi={setApi} opts={{ align: "start" }} className="mt-12">
        <CarouselContent>
          {slides.map((s) => (
            <CarouselItem key={s.title} className="basis-[85%] sm:basis-1/2 lg:basis-1/4">
              <div className="group h-full overflow-hidden rounded-3xl border bg-muted/40 transition duration-300 hover:-translate-y-1 hover:shadow-elegant">
                <div className="relative flex h-64 items-center justify-center overflow-hidden">
                  <div className={`absolute -right-6 -top-6 h-40 w-40 rounded-full blur-2xl ${s.blob}`} />
                  <div className="absolute -bottom-10 -left-6 h-36 w-36 rounded-full bg-accent blur-2xl" />
                  <div className="relative transition duration-500 group-hover:scale-105">{s.mock}</div>
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-semibold leading-tight">{s.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      <div className="mt-8 flex items-center justify-between">
        <div className="flex gap-1.5">
          {Array.from({ length: Math.max(count, 1) }).map((_, i) => (
            <button key={i} aria-label={`Go to slide ${i + 1}`} onClick={() => api?.scrollTo(i)} className={`h-2 rounded-full transition-all ${i === idx ? "w-7 bg-primary" : "w-2 bg-border"}`} />
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" className="rounded-full" aria-label="Previous" onClick={() => api?.scrollPrev()} disabled={!api?.canScrollPrev()}><ChevronLeft className="h-4 w-4" /></Button>
          <Button variant="outline" size="icon" className="rounded-full" aria-label="Next" onClick={() => api?.scrollNext()} disabled={!api?.canScrollNext()}><ChevronRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </section>
  );
}
