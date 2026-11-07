import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, CheckCircle2, Clock, Pencil, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ImpactCascade } from "@/components/wedflow/ImpactCascade";
import { AiLabel, Panel, StatusBadge } from "@/components/wedflow/status";
import { computeSchedule } from "@/data/engine";
import { setDemo, useDemo, useImpactPreview } from "@/data/store";
import { dependencies, printingDelay, tasks } from "@/data/wedding";
import { slackLabel } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { canApprove } from "@/data/planner";

export const Route = createFileRoute("/_app/replan/$id")({
  loader: ({ params }) => {
    if (params.id !== printingDelay.id) throw notFound();
    return printingDelay;
  },
  head: appHead("Change impact", "What changed, what's affected, why, and AI-recommended recovery options to approve."),
  component: Replan,
});

function Replan() {
  const scenario = Route.useLoaderData();
  const demo = useDemo();
  const navigate = useNavigate();
  const impact = useImpactPreview();
  const [selected, setSelected] = useState(scenario.options.find((o) => o.recommended)!.id);
  const [modifying, setModifying] = useState(false);
  const applied = demo.appliedOptionId;

  const preview = computeSchedule(tasks, dependencies, { taskId: scenario.taskId, delayDays: scenario.delayDays }, scenario.options.find((o) => o.id === selected)!.adjustments);
  const affectedIds = ["dispatch", "rsvp", "catering-count", "caterer-payment"];

  const approve = () => {
    if (!canApprove(demo.role)) return;
    setDemo({ delaySimulated: true, appliedOptionId: selected, dismissed: false });
    toast.success("Timeline updated", { description: "Task dates and statuses have been refreshed." });
    navigate({ to: "/message/$id", params: { id: scenario.messageId } });
  };
  const dismiss = () => {
    if (!canApprove(demo.role)) return;
    setDemo({ delaySimulated: false, appliedOptionId: null, dismissed: false });
    toast("Recommendation dismissed", { description: "No changes were made to your timeline." });
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to="/dashboard" className="hover:text-primary">Dashboard</Link><span>/</span><span>Change impact</span>
      </div>

      {/* 1. What changed */}
      <div className="rounded-3xl border bg-card p-6 shadow-soft md:p-8">
        <Step n={1} label="What changed" />
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold md:text-4xl">{scenario.headline}</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">{scenario.cause}</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-delayed-soft px-4 py-3">
            <Clock className="h-6 w-6 text-delayed" />
            <div className="text-sm"><p className="font-semibold">10 Dec → 17 Dec</p><p className="text-muted-foreground">Kalamkari Press</p></div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* 2 & 3. What's affected + why */}
        <Panel>
          <Step n={2} label="What's affected & why" />
          <p className="mb-4 mt-1 text-xs text-muted-foreground">Slack is calculated by Bandhan AI's dependency rules, not by AI.</p>
          <ImpactCascade schedule={impact} />
          <div className="mt-4 flex gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-conflict" />Conflict: deadline will be missed</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-atrisk" />At risk: ≤ 2 days buffer</span>
          </div>
        </Panel>

        <div className="space-y-6">
          {/* 4. AI explanation */}
          <div className="rounded-2xl border border-gold/40 bg-gold/5 p-5 shadow-soft">
            <Step n={3} label="Why it matters" />
            <div className="mt-3 flex gap-3">
              <Sparkles className="mt-1 h-5 w-5 shrink-0 text-gold" />
              <div>
                <AiLabel>AI explanation</AiLabel>
                <p className="mt-2 font-serif text-xl leading-snug">“{scenario.aiExplanation}”</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center text-sm">
              <div className="rounded-xl bg-conflict-soft p-3"><p className="font-serif text-3xl font-semibold text-conflict">3</p><p className="text-xs">Conflict</p></div>
              <div className="rounded-xl bg-atrisk-soft p-3"><p className="font-serif text-3xl font-semibold text-atrisk">1</p><p className="text-xs">At risk</p></div>
            </div>
          </div>

          {/* 5. Recovery options */}
          <Panel>
            <div className="flex items-center justify-between">
              <Step n={4} label="Recovery options" />
              <AiLabel />
            </div>
            <div className="mt-4 space-y-2.5">
              {scenario.options.map((o) => (
                <button key={o.id} type="button" onClick={() => setSelected(o.id)}
                  className={cn("w-full rounded-2xl border p-4 text-left transition", selected === o.id ? "border-primary bg-accent/40 ring-1 ring-primary" : "hover:border-primary/40")}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{o.title}</p>
                    {o.recommended && <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">Recommended</span>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{o.summary}</p>
                  <p className="mt-2 text-xs"><span className="font-semibold">Trade-off:</span> {o.tradeoff} · <span className="font-semibold">{o.cost}</span></p>
                </button>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      {/* Preview of result */}
      <Panel>
        <h2 className="text-2xl font-semibold">If you approve “{scenario.options.find((o) => o.id === selected)!.title}”</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {affectedIds.map((id) => {
            const before = impact.find((t) => t.id === id)!;
            const after = preview.find((t) => t.id === id)!;
            return (
              <div key={id} className="rounded-xl border p-3">
                <p className="text-sm font-semibold">{after.title}</p>
                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  <StatusBadge status={before.status} /><ArrowRight className="h-3 w-3" /><StatusBadge status={after.status} />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">Slack {slackLabel(before.slackDays)} → <b className="text-foreground">{slackLabel(after.slackDays)}</b></p>
              </div>
            );
          })}
        </div>
        {modifying && (
          <div className="mt-4 rounded-xl border border-dashed p-4 text-sm">
            <p className="font-semibold">Modify option</p>
            <label className="mt-2 block text-muted-foreground">Note for Bandhan AI (e.g. “Only send digital invites to elders' families”)</label>
            <textarea className="mt-1 w-full rounded-lg border bg-background p-2" rows={2} defaultValue="Send digital invites to outstation guests first." />
          </div>
        )}
      </Panel>

      {/* 6. Decision */}
      <div className="sticky bottom-4 z-10 flex flex-col items-stretch justify-between gap-3 rounded-2xl border bg-card/95 p-4 shadow-elegant backdrop-blur sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">{applied ? <span className="inline-flex items-center gap-1 text-ontrack"><CheckCircle2 className="h-4 w-4" />Already applied. You can choose a different option.</span> : "Nothing changes on your timeline until you approve."}</p>
        {canApprove(demo.role) ? <div className="flex gap-2">
          <Button variant="ghost" className="rounded-full" onClick={dismiss}><X className="mr-1 h-4 w-4" />Dismiss</Button>
          <Button variant="outline" className="rounded-full" onClick={() => setModifying((m) => !m)}><Pencil className="mr-1 h-4 w-4" />Modify</Button>
          <Button className="rounded-full px-6" onClick={approve}><Check className="mr-1 h-4 w-4" />Approve</Button>
        </div> : <Button asChild><Link to="/planner" hash="requests">Send an approval request</Link></Button>}
      </div>
    </div>
  );
}

function Step({ n, label }: { n: number; label: string }) {
  return (
    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gold">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[10px] text-gold-foreground">{n}</span>{label}
    </p>
  );
}
