Prompt 1 — /events (Events CRUD)
Add a new screen at the route /events, reachable from the left sidebar (add an "Events" item
between "Timeline" and "Tasks", using a calendar or flag icon consistent with the others).

WHAT THIS SCREEN IS FOR
This is a thin CRUD view over the wedding's individual events — currently the 5 events
(Haldi, Mehendi, Sangeet, Wedding, Reception) only exist as date labels inside the Timeline
header strip. This screen makes each event its own record: a place to see and edit the
event's own details (date, time slot, venue area, guest count for that event, linked vendors,
linked tasks) without digging through Timeline or Vendors.

LAYOUT
- Page header: "Events" + subtitle "5 events across Priya & Rahul's wedding".
- A row of 5 event cards (or a simple list on mobile), one per event, each showing:
  - Event name (Haldi / Mehendi / Sangeet / Wedding / Reception)
  - Date + time-of-day slot (use the existing seed data exactly):
      Haldi — Thu 11 Feb 2027, Morning
      Mehendi — Fri 12 Feb 2027, Morning
      Sangeet — Fri 12 Feb 2027, Evening
      Wedding — Sun 14 Feb 2027, Evening
      Reception — Mon 15 Feb 2027, Evening
  - Venue area at Sheesh Bagh (reuse from the Vendors screen's Sheesh Bagh record: "Lawns,
    ballroom, courtyard" — assign a plausible single area per event, e.g. Haldi → Lawns,
    Mehendi → Courtyard, Sangeet → Ballroom, Wedding → Lawns, Reception → Ballroom)
  - Guest count for that event (derive a reasonable subset of the 300 total per event — e.g.
    Haldi 80, Mehendi 150, Sangeet 220, Wedding 300, Reception 280 — doesn't need to be exact,
    just internally consistent with the Guests screen's event tags)
  - Linked vendors: pull from the existing Vendors screen's "Events" field per vendor (e.g.
    Wedding links to Kalamkari Press, Rajwada Caterers, Genda Phool Decor, Lens & Light Studio,
    Sheesh Bagh)
  - Linked tasks count + a "View tasks" link that filters the Tasks screen by that event (if
    tasks aren't currently tagged by event, add an event field to the task data model and tag
    the existing seeded tasks by which event they serve — e.g. "Plan Haldi setup" → Haldi,
    "Brief mehendi artists" → Mehendi, "Sangeet choreography" → Sangeet, "Invitation Dispatch" /
    "RSVP Closure" / "Final Catering Count" → Wedding, etc. — use judgment for the rest)

EACH EVENT CARD, ON CLICK, EXPANDS OR OPENS A DETAIL PANEL WITH:
- Editable fields: date, time slot, venue area, estimated guest count, notes (free text)
- A read-only list of linked vendors and linked tasks (click-through to Vendors/Tasks)
- Standard edit/save affordance consistent with how Vendor and Guest records are edited elsewhere

WHAT NOT TO DO
- Don't duplicate the full Timeline — this is event-level metadata, not a day-by-day task list.
- Don't add or remove events (fixed at 5 for this prototype) — no "add event" button needed.
- Keep it a "thin CRUD" screen, consistent in visual weight with Vendors/Guests/Budget — not a
  new hero feature. No AI involvement on this screen.

Match the existing visual language (cards, spacing, colors, typography) already used across
Vendors, Guests and Budget. Use the same maroon/cream Bandhan AI palette.