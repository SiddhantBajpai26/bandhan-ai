# PRD — Bandhan AI

Short version. Full sources: `PRD_Wedding_AI_Capstone_Claude_Final.html` (original PRD, says "WedFlow AI" — old name) and `CLAUDE_CODE_HANDOFF.md` §3, §11, §15. If they conflict, the handoff's "Authority / conflicts" list (§1) decides.

## What it is
A dependency-aware wedding orchestrator for Indian multi-event weddings. Tasks, owners, vendors, events and deadlines live in one shared wedding plan. When one task slips, the app computes what else breaks and how much buffer is left, explains why, and offers 2–3 recovery options. **The user approves every consequential change — never the AI.**

Tagline: "When one thing slips, know what else breaks."

## Who it's for
Digitally comfortable couples and families in larger Indian cities planning 100+ guest, multi-event weddings (Haldi, Mehendi, Sangeet, Wedding, Reception), self-planned or with a professional planner.

| Role | Can do |
|---|---|
| Couple | Everything; only role that approves proposals, applies recovery, approves/sends messages |
| Planner | Complete own tasks, propose changes, view graph/budget read-only |
| Family | Only their assigned tasks |

## What matters (P0)
1. Onboarding → AI-proposed plan (milestones, tasks, dependencies) → user reviews → activate.
2. Shared tasks/events/vendors/people with owner, status, dates, dependency reasons.
3. Dashboard briefing, countdown, readiness, risk alerts.
4. Deterministic engine for impact/slack/status (never AI).
5. Change → impact → why → recovery options → approve/modify/dismiss → updated plan.
6. One AI-drafted, user-approved vendor/family follow-up message.
7. Couple/planner/family coordination; planner proposals, couple-only decisions.
8. Events editor (fixed five events, edit only).

## Not in scope
Guest website, gallery, seating, travel booking, vendor marketplace/accounts, native app, chatbot-first UI, Kanban, WhatsApp campaigns, live payments (checkout stays TEST mode).

## Success measures
North Star: critical milestone on-time completion rate. Prototype targets: ≥70% generated tasks kept after review, ≥80% dependency acceptance, ≥50% AI actions resolved within 48h.

## Pricing (decided)
Basic Free · Pro ₹4,999 one-time (₹10,999 struck through) · Big "Talk to us".
