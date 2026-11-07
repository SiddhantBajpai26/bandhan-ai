import { createFileRoute } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import { Avatar, PageHeader, Panel } from "@/components/wedflow/status";
import { eventById, guests, guestSummary } from "@/data/wedding";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/guests")({
  head: appHead("Guests", "Guest list with RSVP status, event attendance and travel notes."),
  component: Guests,
});

const rsvpCls = { Confirmed: "bg-ontrack-soft text-ontrack", Pending: "bg-atrisk-soft text-atrisk", Declined: "bg-muted text-muted-foreground" };

function Guests() {
  return (
    <div>
      <PageHeader title="Guests" subtitle={`${guestSummary.invited} invited · showing a sample of ${guests.length}`} />
      <div className="mb-6 grid grid-cols-3 gap-3">
        {([["Confirmed", guestSummary.confirmed], ["Pending", guestSummary.pending], ["Declined", guestSummary.declined]] as const).map(([k, n]) => (
          <Panel key={k} className="p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="font-serif text-3xl font-semibold">{n}</p></Panel>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {guests.map((g) => (
          <Panel key={g.id} className="p-4">
            <div className="flex items-start gap-3">
              <Avatar initials={g.name.split(" ").map((w) => w[0]).slice(0, 2).join("")} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold">{g.name} <span className="text-xs font-normal text-muted-foreground">+{g.partySize - 1}</span></p>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", rsvpCls[g.rsvp])}>{g.rsvp}</span>
                </div>
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{g.phone} · {g.city}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {g.groups.map((x) => <span key={x} className="rounded bg-accent px-1.5 py-0.5 text-[11px] font-medium text-primary">{x}</span>)}
                  {g.events.map((e) => <span key={e} className="rounded border px-1.5 py-0.5 text-[11px]">{eventById(e)?.name}</span>)}
                </div>
                {g.notes && <p className="mt-2 text-xs italic text-muted-foreground">{g.notes}</p>}
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}
