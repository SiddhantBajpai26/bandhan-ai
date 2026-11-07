# Bandhan AI — Complete prototype-to-production handoff

Prepared for Siddhant Bajpai · 7 November 2026 · Version 3 FINAL · Snapshot after all approved changes, including About Us, policies, pricing imagery, multicultural preview and half-speed orange garlands.

Published visual reference: https://wedflow-capstone.lovable.app

## 1. Read this first

This package contains the actual frontend source, the original product requirements, the current design tokens, images, original logo crops, four portable MP4 videos, domain models, seed data, deterministic engine, and regression tests. **Extend this implementation; do not reconstruct the app from screenshots or scrape the published site.** The live site is only a visual/interaction reference and may diverge if subsequently published.

The product is now **Bandhan AI**, not WedFlow AI. Historical filenames, localStorage keys, PRD wording and the published hostname may still contain `wedflow`. They are implementation artifacts, not a request to restore the old name.

### What this package proves—and does not prove

- It is a clickable frontend prototype with persistent browser demo state and tested deterministic calculations.
- Lovable Cloud is now connected for the public Contact Us enquiry form only. Wedding workspace data still uses browser demo state. Real authentication, Google OAuth, OTP delivery, AI model integration, payment gateway and vendor delivery are not implemented.
- Toasts saying “sent”, “notified” or “paid” represent local demo state, not delivery or financial confirmation.
- A source ZIP does not include deployed hosting configuration, live users, API secrets or third-party accounts. There are no production credentials in this delivery.
- “No errors” is a validation goal, not a guarantee. Prove the final implementation with tests, real-session workflows and the actual deployment runtime.

### Authority / conflicts

1. Later explicit user decisions reflected in the approved prototype govern branding, imagery, homepage layout and added Events/Planner behaviour.
2. Original capstone PRD defines the product intent, core dependency engine, scope and acceptance metrics.
3. Events and Planner prompts are later additive requirements.
4. Current code defines what is actually implemented. Read it before changing anything.
5. Wedd.ai/The Knot references informed certain visual sections, not an instruction to copy competitor product scope, contacts or legal claims.
6. When a business discrepancy cannot safely be resolved, document it and ask Siddhant; do not silently invent a final decision.

**Important supersession:** The old project `HANDOFF.md` is outdated (old name and pre-checkout/pre-planner scope). This document replaces it for this export. Requirements using Hindi or earlier fonts/logo concepts are also superseded by the current English artwork and Inter UI.

### Retained pricing/contact/auth updates — current source is authoritative

- Approved Pro price: **₹4,999**, comparison price **₹10,999** struck through. Basic remains Free; Big opens `/contact` in a new tab. The homepage and pricing navigation include Contact Us.
- Pricing now has Couples & families / Planners / Guests audience cards; Guests is **Coming soon**. The comparison table marks future tools as coming soon, not delivered features. Exact rows live in `src/data/pricing.ts`.
- Pricing ends with **“Start planning with Bandhan AI”**, product-specific supporting copy, “Get Pro for ₹4,999”, and “Or start free, no card needed”. `PlanningCTA.tsx` reads shared pricing data. Do not copy competitor discounts or product claims.
- Homepage and pricing render the same `SiteFooter.tsx`, so copy/links stay synchronised. Footer feature links point to homepage anchors even from pricing. Terms of Use, Refund Policy and Privacy Policy now link to real public draft-policy pages. Contact email/city list, Data Deletion text and nonlinked social icons remain unverified placeholders, not official channels.
- Both sign-in and sign-up use `WeddingAuthVideo.tsx`, replacing the mehendi photo: Indian couple dancing in maroon lehenga/ivory sherwani, **actual duration 5.034667 seconds**, 1080×1920 portrait MP4. Shared viewport-height pane, centred `object-cover`, muted loop, inline playback, play/pause control, reduced-motion pause. Pane is hidden below `lg` (1024px) and on the separate OTP screen; preserve this current behaviour unless the user requests a mobile video. Form height must not change the crop. Video frames naturally vary with playback time, not mode-specific cropping.
- `drizzle/migrations/0000_create_contact_submissions.sql`, `drizzle/schema.ts`, generated integration helpers, contact validation and server function are included. These are real contact storage code, not a completed wedding backend.


### Version 3 FINAL additions — preserve these exactly

- **Homepage entrance:** `GarlandEntrance.tsx` imports `orange-wedding-garland.png` (transparent realistic orange marigold artwork). Two mirrored J-shaped strands move inward from opposite far edges and meet at their lower tips, forming a wedding-garland curve; a plain cream background fades to the unchanged homepage. No extra copy or elaborate effects. Half original speed: movement **3.2 seconds** (was 1.6), full reveal **4.8 seconds** (was 2.4). CSS animation and cleanup timer agree; loading safety timeout is 9 seconds. `sessionStorage` key `bandhan-garland-entrance-orange` suppresses repeat entrance in a tab visit. Skip dismisses immediately; reduced-motion bypasses. Source preloads artwork before animation. To review again use a fresh browser context or remove only that key. Do not weaken auth or clear unrelated demo/payment state to replay it. Entrance is only on `/`, not About/login/workspace routes.
- **Pricing photo:** `wedding-budget-pricing.jpg` supplies the subdued wedding-money/budget heading background. Preserve dark contrast and soft/blurred cream bottom edges; do not brighten or replace the photo.
- **Multicultural preview:** `sikh-wedding-couple.jpg` shows the Sikh couple in red/ivory holding hands in a meadow. Exact section title “Multicultural weddings made easy”, description and highlighted **Coming soon** are in homepage source. This is a preview, not a delivered multicultural planning engine or an extra seeded event.
- **About Us:** `/about`, user-supplied story and `about-bandhan-wedding.jpg`; top nav item immediately before Contact Us in homepage/pricing/contact public menus. Shared SiteFooter. Founder Siddhant Bajpai; 2026 wedding origin, India-based MVP prototyping, future major-city/global expansion. Preserve the humorous gulab-jamun closing line. About's future SaaS/pricing language refers to planned commercial evolution, not permission to change current prototype prices.
- **Policies:** `/terms`, `/refund-policy`, `/privacy-policy`, all using `PolicyPage.tsx` and SiteFooter. Footer links work. Current pages describe an early-stage idea being tested/developed as a prototype with plans to expand, distinguish demo identity/test payments from real contact storage, and avoid unsupported live-service promises. **Never use “capstone” in visible UI or page metadata.** Historical requirement filenames and this private developer handoff may retain that academic origin. These are basic draft policies, not reviewed legal compliance.
- **Latest source is the final design reference.** Do not revert any of these to v2. The published site changes only when republished, so source may be newer than the supplied public URL.

