import { createFileRoute, Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { ArrowRight, Clock, Flower2, HeartHandshake, Leaf, MapPin, Music2, Pencil, Users, Wine } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/wedflow/DatePicker";
import { PageHeader, Panel, StatusBadge } from "@/components/wedflow/status";
import { tasksForEvent, timeSlots, venueAreas, vendorsForEvent, type EventDetails } from "@/data/events";
import { useEvents, usePlan, useSchedule } from "@/data/store";
import { validateEventDetails } from "@/data/events";
import { saveEventDetails } from "@/lib/records.functions";
import { useRouter } from "@tanstack/react-router";
import type { WeddingEvent } from "@/data/types";
import { appHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/events")({
  head: appHead("Events", "Dates, venues, guest estimates and linked tasks and vendors for each wedding event."),
  component: EventsPage,
});

const eventSymbols = {
  haldi: { Icon: Flower2, tone: "bg-event-haldi text-gold-foreground" },
  mehendi: { Icon: Leaf, tone: "bg-event-mehendi text-ontrack" },
  sangeet: { Icon: Music2, tone: "bg-event-sangeet text-wine-deep" },
  wedding: { Icon: HeartHandshake, tone: "bg-event-wedding text-primary" },
  reception: { Icon: Wine, tone: "bg-event-reception text-wine-deep" },
};

function EventSymbol({ id }: { id: string }) {
  const symbol = eventSymbols[id as keyof typeof eventSymbols];
  if (!symbol) return null;
  return <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${symbol.tone}`}><symbol.Icon className="h-6 w-6" strokeWidth={1.5} /></span>;
}

function EventsPage() {
  const events = useEvents();
  const { wedding, vendors } = usePlan();
  const schedule = useSchedule();
  const [selected, setSelected] = useState<string | null>(null);
  const event = events.find((item) => item.id === selected);
  return (
    <div>
      <PageHeader title="Events" subtitle={`${events.length} events across ${wedding.coupleNames}'s wedding`} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {events.map((item) => {
          const linkedVendors = vendorsForEvent(vendors, item.id);
          const linkedTasks = tasksForEvent(schedule, item.id);
          return (
            <Panel key={item.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3"><EventSymbol id={item.id} /><div className="min-w-0"><p className="text-xs font-medium text-muted-foreground">{format(parseISO(item.date), "EEE d MMM yyyy")}</p><h2 className="mt-1 text-2xl font-semibold">{item.name}</h2></div></div>
                <Button variant="ghost" size="icon" aria-label={`Open ${item.name} details`} onClick={() => setSelected(item.id)}><Pencil /></Button>
              </div>
              <dl className="my-4 space-y-2 text-sm">
                <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground" /><dt className="sr-only">Time slot</dt><dd>{item.timeOfDay}</dd></div>
                <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><dt className="sr-only">Venue</dt><dd>{item.venue} · {item.venueArea}</dd></div>
                <div className="flex items-center gap-2"><Users className="h-4 w-4 text-muted-foreground" /><dt className="sr-only">Estimated guests</dt><dd>{item.guestCount} guests</dd></div>
              </dl>
              <p className="text-xs font-semibold text-muted-foreground">Linked vendors · {linkedVendors.length}</p>
              <ul className="mt-2 flex-1 space-y-1 text-sm">{linkedVendors.map((vendor) => <li key={vendor.id}>{vendor.name}</li>)}</ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <Button asChild variant="link" className="h-auto p-0"><Link to="/tasks" search={{ event: item.id }}>{linkedTasks.length} tasks · View tasks <ArrowRight /></Link></Button>
                <Button variant="outline" size="sm" onClick={() => setSelected(item.id)}>View details</Button>
              </div>
            </Panel>
          );
        })}
      </div>
      <Dialog open={!!event} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        {event && <EventDetail key={event.id} event={event} />}
      </Dialog>
    </div>
  );
}

