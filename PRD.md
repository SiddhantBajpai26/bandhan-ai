# PRD — Bandhan AI

Short version. Full sources: `PRD_Wedding_AI_Capstone_Claude_Final.html` (original PRD, says "WedFlow AI" — old name) and `CLAUDE_CODE_HANDOFF.md` §3, §11, §15. If they conflict, the handoff's "Authority / conflicts" list (§1) decides. This file reflects the product as built (updated 2026-11-08).

## What it is
A dependency-aware wedding orchestrator for Indian multi-event weddings. Tasks, owners, vendors, events and deadlines live in one shared wedding plan. When one task slips, the app computes what else breaks and how much buffer is left, explains why, offers recovery options, and drafts the follow-up to everyone affected. **The user approves every consequential change — never the AI.**

Tagline: "When one thing slips, know what else breaks."

## Who it's for
Digitally comfortable couples and families in larger Indian cities planning 100+ guest, multi-event weddings (Haldi, Mehendi, Sangeet, Wedding, Reception), self-planned or with a professional planner.

| Role | Can do |
|---|---|
| Couple (and Partner) | Everything; the only role that approves plan items, schedule changes and follow-up messages |
| Planner | Complete own tasks, preview changes view-only, draft approval requests, view graph/vendors |
| Family | Only their assigned tasks (enforced in the database) |

## The core loop (P0)
**Change → impact → why → recovery options → approve / modify / dismiss → updated plan → tell the people affected.**

1. Onboarding → proposed plan (milestones, tasks, dependencies with reasons) → couple reviews each item → activate.
2. Shared tasks/events/people with owner, status, dates and dependency reasons; one data model for every role.
3. Dashboard: countdown, readiness, risk alerts, AI briefing, calculated recommended actions.
4. Deterministic engine for impact/slack/status (**never AI**).
5. Preview any task's new date (read-only) → AI explanation + recovery options → couple approves (version-checked, atomic, audited).
6. AI-drafted, couple-approved follow-up message to each affected vendor/family/planner (FR-14).
7. Couple/planner/family coordination; planner requests, couple-only decisions.
8. Events editor (fixed five events, edit only).

## How AI is used (Google Gemini, server-only)
The engine owns every date, buffer and status. The AI **explains, prioritises, proposes and drafts** — it never calculates authoritative numbers and never acts (no sending, approving or changing).

| Who | AI feature | What it does |
|---|---|---|
| Couple | Today's briefing | Up to 3 tasks to act on now, with why and what to do |
| Couple | Impact explanation | Plain-English "why it matters" for any previewed change |
| Couple | Recovery options | For tasks without the 3 fixed printing options: up to 3 proposals, each run through the engine; the engine picks the recommendation |
| Couple | Dependency reasons | Writes the "why" behind each dependency during plan review (never overwrites the couple's edits) |
| Couple | Follow-up messages | After an approved change, a tailored draft for each affected person/vendor with their new dates; the couple edits and approves |
| Planner | Planner briefing | Plan-health summary + up to 3 items tagged Your task / Raise with the couple / Vendor follow-up |
| Planner | Draft with AI | Turns a rough idea into a clear approval request; the planner reviews and sends |
| Planner | Impact explanation | Same as the couple's, view-only |
| Family | — | None (they only see their own tasks) |

**Guardrails:** structured output only; every task/edge/recipient ID must exist; every number in AI prose must be one the engine produced; AI options are engine-checked before display; user/vendor text is passed as data, never instructions. **Failures** (timeout, rate limit, bad output, AI switched off) show an honest "unavailable" state with Try again — computed impact always shows, onboarding/activation never wait, and follow-ups fall back to a standard message built from engine dates.

**Free tier:** results cached per schedule version/day; 15 s timeout, no automatic retries; each briefing shows today's AI call count (Google offers no balance API; "N of LIMIT left" once the daily limit is configured).

## Message delivery (honest state)
No email/WhatsApp provider is connected yet. An approved follow-up shows **"Approved · not sent"** with Copy and "Open in email" — the app never claims a message was delivered.

## Not in scope
Guest website, gallery, seating, travel booking, vendor marketplace/accounts, native app, chatbot-first UI, Kanban, WhatsApp campaigns, live payments (checkout stays TEST mode).

## Success measures
North Star: critical milestone on-time completion rate. Prototype targets: ≥70% generated tasks kept after review, ≥80% dependency acceptance, ≥50% AI actions resolved within 48h.

## Pricing (decided)
Basic Free · Pro ₹4,999 one-time (₹10,999 struck through) · Big "Talk to us".
