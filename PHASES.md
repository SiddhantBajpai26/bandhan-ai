# Phases — Bandhan AI

One phase per prompt. Each phase ends with a report and a `MEMORY.md` update. Phase numbers here map to the handoff's lettered phases (§13); acceptance flows are in handoff §14.

| # | Handoff | Phase | Status |
|---|---|---|---|
| 0 | A | Study + baseline | ✅ Done 2026-11-07 |
| 1 | B | Identity & data foundation (auth first) | ✅ Done 2026-11-07 (email-OTP inbox test parked) |
| 2 | C | Engine & plan | ✅ Done 2026-11-07 (browser-checked by Siddhant) |
| 3 | D | Change & approval | ✅ Done 2026-11-07 (browser-checked by Siddhant) |
| 4 | — | AI (Gemini) + follow-ups (planner AI, AI messages, shared requests, revisions) | ✅ Done 2026-11-08 (browser-checked by Siddhant) |
| 5 | — | Collaboration & messages (permissions, completion, applied proposals) | 🟡 Code done + tested 2026-11-08; awaiting Siddhant's browser check |
| 6 | — | Supporting screens (vendors, guests, budget, events persisted) | 🟡 Code done 2026-11-08; Siddhant tests 5 + 6 together |
| 7 | G | QA + deployment | — |

## 0 — Study + baseline ✅
Takeover review, decisions settled, baseline 44/44 tests, Supabase connected, survey names removed, videos fixed for local hosting.

## 1 — Persistence + identity
- Rename `LOVABLE_DB_MIGRATION_URL` → `SUPABASE_DB_URL` (drizzle.config, .env.example).
- Apply existing `contact_submissions` migration to the new project.
- Migrations: profiles, weddings, memberships, invitations, events, tasks, dependencies, people, vendors — with RLS/GRANTs/policies.
- Real email OTP login (Supabase). Remove password, Google button, demo OTP hint, demo shortcuts.
- Onboarding saves a real wedding; stakeholder emails become invitations; membership on matching signup; uninvited Planner/Family see "not invited yet".
- New wedding = 17-task seed template shifted to the wedding date; events placed relative to it.
- Server-backed data adapter replacing `store.ts` reads for wedding/events/tasks/people.
- **Done when:** a new user's onboarding input reads back after reload and a second session (invited member) sees the same wedding; another user can't.

## 2 — Core plan + schedule
Plan drafts/review/activation persisted; real task date changes; graph validation (cycles, missing nodes); engine hardening; versions. Golden fixture still passes; transaction/concurrency tests.

## 3 — Impact, recovery + AI
Server-side AI for plan generation, briefing, recovery options (structured, validated, run through engine). Approve/modify/dismiss; no mutation before Couple approval. Homepage sample stays independent.

## 4 — Collaboration + messages
Task ownership, planner proposal → couple decision → readback, event edits everywhere, approval-gated message drafts (Resend later; honest "not sent" without provider).

## 5 — Supporting screens + test checkout
Vendors, guests (summary from real rows), budget, team invite; drop +18 readiness bonus; test receipts persisted; footer/legal questions.

## 6 — QA + deployment
Security/permission tests via endpoints, e2e flows, accessibility, media checks, Worker-runtime build, deploy, secrets/backups/monitoring.
