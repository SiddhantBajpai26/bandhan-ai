// Seeded demo data for Priya & Rahul. Replace with API calls when a backend exists.

import type {
  BudgetLine,
  ChangeScenario,
  Dependency,
  Guest,
  Person,
  PlanItem,
  PlannerProposal,
  StakeholderMessage,
  Task,
  Vendor,
  Wedding,
  WeddingEvent,
} from "./types";

/** Fixed "today" so the demo is reproducible. */
export const DEMO_TODAY = "2026-11-06";

export const wedding: Wedding = {
  id: "priya-rahul",
  coupleNames: "Priya & Rahul",
  partnerA: "Priya Sharma",
  partnerB: "Rahul Mehta",
  city: "Jaipur",
  weddingDate: "2027-02-14",
  guestCount: 300,
  budget: 3200000,
  planningMode: "DIY / Family-led",
  hasPlanner: true,
};

export const events: WeddingEvent[] = [
  { id: "haldi", name: "Haldi", date: "2027-02-11", timeOfDay: "Morning", venue: "Sheesh Bagh", venueArea: "Lawns", guestCount: 80, notes: "" },
  { id: "mehendi", name: "Mehendi", date: "2027-02-12", timeOfDay: "Morning", venue: "Sheesh Bagh", venueArea: "Courtyard", guestCount: 150, notes: "" },
  { id: "sangeet", name: "Sangeet", date: "2027-02-12", timeOfDay: "Evening", venue: "Sheesh Bagh", venueArea: "Ballroom", guestCount: 220, notes: "" },
  { id: "wedding", name: "Wedding", date: "2027-02-14", timeOfDay: "Evening", venue: "Sheesh Bagh", venueArea: "Lawns", guestCount: 300, notes: "" },
  { id: "reception", name: "Reception", date: "2027-02-15", timeOfDay: "Evening", venue: "Sheesh Bagh", venueArea: "Ballroom", guestCount: 280, notes: "" },
];

export const people: Person[] = [
  { id: "priya", name: "Priya Sharma", role: "Couple", relation: "Bride", email: "priya@example.com", phone: "+91 98290 11223", initials: "PS" },
  { id: "rahul", name: "Rahul Mehta", role: "Partner", relation: "Groom", email: "rahul@example.com", phone: "+91 98290 44556", initials: "RM" },
  { id: "sunita", name: "Sunita Sharma", role: "Family", relation: "Priya's mother", email: "sunita@example.com", phone: "+91 94140 77889", initials: "SS" },
  { id: "arjun", name: "Arjun Mehta", role: "Family", relation: "Rahul's brother", email: "arjun@example.com", phone: "+91 99280 22334", initials: "AM" },
  { id: "meera", name: "Meera Kapoor", role: "Planner", relation: "Wedding planner", email: "meera@example.com", phone: "+91 98870 55667", initials: "MK" },
];

export const vendors: Vendor[] = [
  { id: "press", name: "Kalamkari Press", category: "Invitations & Printing", contact: "Imran Khan · +91 93140 11122", eventIds: ["wedding"], status: "Booked", deliverables: ["300 printed invitation suites", "Envelopes & inserts"], paymentDue: { amount: 85000, date: "2026-12-10" }, notes: "Letterpress on handmade paper. Proof approved by Priya." },
  { id: "caterer", name: "Rajwada Caterers", category: "Catering", contact: "Vikram Singh · +91 98290 33344", eventIds: ["mehendi", "sangeet", "wedding", "reception"], status: "Booked", deliverables: ["Menus for 4 events", "Final headcount by 25 Jan"], paymentDue: { amount: 640000, date: "2027-01-31" }, notes: "Needs confirmed headcount 3 weeks before the wedding." },
  { id: "decor", name: "Genda Phool Decor", category: "Décor & Florals", contact: "Ritu Agarwal · +91 97820 55566", eventIds: ["haldi", "mehendi", "sangeet", "wedding"], status: "Contract sent", deliverables: ["Mandap", "Haldi marigold setup", "Sangeet stage"], paymentDue: { amount: 420000, date: "2026-12-20" }, notes: "Awaiting signed contract." },
  { id: "photo", name: "Lens & Light Studio", category: "Photography", contact: "Kabir Rao · +91 99500 77788", eventIds: ["haldi", "mehendi", "sangeet", "wedding", "reception"], status: "In discussion", deliverables: ["Candid + traditional coverage", "Highlight film"], notes: "Comparing two packages." },
  { id: "heena", name: "Heena by Farah", category: "Mehendi Artist", contact: "Farah Ali · +91 90010 88899", eventIds: ["mehendi"], status: "Booked", deliverables: ["Bridal mehendi", "6 guest artists"], paymentDue: { amount: 45000, date: "2027-02-05" }, notes: "Bride's design session on 12 Feb, 8am." },
  { id: "venue", name: "Sheesh Bagh", category: "Venue", contact: "Events desk · +91 141 400 5000", eventIds: ["haldi", "mehendi", "sangeet", "wedding", "reception"], status: "Booked", deliverables: ["Lawns, ballroom, courtyard", "40 guest rooms"], paymentDue: { amount: 500000, date: "2027-01-15" }, notes: "Balance due mid-January." },
];