## 2. Package contents and how to use them

```text
CLAUDE_CODE_HANDOFF.md      This implementation brief
START_WITH_CLAUDE_CODE.md   Ready-to-paste kickoff prompt
SOURCE_AND_ASSET_INDEX.md   Exact file/asset/token/seed inventory and hashes
source/                    Clean current project source + package/lock/config/test files
requirements/              Original PRD and later prompts (historical brand names retained)
media/videos/              Four active videos: three homepage clips plus the shared auth dance clip
```

Use Claude Code in the unpacked `source/` directory and give it the three Markdown documents plus `requirements/`. Keep `media/` beside `source/` until its videos have been copied to the chosen hosting/storage. Give the published link as a visual reference, not as the sole input.

This is a selected clean export: repository metadata, dependencies, generated routing/build artifacts, temporary files, caches, private workspace configuration and credentials are excluded. Original user research spreadsheets/PII are not exported; only the approved ten public-facing summaries already present in source are included.

### Local startup

- Current application: React 19, TanStack Start v1, TanStack Router, TanStack Query, TypeScript, Tailwind CSS v4, shadcn-style/Radix controls, Lucide, date-fns, Sonner and Vitest.
- Installed package manifests, rather than earlier descriptions, are authoritative: current `package.json` declares Vite `^8.1.5`; some earlier briefs said Vite 7. Preserve the lockfile first; do not downgrade/upgrade to match a prose description.
- Install Bun and use `bun install --frozen-lockfile`, then `bun run dev`. Use the URL printed by that environment (the Lovable sandbox uses 8080).
- Run `bun run test`; run the configured build/lint/type validation in the target development environment before shipping. Do not claim lint or production build was run in this export merely because tests passed.
- `src/routeTree.gen.ts` is intentionally omitted; routing tooling regenerates it. Never hand-edit the generated route tree.
- `vite.config.ts` uses `@lovable.dev/vite-tanstack-config`; this includes TanStack, React, Tailwind, aliases and Cloudflare-oriented build configuration. Do not add duplicate plugins. Inspect `src/server.ts`, `src/start.ts`, `src/router.tsx` and `__root.tsx` before adapting hosting.

## 3. Product definition and non-negotiables

Bandhan AI is a dependency-aware wedding orchestrator for Indian multi-event weddings. Tasks, owners, vendors, event dates and deadlines belong to one wedding plan. When one task slips, the app computes downstream impact and remaining buffer, explains it, and proposes a small set of recovery choices. The user—not AI—approves consequential changes.

The primary AI experience is the dashboard briefing, dependency proposals, impact explanations and recovery actions. **Do not replace it with a primary chatbot or introduce a Kanban board.** Do not introduce unrelated features just because backend work is underway.

### Capstone-critical P0

- Wedding onboarding; proposed plan with milestones/tasks/dependencies; review before activation.
- Shared tasks/events/vendors/people model; owner, priority, status, dates and dependency reasons.
- Timeline, dashboard briefing, countdown, readiness and risk alerts.
- Deterministic dependency propagation/slack/status engine.
- Change → impact → why → recovery options → approve/modify/dismiss → updated plan.
- One user-approved stakeholder/vendor follow-up draft.
- Couple/family/planner coordination; planner proposals and couple-only decisions.
- Fixed Events editor added later.

### Not automatically part of this implementation

Do not implement a full guest website, gallery, seating optimiser, travel booking, vendor marketplace/contracts/availability, native app, facial recognition, AI credit system or automated WhatsApp campaigns. The PRD mentions later guest/RSVP capabilities and a possible narrow public RSVP route; those are not present in this snapshot and need explicit phased agreement. Vendor records are not vendor accounts.

Production security must still enforce wedding isolation and roles, even if original capstone scope excluded enterprise multi-tenant hardening. Minimum security is not an optional feature.

**Checkout remains TEST MODE by default.** The original capstone excludes real money movement/card collection. Replacing browser persistence with durable test-payment records does not authorize live payments. Implement a live provider only after explicit approval and commercial decisions.

## 4. Exact visual identity to preserve

- English name everywhere: **Bandhan AI**.
- Original user-supplied raster logo, not a redraw: `src/assets/bandhan-logo.png`; compact icon `bandhan-icon.png`; favicon `public/favicon.png`. Renderer: `src/components/brand/BrandLogo.tsx`.
- Maroon brand `#6A0D36`, gold `#D4A24A`, cream `#FFF6EC`, rose `#B23A48`; use existing OKLCH semantic tokens from `src/styles.css` for rendered styles, not independent approximations.
- Actual visible UI/body/headings use **Inter**. `--font-serif` currently also resolves to Inter. Historical Playfair/Hindi/Mukta declarations or Google Fonts requests do not mean the current product should use Hindi or change its headings. Preserve the supplied English logo image.
- Current root loads fonts through a `<link>` in `__root.tsx`; do not remote-`@import` fonts in CSS. For independent hosting, consider self-hosting licensed Inter files without changing appearance.
- Status colours must remain distinct: Conflict red, At Risk amber, On Track green, Blocked muted, Delayed orange; retain text labels, not colour-only meaning.
- Use existing Button/Input/Dialog/Select/Slider/DatePicker/InputOTP and other `src/components/ui` primitives. Preserve established rounding/shadows/spacing; do not “modernise” with a different template.
- Plain hand pointer on clickable controls, **no animated hand cursor**. Readable text is not a clickable control.
- The user rejected a transparent/frosted hero panel. Keep the approved dark video scrim/full-opacity headline, not a card behind hero text.
- Accessibility: semantic labels, keyboard flow, focus return after flip, readable contrast, reduced-motion behaviour and responsive no-overflow layouts.

### Homepage, in current order

