import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, Panel, StatusBadge } from "@/components/wedflow/status";
import { useSchedule } from "@/data/store";
import { eventById, vendors } from "@/data/wedding";
import { fmtDate, inr } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/vendors")({
  head: appHead("Vendors", "Vendor records with linked events, deliverables, payment dates and associated tasks."),
  component: Vendors,
});

function Vendors() {
  const schedule = useSchedule();
  return (
    <div>
      <PageHeader title="Vendors" subtitle={`${vendors.length} vendors · managed as records, no vendor login needed`} />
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
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", v.status === "Booked" ? "bg-ontrack-soft text-ontrack" : "bg-atrisk-soft text-atrisk")}>{v.status}</span>
              </div>
              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Events</p>
                  <p>{v.eventIds.map((e) => eventById(e)?.name).join(", ")}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Deliverables</p>
                  <ul className="list-inside list-disc">{v.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Payment due</p>
                  <p className="font-semibold">{v.paymentDue ? `${inr(v.paymentDue.amount)} · ${fmtDate(v.paymentDue.date)}` : "Not set"}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Notes</p>
                  <p>{v.notes}</p>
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
    </div>
  );
}