// Hero chain dates are tuned so a 7-day printing delay yields the PRD's seeded slack values.
export const tasks: Task[] = [
  { id: "guest-list", eventId: "wedding", title: "Finalise guest list", category: "Guests", milestone: "Guests & Invitations", ownerId: "sunita", start: "2026-10-15", due: "2026-11-05", deadline: "2026-11-10", baseStatus: "done", priority: "High", description: "Consolidate both families' lists into one master list of ~300 guests." },
  { id: "invite-design", eventId: "wedding", title: "Invitation Design", category: "Invitations", milestone: "Guests & Invitations", ownerId: "priya", vendorId: "press", start: "2026-11-05", due: "2026-11-20", deadline: "2026-11-24", baseStatus: "in_progress", priority: "High", description: "Finalise invitation suite artwork with Kalamkari Press." },
  { id: "invite-approval", eventId: "wedding", title: "Invitation Approval", category: "Invitations", milestone: "Guests & Invitations", ownerId: "rahul", start: "2026-11-20", due: "2026-11-25", deadline: "2026-11-29", baseStatus: "not_started", priority: "High", description: "Both families sign off on wording and design." },
  { id: "printing", eventId: "wedding", title: "Invitation Printing", category: "Invitations", milestone: "Guests & Invitations", ownerId: "priya", vendorId: "press", start: "2026-11-25", due: "2026-12-10", deadline: "2026-12-14", baseStatus: "not_started", priority: "High", description: "Letterpress printing of 300 invitation suites." },
  { id: "dispatch", eventId: "wedding", title: "Invitation Dispatch", category: "Invitations", milestone: "Guests & Invitations", ownerId: "arjun", start: "2026-12-10", due: "2026-12-15", deadline: "2026-12-17", baseStatus: "not_started", priority: "High", description: "Courier and hand-deliver invitations to all guests." },
  { id: "rsvp", eventId: "wedding", title: "RSVP Closure", category: "Guests", milestone: "Guests & Invitations", ownerId: "sunita", start: "2026-12-15", due: "2027-01-10", deadline: "2027-01-13", baseStatus: "not_started", priority: "High", description: "Collect RSVPs for every event and close the list." },
  { id: "catering-count", eventId: "wedding", title: "Final Catering Count", category: "Catering", milestone: "Vendors & Payments", ownerId: "meera", vendorId: "caterer", start: "2027-01-10", due: "2027-01-20", deadline: "2027-01-25", baseStatus: "not_started", priority: "High", description: "Share confirmed per-event headcount with Rajwada Caterers." },
  { id: "caterer-payment", eventId: "wedding", title: "Caterer Final Payment", category: "Payments", milestone: "Vendors & Payments", ownerId: "rahul", vendorId: "caterer", start: "2027-01-20", due: "2027-01-31", deadline: "2027-02-08", baseStatus: "not_started", priority: "Medium", description: "Release final 60% payment to Rajwada Caterers." },
  { id: "venue-booking", eventId: "wedding", title: "Book venue", category: "Venue", milestone: "Foundations", ownerId: "rahul", vendorId: "venue", start: "2026-09-01", due: "2026-09-20", deadline: "2026-09-30", baseStatus: "done", priority: "High", description: "Sheesh Bagh booked for all five events." },
  { id: "caterer-booking", eventId: "wedding", title: "Book caterer", category: "Catering", milestone: "Foundations", ownerId: "meera", vendorId: "caterer", start: "2026-09-15", due: "2026-10-10", deadline: "2026-10-20", baseStatus: "done", priority: "High", description: "Rajwada Caterers confirmed for four events." },
  { id: "decor-contract", eventId: "wedding", title: "Sign décor contract", category: "Décor", milestone: "Vendors & Payments", ownerId: "priya", vendorId: "decor", start: "2026-11-01", due: "2026-11-15", deadline: "2026-11-30", baseStatus: "in_progress", priority: "Medium", description: "Review and sign Genda Phool Decor's contract." },
  { id: "photographer", eventId: "wedding", title: "Confirm photographer", category: "Photography", milestone: "Vendors & Payments", ownerId: "rahul", vendorId: "photo", start: "2026-11-01", due: "2026-11-25", deadline: "2026-12-15", baseStatus: "in_progress", priority: "Medium", description: "Choose between Lens & Light's two packages." },
  { id: "room-block", eventId: "wedding", title: "Guest room allocation", category: "Logistics", milestone: "Guest Logistics", ownerId: "arjun", vendorId: "venue", start: "2027-01-20", due: "2027-01-25", deadline: "2027-02-01", baseStatus: "not_started", priority: "Medium", description: "Assign the 40 Sheesh Bagh rooms to outstation guests." },
  { id: "sangeet-choreo", title: "Sangeet choreography", category: "Events", milestone: "Events", eventId: "sangeet", ownerId: "arjun", start: "2026-12-15", due: "2027-02-05", deadline: "2027-02-10", baseStatus: "not_started", priority: "Low", description: "Family performances and rehearsals." },
  { id: "mehendi-artist", title: "Brief mehendi artists", category: "Events", milestone: "Events", eventId: "mehendi", ownerId: "sunita", vendorId: "heena", start: "2027-01-15", due: "2027-02-01", deadline: "2027-02-08", baseStatus: "not_started", priority: "Low", description: "Share bridal design references and guest count." },
  { id: "haldi-setup", title: "Plan Haldi setup", category: "Events", milestone: "Events", eventId: "haldi", ownerId: "sunita", vendorId: "decor", start: "2027-01-20", due: "2027-02-05", deadline: "2027-02-09", baseStatus: "not_started", priority: "Low", description: "Marigold décor and turmeric arrangements on the Sheesh Bagh lawns." },
  { id: "outfits", eventId: "wedding", title: "Final outfit fittings", category: "Attire", milestone: "Events", ownerId: "priya", start: "2027-01-05", due: "2027-01-30", deadline: "2027-02-06", baseStatus: "blocked", priority: "Medium", description: "Blocked until the designer confirms the fitting date." },
];

