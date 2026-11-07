import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AiLabel, PageHeader, Panel, StatusBadge, statusFill } from "@/components/wedflow/status";
import { setDemo, useDemo, usePlan, useSchedule } from "@/data/store";
import { printingDelay } from "@/data/wedding";
import { fmtDate, slackLabel } from "@/lib/format";
import { appHead } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/graph")({
  head: appHead("Dependency graph", "See how every wedding task depends on the others and simulate the impact of a delay."),
  component: GraphPage,
});

const W = 190, H = 64;
const pos: Record<string, [number, number] | undefined> = {
  "guest-list": [20, 40],
  "invite-design": [250, 40],
  "invite-approval": [480, 40],
  printing: [710, 40],
  dispatch: [710, 190],
  rsvp: [480, 190],
  "catering-count": [250, 190],
  "caterer-payment": [20, 340],
  "caterer-booking": [20, 190],
  "room-block": [480, 340],
  "venue-booking": [940, 40],
  "decor-contract": [940, 190],
};

function GraphPage() {
  const schedule = useSchedule();
  const { dependencies } = usePlan();
  const demo = useDemo();
  const navigate = useNavigate();
  const nodes = schedule.filter((t) => pos[t.id]);
  const byId = Object.fromEntries(schedule.map((t) => [t.id, t]));
  const active = demo.delaySimulated && !demo.dismissed;

  const simulate = () => {
    setDemo({ delaySimulated: true, appliedOptionId: null, dismissed: false, messageSent: false, messageBody: null });
  };

  const edgePath = (a: [number, number], b: [number, number]) => {
    const [ax, ay] = a, [bx, by] = b;
    if (ay === by) {
      const fromRight = bx > ax;
      const x1 = fromRight ? ax + W : ax, x2 = fromRight ? bx : bx + W;
      return `M ${x1} ${ay + H / 2} L ${x2} ${by + H / 2}`;
    }
    const x1 = ax + W / 2, y1 = ay + H, x2 = bx + W / 2, y2 = by;
    const my = (y1 + y2) / 2;
    return `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
  };

  return (
    <div>
      <PageHeader
        title="Dependency graph"
        subtitle={demo.role === "Planner" ? "Same graph the couple sees. View impact; changes need Priya & Rahul’s approval." : "Confirmed dependencies across your plan. Click any task to open it."}
        actions={
          active || demo.role === "Planner" ? (
            <Button asChild className="rounded-full"><Link to="/replan/$id" params={{ id: printingDelay.id }}>View change impact <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
          ) : (
            <Button onClick={simulate} className="rounded-full"><Zap className="mr-1 h-4 w-4" />Simulate: Printing delayed 7 days</Button>
          )
        }
      />

      {active && !demo.appliedOptionId && (
        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-conflict/40 bg-conflict-soft p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm"><b>{printingDelay.headline}.</b> The affected chain is highlighted below. Bandhan AI calculated the slack with fixed rules; the AI explains it next.</p>
          <Button size="sm" className="rounded-full" onClick={() => navigate({ to: "/replan/$id", params: { id: printingDelay.id } })}>See what's affected</Button>
        </div>
      )}

      <Panel className="overflow-x-auto p-3 md:p-5">
        <svg viewBox="0 0 1150 430" className="min-w-[900px]" role="img" aria-label="Task dependency graph">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="fill-muted-foreground" />
            </marker>
            <marker id="arrow-hot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="fill-conflict" />
            </marker>
          </defs>
          {dependencies.filter((d) => pos[d.from] && pos[d.to]).map((d) => {
            const from = pos[d.from];
            const to = pos[d.to];
            if (!from || !to) return null;
            const hot = !!byId[d.to]?.affected && (d.from === "printing" || !!byId[d.from]?.affected);
            return (
              <path key={d.id} d={edgePath(from, to)} fill="none" strokeWidth={hot ? 2.5 : 1.5} strokeDasharray={hot ? "6 4" : undefined}
                className={hot ? "stroke-conflict" : "stroke-muted-foreground/50"} markerEnd={hot ? "url(#arrow-hot)" : "url(#arrow)"}>
                <title>{d.reason}</title>
              </path>
            );
          })}
          {nodes.map((t) => {
            const position = pos[t.id];
            if (!position) return null;
            const [x, y] = position;
            return (
              <g key={t.id} className="cursor-pointer" onClick={() => navigate({ to: "/tasks/$id", params: { id: t.id } })}>
                <rect x={x} y={y} width={W} height={H} rx={14} strokeWidth={t.affected || t.status === "Delayed" ? 2.5 : 1.5} className={cn(statusFill[t.status], "transition hover:opacity-80")} />
                <text x={x + 14} y={y + 26} className="fill-foreground text-[14px] font-semibold">{t.title.length > 22 ? t.title.slice(0, 21) + "…" : t.title}</text>
                <text x={x + 14} y={y + 46} className="fill-muted-foreground text-[12px]">
                  {t.status === "Delayed" ? `Due ${fmtDate(t.newDue)} (+${t.shiftDays}d)` : t.affected ? `${t.status} · ${slackLabel(t.slackDays)}` : `${t.status} · due ${fmtDate(t.due)}`}
                </text>
              </g>
            );
          })}
        </svg>
      </Panel>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>Legend:</span>
        {(["On Track", "At Risk", "Conflict", "Delayed", "Blocked", "Done"] as const).map((s) => <StatusBadge key={s} status={s} />)}
        <span className="ml-auto"><AiLabel>AI proposed · you confirmed</AiLabel></span>
      </div>
    </div>
  );
}