function EventDetail({ event }: { event: WeddingEvent }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<EventDetails>(event);
  const [error, setError] = useState<string>();
  const schedule = useSchedule();
  const { wedding, vendors } = usePlan();
  const linkedTasks = tasksForEvent(schedule, event.id);
  const linkedVendors = vendorsForEvent(vendors, event.id);
  const router = useRouter();
  // Saved to the wedding's events table: Dashboard, Timeline and every other account read the same row.
  async function save() {
    const details = { date: draft.date, timeOfDay: draft.timeOfDay, venueArea: draft.venueArea, guestCount: draft.guestCount, notes: draft.notes };
    const problem = validateEventDetails(details);
    setError(problem);
    if (problem) return;
    const r = await saveEventDetails({ data: { key: event.id, ...details } });
    if (!r.ok) return setError(r.error);
    await router.invalidate();
    setEditing(false);
    toast.success(`${event.name} details saved`);
  }
  return (
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
      <DialogHeader><div className="flex items-center gap-3"><EventSymbol id={event.id} /><DialogTitle className="text-2xl">{event.name}</DialogTitle></div><DialogDescription>{event.venue} · {format(parseISO(event.date), "EEE d MMM yyyy")}</DialogDescription></DialogHeader>
      {editing ? (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="space-y-2"><p className="text-sm font-medium">Date</p><DatePicker value={draft.date} onChange={(date) => setDraft({ ...draft, date })} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="event-slot">Time slot</Label><select id="event-slot" className="h-10 w-full rounded-md border bg-card px-3 text-sm" value={draft.timeOfDay} onChange={(e) => setDraft({ ...draft, timeOfDay: e.target.value })}>{timeSlots.map((slot) => <option key={slot}>{slot}</option>)}</select></div>
            <div className="space-y-2"><Label htmlFor="event-area">Venue area</Label><select id="event-area" className="h-10 w-full rounded-md border bg-card px-3 text-sm" value={draft.venueArea} onChange={(e) => setDraft({ ...draft, venueArea: e.target.value })}>{venueAreas.map((area) => <option key={area}>{area}</option>)}</select></div>
          </div>
          <div className="space-y-3"><Label htmlFor="event-guests">Estimated guest count</Label><Input id="event-guests" type="number" min={0} step={1} value={draft.guestCount} onChange={(e) => setDraft({ ...draft, guestCount: Number(e.target.value) })} /><Slider aria-label="Estimated guest count" min={0} max={Math.max(wedding.guestCount, draft.guestCount)} step={1} value={[draft.guestCount]} onValueChange={([value]) => setDraft({ ...draft, guestCount: value ?? 0 })} /></div>
          <div className="space-y-2"><Label htmlFor="event-notes">Notes</Label><Textarea id="event-notes" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => { setEditing(false); setError(undefined); setDraft(event); }}>Cancel</Button><Button type="submit">Save changes</Button></div>
        </form>
      ) : (
        <div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-muted-foreground">Date</dt><dd className="mt-1 font-medium">{format(parseISO(event.date), "EEE d MMM yyyy")}</dd></div>
            <div><dt className="text-muted-foreground">Time slot</dt><dd className="mt-1 font-medium">{event.timeOfDay}</dd></div>
            <div><dt className="text-muted-foreground">Venue area</dt><dd className="mt-1 font-medium">{event.venueArea}</dd></div>
            <div><dt className="text-muted-foreground">Estimated guests</dt><dd className="mt-1 font-medium">{event.guestCount}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">Notes</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{event.notes || "No notes yet."}</p>
          <Button className="mt-4" variant="outline" onClick={() => { setDraft(event); setEditing(true); }}><Pencil />Edit details</Button>
        </div>
      )}
      <section className="border-t pt-4"><h3 className="text-sm font-semibold">Linked vendors · {linkedVendors.length}</h3><ul className="mt-2 space-y-1">{linkedVendors.map((vendor) => <li key={vendor.id}><Link to="/vendors" hash={`vendor-${vendor.id}`} className="text-sm text-primary hover:underline">{vendor.name}</Link></li>)}</ul></section>
      <section className="border-t pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Linked tasks · {linkedTasks.length}</h3><Button asChild variant="link" size="sm"><Link to="/tasks" search={{ event: event.id }}>View tasks <ArrowRight /></Link></Button></div><ul className="mt-2 space-y-2">{linkedTasks.map((task) => <li key={task.id}><Link to="/tasks/$id" params={{ id: task.id }} className="flex items-center justify-between gap-3 rounded-md py-2 text-sm hover:bg-muted"><span className="min-w-0">{task.title}</span><StatusBadge status={task.status} /></Link></li>)}</ul>{!linkedTasks.length && <p className="mt-2 text-sm text-muted-foreground">No tasks linked to this event yet.</p>}</section>
    </DialogContent>
  );
}