export const dependencies: Dependency[] = [
  { id: "d1", from: "guest-list", to: "invite-design", reason: "Invitation quantity depends on the final guest count." },
  { id: "d2", from: "invite-design", to: "invite-approval", reason: "Families can only approve a finished design." },
  { id: "d3", from: "invite-approval", to: "printing", reason: "Printing starts only after approved artwork." },
  { id: "d4", from: "printing", to: "dispatch", reason: "Invitations must be printed before they are sent." },
  { id: "d5", from: "dispatch", to: "rsvp", reason: "Guests need ~4 weeks after receiving invites to RSVP." },
  { id: "d6", from: "rsvp", to: "catering-count", reason: "Caterer needs confirmed RSVPs to fix per-event headcount." },
  { id: "d7", from: "catering-count", to: "caterer-payment", reason: "Final payment is calculated from the confirmed headcount." },
  { id: "d8", from: "caterer-booking", to: "catering-count", reason: "Headcount is shared with the booked caterer." },
  { id: "d9", from: "rsvp", to: "room-block", reason: "Rooms are allocated to confirmed outstation guests." },
  { id: "d10", from: "venue-booking", to: "decor-contract", reason: "Décor plan depends on the confirmed venue layout." },
];

export const HERO_CHAIN = ["invite-design", "invite-approval", "printing", "dispatch", "rsvp", "catering-count", "caterer-payment"];

