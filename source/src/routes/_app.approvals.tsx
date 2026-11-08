import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Check, MessageSquare, Pencil, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, PageHeader, Panel } from "@/components/wedflow/status";
import { usePlan } from "@/data/store";
import { decidePlannerProposal } from "@/lib/plan.functions";
import type { ProposalRecord, ProposalStatus } from "@/lib/plan.server";
import { fmtDate } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/approvals")({
  head: appHead("Approvals", "Review changes proposed by your wedding planner: approve, reject or request changes."),
  component: Approvals,
});

type Decision = Exclude<ProposalStatus, "pending">;
const labels: Record<Decision, string> = { approved: "Approved", rejected: "Rejected", changes_requested: "Changes requested" };

function Approvals() {
  const { auth } = Route.useRouteContext();
  const { proposals, people, wedding } = usePlan();
  const allowed = auth.membership.role === "Couple" || auth.membership.role === "Partner";
  const isPlanner = auth.membership.role === "Planner";
  const plannerName = people.find((p) => p.role === "Planner")?.name ?? "your planner";
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={isPlanner ? "Approvals (sent)" : "Planner approvals"} subtitle={allowed ? `Changes proposed by ${plannerName}. Nothing applies until you decide.` : `Sent to ${wedding.coupleNames} for approval. Only the couple can decide.`} />
      <div className="space-y-4">
        {proposals.length === 0 && <Panel><p className="text-sm text-muted-foreground">No requests yet.</p></Panel>}
        {[...proposals].reverse().map((p) => <ProposalCard key={p.id} p={p} allowed={allowed} isPlanner={isPlanner} />)}
      </div>
    </div>
  );
}

function ProposalCard({ p, allowed, isPlanner }: { p: ProposalRecord; allowed: boolean; isPlanner: boolean }) {
  const { tasks, people, wedding } = usePlan();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const planner = people.find((x) => x.id === p.proposedBy) ?? { name: p.proposerName || "Planner", initials: (p.proposerName || "P").slice(0, 2).toUpperCase() };
  const d = p.status === "pending" ? undefined : p.status;

  // Saved in the database, so the other account sees it on their next page load.
  const decide = async (decision: ProposalStatus, withNote?: string) => {
    setBusy(true);
    const r = await decidePlannerProposal({ data: { id: p.id, decision, ...(withNote ? { note: withNote } : {}) } });
    await router.invalidate();
    setBusy(false);
    if (!r.ok) return void toast.error(r.error);
    setNoting(false);
    setNote("");
    toast.success(decision === "pending" ? "Decision undone" : labels[decision], {
      description: decision === "pending" ? "The request is pending again." : decision === "changes_requested" ? `Sent back to ${planner.name.split(" ")[0]} with your note.` : "Your planner will see this decision.",
    });
  };

  return (
    <Panel className={d && d !== "changes_requested" ? "opacity-80" : ""}>
      <div className="flex items-start gap-3">
        <Avatar initials={planner.initials} />
        <div className="flex-1">
          <p className="text-xs text-muted-foreground">{planner.name} · {p.revision > 1 ? `revised ${fmtDate(p.submitted)} · version ${p.revision}` : `proposed ${fmtDate(p.submitted)}`}</p>
          <h2 className="mt-1 text-2xl font-semibold">{p.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{p.detail}</p>
          <p className="mt-2 text-xs">Affects: {p.affects.map((a) => <Link key={a} to="/tasks/$id" params={{ id: a }} className="mr-2 font-semibold text-primary hover:underline">{tasks.find((t) => t.id === a)?.title ?? a}</Link>)}</p>
          {p.change && (
            <p className="mt-2 text-sm"><span className="font-semibold">Proposed change:</span> move “{tasks.find((t) => t.id === p.change?.taskKey)?.title ?? p.change.taskKey}” to {fmtDate(p.change.newDate)}</p>
          )}
          {p.note && (
            <p className="mt-3 rounded-xl border border-gold/40 bg-gold/5 p-3 text-sm">
              <span className="font-semibold">{p.status === "changes_requested" ? `${wedding.coupleNames} asked for changes: ` : p.status === "pending" ? "Earlier note from the couple: " : "Couple's note: "}</span>{p.note}
            </p>
          )}
        </div>
      </div>
      {noting && (
        <div className="mt-4 space-y-2">
          <Textarea autoFocus value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={`What should ${planner.name.split(" ")[0]} change? e.g. "Keep 10am but add a second artist instead."`} className="bg-card" />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setNoting(false)}>Cancel</Button>
            <Button size="sm" className="rounded-full" disabled={busy || !note.trim()} onClick={() => decide("changes_requested", note.trim())}><Send className="mr-1 h-4 w-4" />Send back to planner</Button>
          </div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t pt-4">
        {isPlanner ? (
          p.status === "changes_requested" ? (<>
            <span className="mr-auto text-sm font-semibold">Changes requested by the couple</span>
            <Button asChild size="sm" className="rounded-full"><Link to="/planner" hash="requests" search={{ revise: p.id }}><Pencil className="mr-1 h-4 w-4" />Revise and resend</Link></Button>
          </>) : <span className="text-sm font-semibold">{d ? labels[d] : "Pending couple approval"}{d === "approved" ? (p.appliedVersion ? " · applied to the schedule" : " · decision recorded, not auto-applied") : ""}</span>
        ) : !allowed ? <span className="text-sm font-semibold">{d ? labels[d] : "Pending couple approval"}</span>
        : d ? (<>
          <span className="mr-auto text-sm font-semibold">{labels[d]}{d === "changes_requested" ? " · waiting for the planner to revise" : d === "approved" ? (p.appliedVersion ? " · applied to the schedule" : " · decision recorded, not auto-applied (no date change in this request)") : ""}</span>
          {!p.appliedVersion && <Button variant="ghost" size="sm" disabled={busy} onClick={() => decide("pending")}>Undo</Button>}
        </>) : !noting && (<>
          <Button variant="ghost" size="sm" className="rounded-full" disabled={busy} onClick={() => decide("rejected")}><X className="mr-1 h-4 w-4" />Reject</Button>
          <Button variant="outline" size="sm" className="rounded-full" disabled={busy} onClick={() => setNoting(true)}><MessageSquare className="mr-1 h-4 w-4" />Request change</Button>
          {p.change
            ? <Button asChild size="sm" className="rounded-full"><Link to="/replan/$id" params={{ id: p.change.taskKey }} search={{ date: p.change.newDate, proposal: p.id }}><Check className="mr-1 h-4 w-4" />Review & apply</Link></Button>
            : <Button size="sm" className="rounded-full" disabled={busy} onClick={() => decide("approved")}><Check className="mr-1 h-4 w-4" />Approve</Button>}
        </>)}
      </div>
    </Panel>
  );
}