1. Sticky logo/nav with Features, How it works, Pricing, About Us (before Contact Us), Contact Us, Log in and Get Started. Before first view per browser visit, the simple orange-garland entrance briefly covers the homepage.
2. Full-width video hero, headline “When one thing slips, know what else breaks.”, highlighted gold phrase, description and CTAs. Plain “For Indian multi-event weddings” text; no cream badge, no Bandhan logo or “Your AI Wedding Orchestrator” tagline over video. Content sits lower, not a frosted centered panel. Dark scrim and bottom fade into cream.
3. “Bandhan AI in action” sparkle heading + sample-scenario sentence. Sentence spans the available width on desktop and may wrap naturally on smaller screens.
4. Asymmetric sample: photo left, wider readable impact card right (~1:2 columns on large screens). No equal 50/50 split or artificial vertical white space; photo follows active card height.
5. “What families told us” yellow/orange full-width interview-summary carousel.
6. “Not another wedding checklist” feature rows (dependency-aware planning; reason behind impact; user control), followed by the Sikh couple multicultural preview labelled Coming soon.
7. Warm six-event showcase: Haldi, Mehendi, Sangeet, Cocktail night, Wedding, Reception. **Cocktail is a homepage illustration; it is not a sixth seeded editable event.**
8. Audience comparison, example-question marquees and feature carousel (see `HomeShowcase.tsx`). These are showcases, not proof of complete backend capabilities.
9. Four How-it-works cards that lift on interaction; planning CTA.
10. Indian wedding stats with citation.
11. Wedd.ai-inspired footer layout: logo/tagline, coming-soon block, Site/Legal/Contacts columns and social icons.

### Homepage impact flip—preserve exactly

Front: printing +7 days and downstream timeline, reasons and short/spare buffers. Button “See Bandhan AI’s suggestions”. Back: three recovery suggestions, recommendation/cost/trade-offs, “You decide. Nothing changes without your approval.” and “Back to impact”. It is a sample and must not mutate a real user's wedding or send messages.

`HomeImpactCard` owns its flip and calls `onFlip`; the parent changes the left image. Front uses `hero-couple.jpg`; suggestions uses `indian-wedding-toast.jpg`: exactly two Indian people in Indian wedding attire raising glasses, not a ceremony photo. Going back restores the original. Active face controls height; no unnecessary space above the bottom button. Preserve inert/aria-hidden inactive face and keyboard focus restoration.

### Homepage videos—latest approved order

1. `indian_couple_celebration.mp4`: Indian couple celebrating with cake/toast and wider destination view.
2. `indian_western_wedding.mp4`: Indian couple in western bridal gown/suit; not a foreign couple.
3. `haldi_celebration.mp4`: Haldi celebration.

Muted, inline, sequential autoplay via `onEnded`, cross-fade, dots and pause/play; respect reduced motion. The Haldi poster belongs to the Haldi clip (not merely carousel position 1). A legacy `church_wedding_couple.mp4.asset.json` exists in source but is unused and must not replace the approved second clip. The portable media folder includes the three active homepage clips plus the shared sign-in/sign-up dance clip; the legacy clip remains excluded.

### Sign-in/sign-up media

`media/videos/indian_wedding_dance.mp4` is the fourth portable clip, used only by `WeddingAuthVideo`. Preserve the shared centred crop and do not place it into the homepage carousel. Remap its pointer separately when moving hosting.

### Feedback and statistics

`src/data/feedback.ts` contains ten anonymised **interview summaries, not verbatim reviews**, with no respondent names. Names were removed on 7 November 2026 at Siddhant's request; do not reintroduce them. Keep the concise pain-point summaries; no invented testimonials/star ratings or claims these people used the live product. The original research sheet is private and is not linked here.

Stats use https://www.biodataplus.in/blog/marriage-statistics-india: 1 crore weddings/year, 30,000/day, 48 lakh in 2024 peak season, $130B industry, 85% family involvement, 96–98% marrying. These are displayed source claims, not independently verified current statistics. Preserve attribution and recheck before commercial launch; don't silently label them 2026 facts.

## 5. Screen-by-screen behaviour / route contract

TanStack file routing: signed-in demo screens are `_app.*`, sharing `_app.tsx`; the underscore layout is pathless. Preserve public URL paths, browser history, hard-refresh and direct-link behaviour.

| URL | Current function | Production stitching required |
|---|---|---|
| `/` | Homepage/video/feedback/sample flip/showcases | Keep static/demo previews separate from private wedding state |
| `/login?mode=signup` / `/login` | Sign-in/signup tabs, roles, Google button, 6-digit confirmation, Priya/Meera shortcuts | Real identity verification/session/recovery and gated routing; shortcuts only in isolated demo mode |
| `/onboarding` | Six steps: Couple; Date & city; Guests & budget; Events; Planning mode; Stakeholders | Validate and save actual entered values; resume drafts; create wedding/memberships; real generation job |
| `/plan/review` | Proposed milestones/tasks/dependencies; accept/reject/edit UI; activate | Persist reviewed content and edge decisions, not just flags; atomic activation of accepted plan |
| `/dashboard` | Counts/readiness/countdown, briefing, risk/actions, summaries | Wedding-scoped reads; real server-derived summaries and clock; no fixed-date briefing as live AI |
| `/events` | Fixed five cards, detail/edit dialog, linked vendors/tasks | Persist existing event metadata; validate date/time/area/guest/notes; refresh all readers |
| `/timeline` | Event and task schedule; impact simulation/review links | Shared persisted dates and calculated schedule; respect role permissions |
| `/tasks?event=wedding` | Event/status filters, task detail links | Server-scoped tasks; preserve search filters/empty state |
| `/tasks/:id` | Owner/dependencies; completion; date-change preview | Store true dates/status; compute arbitrary valid change, not only printing fixture |
| `/graph` | SVG dependencies, task links, simulation; planner read-only | Confirmed graph from server; validate edges/cycles and role checks |
| `/replan/printing-delay` | One scenario, before/after slack, recovery selection, modify/dismiss/approve | General changes/recovery records, typed modifications and transactional approvals |
| `/message/printer-followup` | One editable sample vendor draft, approve/send UI | Approval-gated message record and explicit supported delivery; no false “sent” claims |
| `/team` | Seeded people/roles/ownership roster | Wedding member reads; invitations only when intentionally implemented |
| `/my-tasks` | Person-selector demo assignment view | Scope to current authenticated member or authorised delegate; selector is not impersonation permission |
| `/planner` | Meera task completion, requests/history, graph/vendors | Real planner membership and task ownership; durable proposal submission/readback |
| `/approvals` | Seeded + submitted requests; decisions/undo for Couple | Server-enforced couple authority; history, concurrent decisions, valid transitions |
| `/vendors` | Vendor directory, deliverables/payments/notes, deep links | Persist records, not a vendor login/booking service |
| `/guests` | Ten sample records and aggregate RSVP summary | Do not pretend sample list represents a real 300-person RSVP dataset |
| `/budget` | Read-only category table and totals; planner read-only | Server-sourced budget values; do not invent editing permissions |
| `/pricing` | Subdued wedding-budget photo banner with blurred bottom fade; Basic/Pro/Big plans, shared prices, audience cards, compare table, closing CTA and shared footer | Preserve approved prices; do not imply coming-soon tools or test checkout are production capabilities |
| `/about` | Supplied founder/company story, wedding photo, shared footer | Preserve copy; planned future commercial pricing is distinct from current prototype offers |
| `/terms` | Terms of Use via shared PolicyPage/footer | Draft prototype terms; obtain commercial/legal review before live services |
| `/refund-policy` | Refund Policy via shared PolicyPage/footer | No real charges now; no unsupported refund promise |
| `/privacy-policy` | Privacy Policy via shared PolicyPage/footer | Distinguish browser demo state and actual contact storage; review retention/providers |
| `/contact` | Public validated form, actual private Cloud insert, success/error states | Preserve insert-only server boundary; add abuse controls, retention and authorised review/notifications before commercial use |
| `/checkout/pro` | Test billing, payment-method accordion, mock receipt | Durable test records or explicitly approved hosted payment provider, never client-paid trust |

