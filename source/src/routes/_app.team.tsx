import { createFileRoute, Link } from "@tanstack/react-router";
import { Avatar, PageHeader, Panel, StatusBadge } from "@/components/wedflow/status";
import { usePlan, useSchedule } from "@/data/store";
import { vendors } from "@/data/wedding";
import { appHead } from "@/lib/meta";

export const Route = createFileRoute("/_app/team")({
  head: appHead("Team", "Couple, family, planner and vendors, with clear ownership of every task."),
  component: Team,
});

function Team() {
  const schedule = useSchedule();
  const { people, wedding } = usePlan();
  return (
    <div>
      <PageHeader title="Team" subtitle={`Who owns what across ${wedding.coupleNames}'s wedding`} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {people.map((p) => {
          const owned = schedule.filter((t) => t.ownerId === p.id);
          const open = owned.filter((t) => t.status !== "Done");
          const flagged = open.filter((t) => ["Conflict", "At Risk", "Blocked", "Delayed"].includes(t.status));
          return (
            <Panel key={p.id}>
              <div className="flex items-center gap-3">
                <Avatar initials={p.initials} className="h-12 w-12 text-sm" />
                <div className="flex-1">
                  <p className="font-serif text-xl font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.relation}</p>
                </div>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-primary">{p.role}</span>
              </div>
              <p className="mt-4 text-sm"><b>{open.length}</b> open tasks{flagged.length > 0 && <> · <span className="font-semibold text-conflict">{flagged.length} need attention</span></>}</p>
              <ul className="mt-2 space-y-1.5">
                {open.slice(0, 4).map((t) => (
                  <li key={t.id}>
                    <Link to="/tasks/$id" params={{ id: t.id }} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                      <span className="truncate">{t.title}</span><StatusBadge status={t.status} />
                    </Link>
                  </li>
                ))}
              </ul>
              {p.role === "Family" && <Link to="/my-tasks" className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">Open their My Tasks view →</Link>}
            </Panel>
          );
        })}
      </div>
      <h2 className="mb-3 mt-10 text-2xl font-semibold">Vendors</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {vendors.map((v) => (
          <Link key={v.id} to="/vendors" className="rounded-2xl border bg-card p-4 shadow-soft hover:border-primary/40">
            <p className="font-semibold">{v.name}</p>
            <p className="text-xs text-muted-foreground">{v.category} · {v.status}</p>
            <p className="mt-2 text-xs">{schedule.filter((t) => t.vendorId === v.id).length} linked tasks</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
