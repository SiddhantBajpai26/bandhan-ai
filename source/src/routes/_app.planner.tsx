import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ArrowRight, CheckCircle2, Loader2, Network, RotateCcw, Send, Sparkles, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AiLabel, PageHeader, Panel, StatusBadge } from "@/components/wedflow/status";
import { AiUsage } from "@/components/wedflow/AiUsage";
import { draftPlannerRequest, getPlannerBriefing } from "@/lib/ai.functions";
import { useDemo, usePlan, useSchedule } from "@/data/store";
import { revisePlannerProposal, setTaskDone, submitPlannerProposal } from "@/lib/plan.functions";
import { daysFromToday, fmtDate, inr } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/planner")({
  ssr: false,
  // Arriving from a change preview pre-fills the request: /planner?task=rsvp&date=2027-01-20#requests
  // ?revise=<id> opens a request the couple sent back, ready to edit and resend.
  validateSearch: z.object({ task: z.string().max(64).optional(), date: z.string().max(10).optional(), revise: z.string().max(64).optional() }),
  head: appHead("Planner workspace", "The planner's workspace: owned tasks, approval requests, wedding graph and vendors."),
  component: Planner,
});

function Planner() {
  const demo = useDemo();
  const schedule = useSchedule();
  const plan = usePlan();
  const { wedding, vendors } = plan;
  const vendorById = (k?: string) => vendors.find((v) => v.id === k);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [affects, setAffects] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [drafted, setDrafted] = useState(false);
  const mine = schedule.filter((t) => t.ownerId === (demo.personId || "meera"));
  // Optional concrete change: "move <task> to <date>". Approved through the impact preview, it moves the schedule.
  const [changeTask, setChangeTask] = useState("");
  const [changeDate, setChangeDate] = useState("");
  const change = changeTask && changeDate ? { taskKey: changeTask, newDate: changeDate } : null;
  const toggleDone = async (taskKey: string, done: boolean) => {
    const r = await setTaskDone({ data: { taskKey, done } });
    await router.invalidate();
    if (!r.ok) toast.error(r.error);
  };
  const queryClient = useQueryClient();
  const { task: prefillTask, date: prefillDate, revise: reviseId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const revising = plan.proposals.find((p) => p.id === reviseId && p.status === "changes_requested");

  // AI briefing loads after the page; her task list above never waits for it.
  const loadBriefing = async (force: boolean) => {
    const r = await getPlannerBriefing({ data: { force } });
    void queryClient.invalidateQueries({ queryKey: ["ai-usage"] });
    return r;
  };
  const briefingKey = ["planner-briefing", wedding.id, plan.scheduleVersion];
  const briefing = useQuery({ queryKey: briefingKey, queryFn: () => loadBriefing(false), staleTime: Infinity });
  const retryBriefing = async () => queryClient.setQueryData(briefingKey, await loadBriefing(true));

  useEffect(() => {
    if (!revising) return;
    setTitle(revising.title);
    setDetail(revising.detail);
    setAffects(revising.affects);
    setChangeTask(revising.change?.taskKey ?? "");
    setChangeDate(revising.change?.newDate ?? "");
    setDrafted(false);
    document.getElementById("requests")?.scrollIntoView({ behavior: "smooth" });
  }, [revising?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = plan.tasks.find((x) => x.id === prefillTask);
    if (!t) return;
    setAffects([t.id]);
    if (prefillDate) {
      setTitle(`Move “${t.title}” to ${fmtDate(prefillDate)}`);
      setChangeTask(t.id);
      setChangeDate(prefillDate);
    }
  }, [prefillTask, prefillDate, plan.tasks]);

  // Gemini turns her rough one-liner into a clear request. It only fills the form; she reviews and sends.
  const draft = async () => {
    setError("");
    if ((!revising && !title.trim()) || !affects.length) return setError("Write a rough one-line idea and tick what it affects, then draft with AI.");
    setDrafting(true);
    // When revising, the AI reads the couple's note and the request they sent back.
    const r = await draftPlannerRequest({ data: { intent: title, affects, ...(revising ? { reviseId: revising.id } : {}) } });
    setDrafting(false);
    void queryClient.invalidateQueries({ queryKey: ["ai-usage"] });
    if (r.status !== "ok") return setError(r.reason === "rate_limited" ? "AI drafting is unavailable right now (free-tier limit reached). You can still write the request yourself." : "AI drafting is unavailable right now. You can still write the request yourself.");
    setTitle(r.title);
    setDetail(r.rationale);
    setDrafted(true);
  };
  const startRequest = (taskKey: string) => {
    setAffects([taskKey]);
    document.getElementById("requests")?.scrollIntoView({ behavior: "smooth" });
  };
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const history = [...plan.proposals].reverse();
  const statusLabel = { pending: "Pending", approved: "Approved", rejected: "Rejected", changes_requested: "Changes requested" } as const;
  // Saved in the database, so the couple sees it on their Approvals page.
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const r = revising
      ? await revisePlannerProposal({ data: { id: revising.id, title, detail, affects, change } })
      : await submitPlannerProposal({ data: { title, detail, affects, change } });
    setSending(false);
    if (!r.ok) { setError(r.error); return; }
    if (revising) void navigate({ search: {}, hash: "requests" });
    await router.invalidate();
    setTitle(""); setDetail(""); setAffects([]); setError(""); setDrafted(false); setChangeTask(""); setChangeDate("");
    toast.success(revising ? `Revised request sent back to ${wedding.coupleNames}` : `Sent to ${wedding.coupleNames} for approval`);
  };
  return (
    <div className="space-y-8">
      <PageHeader title={`${demo.userName}'s workspace`} subtitle={`${wedding.coupleNames} · ${wedding.city} · ${daysFromToday(wedding.weddingDate)} days to go`} />
      <Panel className="border-gold/40">
        <div className="flex items-center justify-between">
          <AiLabel>Planner briefing</AiLabel>
          <span className="text-xs text-muted-foreground">{briefing.data?.status === "ok" ? "Written by Bandhan AI from the calculated schedule" : ""}</span>
        </div>
        {!briefing.data ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Writing your briefing…</p>
        ) : briefing.data.status === "unavailable" ? (
          <div className="mt-4 rounded-xl border border-dashed p-4 text-sm">
            <p className="font-semibold">Your briefing is unavailable right now.</p>
            <p className="mt-1 text-muted-foreground">Your tasks and their statuses below are calculated without AI and are up to date.</p>
            <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={retryBriefing}><RotateCcw className="mr-1 h-3.5 w-3.5" />Try again</Button>
          </div>
        ) : (<>
          <p className="mt-3 font-serif text-xl leading-snug">{briefing.data.summary}</p>
          {briefing.data.items.length > 0 && <ol className="mt-4 space-y-3">
            {briefing.data.items.map((b) => (
              <li key={b.taskKey} className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center">
                <span className="w-fit shrink-0 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">{b.kind === "your_task" ? "Your task" : b.kind === "vendor_followup" ? "Vendor follow-up" : "Raise with the couple"}</span>
                <Link to="/tasks/$id" params={{ id: b.taskKey }} className="flex-1 text-sm hover:underline">{b.text}</Link>
                {b.kind === "raise_with_couple" && <Button variant="outline" size="sm" className="shrink-0 rounded-full" onClick={() => startRequest(b.taskKey)}>Start a request</Button>}
              </li>
            ))}
          </ol>}
        </>)}
        <AiUsage />
      </Panel>
      <section id="my-tasks" className="scroll-mt-24">
        <h2 className="mb-4 text-xl font-semibold">My tasks</h2>
        {mine.map((t) => (
          <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg border bg-card p-5 sm:flex sm:justify-between">
            <div className="min-w-0"><Link to="/tasks/$id" params={{ id: t.id }} className="font-semibold text-primary hover:underline">{t.title}</Link><p className="mt-1 text-sm text-muted-foreground">Due {fmtDate(t.newDue)}{vendorById(t.vendorId)?.name ? ` · ${vendorById(t.vendorId)?.name}` : ""}</p><div className="mt-2"><StatusBadge status={t.status} /></div></div>
            <Button variant={t.status === "Done" ? "secondary" : "outline"} onClick={() => toggleDone(t.id, t.status !== "Done")} className="shrink-0"><CheckCircle2 />{t.status === "Done" ? "Reopen task" : "Mark as done"}</Button>
          </div>
        ))}
      </section>
      <section id="requests" className="scroll-mt-24 border-t pt-7">
        <h2 className="text-xl font-semibold">Raise an approval request</h2>
        <p className="mt-1 text-sm text-muted-foreground">Sent to {wedding.coupleNames} for approval. Their decision comes before any plan changes.</p>
        {revising && (
          <div className="mt-4 rounded-xl border border-gold/40 bg-gold/5 p-4 text-sm">
            <p className="font-semibold">Revising “{revising.title}”</p>
            {revising.note && <p className="mt-1"><span className="text-muted-foreground">{wedding.coupleNames} asked:</span> {revising.note}</p>}
            <button type="button" className="mt-2 text-xs font-medium text-primary hover:underline" onClick={() => { setTitle(""); setDetail(""); setAffects([]); void navigate({ search: {}, hash: "requests" }); }}>Cancel revising</button>
          </div>
        )}
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div><Label htmlFor="proposal-title">One-line description</Label><Input id="proposal-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What would you like to change?" className="mt-2 bg-card" required maxLength={160} /></div>
          <div><Label htmlFor="proposal-rationale">Rationale</Label><Textarea id="proposal-rationale" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Why is this change needed?" className="mt-2 bg-card" required maxLength={1500} /></div>
          <fieldset><legend className="text-sm font-medium">What it affects</legend><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{plan.tasks.filter((t) => t.baseStatus !== "done").map((t) => <label key={t.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={affects.includes(t.id)} onChange={(e) => setAffects((ids) => e.target.checked ? [...ids, t.id] : ids.filter((id) => id !== t.id))} className="mt-1 accent-primary" />{t.title}</label>)}</div></fieldset>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px]">
            <div><Label htmlFor="change-task">Date change (optional)</Label>
              <select id="change-task" value={changeTask} onChange={(e) => setChangeTask(e.target.value)} className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm">
                <option value="">No date change, just a decision</option>
                {plan.tasks.filter((t) => t.baseStatus !== "done").map((t) => <option key={t.id} value={t.id}>Move “{t.title}”</option>)}
              </select></div>
            <div><Label htmlFor="change-date">to</Label><Input id="change-date" type="date" value={changeDate} disabled={!changeTask} onChange={(e) => setChangeDate(e.target.value)} className="mt-2 bg-card" /></div>
          </div>
          {change && <p className="text-xs text-muted-foreground">If {wedding.coupleNames} approve, the schedule really moves (they'll see the calculated impact first).</p>}
          {drafted && <p className="text-xs text-muted-foreground"><Sparkles className="mr-1 inline h-3.5 w-3.5 text-gold" />{revising ? "Revised by Bandhan AI to answer the couple's note." : "Drafted by Bandhan AI."} Review and edit before sending. Nothing is sent until you click Send.</p>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={drafting} onClick={draft}>{drafting ? <Loader2 className="animate-spin" /> : <Sparkles />}{revising ? "Revise with AI" : "Draft with AI"}</Button>
            <Button type="submit" disabled={sending}>{sending ? <Loader2 className="animate-spin" /> : <Send />}{revising ? "Resend for approval" : "Send for approval"}</Button>
          </div>
        </form>
        <h3 className="mb-3 mt-7 text-base font-semibold">Already sent</h3>
        <div className="divide-y border-y">{history.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nothing sent yet.</p>}{history.map((p) => <article key={p.id} className="py-4"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><h4 className="min-w-0 font-semibold">{p.title}</h4><span className="text-xs font-medium text-primary">{statusLabel[p.status]}{p.revision > 1 ? ` · v${p.revision}` : ""}</span></div><p className="mt-1 text-sm text-muted-foreground">{p.detail}</p>{p.status === "changes_requested" && <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-gold/40 bg-gold/5 p-2 text-sm"><span className="flex-1"><b>Couple asked:</b> {p.note ?? "Please revise."}</span><Button type="button" size="sm" variant="outline" onClick={() => void navigate({ search: { revise: p.id }, hash: "requests" })}>Revise and resend</Button></div>}<p className="mt-2 text-xs text-muted-foreground">Sent {fmtDate(p.submitted)} · Affects: {p.affects.map((id) => plan.tasks.find((t) => t.id === id)?.title ?? id).join(", ")}</p></article>)}</div>
      </section>
      <section className="border-t pt-7">
        <div className="flex items-center gap-2"><Network className="h-5 w-5 text-gold" /><h2 className="text-xl font-semibold">Wedding graph</h2></div>
        <p className="mt-2 text-sm text-muted-foreground">The same graph {wedding.coupleNames} see. View impact; send changes through an approval request.</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/graph">View wedding graph <ArrowRight /></Link></Button>
        <Button asChild variant="ghost" className="mt-4"><Link to="/budget">View budget · Read only</Link></Button>
      </section>
      <section className="border-t pt-7">
        <div className="mb-4 flex items-center gap-2"><Store className="h-5 w-5 text-gold" /><h2 className="text-xl font-semibold">Vendors</h2></div>
        <div className="divide-y border-y">{vendors.map((v) => <div key={v.id} className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto]"><div><Link to="/vendors" hash={`vendor-${v.id}`} className="font-semibold text-primary hover:underline">{v.name}</Link><p className="text-sm text-muted-foreground">{v.category} · {v.status}</p></div><p className="text-sm sm:text-right">{v.paymentDue ? <>{inr(v.paymentDue.amount)}<span className="block text-xs text-muted-foreground">Due {fmtDate(v.paymentDue.date)}</span></> : <span className="text-muted-foreground">Payment not set</span>}</p></div>)}</div>
      </section>
    </div>
  );
}