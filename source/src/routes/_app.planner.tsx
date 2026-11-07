import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Network, Send, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, StatusBadge } from "@/components/wedflow/status";
import { sendPlannerProposal, toggleTaskDone, useDemo, usePlan, useSchedule } from "@/data/store";
import { plannerProposals, vendors } from "@/data/wedding";
import { daysFromToday, fmtDate, inr } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/planner")({
  ssr: false,
  head: appHead("Planner workspace", "Meera's operational workspace for Priya and Rahul: owned tasks, approval requests, wedding graph and vendors."),
  component: Planner,
});

function Planner() {
  const demo = useDemo();
  const schedule = useSchedule();
  const plan = usePlan();
  const { wedding } = plan;
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [affects, setAffects] = useState<string[]>([]);
  const [error, setError] = useState("");
  const mine = schedule.filter((t) => t.ownerId === "meera" && t.baseStatus !== "done");
  const history = [...plannerProposals, ...demo.sentProposals];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const issue = sendPlannerProposal({ title, detail, affects });
    if (issue) { setError(issue); return; }
    setTitle(""); setDetail(""); setAffects([]); setError("");
    toast.success("Sent to Priya & Rahul for approval");
  };
  return (
    <div className="space-y-8">
      <PageHeader title={`${demo.userName}'s workspace`} subtitle={`${wedding.coupleNames} · ${wedding.city} · ${daysFromToday(wedding.weddingDate)} days to go`} />
      <section id="my-tasks" className="scroll-mt-24">
        <h2 className="mb-4 text-xl font-semibold">My tasks</h2>
        {mine.map((t) => (
          <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg border bg-card p-5 sm:flex sm:justify-between">
            <div className="min-w-0"><Link to="/tasks/$id" params={{ id: t.id }} className="font-semibold text-primary hover:underline">{t.title}</Link><p className="mt-1 text-sm text-muted-foreground">Due {fmtDate(t.newDue)} · Rajwada Caterers</p><div className="mt-2"><StatusBadge status={t.status} /></div></div>
            <Button variant={t.status === "Done" ? "secondary" : "outline"} onClick={() => toggleTaskDone(t.id)} className="shrink-0"><CheckCircle2 />{t.status === "Done" ? "Reopen task" : "Mark as done"}</Button>
          </div>
        ))}
      </section>
      <section id="requests" className="scroll-mt-24 border-t pt-7">
        <h2 className="text-xl font-semibold">Raise an approval request</h2>
        <p className="mt-1 text-sm text-muted-foreground">Sent to Priya & Rahul for approval. Their decision comes before any plan changes.</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div><Label htmlFor="proposal-title">One-line description</Label><Input id="proposal-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What would you like to change?" className="mt-2 bg-card" required maxLength={160} /></div>
          <div><Label htmlFor="proposal-rationale">Rationale</Label><Textarea id="proposal-rationale" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Why is this change needed?" className="mt-2 bg-card" required maxLength={1500} /></div>
          <fieldset><legend className="text-sm font-medium">What it affects</legend><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{plan.tasks.filter((t) => t.baseStatus !== "done").map((t) => <label key={t.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={affects.includes(t.id)} onChange={(e) => setAffects((ids) => e.target.checked ? [...ids, t.id] : ids.filter((id) => id !== t.id))} className="mt-1 accent-primary" />{t.title}</label>)}</div></fieldset>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit"><Send />Send for approval</Button>
        </form>
        <h3 className="mb-3 mt-7 text-base font-semibold">Already sent</h3>
        <div className="divide-y border-y">{history.map((p) => <article key={p.id} className="py-4"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><h4 className="min-w-0 font-semibold">{p.title}</h4><span className="text-xs font-medium text-primary">{demo.approvals[p.id]?.replaceAll("_", " ") || "Pending"}</span></div><p className="mt-1 text-sm text-muted-foreground">{p.detail}</p><p className="mt-2 text-xs text-muted-foreground">Sent {fmtDate(p.submitted)} · Affects: {p.affects.map((id) => plan.tasks.find((t) => t.id === id)?.title ?? id).join(", ")}</p></article>)}</div>
      </section>
      <section className="border-t pt-7">
        <div className="flex items-center gap-2"><Network className="h-5 w-5 text-gold" /><h2 className="text-xl font-semibold">Wedding graph</h2></div>
        <p className="mt-2 text-sm text-muted-foreground">The same graph Priya & Rahul see. View impact; send changes through an approval request.</p>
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