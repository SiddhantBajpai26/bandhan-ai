# Rules — Bandhan AI

We no longer use Lovable; we own `drizzle/` migrations and the Supabase project. `source/AGENTS.md` keeps codebase-specific notes (its Lovable block was removed 2026-11-07).

## How we work
- **One phase per prompt.** Do only that phase (see `PHASES.md`), then stop and report. Never pre-build the next phase.
- **Blocked? Stop and ask.** Missing credential, decision or console setup → ask a specific question. No silent mocks, guesses or workarounds.
- Phase running long or hitting an unexpected architecture problem → stop and report, don't stack fixes.
- Never claim to have seen something in a browser unless it was actually loaded and viewed.
- Update `MEMORY.md` at the end of every phase.
- Git: commit work in progress during a phase; when Siddhant accepts a phase, commit and tag it `phase-N`. Never commit `.env.local` or the original handoff zips.

## Don't touch
- **UI/design is frozen:** layout, fonts, colours, images, videos, marketing copy. See `DESIGN.md`.
- Approved exceptions only: swap hardcoded demo names/amounts/dates for real data in place; show success text only after the action really happened; minimal create/edit UI for guests, vendors, budget, team invite and plan-review edit using existing components; auto-layout for the graph in the same style; remove password field, "Forgot password?", Google button, demo OTP hint, demo shortcuts / Reset demo / Prototype box, My Tasks "Viewing as" selector.
- `src/routeTree.gen.ts` and any file marked auto-generated.
- Sign-in screen quote. Don't reintroduce survey respondent names anywhere.
- Never write "capstone" in visible UI or page metadata.

## Libraries
Use what's installed: TanStack Start/Router/Query, Supabase JS, Drizzle, Radix/shadcn primitives in `src/components/ui`, Lucide, date-fns, Sonner, Vitest, zod (as used in contact schema). Don't add a dependency for a few lines. Don't change package versions or the lockfile casually.

## Security (non-negotiable)
- Actor/role from the session only. Every server function checks auth + wedding membership + role, independently of UI hiding.
- Every new table: GRANTs + RLS + policies in the same migration. No recursive membership policies.
- Service-role key only in `*.server.ts` / server functions. Nothing secret in `VITE_*` or browser code.
- Never print, commit or paste secrets. `.env.local` only.
- Only the Couple can approve proposals, apply recovery, or approve/send messages — enforced server-side.
- Family sees only assigned tasks (route + server).

## Errors and honesty
- Server functions return plain DTOs with explicit error codes; validate input server-side.
- No fake success: "sent", "paid", "notified" only after it really happened. If no provider, show "draft / not sent".
- AI failure → keep deterministic impact visible, show honest retry. AI never approves, sends, pays or reschedules.
- Impact/slack/status come from `engine.ts`, never AI. Golden fixture tests must keep passing.
- Checkout stays TEST mode.

## Definition of done (per phase)
Tests pass (`npx vitest run`), `tsc` clean, build OK, new rules have a test, and results are reported as run — not assumed.
