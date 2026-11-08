import { createFileRoute, Link, notFound, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { addDays, format, parseISO } from "date-fns";
import { ArrowRight, Check, CheckCircle2, Clock, Loader2, Pencil, RotateCcw, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImpactCascade } from "@/components/wedflow/ImpactCascade";
import { AiLabel, Panel, StatusBadge } from "@/components/wedflow/status";
import { isISODate } from "@/data/engine";
import { printingDelay, vendorById } from "@/data/wedding";
import { fmtDate, slackLabel } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { approveTaskChange, previewTaskChange } from "@/lib/plan.functions";
import { getImpactInsight } from "@/lib/ai.functions";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const plusDays = (d: string, n: number) => format(addDays(parseISO(d), n), "yyyy-MM-dd");

// /replan/<task key>?date=<new date>: preview what that new date does. Nothing is saved until Approve.
export const Route = createFileRoute("/_app/replan/$id")({
  // proposal=<id>: applying a planner request; approving also settles it (same transaction).
  validateSearch: z.object({ date: z.string().optional(), proposal: z.string().uuid().optional() }),
  beforeLoad: ({ params, search, context }) => {
    const printing = context.plan.tasks.find((t) => t.id === printingDelay.taskId);
    // Old link to the scripted demo scenario → the same preview, now computed from the database.
    if (params.id === printingDelay.id) {
      if (!printing) throw notFound();
      throw redirect({ to: "/replan/$id", params: { id: printing.id }, search: { date: plusDays(printing.due, printingDelay.delayDays) } });
    }
    const task = context.plan.tasks.find((t) => t.id === params.id);
    if (!task) throw notFound();
    if (!search.date || !isISODate(search.date)) throw redirect({ to: "/tasks/$id", params: { id: task.id } });
  },
  head: appHead("Change impact", "What changed, what's affected, why, and recovery options to approve."),
  component: Replan,
  notFoundComponent: () => <p className="p-8">Task not found. <Link to="/tasks" className="text-primary underline">Back to tasks</Link></p>,
});

function Replan() {
  const { id } = Route.useParams();
  const { date, proposal: proposalId } = Route.useSearch();
  const { auth, plan } = Route.useRouteContext();
  const navigate = useNavigate();
  const router = useRouter();
  const canApprove = auth.membership.role === "Couple" || auth.membership.role === "Partner";
  const fromProposal = plan.proposals.find((p) => p.id === proposalId && p.status === "pending" && p.change?.taskKey === id && p.change?.newDate === date);
  const [optionId, setOptionId] = useState<string | null | undefined>(undefined);
  const [modifying, setModifying] = useState(false);
  const [mod, setMod] = useState<Record<string, number>>({});
  const [approving, setApproving] = useState(false);
  const newDate = date as string;

  const queryClient = useQueryClient();
  // AI explanation/options load separately; the computed preview below never waits for them.
  const insightKey = ["impact-insight", plan.wedding.id, plan.scheduleVersion, id, newDate];
  const insight = useQuery({ queryKey: insightKey, queryFn: () => getImpactInsight({ data: { taskKey: id, newDate } }), staleTime: Infinity });
  const retryInsight = async () => queryClient.setQueryData(insightKey, await getImpactInsight({ data: { taskKey: id, newDate, force: true } }));
  const aiOptions = insight.data?.status === "ok" ? insight.data.options.length : 0;

  const input = { taskKey: id, newDate, optionId: optionId ?? null, ...(Object.keys(mod).length ? { modification: mod } : {}) };
  const q = useQuery({
    queryKey: ["change-preview", plan.wedding.id, plan.scheduleVersion, aiOptions, input],
    queryFn: () => previewTaskChange({ data: input }),
    placeholderData: keepPreviousData,
  });
  const res = q.data;
  const change = res?.ok ? res.change : null;

  // Pre-select the recommended option the first time options arrive.
  useEffect(() => {
    if (change && optionId === undefined) setOptionId(change.options.find((o) => o.recommended)?.id ?? change.options[0]?.id ?? null);
  }, [change, optionId]);

  if (res && !res.ok) return <Panel><p className="text-sm text-destructive">{res.error}</p><Link to="/tasks/$id" params={{ id }} className="mt-3 inline-block text-sm text-primary underline">Back to the task</Link></Panel>;
  if (!change) return <Panel><p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Calculating impact…</p></Panel>;

  const option = change.options.find((o) => o.id === change.optionId);
  // A modified option must be previewed again before it can be approved.
  const fresh = !q.isPlaceholderData && !q.isFetching;
  const conflicts = change.impact.filter((t) => t.status === "Conflict").length;
  const atRisk = change.impact.filter((t) => t.status === "At Risk").length;
  const moved = change.impact.filter((t) => t.id !== id && t.shiftDays > 0).length;
  const compare = change.preview.filter((t) => t.id !== id && (t.shiftDays > 0 || t.newDeadline !== t.deadline));
  const who = vendorById(change.task.vendorId ?? undefined)?.name ?? change.task.ownerName;
  const delayText = change.delayDays === 0 ? "keeps its date" : change.delayDays > 0 ? `delayed by ${change.delayDays} day${change.delayDays === 1 ? "" : "s"}` : `${-change.delayDays} day${change.delayDays === -1 ? "" : "s"} earlier`;

  const approve = async () => {
    setApproving(true);
    const r = await approveTaskChange({ data: { ...input, optionId: change.optionId, expectedVersion: change.scheduleVersion, ...(fromProposal ? { proposalId: fromProposal.id } : {}) } });
    setApproving(false);
    if (!r.ok) {
      toast.error(r.error);
      await router.invalidate(); // pick up someone else's change, then preview again
      return;
    }
    toast.success("Timeline updated", { description: "Every screen now shows the new dates." });
    await router.invalidate();
    navigate({ to: "/message/$id", params: { id: String(r.scheduleVersion) } });
  };
  const dismiss = () => {
    toast("Change dismissed", { description: "Nothing was changed on your timeline." });
    navigate({ to: "/tasks/$id", params: { id } });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to="/dashboard" className="hover:text-primary">Dashboard</Link><span>/</span>
        <Link to="/tasks/$id" params={{ id }} className="hover:text-primary">{change.task.title}</Link><span>/</span><span>Change impact</span>
      </div>

      {fromProposal && (
        <div className="rounded-xl border border-gold/40 bg-gold/5 px-4 py-3 text-sm">
          Applying {fromProposal.proposerName || "the planner"}'s request: <b>{fromProposal.title}</b>. Approving below moves the schedule and marks the request approved.
        </div>
      )}
      {/* 1. What changed */}
      <div className="rounded-3xl border bg-card p-6 shadow-soft md:p-8">
        <Step n={1} label="What changed" />
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold md:text-4xl">{change.demoStory ? printingDelay.headline : `${change.task.title} ${delayText}`}</h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">{change.demoStory ? printingDelay.cause : "This is a preview. Nothing changes until you approve."}</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-delayed-soft px-4 py-3">
            <Clock className="h-6 w-6 text-delayed" />
            <div className="text-sm"><p className="font-semibold">{fmtDate(change.task.due)} → {fmtDate(change.task.newDate)}</p><p className="text-muted-foreground">{who}</p></div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* 2. What's affected + why */}
        <Panel>
          <Step n={2} label="What's affected & why" />
          <p className="mb-4 mt-1 text-xs text-muted-foreground">Slack is calculated by Bandhan AI's dependency rules, not by AI.</p>
          <ImpactCascade schedule={change.impact} triggerId={id} reasons={change.reasons} />
          <div className="mt-4 flex gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-conflict" />Conflict: deadline will be missed</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-atrisk" />At risk: ≤ 2 days buffer</span>
          </div>
        </Panel>

        <div className="space-y-6">
          {/* 3. Why it matters */}
          <div className="rounded-2xl border border-gold/40 bg-gold/5 p-5 shadow-soft">
            <Step n={3} label="Why it matters" />
            <div className="mt-3 flex gap-3">
              <Sparkles className="mt-1 h-5 w-5 shrink-0 text-gold" />
              <div>
                <AiLabel>AI explanation</AiLabel>
                {!insight.data ? (
                  <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Bandhan AI is explaining the impact…</p>
                ) : insight.data.status === "ok" ? (
                  <p className="mt-2 font-serif text-xl leading-snug">“{insight.data.explanation}”</p>
                ) : (
                  <div className="mt-2 text-sm">
                    <p className="font-semibold">Explanation unavailable right now.</p>
                    <p className="mt-1 text-muted-foreground">{moved === 0 ? "No other task depends on this date." : `${moved} task${moved === 1 ? "" : "s"} move with this change.`} The impact shown is calculated without AI and is accurate.</p>
                    <Button variant="outline" size="sm" className="mt-2 rounded-full" onClick={retryInsight}><RotateCcw className="mr-1 h-3.5 w-3.5" />Try again</Button>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center text-sm">
              <div className="rounded-xl bg-conflict-soft p-3"><p className="font-serif text-3xl font-semibold text-conflict">{conflicts}</p><p className="text-xs">Conflict</p></div>
              <div className="rounded-xl bg-atrisk-soft p-3"><p className="font-serif text-3xl font-semibold text-atrisk">{atRisk}</p><p className="text-xs">At risk</p></div>
            </div>
          </div>

          {/* 4. Recovery options */}
          <Panel>
            <div className="flex items-center justify-between">
              <Step n={4} label="Recovery options" />
              {change.options.length > 0 && <AiLabel />}
            </div>
            {change.options.length === 0 ? (
              change.delayDays > 0 && !insight.data ? (
                <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Bandhan AI is proposing recovery options…</p>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                  <p>{change.delayDays <= 0 ? "This change doesn't delay anything, so no recovery is needed." : insight.data?.status === "unavailable" ? "Suggested options are unavailable right now." : "Bandhan AI found no option that holds up against your schedule."} You can approve the new date as it is, or dismiss it.</p>
                  {change.delayDays > 0 && insight.data?.status === "unavailable" && <Button variant="outline" size="sm" className="mt-2 rounded-full" onClick={retryInsight}><RotateCcw className="mr-1 h-3.5 w-3.5" />Try again</Button>}
                </div>
              )
            ) : (
              <div className="mt-4 space-y-2.5">
                {change.options.map((o) => (
                  <button key={o.id} type="button" onClick={() => { setOptionId(o.id); setMod({}); setModifying(false); }}
                    className={cn("w-full rounded-2xl border p-4 text-left transition", change.optionId === o.id ? "border-primary bg-accent/40 ring-1 ring-primary" : "hover:border-primary/40")}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold">{o.title}</p>
                      {o.recommended && <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">Recommended</span>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{o.summary}</p>
                    <p className="mt-2 text-xs"><span className="font-semibold">Trade-off:</span> {o.tradeoff}{o.cost && <> · <span className="font-semibold">{o.cost}</span></>}</p>
                    {"result" in o && <p className="mt-1 text-xs text-muted-foreground">Calculated if approved: {(o as { result: { conflicts: number; atRisk: number } }).result.conflicts} conflict · {(o as { result: { conflicts: number; atRisk: number } }).result.atRisk} at risk</p>}
                  </button>
                ))}
                {change.options.every((o) => o.id.startsWith("ai-")) && (
                  <button type="button" onClick={() => { setOptionId(null); setMod({}); setModifying(false); }}
                    className={cn("w-full rounded-2xl border p-4 text-left text-sm transition", change.optionId === null ? "border-primary bg-accent/40 ring-1 ring-primary" : "hover:border-primary/40")}>
                    <p className="font-semibold">Keep the new date as it is</p>
                    <p className="mt-1 text-muted-foreground">No recovery: approve the change exactly as previewed.</p>
                  </button>
                )}
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* Preview of result */}
      <Panel>
        <h2 className="text-2xl font-semibold">If you approve “{option?.title ?? "the new date"}”{change.modified && " (modified)"}</h2>
        {compare.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Only {change.task.title} changes.</p> : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {compare.map((after) => {
              const before = change.impact.find((t) => t.id === after.id);
              return (
                <div key={after.id} className="rounded-xl border p-3">
                  <p className="text-sm font-semibold">{after.title}</p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs">
                    {before && <StatusBadge status={before.status} />}<ArrowRight className="h-3 w-3" /><StatusBadge status={after.status} />
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">Slack {before ? slackLabel(before.slackDays) : "—"} → <b className="text-foreground">{slackLabel(after.slackDays)}</b></p>
                </div>
              );
            })}
          </div>
        )}
        {modifying && option && (
          <div className="mt-4 rounded-xl border border-dashed p-4 text-sm">
            <p className="font-semibold">Modify “{option.title}”</p>
            <p className="mt-1 text-muted-foreground">Change the numbers below. The impact above is recalculated, and you approve the modified version.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {option.editable.map((f) => (
                <div key={f.path} className="space-y-1.5">
                  <Label htmlFor={f.path}>{f.label}</Label>
                  <Input id={f.path} type="number" min={f.min} max={f.max} step={1} className="bg-card"
                    value={mod[f.path] ?? f.value}
                    onChange={(e) => setMod((m) => ({ ...m, [f.path]: Number(e.target.value) }))} />
                </div>
              ))}
            </div>
            {Object.keys(mod).length > 0 && <Button variant="link" className="mt-2 h-auto p-0" onClick={() => setMod({})}>Reset to the original option</Button>}
          </div>
        )}
      </Panel>

      {/* Decision */}
      <div className="sticky bottom-4 z-10 flex flex-col items-stretch justify-between gap-3 rounded-2xl border bg-card/95 p-4 shadow-elegant backdrop-blur sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">
          {!fresh ? <span className="inline-flex items-center gap-1"><Loader2 className="h-4 w-4 animate-spin" />Recalculating…</span>
            : plan.lastChange?.taskKey === id ? <span className="inline-flex items-center gap-1 text-ontrack"><CheckCircle2 className="h-4 w-4" />A change to this task was already approved. This previews another one.</span>
            : canApprove ? "Nothing changes on your timeline until you approve."
            : `View only: ${plan.wedding.coupleNames} approve changes. Send them a request with this impact.`}
        </p>
        {canApprove ? <div className="flex gap-2">
          <Button variant="ghost" className="rounded-full" onClick={dismiss}><X className="mr-1 h-4 w-4" />Dismiss</Button>
          <Button variant="outline" className="rounded-full" disabled={!option?.editable.length} onClick={() => setModifying((m) => !m)}><Pencil className="mr-1 h-4 w-4" />Modify</Button>
          <Button className="rounded-full px-6" disabled={!fresh || approving} onClick={approve}>{approving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Check className="mr-1 h-4 w-4" />}Approve</Button>
        </div> : <Button asChild className="rounded-full"><Link to="/planner" hash="requests" search={{ task: id, date: newDate }}>Raise a request about this <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>}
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