export const printingDelay: ChangeScenario = {
  id: "printing-delay",
  taskId: "printing",
  delayDays: 7,
  headline: "Invitation Printing delayed by 7 days",
  cause: "Kalamkari Press reported a handmade-paper shortage. New expected completion: 17 Dec.",
  aiExplanation:
    "The printing delay reduces the RSVP collection window and may prevent the caterer from receiving a confirmed final headcount on time.",
  messageId: "printer-followup",
  options: [
    {
      id: "expedite",
      title: "Expedite printing",
      summary: "Pay Kalamkari Press a rush fee to switch to available stock and run a weekend shift, cutting the delay to 2 days.",
      tradeoff: "Extra cost; slightly different paper texture.",
      cost: "≈ ₹18,000 rush fee",
      adjustments: { delayDays: 2 },
    },
    {
      id: "digital-priority",
      title: "Send digital invitations to priority guests",
      summary: "Send an elegant digital invite now so RSVPs can start on time. Printed suites follow as keepsakes.",
      tradeoff: "Some elders may prefer a printed card first.",
      cost: "No extra cost",
      recommended: true,
      adjustments: { removedEdges: ["d5"], deadlineShifts: { dispatch: 7 } },
    },
    {
      id: "move-rsvp",
      title: "Move RSVP closure, protect caterer deadline",
      summary: "Stagger dispatch, push RSVP closure by 4 days and agree a 2-day extension with the caterer, keeping final payment on schedule.",
      tradeoff: "Leaves zero buffer on three tasks.",
      cost: "No extra cost",
      adjustments: { deadlineShifts: { dispatch: 5, rsvp: 4, "catering-count": 2 } },
    },
  ],
};

export const affectedReasons: Record<string, string> = {
  dispatch: "Can't send invitations until printing finishes; the courier window before the holidays closes on 17 Dec.",
  rsvp: "Guests get less time to respond, so RSVPs can't close by the 13 Jan cut-off.",
  "catering-count": "Rajwada Caterers needs a confirmed headcount by 25 Jan to source for 4 events.",
  "caterer-payment": "Final payment depends on the headcount; still possible, but with only a 1-day buffer.",
  "room-block": "Room allocation waits on confirmed outstation RSVPs.",
};

export const messages: StakeholderMessage[] = [
  {
    id: "printer-followup",
    toName: "Imran Khan, Kalamkari Press",
    toRole: "Printing vendor",
    channel: "Email",
    subject: "Invitation printing: revised plan for Priya & Rahul",
    body:
      "Hi Imran,\n\nThank you for letting us know about the paper shortage. We've reviewed the impact on our timeline and have decided to go ahead with the following:\n\n• We'll send digital invitations to our priority guests this week so RSVPs can begin on time.\n• Please continue printing the full 300 suites on the original handmade paper. A new completion date of 17 December works for us.\n• Could you confirm the revised date in writing and let us know immediately if anything changes?\n\nThanks for your help,\nPriya & Rahul",
  },
];

export const guests: Guest[] = [
  { id: "g1", name: "Anil Sharma", phone: "+91 98290 10001", city: "Jaipur", rsvp: "Confirmed", events: ["haldi", "mehendi", "sangeet", "wedding", "reception"], groups: ["Bride's family"], partySize: 4 },
  { id: "g2", name: "Kavita Mehta", phone: "+91 98200 20002", city: "Mumbai", rsvp: "Confirmed", events: ["sangeet", "wedding", "reception"], groups: ["Groom's family"], partySize: 3, notes: "Arriving 11 Feb, IndiGo 6E-512. Needs room at venue." },
  { id: "g3", name: "Rohan Gupta", phone: "+91 99100 30003", city: "Delhi", rsvp: "Pending", events: ["sangeet", "wedding"], groups: ["Friends"], partySize: 2 },
  { id: "g4", name: "Dr. Neha Iyer", phone: "+91 98450 40004", city: "Bengaluru", rsvp: "Pending", events: ["wedding", "reception"], groups: ["Friends"], partySize: 2, notes: "Vegetarian, Jain meal." },
  { id: "g5", name: "Suresh & Lata Mehta", phone: "+91 98250 50005", city: "Ahmedabad", rsvp: "Confirmed", events: ["mehendi", "sangeet", "wedding", "reception"], groups: ["Groom's family", "Elders"], partySize: 2, notes: "Ground-floor room requested." },
  { id: "g6", name: "Farhan Qureshi", phone: "+91 98110 60006", city: "Delhi", rsvp: "Declined", events: [], groups: ["Colleagues"], partySize: 1 },
  { id: "g7", name: "Pooja Sharma", phone: "+91 94140 70007", city: "Jaipur", rsvp: "Confirmed", events: ["haldi", "mehendi", "sangeet", "wedding"], groups: ["Bride's family"], partySize: 5 },
  { id: "g8", name: "James & Aditi Carter", phone: "+44 7700 900008", city: "London", rsvp: "Pending", events: ["sangeet", "wedding", "reception"], groups: ["Friends", "International"], partySize: 2, notes: "Needs airport pickup from JAI." },
  { id: "g9", name: "Manoj Agarwal", phone: "+91 98290 90009", city: "Jaipur", rsvp: "Confirmed", events: ["wedding", "reception"], groups: ["Family friends"], partySize: 3 },
  { id: "g10", name: "Shreya Bose", phone: "+91 98300 10010", city: "Kolkata", rsvp: "Pending", events: ["mehendi", "sangeet", "wedding"], groups: ["Friends"], partySize: 1 },
];

