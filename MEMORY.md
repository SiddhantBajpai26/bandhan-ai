# Memory — Bandhan AI

Paste or point to this at the start of every new chat. Update at the end of every phase. Newest first.

## Now
- **Current phase:** 4 — AI. Code done + tested; awaiting Siddhant's browser check. Phase 5 NOT started.
- **Migrate DB:** `cd source && npm run db:migrate`. **Seed (rebuilds the demo wedding):** `npm run seed:demo -- siddhant26bajpai@gmail.com siddhantbajpai2604@gmail.com` (runs with Bun). **Regenerate types** after migrations (Supabase connector `generate_typescript_types`, project `mjqznigdentxsxcyndly`).
- **Git:** repo at project root, branch `main`, pushed to private GitHub repo https://github.com/SiddhantBajpai26/bandhan-ai (tags `phase-2` = phases 0–2, `phase-3`). Claude commits; Siddhant runs `git push --follow-tags` from his VS Code terminal (Claude's shell has no GitHub login).
- **Run locally:** `cd source && npm run dev -- --port 8080` → http://localhost:8080
- **Tests:** 120/120 (+1 opt-in real-Gemini test: `RUN_AI_LIVE=1 npx vitest run src/lib/ai.integration.test.ts`)

## Built so far
- 2026-11-07 — **Phase 4 (AI):** Gemini via the **Interactions API** (`POST /v1beta/interactions`, `store:false`, JSON-Schema `response_format`), model **gemini-3.5-flash-lite** (gemini-2.5-* closed to new keys; gemini-3.8-flash hung >60s). `src/lib/ai.server.ts` (15s timeout, no retries, failures cached 2 min, Retry ≥15s), `src/data/ai-checks.ts` (schema + real IDs + every digit in prose must be an engine number; AI options run through the engine, engine picks "recommended"). Migration 0005 `ai_outputs` cache (RLS: not Family). Features: dashboard briefing, impact explanation + AI recovery options for non-printing tasks (cached → preview/approve read cache, never call the model), plan-review dependency reasons (never overwrite the couple's edits). Recommended actions now calculated (no AI). `AI_DISABLED=1` simulates an outage.
- 2026-11-07 — **Phase 3:** migration 0004 (`weddings.schedule_version`, `tasks.schedule_flag`, append-only `audit_events` with RLS hiding it from Family, RPC `apply_schedule_change` = couple check + row lock + version check + task updates + edge removals + version bump + audit, one transaction). `src/data/change.ts`: recovery options (the 3 printing contracts, only when their tasks/edges exist; other tasks → honest no-options fallback, approve as-is), Modify = validated edits to the option's own numbers, approval writes. `/replan/<taskKey>?date=` previews any task server-side (read-only); old `/replan/printing-delay` redirects. Demo-store delaySimulated/appliedOptionId/dismissed removed; dashboard/header/graph/timeline/task banner read real conflicts + lastChange.
- 2026-11-07 — **Phase 2:** migration 0003 (events, tasks, dependencies, plan_generations, plan_items; RLS: Family sees only tasks where owner_key = their person_key and no edges/plans; composite FKs keep edges in one wedding; RPCs `create_wedding_with_plan` + `activate_plan` for atomic writes, service_role only). Engine hardened (`validateGraph`, `GraphError`, no `!` crashes) and run on the server (`src/lib/plan.server.ts`); `src/data/plan-template.ts` shifts the 17-task/10-edge/3-milestone seed template + events to any wedding date. Onboarding saves a real wedding (server-validated), plan review persists accept/reject/edit, Activate creates tasks from accepted items only. `_app` gate loads the plan (RLS) in the same server call; couples with a draft go to /plan/review. Screens read `usePlan()` / server `useSchedule()`; vendors/guests/budget/approvals/replan still fixture. Seed now builds Priya & Rahul through the same template + activation path (17 tasks, 10 deps; Rahul/Sunita/Arjun listed without logins).
- 2026-11-07 — Fixed redirect loop: `_app.planner.tsx` had a demo-store role check that fought the server gate (Planner bounced /planner ↔ /dashboard and hammered Supabase into rate limits). Removed; Planner HTTP regression test added. Seeded Priya = siddhant26bajpai@gmail.com, Meera = siddhantbajpai2604@gmail.com; Google provider enabled and linked to both.
- 2026-11-07 — **Phase 1 code:** migrations 0001 (profiles, weddings, wedding_memberships + `wedding_role` enum, RLS, `is_wedding_member()`, sign-up trigger that creates the profile and claims email invites) and 0002 (revoke browser grants on contact_submissions), applied. Cookie sessions via `@supabase/ssr`; `_app` gated server-side in `beforeLoad` → `guardAppRoute` server fn; role table in `src/lib/access.ts`; `/welcome` no-wedding page. Real email OTP + Google OAuth code on `/login`; password, Forgot, demo OTP, demo shortcuts, Prototype/Reset box, My Tasks "Viewing as" removed. Real logout. Videos referenced directly at `/videos/*.mp4` (JSON pointers deleted). Seed script `scripts/seed-demo.ts`. Removed unused Lovable auth helpers.
- 2026-11-07 — Videos fixed for local hosting: four MP4s copied to `source/public/videos/`, the four active `src/assets/videos/*.asset.json` URLs remapped to `/videos/<name>.mp4`. Verified playing by Siddhant.
- 2026-11-07 — Supabase project created (Mumbai, ref `mjqznigdentxsxcyndly`); `source/.env.local` has all six vars; auth reachable (email OTP on, Google off); DB connects via Session pooler; public schema empty (no tables yet, contact migration not applied).
- 2026-11-07 — Survey respondent names removed from `feedback.ts`, `PainPoints.tsx`, `feedback.test.ts`, handoff copies. `.output/` deleted.
- 2026-11-07 — Planning docs created: PRD, ARCHITECTURE, RULES, PHASES, DESIGN, MEMORY, CLAUDE.md. Lovable block removed from `source/AGENTS.md` (project rules kept).

## Decisions made
- Phase 2 (confirmed by Siddhant 2026-11-07): new weddings get vendor-neutral template wording (seed keeps Priya & Rahul's exact text); new plans start not-started, no vendor links, proportional event guest counts, blank venue; Wedding event always included; signed-in creator = Partner 1 and unmatched template owners fall back to Partner 1; review label "Bandhan AI Suggested plan".
- Auth: Supabase email OTP (built-in sender) + Google OAuth (code wired; provider needs enabling by Siddhant). No passwords. Site URL http://localhost:8080. Session in cookies (`@supabase/ssr`) so the server can gate routes.
- Route access: Couple/Partner everything except /planner; Planner /planner /graph /vendors /approvals /tasks/:id; Family /my-tasks /tasks/:id. Homes: /dashboard, /planner, /my-tasks. No membership → /welcome. One wedding per user for now.
- Writes to weddings/memberships only via server (service role); browsers have SELECT only (+ own profile name).
- Keys: rotation declined — keep current secret key and DB password.
- Roles: onboarding stakeholder emails → invitations → membership on matching signup. Uninvited Planner/Family → honest "not invited yet". Family = assigned tasks only (route + server). Only Couple approves/sends.
- New wedding: 17-task seed template shifted to the wedding date; events relative to it.
- Approved fixes: guest summary from real rows; drop +18 readiness bonus; checkout "Go to my wedding" handles no-wedding case.
- No Lovable republish; Lovable site isn't going to production.
- Resend only later, for vendor messages.
- AI: Google Gemini, `GEMINI_API_KEY` in source/.env.local (server-only), free tier; model gemini-3.5-flash-lite via Interactions API. AI never calculates slack/status and never acts.

## Open / pending
- Still in the demo store: task completions, event edits, planner proposals/approval decisions, message sent state (Phase 5+).
- Live tests sign in many throwaway users; running all three live suites repeatedly within ~5 min hits Supabase's auth rate limit (tests then skip/fail with "rate limit reached"). Run once, wait if needed.
- Parked: real inbox test of the email 6-digit code (blocked by built-in sender rate limit ~2/hr). Code path covered by integration tests via admin-minted OTP.
- After sign-in, users go to their role home, not back to the deep link they asked for.
- Original handoff zips still contain survey names — awaiting decision.
- Old folder `Desktop/Capstone/Bandhan_AI` (only a `.keep`) can be deleted.
