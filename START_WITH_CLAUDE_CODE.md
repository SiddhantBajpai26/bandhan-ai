# Paste this into Claude Code — Version 3 FINAL

You are taking over **Bandhan AI**, Siddhant Bajpai's dependency-aware Indian wedding planning prototype. Work in the supplied `source/` folder. This is an approved frontend prototype with one real Cloud-backed Contact Us form, NOT a finished production app. Extend it rather than rebuilding the design.

First read `../CLAUDE_CODE_HANDOFF.md`, `../SOURCE_AND_ASSET_INDEX.md`, `AGENTS.md`, the PRD and later Events/Planner prompts in `../requirements/`, then the actual source/tests. Current published visual reference: https://wedflow-capstone.lovable.app. Historical WedFlow names are not the current brand. The detailed handoff supersedes the old project HANDOFF.md and older brand/font instructions.

## Your first response

1. Summarise the product, actual mock/no-op parts and missing production integrations.
2. Show a concise phased implementation plan, persistence/auth/runtime strategy and how existing screens will keep their design while using real shared data.
3. Identify unresolved decisions: extra verification after Google, real contacts/socials, commercial legal review, message provider and any hosting credentials needed. Do not ask for secrets in chat. Do not silently enable live payments or out-of-scope features.
4. Run the existing tests/start the prototype and establish a baseline before changing it. Inspect actual code; do not trust screenshots alone.

## Non-negotiables

- English Bandhan AI; exact supplied logo; current Inter UI and maroon/gold/cream tokens; preserve all approved photos/videos/copy/layout/controls. No redesign, Hindi wordmark, animated cursor, frosted hero panel, primary chatbot or Kanban.
- Carousel order: Indian celebration first, Indian couple in western attire second, Haldi third. MP4 copies live in `../media/videos`; Lovable host-relative asset pointers need remapping on independent hosting.
- Preserve pricing audience cards, Guests Coming soon, compare table, the Bandhan AI closing CTA and the shared homepage/pricing footer. Big Talk to us opens the public Contact Us form in a new tab; top navigation includes Contact Us.
- Sign-in/sign-up share the fourth portable clip `indian_wedding_dance.mp4` (5.034667 seconds): same viewport-height centred cover crop, muted loop and pause/reduced-motion behaviour. It is hidden under 1024px and on OTP. Do not swap it into the homepage carousel.
- Contact is already stored via validated public server function and private `contact_submissions`; preserve its migration, RLS and no browser reads. Add abuse controls/private operational review before launch. Wedding state/auth/payments are still demo. No notification email is connected; do not mistake form success for delivered email.
- Preserve `/about` and the supplied Siddhant Bajpai company story, About Us before Contact Us in public top navigation, wedding image and shared footer. Preserve `/terms`, `/refund-policy`, `/privacy-policy` via PolicyPage and footer links; these remain prototype draft policies. Never show “capstone” in UI or metadata.
- Preserve pricing’s subdued wedding-budget photo and blurred bottom fade. Preserve homepage Sikh-couple multicultural preview with highlighted Coming soon; do not treat it as implemented planning functionality.
- Preserve homepage-only realistic orange-marigold entrance: far left/right strands meet, then reveal the unchanged website; 3.2s movement / 4.8s reveal (half original speed), once per tab visit, Skip, reduced-motion bypass and load-failure safety. Artwork `orange-wedding-garland.png`; current session key `bandhan-garland-entrance-orange`. No added elaborate effects.
- Homepage impact sample flips and synchronises its photo; it does not update a real wedding. Suggestions photo is the supplied Indian toast image.
- Mock data remains isolated; production inputs really save and read back across authorised sessions. No trusting localStorage roles, demo OTP 123456 or test_paid as real payment.
- Preserve deterministic `src/data/engine.ts` fixture outputs: printing +7d → Dispatch −5 Conflict, RSVP −4 Conflict, Catering Count −2 Conflict, Caterer Payment +1 At Risk. AI explains/proposes only; engine computes authoritative impact. Validate graph IDs/DAG/dates before accepting dynamic data.
- Couple approves changes; planner updates own tasks and requests approval, never self-approves or edits budget. Enforce this at every server boundary, not only buttons.
- Real onboarding → plan generation/review/activation → schedule → recovery preview → explicit approval → message draft/delivery must share durable data. Modified plans/options require valid structured patches and fresh previews, not no-op textareas.
- Original scope keeps checkout test-only, without card collection or real money. Preserve it unless Siddhant explicitly approves a live provider later. Approved prices supersede the earlier PRD: Pro ₹4,999 with ₹10,999 struck through, Basic Free, Big custom. Use shared pricing data; do not reopen this resolved decision.
- Do not introduce a full guest site, vendor portal/marketplace, automated WhatsApp, real-time stack or unrelated P1 modules merely to complete P0.
- Protect credentials/PII, private caches, row isolation, webhook signatures, sessions and concurrency; transactional approvals and idempotent deliveries. Use compatible TanStack Start server boundaries/runtime; no framework rewrite without agreement.

Implement in small increments after the plan/necessary decisions. Keep all current tests passing, add server permission/validation/concurrency and real-session end-to-end tests. Check mobile/desktop and actual deployment media/runtime. At every milestone state what is truly connected and what remains mock/blocked. Completion requires persisted readback, not just a build or a success toast; never promise zero errors without evidence.

## Version 3 FINAL baseline and delivery

All 44 tests passed in 8 files. Fresh localhost browser checks returned HTTP 200 and no captured page errors on the homepage, pricing, About, three policy pages, contact and login. The old v2 SiteFooter SSR warning did not recur in this check; receiving deployment still needs its own runtime/build/media verification. Half-speed orange entrance verified on desktop/tablet dimensions with computed timing 3.2s/4.8s and inspected screenshots; previous Skip/repeat/reduced-motion checks passed. Real auth/OTP/AI/payment/delivery are not implemented; contact notifications are not configured. No manual production build/lint/typecheck or new contact persistence test was run for this export.

Source export omits `.env`, credentials, managed hosting settings/live records, dependencies and generated output; `.env.example` lists configuration names only. Four real MP4 copies are supplied for independent hosting. Preserve the exact photos/logo/orange-garland PNG rather than regenerating. New source and these v3 docs supersede prior handoffs. Open Claude Code in `source/`, paste this prompt, and make the sibling detailed handoff/index/requirements/media available. Start by studying and planning; then implement the agreed production foundations in small verified phases.
