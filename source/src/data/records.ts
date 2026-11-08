// Small pure helpers over the wedding's real vendor / guest / budget records.
import type { BudgetLine, Guest } from "./types";

/** RSVP totals counted in people (party sizes), from the real guest rows. */
export function guestTotals(guests: Guest[]) {
  const sum = (r?: Guest["rsvp"]) => guests.filter((g) => !r || g.rsvp === r).reduce((a, g) => a + g.partySize, 0);
  return { invited: sum(), confirmed: sum("Confirmed"), pending: sum("Pending"), declined: sum("Declined") };
}

export const budgetTotals = (lines: BudgetLine[]) => ({
  estimated: lines.reduce((a, b) => a + b.estimated, 0),
  committed: lines.reduce((a, b) => a + b.committed, 0),
  paid: lines.reduce((a, b) => a + b.paid, 0),
});
