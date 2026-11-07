import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, PageHeader, Panel } from "@/components/wedflow/status";
import { decideProposal, useDemo, type ApprovalDecision } from "@/data/store";
import { canApprove } from "@/data/planner";
import { personById, plannerProposals, taskById } from "@/data/wedding";
import { fmtDate } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/approvals")({
  head: appHead("Approvals", "Review changes proposed by your wedding planner: approve, reject or request changes."),
  component: Approvals,
});

const labels: Record<ApprovalDecision, string> = { approved: "Approved", rejected: "Rejected", changes_requested: "Changes requested" };

function Approvals() {
  const { approvals, role, sentProposals } = useDemo();
  const allowed = canApprove(role);
  const decide = (id: string, d: ApprovalDecision) => {
    if (!allowed) return;
    decideProposal(id, d);
    toast.success(labels[d], { description: "Meera has been notified." });
  };
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={role === "Planner" ? "Approvals (sent)" : "Planner approvals"} subtitle={allowed ? "Changes proposed by Meera Kapoor. Nothing applies until you decide." : "Sent to Priya & Rahul for approval. Only the couple can decide."} />
      <div className="space-y-4">
        {[...plannerProposals, ...sentProposals].map((p) => {
          const planner = personById(p.proposedBy);
          if (!planner) return null;
          const d = approvals[p.id];
          return (
            <Panel key={p.id} className={d ? "opacity-80" : ""}>
              <div className="flex items-start gap-3">
                <Avatar initials={planner.initials} />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">{planner.name} · proposed {fmtDate(p.submitted)}</p>
                  <h2 className="mt-1 text-2xl font-semibold">{p.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{p.detail}</p>
                  <p className="mt-2 text-xs">Affects: {p.affects.map((a) => <Link key={a} to="/tasks/$id" params={{ id: a }} className="font-semibold text-primary hover:underline">{taskById(a)?.title}</Link>)}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t pt-4">
                {!allowed ? <span className="text-sm font-semibold">{d ? labels[d] : "Pending couple approval"}</span> : d ? (
                  <>
                    <span className="mr-auto text-sm font-semibold">{labels[d]}</span>
                    <Button variant="ghost" size="sm" onClick={() => decideProposal(p.id, null)}>Undo</Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" size="sm" className="rounded-full" onClick={() => decide(p.id, "rejected")}><X className="mr-1 h-4 w-4" />Reject</Button>
                    <Button variant="outline" size="sm" className="rounded-full" onClick={() => decide(p.id, "changes_requested")}><MessageSquare className="mr-1 h-4 w-4" />Request change</Button>
                    <Button size="sm" className="rounded-full" onClick={() => decide(p.id, "approved")}><Check className="mr-1 h-4 w-4" />Approve</Button>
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
