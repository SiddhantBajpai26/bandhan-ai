import { describe, expect, it } from "vitest";
import { resolveEvents, tasksForEvent, validateEventDetails, vendorsForEvent } from "./events";
import { events, guests, tasks, vendors, wedding } from "./wedding";
const details = { date: "2027-02-11", timeOfDay: "Morning", venueArea: "Lawns", guestCount: 80, notes: "" };

describe("fixed five wedding events", () => {
  it.each([
    ["haldi", "2027-02-11", "Morning", "Lawns", 80],
    ["mehendi", "2027-02-12", "Morning", "Courtyard", 150],
    ["sangeet", "2027-02-12", "Evening", "Ballroom", 220],
    ["wedding", "2027-02-14", "Evening", "Lawns", 300],
    ["reception", "2027-02-15", "Evening", "Ballroom", 280],
  ])("%s has the specified date, time, venue and guest estimate", (id, date, timeOfDay, venueArea, guestCount) => {
    expect(events.find((event) => event.id === id)).toMatchObject({ date, timeOfDay, venueArea, guestCount, venue: "Sheesh Bagh" });
  });
  it("edits cannot add or remove events or change their identities", () => {
    const edited = resolveEvents(events, { haldi: { date: "2027-02-10", timeOfDay: "Afternoon", venueArea: "Courtyard", guestCount: 95, notes: "Family photos first" } });
    expect(edited.map((event) => event.id)).toEqual(["haldi", "mehendi", "sangeet", "wedding", "reception"]);
    expect(edited[0]).toMatchObject({ name: "Haldi", date: "2027-02-10", guestCount: 95, notes: "Family photos first" });
    expect(events[0]?.guestCount).toBe(80);
    expect(edited[1]).toEqual(events[1]);
  });
  it("event estimates accommodate tagged sample guests within the 300 total", () => {
    for (const event of events) {
      const tagged = guests.filter((guest) => guest.events.includes(event.id)).reduce((sum, guest) => sum + guest.partySize, 0);
      expect(event.guestCount).toBeGreaterThanOrEqual(tagged);
      expect(event.guestCount).toBeLessThanOrEqual(wedding.guestCount);
    }
  });
  it("Wedding links to the five existing vendors", () => {
    expect(vendorsForEvent(vendors, "wedding").map((vendor) => vendor.id)).toEqual(["press", "caterer", "decor", "photo", "venue"]);
  });
  it.each([["haldi", "haldi-setup"], ["mehendi", "mehendi-artist"], ["sangeet", "sangeet-choreo"], ["wedding", "dispatch"], ["wedding", "rsvp"], ["wedding", "catering-count"]])("%s links to %s", (eventId, taskId) => {
    expect(tasksForEvent(tasks, eventId).map((task) => task.id)).toContain(taskId);
    expect(tasksForEvent(tasks, eventId).every((task) => task.eventId === eventId)).toBe(true);
  });
  it("Reception honestly has no seeded tasks and all events returns all tasks", () => {
    expect(tasksForEvent(tasks, "reception")).toEqual([]);
    expect(tasksForEvent(tasks)).toHaveLength(17);
  });
  it("rejects invalid guest estimates", () => {
    expect(validateEventDetails({ ...details, guestCount: -1 })).toBeDefined();
    expect(validateEventDetails({ ...details, guestCount: 1.5 })).toBeDefined();
    expect(validateEventDetails({ ...details, guestCount: 95 })).toBeUndefined();
  });
  it("rejects invalid dates", () => {
    expect(validateEventDetails({ ...details, date: "2027-02-30" })).toBeDefined();
  });
});