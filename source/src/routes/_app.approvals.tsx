import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Check, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, PageHeader, Panel } from "@/components/wedflow/status";
import { usePlan } from "@/data/store";
import { decidePlannerProposal } from "@/lib/plan.functions";
import type { ProposalStatus } from "@/lib/plan.server";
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
  const { proposals, tasks, people, wedding } = usePlan();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const allowed = auth.membership.role === "Couple" || auth.membership.role === "Partner";
  const isPlanner = auth.membership.role === "Planner";
  // Saved in the database, so the planner sees the decision on her next page load.
  const decide = async (id: string, d: ProposalStatus) => {
    if (!allowed) return;
    setBusy(true);
    const r = await decidePlannerProposal({ data: { id, decision: d } });
    await router.invalidate();
    setBusy(false);
    if (!r.ok) return void toast.error(r.error);
    toast.success(d === "pending" ? "Decision undone" : labels[d], { description: d === "pending" ? "The request is pending again." : "Your planner will see this decision." });
  };
  const plannerName = people.find((p) => p.role === "Planner")?.name ?? "your planner";
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={isPlanner ? "Approvals (sent)" : "Planner approvals"} subtitle={allowed ? `Changes proposed by ${plannerName}. Nothing applies until you decide.` : `Sent to ${wedding.coupleNames} for approval. Only the couple can decide.`} />
      <div className="space-y-4">
        {proposals.length === 0 && <Panel><p className="text-sm text-muted-foreground">No requests yet.</p></Panel>}
        {[...proposals].reverse().map((p) => {
          const planner = people.find((x) => x.id === p.proposedBy) ?? { name: p.proposerName || "Planner", initials: (p.proposerName || "P").slice(0, 2).toUpperCase() };
          const d = p.status === "pending" ? undefined : p.status;
          return (
            <Panel key={p.id} className={d ? "opacity-80" : ""}>
              <div className="flex items-start gap-3">
                <Avatar initials={planner.initials} />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">{planner.name} · proposed {fmtDate(p.submitted)}</p>
                  <h2 className="mt-1 text-2xl font-semibold">{p.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{p.detail}</p>
                  <p className="mt-2 text-xs">Affects: {p.affects.map((a) => <Link key={a} to="/tasks/$id" params={{ id: a }} className="mr-2 font-semibold text-primary hover:underline">{tasks.find((t) => t.id === a)?.title ?? a}</Link>)}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t pt-4">
                {!allowed ? <span className="text-sm font-semibold">{d ? labels[d] : "Pending couple approval"}</span> : d ? (
                  <>
                    <span className="mr-auto text-sm font-semibold">{labels[d]}</span>
                    <Button variant="ghost" size="sm" disabled={busy} onClick={() => decide(p.id, "pending")}>Undo</Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" size="sm" className="rounded-full" disabled={busy} onClick={() => decide(p.id, "rejected")}><X className="mr-1 h-4 w-4" />Reject</Button>
                    <Button variant="outline" size="sm" className="rounded-full" disabled={busy} onClick={() => decide(p.id, "changes_requested")}><MessageSquare className="mr-1 h-4 w-4" />Request change</Button>
                    <Button size="sm" className="rounded-full" disabled={busy} onClick={() => decide(p.id, "approved")}><Check className="mr-1 h-4 w-4" />Approve</Button>
                  </>
                )}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
