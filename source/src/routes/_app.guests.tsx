import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, PageHeader, Panel } from "@/components/wedflow/status";
import { guestTotals } from "@/data/records";
import { usePlan } from "@/data/store";
import type { Guest } from "@/data/types";
import { deleteGuest, saveGuest } from "@/lib/records.functions";
import { toast } from "sonner";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/guests")({
  head: appHead("Guests", "Guest list with RSVP status, event attendance and travel notes."),
  component: Guests,
});

const rsvpCls = { Confirmed: "bg-ontrack-soft text-ontrack", Pending: "bg-atrisk-soft text-atrisk", Declined: "bg-muted text-muted-foreground" };

function Guests() {
  const { guests, events } = usePlan();
  const { auth } = Route.useRouteContext();
  const canEdit = ["Couple", "Partner", "Planner"].includes(auth.membership.role); // enforced on the server too
  const router = useRouter();
  const [editing, setEditing] = useState<Partial<Guest> | null>(null);
  const guestSummary = guestTotals(guests); // counted in people, from the real rows
  const eventById = (k: string) => events.find((e) => e.id === k);
  const remove = async (g: Guest) => {
    const r = await deleteGuest({ data: { id: g.id } });
    await router.invalidate();
    if (!r.ok) toast.error(r.error);
  };
  return (
    <div>
      <PageHeader title="Guests" subtitle={`${guestSummary.invited} people invited across ${guests.length} invitation${guests.length === 1 ? "" : "s"}`}
        actions={canEdit ? <Button className="rounded-full" onClick={() => setEditing({})}><Plus className="mr-1 h-4 w-4" />Add guest</Button> : undefined} />
      <div className="mb-6 grid grid-cols-3 gap-3">
        {([["Confirmed", guestSummary.confirmed], ["Pending", guestSummary.pending], ["Declined", guestSummary.declined]] as const).map(([k, n]) => (
          <Panel key={k} className="p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="font-serif text-3xl font-semibold">{n}</p></Panel>
        ))}
      </div>
      {guests.length === 0 && <Panel><p className="text-sm text-muted-foreground">No guests yet.{canEdit ? " Add your first guest." : ""}</p></Panel>}
      <div className="grid gap-3 md:grid-cols-2">
        {guests.map((g) => (
          <Panel key={g.id} className="p-4">
            <div className="flex items-start gap-3">
              <Avatar initials={g.name.split(" ").map((w) => w[0]).slice(0, 2).join("")} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold">{g.name} <span className="text-xs font-normal text-muted-foreground">+{g.partySize - 1}</span></p>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", rsvpCls[g.rsvp])}>{g.rsvp}</span>
                    {canEdit && <><Button variant="ghost" size="sm" aria-label={`Edit ${g.name}`} onClick={() => setEditing(g)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" aria-label={`Remove ${g.name}`} onClick={() => remove(g)}><Trash2 className="h-4 w-4" /></Button></>}
                  </div>
                </div>
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{g.phone} · {g.city}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {g.groups.map((x) => <span key={x} className="rounded bg-accent px-1.5 py-0.5 text-[11px] font-medium text-primary">{x}</span>)}
                  {g.events.map((e) => <span key={e} className="rounded border px-1.5 py-0.5 text-[11px]">{eventById(e)?.name ?? e}</span>)}
                </div>
                {g.notes && <p className="mt-2 text-xs italic text-muted-foreground">{g.notes}</p>}
              </div>
            </div>
          </Panel>
        ))}
      </div>
      {editing && <GuestDialog guest={editing} onClose={() => setEditing(null)} onSaved={() => router.invalidate()} />}
    </div>
  );
}

function GuestDialog({ guest, onClose, onSaved }: { guest: Partial<Guest>; onClose: () => void; onSaved: () => void }) {
  const { events } = usePlan();
  const [v, setV] = useState({
    name: guest.name ?? "", phone: guest.phone ?? "", city: guest.city ?? "", rsvp: guest.rsvp ?? ("Pending" as Guest["rsvp"]),
    events: guest.events ?? [], groups: (guest.groups ?? []).join(", "), partySize: guest.partySize ?? 1, notes: guest.notes ?? "",
  });
  const [error, setError] = useState("");
  const save = async () => {
    const r = await saveGuest({ data: { ...(guest.id ? { id: guest.id } : {}), ...v, groups: v.groups.split(",").map((x) => x.trim()).filter(Boolean) } });
    if (!r.ok) return setError(r.error);
    onSaved();
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{guest.id ? `Edit ${guest.name}` : "Add guest"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="g-name">Name</Label><Input id="g-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="g-phone">Phone</Label><Input id="g-phone" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="g-city">City</Label><Input id="g-city" value={v.city} onChange={(e) => setV({ ...v, city: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="g-party">Party size</Label><Input id="g-party" type="number" min={1} max={50} step={1} value={v.partySize} onChange={(e) => setV({ ...v, partySize: Number(e.target.value) })} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="g-rsvp">RSVP</Label>
            <select id="g-rsvp" value={v.rsvp} onChange={(e) => setV({ ...v, rsvp: e.target.value as Guest["rsvp"] })} className="h-10 w-full rounded-md border bg-card px-3 text-sm">{(["Pending", "Confirmed", "Declined"] as const).map((r) => <option key={r}>{r}</option>)}</select></div>
          <fieldset><legend className="text-sm font-medium">Events</legend><div className="mt-1 flex flex-wrap gap-3">{events.map((e) => (
            <label key={e.id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="accent-primary" checked={v.events.includes(e.id)} onChange={(x) => setV({ ...v, events: x.target.checked ? [...v.events, e.id] : v.events.filter((k) => k !== e.id) })} />{e.name}</label>
          ))}</div></fieldset>
          <div className="space-y-1.5"><Label htmlFor="g-groups">Groups (comma separated)</Label><Input id="g-groups" value={v.groups} onChange={(e) => setV({ ...v, groups: e.target.value })} placeholder="e.g. Bride's family, Elders" /></div>
          <div className="space-y-1.5"><Label htmlFor="g-notes">Notes</Label><Textarea id="g-notes" rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