All content routes have app-specific `head()` metadata, directly or through `appHead`; preserve title/description/OG/Twitter conventions. Do not put relative imported images into OG-image tags. Authentication gates protect UX; every private endpoint independently authenticates and authorises.

### Onboarding detail

Couple names/city and several controls use defaults/uncontrolled fields. Date, guest count, budget, event selection, planning mode and stakeholder edits are local component state. “Generate” is a timed navigation to static plan items. These inputs do **not** currently create a real wedding or reliably flow into later seed-driven screens.

NumberSlider synchronises text/range, Indian number grouping, lakh at ₹1,00,000 and crore at ₹1,00,00,000. Current guests slider 10–1500, step 10; budget ₹1,00,000–₹5,00,00,000, step ₹1,00,000. Typed values can exceed slider bounds; agree validation policy instead of treating UI slider as server constraint. Styled DatePicker, relation chips and labelled stakeholder cards are deliberate approved UX.

### Events detail

Exactly five seeded events. Editable `date`, `timeOfDay` (Morning/Afternoon/Evening), `venueArea` (Lawns/Ballroom/Courtyard), nonnegative integer `guestCount`, `notes`; venue/name/id are not editable. Existing UI is update/read, **not** event add/delete despite “CRUD” prompt terminology. `useEvents()` merges persisted edits, and Dashboard/Timeline share them. Tasks/vendors selectors live in `src/data/events.ts`; all links must use the same IDs. Do not silently recalculate deterministic task fixtures when event metadata changes; define/test any future event-to-task rescheduling separately.

Symbols: Haldi flower/turmeric, Mehendi leaf/green, Sangeet music, Wedding heart/handshake, Reception wine. Reception presently has no event-specific tasks; that is a valid empty state, not a missing route.

### Planner detail and role matrix

Demo accounts: Priya (Couple) and Meera (Planner), same `priya-rahul` wedding. Planner login/signup routes to `/planner`; Couple/Family to `/dashboard` (new nonplanner signup flows through onboarding). Couple/Family do not get a Planner sidebar item. Family hides Budget/Vendors in the demo; hiding navigation is not endpoint security.

| Action | Couple | Planner | Family |
|---|---|---|---|
| Approve/reject/request changes on proposal | Yes | No | No |
| Apply/dismiss recovery | Yes | No | No |
| Mark task done/reopen | Any task by demo rule | Own task only | Own task only |
| Propose change | Current planner request workflow | Yes | Do not infer new permissions |
| Change task dates | Current Couple UI | Must request approval | Must not bypass owner/approval rules |
| Budget | Read-only current screen | Read-only current screen | Hidden in nav; backend access requires explicit policy |
| Graph | View/task links/simulation for demo | View-only, no planner mutations | Define permitted read scope |

Meera's outstanding seeded task is `catering-count`. Request fields: one-line title, rationale, affected-task checkboxes; title/rationale have UI max lengths (160/1500). Submitted requests are shown with seed history and statuses. Couple decides; planner sees result. Approval currently records a decision **without an executable task-change payload**; it does not magically apply the described requested change. Production proposals require validated structured changes, schedule version and explicit application semantics.

`Role` types also include Partner/Vendor, while the demo account role union includes only Couple/Family/Planner. Don't grant vendor accounts or map Partner blindly; define a member permission mapping, including Rahul's legitimate couple-level rights.

### Checkout detail

Billing: full name, email, phone, address, city, state, PIN. Razorpay-style visual accordion: UPI, Cards, Netbanking, Wallet; small brand-coloured letter badges are **not official provider logos**. UPI “verify” is local state. Card fields remain disabled; no card data is collected. Netbanking/wallet selection is simulated. No EMI/Pay Later was added.

Only `pro` is a valid paid plan ID; unknown plans must remain safe/not-found. Test receipt status is `test_paid`, never a real settled payment. WhatsApp receipt/share links, where present, are external user-controlled compose/share actions, not a WhatsApp Business integration.

## 6. Domain and deterministic engine

`src/data/types.ts` is the DTO starting point, not an already-normalised production database schema. Preserve identifiers/meaning while introducing scoped UUID-backed records and migrations.

Current fixtures: `wedding.ts` contains 17 tasks, 10 dependencies, 5 people, 6 vendors, 10 sample guests, 8 budget lines, 3 seeded planner proposals, 12 plan review items. Wedding: Priya & Rahul, Jaipur, 14 Feb 2027, 300 guests, ₹32,00,000. `DEMO_TODAY = 2026-11-06` intentionally freezes countdowns. Use an injectable actual clock/timezone (Asia/Kolkata for fixture) in production, while fixtures keep the fixed date.

Five event fixture rows (all venue Sheesh Bagh):

| ID | Date | Time | Area | Guests |
|---|---|---|---|---:|
| haldi | 2027-02-11 | Morning | Lawns | 80 |
| mehendi | 2027-02-12 | Morning | Courtyard | 150 |
| sangeet | 2027-02-12 | Evening | Ballroom | 220 |
| wedding | 2027-02-14 | Evening | Lawns | 300 |
| reception | 2027-02-15 | Evening | Ballroom | 280 |

