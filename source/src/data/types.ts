// Domain types for Bandhan AI. These mirror the shapes a real backend should return.

export type ISODate = string; // "YYYY-MM-DD"

export type Role = "Couple" | "Partner" | "Family" | "Planner" | "Vendor";

export type BaseStatus = "done" | "in_progress" | "not_started" | "blocked";

/** Display status shown to users. Conflict and At risk are intentionally distinct. */
export type DisplayStatus = "Done" | "On Track" | "At Risk" | "Delayed" | "Blocked" | "Conflict";

export type Priority = "High" | "Medium" | "Low";

export interface Wedding {
  id: string;
  coupleNames: string;
  partnerA: string;
  partnerB: string;
  city: string;
  weddingDate: ISODate;
  guestCount: number;
  budget: number;
  planningMode: "DIY / Family-led" | "Professional Planner";
  hasPlanner: boolean;
}

export interface WeddingEvent {
  id: string;
  name: string;
  date: ISODate;
  timeOfDay: string;
  venue: string;
  venueArea: string;
  guestCount: number;
  notes: string;
}

export interface Person {
  id: string;
  name: string;
  role: Role;
  relation: string;
  email: string;
  phone: string;
  initials: string;
}

export interface Task {
  id: string;
  title: string;
  category: string;
  milestone: string;
  eventId?: string;
  ownerId: string;
  /** Display name of the owner, stored with the task (people may not have accounts). */
  ownerName?: string;
  /** Set when an approved change moved this task: it keeps the status the preview showed. */
  scheduleFlag?: "delayed" | "affected";
  vendorId?: string;
  start: ISODate;
  due: ISODate;
  /** Latest date the task can finish without breaking something downstream. */
  deadline: ISODate;
  baseStatus: BaseStatus;
  priority: Priority;
  description: string;
}

export interface Dependency {
  id: string;
  from: string; // predecessor task id
  to: string; // successor task id
  reason: string; // one-line AI-proposed reason, confirmed by user
}

export interface Vendor {
  id: string;
  name: string;
  category: string;
  contact: string;
  eventIds: string[];
  status: "Booked" | "In discussion" | "Contract sent" | "Delivered" | "Cancelled";
  /** Structured contact (real vendor records); `contact` stays the display string. */
  contactName?: string;
  phone?: string;
  email?: string;
  deliverables: string[];
  paymentDue?: { amount: number; date: ISODate };
  notes: string;
}

export interface Guest {
  id: string;
  name: string;
  phone: string;
  city: string;
  rsvp: "Confirmed" | "Pending" | "Declined";
  events: string[]; // event ids
  groups: string[];
  partySize: number;
  notes?: string;
}

export interface BudgetLine {
  id: string;
  category: string;
  estimated: number;
  committed: number;
  paid: number;
}

export interface RecoveryOption {
  id: string;
  title: string;
  summary: string;
  tradeoff: string;
  cost?: string;
  recommended?: boolean;
  /** Deterministic adjustments applied by the engine if the user approves. */
  adjustments: ScheduleAdjustments;
}

export interface ScheduleAdjustments {
  delayDays?: number; // override of the triggering delay
  removedEdges?: string[]; // dependency ids no longer enforced
  deadlineShifts?: Record<string, number>; // taskId -> days added to deadline
}

export interface ChangeScenario {
  id: string;
  taskId: string;
  delayDays: number;
  headline: string;
  cause: string;
  aiExplanation: string;
  options: RecoveryOption[];
  messageId: string;
}

export interface StakeholderMessage {
  id: string;
  toName: string;
  toRole: string;
  channel: string;
  subject: string;
  body: string;
}

export interface PlannerProposal {
  id: string;
  title: string;
  detail: string;
  proposedBy: string;
  affects: string[];
  submitted: ISODate;
}

export interface PlanItem {
  id: string;
  kind: "Milestone" | "Task" | "Dependency";
  title: string;
  detail: string;
  owner?: string;
  due?: ISODate;
}
