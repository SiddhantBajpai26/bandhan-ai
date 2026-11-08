import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, Panel } from "@/components/wedflow/status";
import { budget, wedding } from "@/data/wedding";
import { inr, inrShort } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { usePlan } from "@/data/store";
import { useDemo } from "@/data/store";

export const Route = createFileRoute("/_app/budget")({
  head: appHead("Budget", "Estimated, committed, paid and remaining wedding budget by category."),
  component: Budget,
});

function Budget() {
  const { wedding } = usePlan();
  const { role } = useDemo();
  const est = budget.reduce((a, b) => a + b.estimated, 0);
  const com = budget.reduce((a, b) => a + b.committed, 0);
  const paid = budget.reduce((a, b) => a + b.paid, 0);
  const tiles = [["Total budget", wedding.budget], ["Estimated", est], ["Committed", com], ["Paid", paid], ["Remaining", wedding.budget - com]] as const;
  return (
    <div>
      <PageHeader title="Budget" subtitle={role === "Planner" ? `${inr(wedding.budget)} total budget · Read only. Budget decisions stay with ${wedding.coupleNames}.` : `${inr(wedding.budget)} total budget`} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map(([k, v]) => <Panel key={k} className="p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="font-serif text-3xl font-semibold">{inrShort(v)}</p></Panel>)}
      </div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-5 py-3">Category</th><th className="px-3 py-3 text-right">Estimated</th><th className="px-3 py-3 text-right">Committed</th><th className="px-3 py-3 text-right">Paid</th><th className="px-5 py-3 text-right">Remaining</th><th className="px-5 py-3 w-40">Progress</th></tr>
          </thead>
          <tbody className="divide-y">
            {budget.map((b) => (
              <tr key={b.id}>
                <td className="px-5 py-3 font-semibold">{b.category}</td>
                <td className="px-3 py-3 text-right">{inr(b.estimated)}</td>
                <td className="px-3 py-3 text-right">{inr(b.committed)}</td>
                <td className="px-3 py-3 text-right">{inr(b.paid)}</td>
                <td className="px-5 py-3 text-right">{inr(b.estimated - b.committed)}</td>
                <td className="px-5 py-3">
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-gold" style={{ width: `${(b.committed / b.estimated) * 100}%` }}><div className="h-full bg-primary" style={{ width: `${b.committed ? (b.paid / b.committed) * 100 : 0}%` }} /></div></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-xs text-muted-foreground">Bar: gold = committed, wine = paid.</p>
    </div>
  );
}