### Exact engine behaviour

`computeSchedule(tasks, deps, change?, adjustments?)` returns task + shiftDays/newDue/newDeadline/slackDays/status/affected.

For an edge parent → child:

```text
gap = max(0, calendarDays(parent.originalDue, child.originalStart))
childShift = max(existingChildShift, 0, parentShift - gap)
newDue = originalDue + shift
newDeadline = originalDeadline + optionalDeadlineShift
slackDays = calendarDays(newDue, newDeadline)
```

Propagation follows dependencies and keeps max incoming shift; output currently shifts due dates, not task start fields. Assumes valid DAG. Status precedence: base done → Done; changed task with positive shift → Delayed; base blocked → Blocked; affected tasks use slack severity; otherwise negative slack → Conflict, else On Track. For affected tasks, slack <0 is Conflict, 0..2 is At Risk, >2 is On Track. Baseline positive low slack isn't automatically labelled At Risk by this implementation. Preserve fixture semantics, and document/test any broader rule before changing it.

**Slack is this module's deadline-minus-due buffer—not a claim of a full critical-path optimisation solver.** AI must not calculate authoritative slack or statuses.

### Golden fixture (must pass)

Change `printing` +7 days: Dec 10 → Dec 17.

| Task | Due after change | Deadline | Slack | Status |
|---|---|---|---:|---|
| dispatch | 2026-12-22 | 2026-12-17 | −5 | Conflict |
| rsvp | 2027-01-17 | 2027-01-13 | −4 | Conflict |
| catering-count | 2027-01-27 | 2027-01-25 | −2 | Conflict |
| caterer-payment | 2027-02-07 | 2027-02-08 | +1 | At Risk |

Recovery contracts from `printingDelay.options`:

- `expedite`: reduce delay to 2 days; approximately ₹18,000 rush fee; changed paper texture. Adjustments `{ delayDays: 2 }`.
- `digital-priority` (recommended): digital invitations now, prints later; no extra cost, elders may prefer printed first. Adjustments `{ removedEdges: ['d5'], deadlineShifts: { dispatch: 7 } }`. `d5` is printing → dispatch; removal decouples downstream chain. Fixture test requires zero conflicts after this choice.
- `move-rsvp`: extend dispatch/RSVP/catering deadlines by 5/4/2 days; no extra cost; zero buffer on three tasks. Adjustments `{ deadlineShifts: { dispatch: 5, rsvp: 4, 'catering-count': 2 } }`.

Costs are seeded estimates, not live quotes. Extensions and edge removal are approval-dependent agreements, not guaranteed vendor capacity.

### Harden the engine before dynamic data

Validate known task IDs, all edge endpoints, no self-edge/duplicate edges, DAG acyclicity, date validity/ranges, finite integral delay inputs and same-wedding membership. Current `queue.shift()!`/map assertions can crash with invalid IDs; cycles can yield unsafe behaviour. Add concrete cycle/missing-node/branch/join/gap/negative-delay/completed-task/timezone tests. Define duration/start shift and early-date semantics with the user; don't alter fixed fixture outputs accidentally.

## 7. Replace demo persistence safely

`src/data/store.ts` is a React `useSyncExternalStore` browser store. Reads shallow-merge JSON over defaults; errors are ignored; session identity defaults to Priya. Key `wedflow-demo-v1` stores role/person/email/accounts/proposals/decisions/completions/event edits/scenario/message flags. It is one browser's shared fixture, not a multi-user wedding or authenticated session. `resetDemo()` resets that state only.

Checkout independently stores full billing/test subscription at `wedflow.subscription`; resetDemo does not clear it. Do not migrate arbitrary localStorage roles or “paid” records as trusted production facts. Do not retain unnecessary billing PII in localStorage.

Current facade methods to replace gradually: `getDemo`, `setDemo`, `resetDemo`, `loginDemo`, `registerDemo`, `sendPlannerProposal`, `decideProposal`, `toggleTaskDone`, `useDemo`, `useEvents`, `saveEventDetails`, `useSchedule`, `useImpactPreview`; checkout `saveSubscription`. Keep a separate fixture adapter for demo mode and a server-backed adapter for authenticated users; keep UI readers converged on one data source. Avoid double writes/server-vs-local truth.

### Proposed production schema (design recommendation, not present yet)

- `profiles`: identity/display preferences only; never authoritative roles here.
- `weddings`: couple names/date/city/guest/budget/planning settings/timezone/version.
- `wedding_memberships`: user + wedding + role/permissions/invitation state; role assignments protected from self-escalation. Roles belong in a dedicated membership/role table.
- `events`: wedding FK, fixed/demo key, name/date/time/venue/area/guest count/notes/version.
- `vendors`, `vendor_events`: scoped vendor/contact/deliverable/payment notes.
- `tasks`: wedding/event/owner/vendor FKs, start/due/deadline/base status/priority/category/milestone/version.
- `dependencies`: wedding/from/to/reason, proposed vs confirmed, confirmer/time; constraints + cycle checks.
- `plan_generations`, `plan_items`, `plan_reviews`: draft output, validation, per-item/edge decisions, activated version.
- `change_requests`, `schedule_versions`, `recovery_options`: actual trigger, validated proposed patch, computed before/after impact and approval.
- `planner_proposals`, `proposal_decisions`: requester, title/rationale/task links/structured patch/version/history/status.
- `message_drafts`, `message_approvals`, `delivery_attempts`: recipient/channel/content/version/approver/provider status/idempotency.
- `guests`, `guest_event_rsvps` and `budget_lines`: only for agreed persistence of current surfaces; no full guest portal implied.
- `test_checkouts` / `billing_records`: scoped durable test receipts, minimal PII; separate from real entitlements.
- `audit_events`: append-only actor/action/wedding/record/before-after/version/decision timestamps.

Use FKs, same-wedding checks, uniqueness, range/date constraints, decimal/minor-unit money (prefer integer paise for payment amounts), server timestamps and migrations. Seed exact demo rows in a reproducible fixture migration/dev seed, never on ordinary page load; do not expose private real rows as public demo data.

### Server operation contracts

Return serialisable DTOs with explicit error codes; validate input server-side; derive actor from the session, not `personId`/role supplied by client.

