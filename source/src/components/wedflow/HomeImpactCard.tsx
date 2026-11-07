import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles, ShieldCheck } from "lucide-react";
import type { ScheduledTask } from "@/data/engine";
import { affectedReasons, printingDelay } from "@/data/wedding";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const IDS = ["dispatch", "rsvp", "catering-count", "caterer-payment"];

/** Homepage preview of the printing-delay impact, as a calm vertical timeline. */
export function HomeImpactCard({ schedule, onFlip }: { schedule: ScheduledTask[]; onFlip?: (flipped: boolean) => void }) {
  const [flipped, setFlipped] = useState(false);
  const hasInteracted = useRef(false);
  const suggestionsButton = useRef<HTMLButtonElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!hasInteracted.current) return;
    const timer = window.setTimeout(() => {
      (flipped ? backButton : suggestionsButton).current?.focus({ preventScroll: true });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [flipped]);
  const flip = (value: boolean) => {
    hasInteracted.current = true;
    setFlipped(value);
    onFlip?.(value);
  };
  const trigger = schedule.find((t) => t.id === "printing");
  const rows = IDS.map((id) => schedule.find((t) => t.id === id)).filter((t): t is ScheduledTask => Boolean(t));
  if (!trigger) return null;
  const conflicts = rows.filter((r) => r.slackDays < 0).length;

  return (
    <div className="min-w-0 [perspective:1600px]">
      <div className={cn("relative grid transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none", flipped && "[transform:rotateY(180deg)]")}>
    <div aria-hidden={flipped} inert={flipped} className={cn("col-start-1 row-start-1 flex min-w-0 flex-col rounded-3xl border bg-card p-6 shadow-elegant [backface-visibility:hidden] md:p-8", flipped && "absolute inset-0 overflow-hidden")}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">What just changed</p>
          <h3 className="mt-2 text-xl font-semibold leading-snug md:text-2xl">Invitation printing is running late</h3>
          <p className="mt-1 text-base text-muted-foreground">
            {fmtDate(trigger.due)} → {fmtDate(trigger.newDue)} · Priya & Rahul
          </p>
        </div>
        <span className="shrink-0 rounded-2xl bg-primary px-3 py-2 text-center text-primary-foreground">
          <span className="block text-2xl font-bold leading-none">+{trigger.shiftDays}</span>
          <span className="text-[11px] uppercase tracking-wider opacity-80">days</span>
        </span>
      </div>

      <p className="mt-5 text-base font-medium text-foreground">
        This affects {rows.length} linked tasks{conflicts ? `, ${conflicts} can no longer finish on time` : ""}.
      </p>

      <ol className="relative mt-4 space-y-4 border-l border-border pl-6">
        {rows.map((t) => {
          const late = t.slackDays < 0;
          return (
            <li key={t.id} className="relative">
              <span className={cn("absolute -left-[31px] top-1.5 h-3 w-3 rounded-full ring-4 ring-card", late ? "bg-conflict" : "bg-atrisk")} />
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                <p className="min-w-0 text-base font-semibold">{t.title}</p>
                <p className={cn("shrink-0 text-sm font-semibold tabular-nums sm:text-base", late ? "text-conflict" : "text-atrisk")}>
                  {late ? `${Math.abs(t.slackDays)} days short` : `${t.slackDays} day${t.slackDays === 1 ? "" : "s"} to spare`}
                </p>
              </div>
              <p className="mt-1 text-base leading-relaxed text-muted-foreground">{affectedReasons[t.id]}</p>
            </li>
          );
        })}
      </ol>

      <div className="pt-5">
        <Button ref={suggestionsButton} onClick={() => flip(true)} className="h-auto w-full whitespace-normal py-4 text-base">
          <Sparkles aria-hidden="true" /> See Bandhan AI’s suggestions <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </div>
    <div aria-hidden={!flipped} inert={!flipped} className={cn("col-start-1 row-start-1 flex min-w-0 flex-col rounded-3xl border bg-card p-6 shadow-elegant [backface-visibility:hidden] [transform:rotateY(180deg)] md:p-8", !flipped && "absolute inset-0 overflow-hidden")}>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold"><Sparkles className="h-4 w-4" aria-hidden="true" /> Sample recovery preview</p>
      <h3 className="mt-2 text-xl font-semibold leading-snug text-primary md:text-2xl">Bandhan AI’s recovery suggestions</h3>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">Three ways to handle the printing delay, with their trade-offs.</p>
      <ol className="mt-5 divide-y divide-border">
        {[...printingDelay.options].sort((a, b) => Number(Boolean(b.recommended)) - Number(Boolean(a.recommended))).map((option, index) => (
          <li key={option.id} className="py-4 first:pt-0">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-sm font-semibold text-primary">{index + 1}</span>
              <div className="min-w-0">
                {option.recommended && <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">Recommended</p>}
                <h4 className="text-base font-semibold">{option.title}</h4>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{option.summary}</p>
                <p className="mt-2 text-sm font-semibold text-primary">{option.cost}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">Trade-off:</span> {option.tradeoff}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <div className="pt-4">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> You decide. Nothing changes without your approval.</p>
        <Button ref={backButton} variant="outline" onClick={() => flip(false)} className="mt-4"><ArrowLeft aria-hidden="true" /> Back to impact</Button>
      </div>
    </div>
      </div>
    </div>
  );
}
