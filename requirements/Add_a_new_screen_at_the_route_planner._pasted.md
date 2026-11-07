Add a new screen at the route /planner. This is the wedding planner's own operational view —
same underlying wedding graph the couple sees, but focused on what SHE needs to act on, not
the couple's full dashboard.

ACCESS — role-based, not a separate demo shortcut
The signup flow already offers "I am planning as: Couple / Family / Planner." Use that existing
role field for routing: whoever is signed in with role = Planner lands on /planner after login
instead of /dashboard. Couple and Family roles never see a "Planner" sidebar item at all — it's
not greyed out or locked, it's simply not part of their nav, the same way Vendor management and
budget editing are already hidden from Family collaborators today.

For testing this screen without a full signup flow, seed one second demo account for the
existing planner stakeholder, Meera Kapoor, with role = Planner, attached to the same seeded
Priya & Rahul wedding — and add it next to the existing "Continue as Priya" demo option on
/login as "Continue as Meera (planner)". This is a second real role-based account, not a
shortcut button bypassing the role model — logging in as her exercises the actual
Planner-role → /planner routing.

WHAT THIS SCREEN SHOWS (reuse existing seed data, don't invent a new wedding)
1. Header: "Meera's workspace" + "Priya & Rahul · Jaipur · 100 days to go" (same framing as the
   couple's dashboard header).
2. "My tasks" section: Meera's own owned tasks, pulled from the existing Team page data —
   currently just "Final Catering Count". Show it with status, due date, and a status-update
   control (same pattern the My Tasks screen already has for family collaborators).
3. "Raise an approval request" — the key planner-specific action. A form that lets Meera draft
   a change for the couple to approve (reuse the exact pattern already live on /approvals — a
   proposal with a one-line description, a rationale, and what it affects). Pre-fill with the
   3 example requests already seeded on /approvals (Move Mehendi start time, Add a second
   caterer tasting, Reassign guest room allocation), shown below the form as "Already sent" /
   read-only history, so the screen demonstrates both drafting a new one and seeing past ones.
4. "Wedding graph" — embed or link to the same dependency graph component already built at
   /graph (same data, same visual), framed as "same graph the couple sees — you can view
   impact, but changes still route through an approval request, not a direct edit." Meera
   cannot approve her own requests from here — approval stays the couple's action on /approvals.
5. "Vendors" quick-reference: a condensed list (name, category, status, next payment due) pulled
   from the existing /vendors data — read access only; edits still happen on /vendors.

PERMISSIONS (reflect visually, even without real backend enforcement in this prototype)
- Meera can view the full plan and vendors, update tasks she owns, and raise approval requests.
- Meera cannot directly edit the budget (view only) or approve her own replan requests — those
  stay the couple's call. Add a small inline note near the approval form: "Sent to Priya & Rahul
  for approval" to make this distinction visible.

VISUAL
Same sidebar shell as the couple's app, but with the smaller nav set relevant to a planner:
My Tasks, Wedding Graph, Vendors, Approvals (sent) — with "Priya & Rahul" shown as the active
wedding in the top header instead of Meera's own name, so it's clear this is still her view OF
their wedding, not a separate account structure.

Keep the same maroon/cream Bandhan AI palette and component styles used everywhere else.