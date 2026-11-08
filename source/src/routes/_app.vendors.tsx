import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel, StatusBadge } from "@/components/wedflow/status";
import { usePlan, useSchedule } from "@/data/store";
import type { Vendor } from "@/data/types";
import { deleteVendor, saveVendor } from "@/lib/records.functions";
import { toast } from "sonner";
import { fmtDate, inr } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/vendors")({
  head: appHead("Vendors", "Vendor records with linked events, deliverables, payment dates and associated tasks."),
  component: Vendors,
});

function Vendors() {
  const schedule = useSchedule();
  const { vendors, events } = usePlan();
  const { auth } = Route.useRouteContext();
  const canEdit = ["Couple", "Partner", "Planner"].includes(auth.membership.role); // enforced on the server too
  const router = useRouter();
  const [editing, setEditing] = useState<Partial<Vendor> | null>(null);
  const eventName = (k: string) => events.find((e) => e.id === k)?.name ?? k;
  const remove = async (v: Vendor) => {
    const r = await deleteVendor({ data: { key: v.id } });
    await router.invalidate();
    if (!r.ok) toast.error(r.error); else toast.success(`${v.name} removed`);
  };
  return (
    <div>
      <PageHeader title="Vendors" subtitle={`${vendors.length} vendors · managed as records, no vendor login needed`}
        actions={canEdit ? <Button className="rounded-full" onClick={() => setEditing({})}><Plus className="mr-1 h-4 w-4" />Add vendor</Button> : undefined} />
      {vendors.length === 0 && <Panel><p className="text-sm text-muted-foreground">No vendors yet.{canEdit ? " Add your first vendor." : ""}</p></Panel>}
      <div className="grid gap-4 lg:grid-cols-2">
        {vendors.map((v) => {
          const linked = schedule.filter((t) => t.vendorId === v.id);
          return (
            <div key={v.id} id={`vendor-${v.id}`} className="scroll-mt-20"><Panel>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gold">{v.category}</p>
                  <h2 className="text-2xl font-semibold">{v.name}</h2>
                  <p className="text-xs text-muted-foreground">{v.contact}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", v.status === "Booked" || v.status === "Delivered" ? "bg-ontrack-soft text-ontrack" : "bg-atrisk-soft text-atrisk")}>{v.status}</span>
                  {canEdit && <><Button variant="ghost" size="sm" aria-label={`Edit ${v.name}`} onClick={() => setEditing(v)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="sm" aria-label={`Remove ${v.name}`} onClick={() => remove(v)}><Trash2 className="h-4 w-4" /></Button></>}
                </div>
              </div>
              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Events</p>
                  <p>{v.eventIds.map(eventName).join(", ") || "None"}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Deliverables</p>
                  <ul className="list-inside list-disc">{v.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Payment due</p>
                  <p className="font-semibold">{v.paymentDue ? `${inr(v.paymentDue.amount)} · ${fmtDate(v.paymentDue.date)}` : "Not set"}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Notes</p>
                  <p>{v.notes || "—"}</p>
                  {v.email && <p className="mt-2 text-xs text-muted-foreground">{v.email}</p>}
                </div>
              </div>
              {linked.length > 0 && (
                <div className="mt-4 space-y-1.5 border-t pt-3">
                  {linked.map((t) => (
                    <Link key={t.id} to="/tasks/$id" params={{ id: t.id }} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm hover:bg-muted">
                      <span className="truncate">{t.title}</span><StatusBadge status={t.status} />
                    </Link>
                  ))}
                </div>
              )}
            </Panel></div>
          );
        })}
      </div>
      {editing && <VendorDialog vendor={editing} onClose={() => setEditing(null)} onSaved={() => router.invalidate()} />}
    </div>
  );
}

const STATUSES: Vendor["status"][] = ["In discussion", "Contract sent", "Booked", "Delivered", "Cancelled"];

function VendorDialog({ vendor, onClose, onSaved }: { vendor: Partial<Vendor>; onClose: () => void; onSaved: () => void }) {
  const { events } = usePlan();
  const [v, setV] = useState({
    name: vendor.name ?? "", category: vendor.category ?? "", contactName: vendor.contactName ?? "", phone: vendor.phone ?? "", email: vendor.email ?? "",
    status: vendor.status ?? ("In discussion" as Vendor["status"]), eventIds: vendor.eventIds ?? [], deliverables: (vendor.deliverables ?? []).join("\n"),
    paymentAmount: vendor.paymentDue ? String(vendor.paymentDue.amount) : "", paymentDue: vendor.paymentDue?.date ?? "", notes: vendor.notes ?? "",
  });
  const [error, setError] = useState("");
  const field = (k: "name" | "category" | "contactName" | "phone" | "email", label: string) => (
    <div className="space-y-1.5"><Label htmlFor={`v-${k}`}>{label}</Label><Input id={`v-${k}`} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>
  );
  const save = async () => {
    const r = await saveVendor({ data: {
      ...(vendor.id ? { key: vendor.id } : {}), name: v.name, category: v.category, contactName: v.contactName, phone: v.phone, email: v.email, status: v.status,
      eventIds: v.eventIds, deliverables: v.deliverables.split("\n").map((d) => d.trim()).filter(Boolean), notes: v.notes,
      paymentAmount: v.paymentAmount === "" ? null : Number(v.paymentAmount), paymentDue: v.paymentDue || null,
    } });
    if (!r.ok) return setError(r.error);
    onSaved();
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{vendor.id ? `Edit ${vendor.name}` : "Add vendor"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">{field("name", "Name")}{field("category", "Category")}{field("contactName", "Contact person")}{field("phone", "Phone")}</div>
          {field("email", "Email (used for follow-up messages)")}
          <div className="space-y-1.5"><Label htmlFor="v-status">Status</Label>
            <select id="v-status" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as Vendor["status"] })} className="h-10 w-full rounded-md border bg-card px-3 text-sm">{STATUSES.map((st) => <option key={st}>{st}</option>)}</select></div>
          <fieldset><legend className="text-sm font-medium">Events</legend><div className="mt-1 flex flex-wrap gap-3">{events.map((e) => (
            <label key={e.id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="accent-primary" checked={v.eventIds.includes(e.id)} onChange={(x) => setV({ ...v, eventIds: x.target.checked ? [...v.eventIds, e.id] : v.eventIds.filter((k) => k !== e.id) })} />{e.name}</label>
          ))}</div></fieldset>
          <div className="space-y-1.5"><Label htmlFor="v-deliv">Deliverables (one per line)</Label><Textarea id="v-deliv" rows={3} value={v.deliverables} onChange={(e) => setV({ ...v, deliverables: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="v-amt">Payment due (₹)</Label><Input id="v-amt" type="number" min={0} step={1} value={v.paymentAmount} onChange={(e) => setV({ ...v, paymentAmount: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="v-due">Payment due date</Label><Input id="v-due" type="date" value={v.paymentDue} onChange={(e) => setV({ ...v, paymentDue: e.target.value })} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="v-notes">Notes</Label><Textarea id="v-notes" rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
