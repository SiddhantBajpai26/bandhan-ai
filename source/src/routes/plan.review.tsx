import { createFileRoute, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { Check, Loader2, Pencil, RotateCcw, X } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/wedflow/DatePicker";
import { MinimalHeader } from "@/components/wedflow/MinimalHeader";
import { AiLabel } from "@/components/wedflow/status";
import type { ProposedEdge, ProposedMilestone, ProposedTask } from "@/data/plan-template";
import { homeFor } from "@/lib/access";
import { getSessionContext } from "@/lib/auth.functions";
import { fmtDate } from "@/lib/format";
import { activatePlan, decidePlanItems, editPlanItem, getPlanReview } from "@/lib/plan.functions";
import { ensurePlanReasons } from "@/lib/ai.functions";
import type { ReviewItem } from "@/lib/plan.server";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/plan/review")({
  head: () => ({
    meta: [
      { title: "Review your plan — Bandhan AI" },
      { name: "description", content: "Accept, edit or reject proposed milestones, tasks and dependencies before activating your wedding plan." },
      { property: "og:title", content: "Review your plan — Bandhan AI" },
      { property: "og:description", content: "Every proposed dependency comes with a one-line reason you can confirm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async () => {
    const review = await getPlanReview();
    if (review) return review;
    const auth = await getSessionContext();
    if (!auth) throw redirect({ to: "/login", search: { mode: "signin" } });
    if (!auth.membership) throw redirect({ to: "/welcome" });
    throw redirect({ to: homeFor(auth.membership.role) });
  },
  component: PlanReview,
});

const groups = [
  { kind: "milestone", label: "Milestones" },
  { kind: "task", label: "Tasks" },
  { kind: "dependency", label: "Dependencies" },
] as const;

function PlanReview() {
  const review = Route.useLoaderData();
  const router = useRouter();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<ReviewItem | null>(null);
  const titles = new Map(review.items.filter((i) => i.kind === "task").map((i) => [i.key, (i.payload as ProposedTask).title]));
  const reviewed = review.items.filter((i) => i.decision !== "pending").length;
  const queryClient = useQueryClient();
  // AI dependency reasons arrive after the plan is on screen; review and Activate never wait for them.
  const reasons = useQuery({ queryKey: ["plan-reasons", review.generationId], queryFn: () => ensurePlanReasons({ data: {} }), staleTime: Infinity });
  const retryReasons = async () => queryClient.setQueryData(["plan-reasons", review.generationId], await ensurePlanReasons({ data: { force: true } }));
  useEffect(() => {
    if (reasons.data?.status === "ok" && reasons.data.updated > 0) void router.invalidate();
  }, [reasons.data, router]);

  const run = async (key: string, action: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(key);
    const res = await action();
    if (!res.ok) toast.error(res.error ?? "Something went wrong. Please try again.");
    await router.invalidate();
    setBusy(null);
    return res.ok;
  };
  const decide = (item: ReviewItem, decision: "accepted" | "rejected") =>
    run(item.id, () => decidePlanItems({ data: { itemIds: [item.id], decision: item.decision === decision ? "pending" : decision } }));
  const activate = async () => {
    setBusy("activate");
    const res = await activatePlan();
    if (!res.ok) {
      setBusy(null);
      toast.error(res.error);
      return;
    }
    toast.success("Your plan is active", {
      description: `${res.tasks} tasks and ${res.dependencies} dependencies created.${res.skippedDependencies ? ` ${res.skippedDependencies} dependencies were left out because one of their tasks was rejected.` : ""}`,
    });
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-gradient-ivory">
      <MinimalHeader right={<span className="text-sm text-muted-foreground">{reviewed}/{review.items.length} reviewed</span>} />
      <main className="mx-auto max-w-4xl px-5 py-10">
        <AiLabel>Bandhan AI Suggested plan</AiLabel>
        <h1 className="mt-3 text-4xl font-semibold md:text-5xl">Your plan for {review.wedding.coupleNames}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Based on a {fmtDate(review.wedding.weddingDate)} wedding in {review.wedding.city} with {review.eventCount} events and {review.wedding.guestCount} guests. Review each item. Dependencies are proposals until you confirm them;
          once confirmed, Bandhan AI uses fixed rules (not AI) to calculate schedule impact.
        </p>

        {!reasons.data ? (
          <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Bandhan AI is writing the reason behind each dependency…</p>
        ) : reasons.data.status === "unavailable" && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed p-4 text-sm">
            <p className="flex-1 text-muted-foreground">AI-written reasons are unavailable right now, so standard reasons are shown. You can review and activate your plan as normal.</p>
            <Button variant="outline" size="sm" className="rounded-full" onClick={retryReasons}><RotateCcw className="mr-1 h-3.5 w-3.5" />Try again</Button>
          </div>
        )}

        <div className="mt-8 space-y-8">
          {groups.map((g) => (
            <section key={g.kind}>
              <h2 className="mb-3 text-2xl font-semibold">{g.label}</h2>
              <div className="space-y-2">
                {review.items.filter((i) => i.kind === g.kind).map((item) => {
                  const d = item.decision;
                  const { title, detail, owner, due } = describe(item, titles);
                  return (
                    <div key={item.id} className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between", d === "rejected" && "opacity-50", d === "accepted" && "border-ontrack/40")}>
                      <div className="min-w-0">
                        <p className="font-semibold">{title}</p>
                        <p className="text-sm text-muted-foreground">
                          {g.kind === "dependency" && <span className="font-medium text-wine-deep">Why: </span>}
                          {detail}
                        </p>
                        {(owner || due) && (
                          <p className="mt-1 text-xs text-muted-foreground">{owner && <>Owner: {owner}</>}{owner && due && " · "}{due && <>Due {fmtDate(due)}</>}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <Button size="sm" disabled={!!busy} variant={d === "accepted" ? "default" : "outline"} className="rounded-full" onClick={() => decide(item, "accepted")}><Check className="mr-1 h-3.5 w-3.5" />Accept</Button>
                        <Button size="sm" disabled={!!busy} variant="outline" className="rounded-full" onClick={() => setEditing(item)}><Pencil className="mr-1 h-3.5 w-3.5" />Edit</Button>
                        <Button size="sm" disabled={!!busy} variant={d === "rejected" ? "secondary" : "ghost"} className="rounded-full" onClick={() => decide(item, "rejected")}><X className="mr-1 h-3.5 w-3.5" />Reject</Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="sticky bottom-4 mt-10 flex flex-col items-center justify-between gap-3 rounded-2xl border bg-card/95 p-4 shadow-elegant backdrop-blur sm:flex-row">
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={!!busy} onClick={() => run("all", () => decidePlanItems({ data: { itemIds: "all", decision: "accepted" } }))}>Accept all</Button>
          </div>
          <Button size="lg" className="rounded-full px-8" disabled={!!busy} onClick={activate}>
            {busy === "activate" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Activate Plan
          </Button>
        </div>
      </main>
      {editing && <EditDialog item={editing} onClose={() => setEditing(null)} onSave={(patch) => run(editing.id, () => editPlanItem({ data: { itemId: editing.id, ...patch } }))} />}
    </div>
  );
}

function describe(item: ReviewItem, titles: Map<string, string>) {
  if (item.kind === "dependency") {
    const p = item.payload as ProposedEdge;
    return { title: `${titles.get(p.from) ?? p.from} → ${titles.get(p.to) ?? p.to}`, detail: p.reason, owner: "", due: "" };
  }
  if (item.kind === "task") {
    const p = item.payload as ProposedTask;
    return { title: p.title, detail: p.description, owner: p.ownerName, due: p.due };
  }
  const p = item.payload as ProposedMilestone;
  return { title: p.title, detail: p.detail, owner: "", due: p.due };
}

function EditDialog({ item, onClose, onSave }: { item: ReviewItem; onClose: () => void; onSave: (patch: { title?: string; detail?: string; due?: string }) => Promise<boolean> }) {
  const edge = item.kind === "dependency";
  const p = item.payload as Partial<ProposedTask & ProposedMilestone & ProposedEdge>;
  const [title, setTitle] = useState(p.title ?? "");
  const [detail, setDetail] = useState((edge ? p.reason : item.kind === "task" ? p.description : p.detail) ?? "");
  const [due, setDue] = useState(p.due ?? "");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    const ok = await onSave(edge ? { detail } : { title, detail, ...(due ? { due } : {}) });
    setSaving(false);
    if (ok) onClose();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{edge ? "Edit dependency reason" : `Edit ${item.kind}`}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {!edge && <div className="space-y-1.5"><Label htmlFor="edit-title">Title</Label><Input id="edit-title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} /></div>}
          <div className="space-y-1.5"><Label htmlFor="edit-detail">{edge ? "Why" : "Details"}</Label><Textarea id="edit-detail" value={detail} maxLength={edge ? 500 : 2000} onChange={(e) => setDetail(e.target.value)} /></div>
          {!edge && <div className="space-y-1.5"><Label>Due date</Label><DatePicker value={due} onChange={setDue} /></div>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