| Operation | Required behaviour |
|---|---|
| getWedding/getEvents/getTasks/getGraph/getSummary | Authorised membership; wedding-scoped reads; honest empty/not-found states |
| saveOnboarding/generatePlan/reviewPlan/activatePlan | Persist actual input, validate model output, activate accepted records atomically |
| updateEvent | Role/scope check, allowed fields only, optimistic version, invalidate shared queries |
| completeTask/reopenTask | Couple or owner rule, valid task state, audit, return rereadable task |
| previewTaskChange | Read authorised graph, validate change, compute impact without mutation |
| proposeRecovery | AI constrained by deterministic snapshot; store drafts only |
| approveRecovery | Couple authorisation, stale-version check, transaction, audit, no implicit message send |
| submitPlannerProposal | Planner membership, valid same-wedding tasks, durable request |
| decidePlannerProposal | Couple authority, cannot self-approve, valid state/version, atomic history/application if agreed |
| saveDraft/approveMessage/sendApprovedMessage | Permissions, approved exact draft version, supported delivery, idempotency |
| saveTestCheckout | Fixed server plan amount/status=test, validated minimal billing, no real entitlement |

Query keys must include user/wedding and relevant version/filter; clear private caches on logout. Invalidate/refetch events/tasks/timeline/graph/dashboard after shared changes. Do not send public cache headers for personalised data.

### Current public contact integration — preserve, then harden

`/contact` submits name, email, optional phone, enquiry type (Big wedding / Couple or family / Planner / Other), message and empty `website` honeypot. `contactSchema` validates trimmed name 2–100 characters, email format/max 254, phone max 25 plus optional phone regex, message 10–2000 and rejects nonempty honeypot. The public POST `submitContact` validates again and dynamically imports the privileged server client inside the handler; only then inserts the safe enquiry fields. It returns a generic success/error DTO, never rows, credentials or submission IDs.

Actual table: `contact_submissions` with generated UUID, server `created_at`, name/email/phone/enquiry_type/message and SQL length/enum constraints. RLS is enabled; there are no browser read/update/delete policies. Migration grants service-role access; on independent deployment explicitly verify/restrict anon/authenticated grants as well as policies. Never make submissions readable to a localStorage “Couple” or “Planner”. This public endpoint deliberately accepts unauthenticated enquiries; a browser login is not required. Preserve Start CSRF middleware. Honeypot and form busy state are not robust server rate limiting: add suitable rate limits, bot mitigation, retention, size limits and private operational review before launch.

There is **no email notification, verified sender domain, submission-management UI or production account-role review flow**. A saved enquiry is not an email sent. Configure any notifications only with approved domain/provider and private server permissions. Do not send test mail to real contacts. The ZIP includes schema/migration, not live table contents or Cloud credentials. If staying on Lovable, managed private credentials are not exportable; do not ask the user to retrieve a service-role key from its dashboard. Independent hosting needs the receiving developer's own backend configuration, or an explicitly supported connection to the existing managed service.

## 8. Authentication, OTP and permissions

Current login uses demo OTP `123456`; Google button does not contact Google; demo account shortcuts bypass OTP for testing. Password fields are not a secure authentication implementation. Initial role is not a trustworthy session.

Production: use a supported auth provider and properly configured Google OAuth callback/redirect allowlist. Preserve the UI but never hardcode Google identity or demo OTP as production access. User requested confirmation after sign-in/signup, including Google. Decide provider-supported email verification/OTP vs genuine second factor and ensure the final authenticated workspace isn't accessible before required verification. Google already verifies Google identity; app-specific additional verification still must be enforced server-side if required.

Use expiry, single-use challenges, hashed codes where owned by the app, attempt/resend rate limits, generic anti-enumeration errors, secure sessions and a real delivery provider. Provide recovery/logout and safe public callback handling; do not ask users to share passwords in chats. Store secrets in deployment secret management, never browser bundles or `VITE_*` secret keys.

Client guards/sidebar hiding are UX only. Test forged role/body/task IDs, another wedding, non-owner completion, planner approval, unapproved messaging and concurrent decisions via endpoints—not merely disabled buttons.

## 9. Backend/runtime integration guidance

Default recommendation: extend TanStack Start rather than rewrite frontend into another framework. Choose compatible persistent DB/auth/storage; confirm actual hosting constraints. Lovable Cloud is already enabled; generated integration files are present under `src/integrations/supabase/`. Only contact submissions use real storage so far; do not infer that wedding records or demo identity are secured. Preserve `src/start.ts` bearer-attacher and CSRF middleware. Outside Lovable, configure your own compatible backend and secret manager; exported source does not transfer the managed backend or its credentials.

- Internal app operations: `createServerFn` from `@tanstack/react-start`, input validation followed by `.handler`; components use `useServerFn`, passing `{ data }`.
- Raw HTTP/webhooks/external callbacks: server routes, not server-function internal URLs. A `/api/public/*` endpoint is public; verify caller/provider signature before writes.
- Route loaders are isomorphic. Server secrets/DB/admin operations belong inside server functions/server-only helpers, not plain client-reachable loaders.
- Shared query pattern: loader `ensureQueryData(queryOptions)`, UI `useSuspenseQuery`, mutations invalidate relevant keys.
- Keep `.functions.ts` RPC wrappers client-safe; `.server.ts` helpers/server SDKs must not enter browser imports. Return plain DTOs, not Response/Request/clients/classes over RPC.
- Current build targets a Cloudflare-style Worker, not arbitrary Node. Fully bundle packages, avoid filesystem/runtime module loading and unsupported native/server dependencies; don't add `ssr.external`/`resolve.external` for the Worker. Validate in target runtime, not only Node dev.
- Preserve `_app` signed-in URL/layout contract. If Lovable-managed auth introduces an `_authenticated` boundary, migrate/wrap file routes carefully without duplicate `/` claims or losing `_app` sidebar; no auth check in public SSR loaders. Every private function needs independent session + authorisation checks.
- For a generated Cloud client, bearer middleware in `src/start.ts` must be preserved/attached as required; don't overwrite existing functionMiddleware.
- With PostgreSQL/Supabase-style Data API, every new public-schema table needs explicit GRANTs, RLS and policies in the same migration. Auth alone does not provide row isolation. Avoid recursive membership policies; tightly scope any security-definer helper and its grants/search_path.
- Admin/service credentials are server-only and privileged clients must not implement ordinary user reads or bypass role checks. Opaque publishable keys are not JWT user sessions.
- Outside Lovable, use the chosen provider's normal OAuth/integration flow; don't copy Lovable broker-specific helpers without that environment.