export const guestSummary = { invited: 300, confirmed: 142, pending: 131, declined: 27 };

export const budget: BudgetLine[] = [
  { id: "b1", category: "Venue", estimated: 900000, committed: 900000, paid: 400000 },
  { id: "b2", category: "Catering", estimated: 1000000, committed: 960000, paid: 320000 },
  { id: "b3", category: "Décor & Florals", estimated: 450000, committed: 420000, paid: 0 },
  { id: "b4", category: "Photography", estimated: 300000, committed: 0, paid: 0 },
  { id: "b5", category: "Invitations", estimated: 90000, committed: 85000, paid: 25000 },
  { id: "b6", category: "Attire & Jewellery", estimated: 280000, committed: 210000, paid: 150000 },
  { id: "b7", category: "Entertainment", estimated: 120000, committed: 45000, paid: 10000 },
  { id: "b8", category: "Guest logistics", estimated: 60000, committed: 0, paid: 0 },
];

export const plannerProposals: PlannerProposal[] = [
  { id: "p1", title: "Move Mehendi start from 10am to 8:30am", detail: "Gives the mehendi artists 90 more minutes before Sangeet setup begins in the ballroom.", proposedBy: "meera", affects: ["mehendi-artist"], submitted: "2026-11-04" },
  { id: "p2", title: "Add a second caterer tasting on 8 Dec", detail: "Lets both families finalise the Reception menu before headcount is locked.", proposedBy: "meera", affects: ["catering-count"], submitted: "2026-11-05" },
  { id: "p3", title: "Reassign guest room allocation to Meera", detail: "Arjun has Sangeet choreography in parallel; Meera has venue contacts.", proposedBy: "meera", affects: ["room-block"], submitted: "2026-11-05" },
];

export const planItems: PlanItem[] = [
  { id: "m1", kind: "Milestone", title: "Foundations locked", detail: "Venue, caterer and core vendors confirmed.", due: "2026-10-20" },
  { id: "m2", kind: "Milestone", title: "Invitations out", detail: "All 300 invitations delivered.", due: "2026-12-15" },
  { id: "m3", kind: "Milestone", title: "Headcount confirmed", detail: "RSVPs closed and shared with the caterer.", due: "2027-01-20" },
  { id: "t1", kind: "Task", title: "Invitation Design", detail: "Finalise artwork with Kalamkari Press.", owner: "Priya", due: "2026-11-20" },
  { id: "t2", kind: "Task", title: "Invitation Printing", detail: "300 letterpress suites.", owner: "Priya", due: "2026-12-10" },
  { id: "t3", kind: "Task", title: "RSVP Closure", detail: "Close RSVPs for all five events.", owner: "Sunita", due: "2027-01-10" },
  { id: "t4", kind: "Task", title: "Final Catering Count", detail: "Share per-event headcount.", owner: "Meera (Planner)", due: "2027-01-20" },
  { id: "t5", kind: "Task", title: "Guest room allocation", detail: "Assign 40 venue rooms.", owner: "Arjun", due: "2027-01-25" },
  { id: "e1", kind: "Dependency", title: "Printing → Dispatch", detail: "Invitations must be printed before they are sent." },
  { id: "e2", kind: "Dependency", title: "Dispatch → RSVP Closure", detail: "Guests need ~4 weeks after receiving invites to RSVP." },
  { id: "e3", kind: "Dependency", title: "RSVP Closure → Final Catering Count", detail: "Caterer needs confirmed RSVPs to fix headcount." },
  { id: "e4", kind: "Dependency", title: "Final Catering Count → Caterer Payment", detail: "Final payment is calculated from the headcount." },
];

export const personById = (id: string) => people.find((p) => p.id === id);
export const vendorById = (id?: string) => vendors.find((v) => v.id === id);
export const eventById = (id?: string) => events.find((e) => e.id === id);
export const taskById = (id: string) => tasks.find((t) => t.id === id);
