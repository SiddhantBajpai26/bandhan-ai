// The deterministic plan template: the seeded 17 tasks, 10 dependencies, 3 milestones and 5 events,
// shifted to a wedding date with the same offsets as the seed. The PRD's non-AI fallback for plan generation.
import { addDays, format, parseISO } from "date-fns";
import { daysBetween } from "./engine";
import type { BaseStatus, ISODate, Priority } from "./types";
import { dependencies, events as seedEvents, planItems, tasks as seedTasks, wedding as seedWedding } from "./wedding";

export const TEMPLATE_VERSION = "seed-template-v1";
export const EVENT_KEYS = seedEvents.map((e) => e.id);
/** The Wedding event anchors every date, so it is always part of the plan. */
export const ANCHOR_EVENT = "wedding";
/** Owner slots used by the template; each wedding maps them to its own people. */
export const OWNER_SLOTS = ["priya", "rahul", "sunita", "arjun", "meera"] as const;
export type OwnerSlot = (typeof OWNER_SLOTS)[number];

export interface PlanEvent {
  key: string; name: string; date: ISODate; timeOfDay: string; venue: string; venueArea: string; guestCount: number; sort: number;
}
export interface ProposedTask {
  key: string; title: string; category: string; milestone: string; eventKey: string | null;
  ownerKey: string; ownerName: string; vendorKey: string | null;
  start: ISODate; due: ISODate; deadline: ISODate; baseStatus: BaseStatus; priority: Priority; description: string;
}
export interface ProposedEdge { key: string; from: string; to: string; reason: string }
export interface ProposedMilestone { key: string; title: string; detail: string; due: ISODate }
export type PlanItem =
  | { kind: "milestone"; key: string; payload: ProposedMilestone }
  | { kind: "task"; key: string; payload: ProposedTask }
  | { kind: "dependency"; key: string; payload: ProposedEdge };

export interface TemplateOptions {
  weddingDate: ISODate;
  eventKeys: string[];
  guestCount: number;
  owners: Record<OwnerSlot, { key: string; name: string }>;
  /** Seed only: keep the fixture's progress statuses, venue and vendor links exactly. */
  fixture?: boolean;
}

// New weddings get vendor-neutral wording; the seed's text names Priya & Rahul's own vendors, venue and numbers.
const genericDescription: Record<string, (guests: number) => string> = {
  "guest-list": (g) => `Consolidate both families' lists into one master list of ~${g} guests.`,
  "invite-design": () => "Finalise the invitation artwork with your printer.",
  printing: (g) => `Print the invitation suites for ${g} guests.`,
  "catering-count": () => "Share the confirmed per-event headcount with your caterer.",
  "caterer-payment": () => "Release the final payment to your caterer.",
  "venue-booking": () => "Book the venue for all your events.",
  "caterer-booking": () => "Confirm your caterer for the events that need catering.",
  "decor-contract": () => "Review and sign your décor vendor's contract.",
  photographer: () => "Compare photography packages and confirm one.",
  "room-block": () => "Assign rooms to outstation guests.",
  "haldi-setup": () => "Marigold décor and turmeric arrangements for the Haldi.",
  outfits: () => "Confirm fitting dates with your designer and complete the final fittings.",
};
const genericMilestoneDetail: Record<string, (guests: number) => string> = {
  m2: () => "All invitations delivered.",
};

const move = (d: ISODate, days: number) => format(addDays(parseISO(d), days), "yyyy-MM-dd");

export function buildPlanFromTemplate(o: TemplateOptions): { events: PlanEvent[]; items: PlanItem[] } {
  const offset = daysBetween(seedWedding.weddingDate, o.weddingDate);
  const chosen = new Set([...o.eventKeys.filter((k) => EVENT_KEYS.includes(k)), ANCHOR_EVENT]);
  const scale = o.guestCount / seedWedding.guestCount;

  const events: PlanEvent[] = seedEvents
    .filter((e) => chosen.has(e.id))
    .map((e) => ({
      key: e.id, name: e.name, date: move(e.date, offset), timeOfDay: e.timeOfDay,
      venue: o.fixture ? e.venue : "", venueArea: e.venueArea,
      guestCount: e.id === ANCHOR_EVENT ? o.guestCount : Math.round(e.guestCount * scale),
      sort: EVENT_KEYS.indexOf(e.id),
    }));

  // Tasks tied to an event the couple isn't hosting are left out, along with their edges.
  const tasks = seedTasks.filter((t) => !t.eventId || chosen.has(t.eventId));
  const keep = new Set(tasks.map((t) => t.id));

  const items: PlanItem[] = [
    ...planItems
      .filter((m) => m.kind === "Milestone" && m.due)
      .map((m): PlanItem => ({ kind: "milestone", key: m.id, payload: { key: m.id, title: m.title, detail: (!o.fixture && genericMilestoneDetail[m.id]?.(o.guestCount)) || m.detail, due: move(m.due as string, offset) } })),
    ...tasks.map((t): PlanItem => {
      const owner = o.owners[t.ownerId as OwnerSlot] ?? o.owners.priya;
      return {
        kind: "task", key: t.id,
        payload: {
          key: t.id, title: t.title, category: t.category, milestone: t.milestone, eventKey: t.eventId ?? null,
          ownerKey: owner.key, ownerName: owner.name, vendorKey: o.fixture ? (t.vendorId ?? null) : null,
          start: move(t.start, offset), due: move(t.due, offset), deadline: move(t.deadline, offset),
          baseStatus: o.fixture ? t.baseStatus : "not_started", priority: t.priority,
          description: (!o.fixture && genericDescription[t.id]?.(o.guestCount)) || t.description,
        },
      };
    }),
    ...dependencies
      .filter((d) => keep.has(d.from) && keep.has(d.to))
      .map((d): PlanItem => ({ kind: "dependency", key: d.id, payload: { key: d.id, from: d.from, to: d.to, reason: d.reason } })),
  ];
  return { events, items };
}
