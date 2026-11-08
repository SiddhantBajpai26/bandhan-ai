-- Phase 4 follow-up: planner AI + free-tier usage. Google exposes no quota/balance API, so we count our own calls.
ALTER TABLE public.ai_outputs DROP CONSTRAINT ai_outputs_kind_check;
ALTER TABLE public.ai_outputs ADD CONSTRAINT ai_outputs_kind_check
  CHECK (kind IN ('briefing', 'planner_briefing', 'impact', 'plan_reasons'));

-- One row per request actually sent to Gemini (cache hits and "AI switched off" are not logged).
-- Server-only: browsers read the totals through a role-checked server function.
CREATE TABLE public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  wedding_id uuid REFERENCES public.weddings (id) ON DELETE CASCADE,
  feature text NOT NULL CHECK (char_length(feature) BETWEEN 1 AND 40),
  outcome text NOT NULL CHECK (char_length(outcome) BETWEEN 1 AND 40),
  model text NOT NULL DEFAULT '' CHECK (char_length(model) <= 100)
);
CREATE INDEX ai_usage_created_idx ON public.ai_usage (created_at);
REVOKE ALL ON public.ai_usage FROM anon, authenticated;
GRANT SELECT, INSERT ON public.ai_usage TO service_role;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
