import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, Panel } from "@/components/wedflow/status";
import { budgetTotals } from "@/data/records";
import type { BudgetLine } from "@/data/types";
import { inr, inrShort } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { usePlan } from "@/data/store";
import { deleteBudgetLine, saveBudgetLine } from "@/lib/records.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/budget")({
  head: appHead("Budget", "Estimated, committed, paid and remaining wedding budget by category."),
  component: Budget,
});

function Budget() {
  const { wedding, budget } = usePlan();
  const { auth } = Route.useRouteContext();
  const role = auth.membership.role;
  const canEdit = role === "Couple" || role === "Partner"; // planner: view only (enforced on the server too)
  const router = useRouter();
  const [editing, setEditing] = useState<Partial<BudgetLine> | null>(null);
  const { estimated: est, committed: com, paid } = budgetTotals(budget);
  const remove = async (id: string) => {
    const r = await deleteBudgetLine({ data: { id } });
    await router.invalidate();
    if (!r.ok) toast.error(r.error);
  };
  const tiles = [["Total budget", wedding.budget], ["Estimated", est], ["Committed", com], ["Paid", paid], ["Remaining", wedding.budget - com]] as const;
  return (
    <div>
      <PageHeader title="Budget" subtitle={!canEdit ? `${inr(wedding.budget)} total budget · Read only. Budget decisions stay with ${wedding.coupleNames}.` : `${inr(wedding.budget)} total budget`}
        actions={canEdit ? <Button className="rounded-full" onClick={() => setEditing({})}><Plus className="mr-1 h-4 w-4" />Add category</Button> : undefined} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map(([k, v]) => <Panel key={k} className="p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="font-serif text-3xl font-semibold">{inrShort(v)}</p></Panel>)}
      </div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="px-5 py-3">Category</th><th className="px-3 py-3 text-right">Estimated</th><th className="px-3 py-3 text-right">Committed</th><th className="px-3 py-3 text-right">Paid</th><th className="px-5 py-3 text-right">Remaining</th><th className="px-5 py-3 w-40">Progress</th>{canEdit && <th className="px-3 py-3"><span className="sr-only">Actions</span></th>}</tr>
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
                  <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-gold" style={{ width: `${b.estimated ? Math.min(100, (b.committed / b.estimated) * 100) : 0}%` }}><div className="h-full bg-primary" style={{ width: `${b.committed ? (b.paid / b.committed) * 100 : 0}%` }} /></div></div>
                </td>
                {canEdit && <td className="px-3 py-3 text-right"><div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" aria-label={`Edit ${b.category}`} onClick={() => setEditing(b)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" aria-label={`Remove ${b.category}`} onClick={() => remove(b.id)}><Trash2 className="h-4 w-4" /></Button>
                </div></td>}
              </tr>
            ))}
            {budget.length === 0 && <tr><td colSpan={7} className="px-5 py-6 text-center text-muted-foreground">No budget lines yet.{canEdit ? " Add your first category." : ""}</td></tr>}
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-xs text-muted-foreground">Bar: gold = committed, wine = paid.</p>
      {editing && <BudgetDialog line={editing} onClose={() => setEditing(null)} onSaved={() => router.invalidate()} />}
    </div>
  );
}

function BudgetDialog({ line, onClose, onSaved }: { line: Partial<BudgetLine>; onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState({ category: line.category ?? "", estimated: line.estimated ?? 0, committed: line.committed ?? 0, paid: line.paid ?? 0 });
  const [error, setError] = useState("");
  const num = (k: "estimated" | "committed" | "paid") => (
    <div className="space-y-1.5"><Label htmlFor={`b-${k}`} className="capitalize">{k} (₹)</Label>
      <Input id={`b-${k}`} type="number" min={0} step={1} value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} /></div>
  );
  const save = async () => {
    const r = await saveBudgetLine({ data: { ...(line.id ? { id: line.id } : {}), ...v } });
    if (!r.ok) return setError(r.error);
    onSaved();
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{line.id ? "Edit budget line" : "Add budget category"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label htmlFor="b-cat">Category</Label><Input id="b-cat" value={v.category} maxLength={80} onChange={(e) => setV({ ...v, category: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-3">{num("estimated")}{num("committed")}{num("paid")}</div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