## 10. AI integration contract

Currently AI wording/plans/reasons/options/messages are hardcoded. Identify these insertion points: `planItems`, `dependencies[].reason`, dashboard `briefing`, `printingDelay.aiExplanation`, `affectedReasons`, `printingDelay.options`, `messages`.

Implement server-side model calls with structured schemas and validation. Provider choice is a deployment decision, not a reason to redesign the app; no model key in client. If on Lovable, use the supported gateway SDK/configuration. Model outputs must reference only known wedding/task/vendor IDs, explain supplied calculated values, and remain drafts. Prompt-injection protection: treat user/vendor notes as data; no authority to send, pay or reschedule from text.

- Plan generation: consume actual onboarding values and template constraints; propose milestones/tasks/owners/edges and reasons. Validate DAG/date/scope before review.
- Briefing: select genuinely relevant calculated risks/owned actions; keep concise, not a chat transcript.
- Recovery: produce 2–3 feasible structured patches with assumptions/cost/tradeoff. Run every option through engine before showing consequences; estimates labelled estimates.
- Approval: validate authorised actor and latest version, then apply chosen structured patch transactionally. AI output never calls approve/send automatically.
- Modification: current textareas merely show notes and do not persist/recompute custom changes. Production must store/revalidate modified proposal, regenerate preview and require another explicit approval.
- Model timeout/failure: keep deterministic impact visible; show honest retry/fallback; never invent a successful generation. Track generation version/cost/error privately; avoid leaking prompts containing PII in public logs.

## 11. Known gaps and decisions before launch

1. **Pricing is resolved by the later user decision:** Basic Free / Pro ₹4,999 per wedding, one-time, with ₹10,999 struck through / Big “Talk to us”. These supersede older PRD prices. Pricing, comparison, closing CTA and checkout derive from shared amounts. The retained “first 200 weddings” copy is not backed by an offer quota counter. Keep payments test-only.
2. Checkout stays test by original scope; real billing/payment/refund/tax details require approval, provider and policies. Never trust client receipt/localStorage as paid.
3. Footer email `hello@bandhan.ai`, city list, tagline/coming-soon copy were placeholders. Terms, Refund and Privacy now have draft routes; Data Deletion is still nonlinked text and social icons have no destinations. Ask for actual contacts/socials and commercial legal review before launching claims; do not generate fictitious legal compliance.
4. Many app views read fixed fixtures even after onboarding. Inputs/plan edit notes need durable wiring; broad task/event/vendor/guest create/delete is not present.
5. Only printing-delay replan and printer-followup message IDs exist. Other task date changes may toast without changing data; generalise real change logic carefully.
6. Proposal decisions don't contain executable change details; requesting “changes” or undo isn't yet a complete revision workflow. Add explicit domain transitions with user-approved semantics.
7. Prototype read access isn't production auth. Default Priya and mutable localStorage permit impersonation; demo must be isolated and labelled.
8. Planner rules are incomplete security boundaries across all routes (e.g. timeline simulation/event edits/message action callsites use demo store). Audit all mutations centrally; do not rely on graph-specific restrictions.
9. Guest totals (300/142/131/27) are static summary, not derived from the ten rows; budget vendor amounts are demo numbers. Never send to seeded contact phone numbers or assume names are real customers/vendors.
10. Fixed DEMO_TODAY must remain a fixture clock, not production “today”. Preserve date-only calendar semantics across timezones.
11. Original imported `public/site-assets` and unused video pointer are historical/reference baggage, not an instruction to use third-party brands/media. Preserve active Bandhan assets; inspect rights before reusing unused material.
12. No realtime backend exists. Fetch/invalidation/polling sufficient for agreed P0; do not add realtime infrastructure by default.

## 12. Media portability and deployment

Active JPG/PNG files are included under `source/src/assets`; favicon under `source/public`. Use those exact images—do not regenerate approved artwork/photos. See inventory for paths/dimensions/SHA256.

Videos currently import JSON pointers and use `.url`, pointing to Lovable's host-relative `/__l5e/assets-v1/...` infrastructure. **Those routes will not automatically exist on independent hosting.** JSON import itself resolves to an object, not a string. The package includes real MP4s in `media/videos` so the next developer does not need Lovable credentials or a fragile hotlink.

Outside Lovable: upload all four MP4s to chosen public media storage/CDN, or copy to suitable project/public paths. Replace HomeVideo and WeddingAuthVideo source resolution with actual deployment URLs/imports. Preserve carousel order/captions/poster and do not handcraft new Lovable IDs. Validate HTTPS, `video/mp4`, range requests, caching, CORS if needed, autoplay policies and mobile loading. Do not assume media still plays just because the website HTML loaded. If continuing on Lovable, existing pointers can remain and no reupload is necessary.

Portable originals are intentionally separate from repository dependencies/build output. The unused legacy foreign-couple clip is not included as a portable video.

## 13. Phased study/build approach

**Phase A — study and baseline:** Read docs/PRD/prompts/source/tests, run the prototype, check screenshots/interactions at desktop/tablet/mobile, document no-op fields and unresolved business decisions. Return a compact implementation plan and schema/auth/provider choices; do not redesign or begin live payments.

**Phase B — persistence and identity:** Add migrations/fixture seed, auth/Google/verification, memberships/roles, scoped read APIs, data adapter/query wiring. Verify new user onboarding input reads back and separate sessions see the same authorised wedding.

**Phase C — core plan and schedule:** Wire plan drafts/review/activation, actual task date changes, graph validation/deterministic engine, persisted versions. Keep all golden fixture tests passing. Add transaction/concurrency tests.

**Phase D — impact/recovery/AI:** Add structured generation/briefing/recovery, preview validation, approve/modify/dismiss. No mutation before authorised approval. Maintain fixture sample on homepage independently.

**Phase E — collaboration and message:** Wire task ownership, planner request/decision/readback, event edits everywhere and approval-gated draft/delivery. If provider unavailable, show explicit draft/not-sent state, not a fake successful delivery.

**Phase F — supporting screens/test checkout:** Persist agreed vendor/guest/budget reads and test receipt; resolve commercial/footer/legal questions. P1 functionality only by separate scope approval.

