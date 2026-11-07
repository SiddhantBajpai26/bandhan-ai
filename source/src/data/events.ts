import { isValid, parseISO } from "date-fns";
import type { Task, Vendor, WeddingEvent } from "./types";

export type EventDetails = Pick<WeddingEvent, "date" | "timeOfDay" | "venueArea" | "guestCount" | "notes">;
export const timeSlots = ["Morning", "Afternoon", "Evening"] as const;
export const venueAreas = ["Lawns", "Ballroom", "Courtyard"] as const;

export function validateEventDetails(details: EventDetails): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(details.date) || !isValid(parseISO(details.date))) return "Choose a valid event date.";
  if (!timeSlots.some((slot) => slot === details.timeOfDay)) return "Choose a time slot.";
  if (!venueAreas.some((area) => area === details.venueArea)) return "Choose a venue area.";
  if (!Number.isInteger(details.guestCount) || details.guestCount < 0) return "Enter a whole, non-negative guest count.";
  return undefined;
}

export function resolveEvents(seed: WeddingEvent[], edits: Record<string, EventDetails>): WeddingEvent[] {
  return seed.map((event) => ({ ...event, ...edits[event.id] }));
}

export function tasksForEvent<T extends Task>(tasks: T[], eventId?: string): T[] {
  return eventId ? tasks.filter((task) => task.eventId === eventId) : tasks;
}

export function vendorsForEvent(vendors: Vendor[], eventId: string): Vendor[] {
  return vendors.filter((vendor) => vendor.eventIds.includes(eventId));
}