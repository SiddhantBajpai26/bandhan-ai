# Architecture — Bandhan AI

Details: `CLAUDE_CODE_HANDOFF.md` §6 (engine), §7 (persistence, schema, server operations), §9 (runtime rules), §10 (AI).

## Stack
- **Frontend + server:** TanStack Start v1 (React 19, TanStack Router file routes, TanStack Query), TypeScript, Vite 8 via `@lovable.dev/vite-tanstack-config`.
- **UI:** Tailwind CSS v4, shadcn/Radix primitives in `src/components/ui`, Lucide icons, Sonner toasts, date-fns.
- **Backend:** Supabase (own project, Mumbai `ap-south-1`): Postgres + Auth (email OTP + Google). Session in cookies via `@supabase/ssr`, read on the server by `src/integrations/supabase/server.server.ts`. Migrations via Drizzle (`drizzle/`, `drizzle.config.ts`, uses `SUPABASE_DB_URL`).
- **AI:** Google Gemini (gemini-3.5-flash-lite, Interactions API), server-only in `src/lib/ai.server.ts`; output validated by `src/data/ai-checks.ts`; cached in `ai_outputs`. Explains/proposes only; engine owns all numbers.
- **Tests:** Vitest. **Build target:** Cloudflare-style Worker (not Node).
- **Tooling:** run from `source/`. Use `npm run dev -- --port 8080`; Bun via `npx --yes bun@latest` if needed.

## Folders (`source/`)
```text
src/routes/           File routes. Public: index, login, onboarding, plan.review, pricing, about, contact, checkout.$plan, policies.
                      Signed-in: _app.*.tsx sharing the _app.tsx sidebar layout (pathless).
src/components/ui/    Design-system primitives — reuse, don't add new ones.
src/components/wedflow/  App components (HomeVideo, WeddingAuthVideo, TaskRow, StatusBadge, ...).
src/data/             Domain: types.ts (DTOs), wedding.ts (seed fixture), engine.ts (deterministic schedule),
                      events.ts, planner.ts, pricing.ts, checkout.ts, store.ts (browser demo store, to be replaced).
src/lib/              Helpers, contact schema + server function (*.functions.ts), meta/head.
src/integrations/supabase/  client.ts (browser, cookie session), server.server.ts (per-request user client), client.server.ts (service role, server only), types.ts (generated).
src/lib/access.ts     Role → allowed screens + home; decideAccess(). Pure, shared by gate, sidebar, tests.
src/lib/auth.*.ts     auth.server.ts loadAuthContext(); auth.functions.ts getSessionContext / guardAppRoute server fns.
src/lib/plan.server.ts  loadPlan (RLS read + engine), previewSchedule, onboarding → wedding, review decide/edit, activate.
src/lib/plan.functions.ts  Server fns wrapping the above. src/data/plan-template.ts  seed template shifted to a wedding date.
src/lib/messages.server.ts  Follow-up drafts after an approved change (Gemini or standard template), edit/approve; src/data/messages.ts picks recipients + fallback text.
src/data/change.ts    Recovery options, Modify validation, approval writes (pure). Preview/approve server fns in plan.server.ts.
scripts/seed-demo.ts  Rebuilds the Priya & Rahul wedding (via template + activate_plan) + Priya/Meera accounts.
src/start.ts          CSRF + error middleware — preserve.
drizzle/              schema.ts + migrations/.
public/videos/        The four MP4s (remapped from Lovable pointers on 2026-11-07).
```

## How things connect
```text
Route component ──useSuspenseQuery──▶ queryOptions ──▶ createServerFn (*.functions.ts)
                                                          │ validates input, derives user from session
                                                          ▼
                                             Supabase (RLS + membership checks)
                                                          │
                              engine.ts computes impact/slack/status from DB rows
                              AI (server) only drafts text/options; never writes approvals
Mutations ──▶ server fn ──▶ transaction + audit ──▶ invalidate query keys (user + wedding scoped)
```
- Today screens read `src/data/store.ts` (localStorage demo). Phase 1 swaps this for a server-backed adapter behind the same reader functions, so screens change as little as possible.
- Actor and role always come from the session, never from a client-sent `personId`/role.
- Every public-schema table: GRANTs + RLS + policies in the same migration.

## Schema
**Built (migrations 0000–0007):** `profiles`, `weddings` (+ `schedule_version`), `wedding_memberships` (role, invite email, person key; also the people list), `events`, `tasks` (+ `schedule_flag`), `dependencies`, `plan_generations`, `plan_items`, `audit_events` (append-only), `ai_outputs` (AI cache), `ai_usage` (free-tier count), `message_drafts` (follow-ups), `planner_proposals` (requests + couple decisions), `contact_submissions`. Every table has RLS; writes go through role-checked server functions.
**Also built (Phase 6):** `vendors`, `guests`, `budget_lines`. **Still to come:** `test_checkouts`, delivery attempts (when a provider is connected). Full list: handoff §7.

## Env (`source/.env.local`, never committed)
`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `SUPABASE_DB_URL` (migrations only).