**Phase G — QA/deployment:** Unit/integration/e2e security/concurrency/accessibility tests, exact media checks, target-runtime build/deploy smoke tests, secrets/docs/backups/monitoring. Report blockers honestly and demo the fully stitched core flow.

## 14. Definition of done and tests

Version 3 final-export verification on 7 Nov 2026: **8 test files, 44 tests passed** using `bun run test` (engine 7, events 17, planner 8, feedback 1, format 3, routing 1, pricing 3, contact validation 4). Fresh desktop browser requests to `/`, `/pricing`, `/about`, `/terms`, `/refund-policy`, `/privacy-policy`, `/contact` and `/login` returned HTTP 200, correct app-specific titles, and no captured page errors. The earlier v2 SiteFooter SSR warning did not recur in this fresh local check; verify independently on the receiving deployment. The half-speed orange entrance was checked at 1280×1800 and 698×676: real asset loaded, computed strand animation 3.2s, reveal animation 4.8s, side entrance and joined screenshots inspected, homepage revealed without page errors. Earlier entrance checks covered Skip, repeat-visit suppression and reduced-motion bypass. Earlier auth checks confirmed identical viewport-height cropping on both modes and hidden video under 1024px. These are prototype checks, not production certification. No new live-auth, payment, AI or notification integration was performed. No contact submission was created during this export. A manual production build/lint/typecheck was not run in this export; receiving developer must run them in the target environment.

Keep existing tests; add concrete tests for every new rule. Current missing automated coverage includes real auth/OTP/OAuth, end-to-end contact persistence/abuse boundaries, state/API persistence, checkout flow, delivery, malformed graphs, permissions via endpoints and concurrency. Do not test merely copy/styles/snapshots as business-rule proof.

### Required stitched acceptance flows

- New verified user → actual wedding input → generated plan → accepted/rejected items/edges → activate → Dashboard shows entered data → reload and new session reads it back.
- Golden Priya/Rahul fixture → +7 printing preview → four exact slack/status results/reasons → 2–3 validated choices → preview only changes nothing → approve as Couple → task/graph/timeline/dashboard agree → draft opens → edit/reapprove supported message version → actual delivery state reads back (or honestly remains draft when no provider).
- Meera authenticates → assigned task only completion → persists → sends proposal → Couple in a separate session reads/decides → Meera reads status. Planner cannot self-approve, mutate unowned tasks, apply recovery or update budget by direct requests.
- Event metadata edit → save → reload → Dashboard/Timeline/Events agree; tasks/vendor links work; fixed five-event contract remains.
- Homepage half-speed orange-garland entrance comes from the far sides, meets and reveals; repeat visit, Skip, missing asset and reduced motion remain safe. Homepage sample flips both ways, restores original image, does not mutate private data; correct three-video order/autoplay/manual navigation/pause/reduced motion on desktop/mobile. About and all three policy routes load directly and from links with the shared footer.
- Google callback and OTP expiry/resend/incorrect code/rate limits; no workspace access before required verification; logout clears private state; deep-link return paths stay same-origin.
- Test checkout validation → supported method → test receipt only; unknown plan safe; no card data collection/no live charge.
- Independent deployment serves every image/logo/video and fonts; no private data in OG/cache/public loaders; unknown IDs/failed AI/network requests show recoverable states.

### Release checklist

- No prototype account/OTP bypasses in production; fixtures isolated.
- Server-enforced permissions tested; no browser role trust/service secrets/PII logs.
- Transactional/optimistic-lock schedule approval and idempotent message/payment boundaries.
- No fake success toasts for failed provider operations.
- Every content route retains unique Bandhan head metadata and working navigation.
- Desktop 1280, user's ~1075-wide screen, tablet and 390/360 mobile checked for clipping/overflow/text/readability.
- Active media identical/order correct; current visual design preserved.
- Migrations/rollback/seed/setup/.env.example (names only) documented.
- Test/build/type/lint results and any unresolved questions reported, not assumed.

## 15. Product success measures (PRD, not yet instrumented)

North Star: Critical Milestone On-Time Completion Rate. Leading prototype metric: AI Action Resolution Rate (recommendation accepted or explicitly dismissed/decided). P0 experiment goals: ≥70% generated tasks retained after review; ≥80% dependency acceptance and <10% edges manually added afterward; ≥50% action resolution within 48 hours. Supporting metrics: activation, overdue critical tasks, completion, recommendation acceptance, risk-to-decision time and stakeholder updates. Later experiments mention recovery decision <2 minutes, <15% undecided at 72 hours and ≥60% drafts sent with ≤1 edit.

Instrument server-side events only when implementing; no fabricated metric values. Respect consent/data minimisation and avoid capturing raw guest/billing/message content in analytics.

## 16. Current backend configuration (added 7 November 2026)

This replaces Lovable Cloud for the build. Values marked secret live only in `source/.env.local` (ignored by git through `*.local`); never copy them into this document, chat, commits or browser code.

- Supabase project: `https://mjqznigdentxsxcyndly.supabase.co` (ref `mjqznigdentxsxcyndly`), region Mumbai `ap-south-1`, owned by Siddhant.
- Auth: Supabase email OTP only, 6-digit code via `{{ .Token }}` in the sign-in template, built-in email sender (no custom SMTP; testing with the owner's email only). No passwords, no Google sign-in for now. Site URL `http://localhost:8080`; local dev server runs on port 8080.
- Environment variables in `source/.env.local`:

| Name | Value type | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL` | Project URL | No |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` key | No |
| `SUPABASE_URL` | Same project URL | No |
| `SUPABASE_PUBLISHABLE_KEY` | Same publishable key (must match exactly) | No |
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_secret_…` key, server only | **Yes** |
| `SUPABASE_DB_URL` | Session pooler connection string, migrations only | **Yes** (contains the database password) |

- `LOVABLE_DB_MIGRATION_URL` is being renamed to `SUPABASE_DB_URL` in `drizzle.config.ts` and `.env.example` during Phase 1.

## 17. Final instruction to the receiving developer

Keep the approved frontend and media. Replace mock foundations with validated, authorised, durable operations in small testable increments. Treat unresolved business values as questions, not opportunities to invent. “Stitched” means actual user input, persisted state, deterministic impacts, approved actions and readback across real authorised sessions—not just clickable buttons or successful builds.
