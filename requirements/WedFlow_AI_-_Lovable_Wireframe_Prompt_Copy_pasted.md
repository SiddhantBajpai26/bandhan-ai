WedFlow AI — Lovable Wireframe Prompt
Copy everything below into Lovable as one prompt.
I'm building WedFlow AI, an AI-native wedding timeline and dependency orchestrator, as an AI Product Management capstone project. This is a prototype/mockup phase only — I need a high-fidelity, fully clickable wireframe to use as a design reference before the real frontend/backend/AI logic gets built separately in code. Do not invent features, screens, or flows beyond what's specified below — if something is ambiguous, default to the simplest version that fits the rest of this spec rather than guessing something new.
Context: what this product is and why
The core problem: wedding tasks are interdependent — vendors, invitations, RSVPs, catering counts, payments all depend on each other. When one thing slips, couples and planners usually don't find out what else broke until it's too late. WedFlow makes that visible and actionable, with AI assisting but never deciding.
I validated this with: a PRD built against a formal product capstone brief, secondary research across 20 public wedding-planning discussions and competitor app reviews, and 11 real primary-research survey responses from people who've actually planned or vendored for weddings. The repeated findings: people lose track of dependencies (one delay cascades silently), nobody has clear "who owns what," and people are comfortable with AI handling routine work but want to approve anything consequential themselves. Every screen below is designed around those findings — this isn't a generic wedding checklist app.
Competitor reference — use carefully
wedd.ai is the closest competitor. It's a solid reference for generic SaaS UI patterns (listed in section 6 below) but its core structure — a plain Kanban task board and a chatbot "Assistant" tab as the primary AI experience — is NOT what WedFlow is. Do not make a standalone chatbot the primary experience or a P0 screen. The core AI experience is proactive and inline through briefings, risk alerts, explanations and recommendations. A small "Ask WedFlow AI" affordance may exist as a future/P1 element. Do not build a Kanban board.
1. Core product workflow (the spine of the whole app)
Wedding onboarding → AI generates a personalized plan → AI proposes task dependencies → user reviews/confirms → dashboard shows priorities and risks → user manages timeline/tasks/owners → a task changes → system detects downstream impact → AI explains the impact → AI recommends 2-3 recovery options → user chooses Approve/Modify/Dismiss → timeline updates → AI drafts a stakeholder follow-up → user reviews and approves the message.
AI architecture rule: AI proposes (plan generation, dependency edges, recovery options, draft messages). A deterministic rule — not AI — calculates schedule impact and slack once dependencies are confirmed. AI never auto-commits a change. This distinction should be implicit in how screens are designed (e.g., "AI suggests" labels, Approve/Modify/Dismiss always present before anything changes).
2. Hero demo — build this path first, make it the most polished part
Sample wedding to use everywhere: Priya & Rahul — Jaipur — Wedding: 14 Feb 2027 — 300 guests — ₹32,00,000 budget. Events: Haldi 11 Feb, Mehendi 12 Feb morning, Sangeet 12 Feb evening, Wedding 14 Feb, Reception 15 Feb. Planning mode: DIY/family-led, with a planner stakeholder attached so both the DIY and planner-approval flows can be demonstrated.
Dependency chain: Invitation Design → Approval → Printing → Dispatch → RSVP Closure → Final Catering Count → Caterer Final Payment
Demo interaction: Printing is delayed by 7 days.
Show the resulting cascade with two distinct severities (use visually distinct colors — red for Conflict, amber for At risk, not one generic "risk" state):
• Invitation Dispatch — Conflict — −5 days slack
• RSVP Closure — Conflict — −4 days slack
• Final Catering Count — Conflict — −2 days slack
• Caterer Final Payment — At risk — +1 day slack
For each, show: the task, its severity, remaining slack in days, and why it's affected. These slack values are fixed by the PRD's seeded acceptance-test scenario — don't invent different numbers; these screens become the design reference for the actual coded dependency engine.
AI explanation example: "The printing delay reduces the RSVP collection window and may prevent the caterer from receiving a confirmed final headcount on time."
2-3 recovery options, e.g.: Expedite printing / Send digital invitations to priority guests / Move RSVP closure while protecting the caterer's deadline.
Then: Approve | Modify | Dismiss. On approval: timeline visibly updates, task statuses refresh. Then show an AI-drafted follow-up message to the printing vendor with Edit | Approve & Send.
3. Full clickable flow — every screen must link to the next
This needs to be a working, clickable prototype, not static screens. Build this exact navigation path:
Public site (no login):
• Homepage (/) — Header: logo, nav (Features, How it works, Log in, Get Started button). Hero: headline on the dependency-aware differentiation, subhead, Get Started CTA, a screenshot/mockup of the dependency graph or change-impact screen (your strongest visual). 3-4 feature sections (dependency-aware planning, AI explains impact not just lists tasks, human stays in control, built for Indian multi-event weddings). Footer: logo, repeated nav, contact placeholder. "Get Started" and "Log in" both click through to the Login page.
• Login/Signup (/login) — single page, toggle between Sign in and Sign up (not separate routes). Sign up: name, email, password, role (Couple / Family / Planner). Vendors are not a signup role — they're managed as records within the app (see the Vendors screen), not authenticated users in this prototype. Sign in: email, password, forgot-password link (non-functional is fine). On submit, click through to Onboarding (new user) or Dashboard (returning user, can fake this with a "demo returning user" link).
Authenticated app (after login/signup): use a persistent left sidebar for Dashboard, Timeline, Tasks, Graph, Team/My Tasks, Approvals, Vendors, Guests and Budget. Use the top header for wedding name/switcher, notifications and the user menu.
• Onboarding (/onboarding) — couple names, wedding date, city, budget, guest count, events, planning mode (Self/Family-led vs Professional Planner), key stakeholders. Button: "Generate My Wedding Plan" → clicks through to Plan Review.
• Plan Review (/plan/review) — AI-generated milestones/tasks/deadlines/owners/dependencies, each dependency with a one-line reason. Accept/Edit/Reject per item. Button: "Activate Plan" → clicks through to Dashboard.
• Dashboard (/dashboard) — wedding countdown + readiness, AI Briefing card (3 things needing attention), dependency/risk alert, recommended actions, upcoming milestones, budget/vendor/guest summary tiles. Status indicators: On Track / At Risk / Delayed / Blocked. Clicking a risk alert or recommended action goes to the Change Impact / Risk View (populate it with the hero-demo scenario above).
• Timeline (/timeline) — multi-event schedule, milestone and task dates, upcoming/overdue/blocked/at-risk indicators. Clicking any task opens Task Detail.
• Tasks (/tasks, /tasks/[id]) — list and detail view: title, owner, due date, status, priority, dependencies shown simply (not a technical graph on this screen). An action to "change this task's date" triggers the Change Impact flow.
• Graph (/graph) — the dependency graph visual, the hero screen. Clicking a node opens that Task Detail; triggering the demo's delay highlights the affected subgraph and clicks through to Change Impact / Risk View.
• Change Impact / Risk View (/replan/[id]) — the signature screen: What changed → What's affected → Why → Risk (Conflict/At risk, visually distinct) → Recovery options → Approve/Modify/Dismiss. Approving clicks back to an updated Dashboard/Timeline; also surfaces the AI-drafted stakeholder message screen below.
• Stakeholder Message (modal or /message/[id]) — AI-drafted follow-up to a vendor/family member, with Edit / Approve & Send.
• Stakeholder/Team View (/team) — Couple, Partner, Family, Planner, Vendors, with ownership made obvious.
• My Tasks (/my-tasks) — family-collaborator view, scoped to only that person's assigned tasks.
• Planner Approval Flow (/approvals) — pending planner-proposed changes, with Approve / Reject / Request Change.
• Vendors (/vendors) — vendor name/category, linked event, status, deliverables, payment due, notes, associated tasks.
• Guests (/guests) — name, city, RSVP status, event attendance, accommodation/travel notes. Keep basic for this prototype.
• Budget (/budget) — estimated, committed, paid, remaining.
Every screen needs real, working click targets — buttons, cards, and nav items that take you to the next logical screen in this list, not dead-end static mockups.
4. Do NOT build these (later/out of scope — don't spend mockup effort here)
Full guest wedding website, advanced RSVP forms, automated scheduled WhatsApp reminders, photo gallery, city explorer, menu QR, real vendor marketplace/booking, payment gateway integration, travel booking, seating optimization, facial recognition, full WhatsApp Business integration, AI credit/quota systems, multi-tenant plan paywalls. You may leave a disabled/greyed nav item hinting at a couple of these, but don't build them out.
5. Visual direction
Premium Indian wedding product + clean modern SaaS, not a bridal-inspiration site and not generic Jira-style software. Use:
• Warm ivory/cream surfaces, deep wine/burgundy primary color, restrained gold accents, occasional soft blush
• Elegant serif headings, clean sans-serif body text
• Spacious cards, subtle shadows, rounded components, strong visual hierarchy
• Inclusive for couples of any gender; usable by professional planners too
AI appears through briefing cards, risk alerts, impact explanations, recovery recommendations — never a chat window.
6. Reusable UI patterns (borrowed structural patterns only, not product logic)
For these specific layout patterns, it's fine to use conventional, well-tested SaaS structure:
• Persistent left sidebar or top nav + content area shell, consistent across all authenticated screens
• Settings-style sub-navigation pattern where relevant (tabs within a section)
• Guest card fields: avatar/initials, name, mobile, RSVP status badge (color-coded), group tags
• Task card fields: title, category/priority tag, owner avatar, due date, drag handle if using any board-style view
• Multi-step onboarding wizard: numbered step indicators, one field group per step, "skip" option where noted
• Empty-state pattern: simple illustration + one line of copy + a single primary CTA button
7. Design judgment — make this look like a real product, not a wireframe
Use your own design judgment here, not generic defaults. This is a premium wedding-AI planning product — treat typography, spacing, and imagery with the same care a real SaaS launch would. Specifically:
• Typography: choose a refined serif for headings (something with warmth and elegance, not a default system serif) paired with a clean, highly legible sans-serif for body text and UI. The pairing should feel premium, not corporate.
• Homepage imagery: use warm, realistic wedding photography — an Indian wedding celebration, a couple, mehendi/haldi moments, a joyful candid shot — as the hero image and in feature sections. Use royalty-free stock-style imagery (not any specific real couple's photos, and not images copied from any competitor site); the goal is emotional warmth and authenticity, not clip-art or generic SaaS illustrations.
• Overall feel: it should read as a genuine, launchable product — not a grey-box wireframe. Apply real shadows, spacing, and polish throughout, including on the authenticated app screens, not just the homepage.
On wedd.ai as a layout reference: you may look at wedd.ai's structural choices — section ordering, left/right image-and-text splits, where a sidebar sits versus a top nav, how empty states are laid out — purely as layout inspiration for where things go. Do not copy its actual colors, copy, branding, logo, or specific photos — WedFlow has its own wine/gold/ivory palette and its own copy as specified above. Think of wedd.ai here only as "which side does the image usually go on for a section like this," not as a template to clone.
8. What "done" looks like
A clickable prototype where I can start at the homepage, log in or sign up, go through onboarding, review and activate an AI-generated plan, land on a populated dashboard for Priya & Rahul's wedding, trigger the printing-delay scenario from the Graph or Timeline screen, see the Change Impact view with correct Conflict/At-risk distinctions, approve a recovery option, and see an AI-drafted vendor message ready to approve and send — all by clicking through real navigation, not by me describing what a screen "would" do.