-- Phase 4: validated AI output, cached per wedding so pages never wait on (or re-spend quota for) the model.
-- status 'unavailable' records a failed attempt (timeout, rate limit, invalid output) so we don't hammer the API.
CREATE TABLE public.ai_outputs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('briefing', 'impact', 'plan_reasons')),
  cache_key text NOT NULL CHECK (char_length(cache_key) BETWEEN 1 AND 200),
  status text NOT NULL CHECK (status IN ('ok', 'unavailable')),
  output jsonb NOT NULL DEFAULT '{}'::jsonb,
  error text NOT NULL DEFAULT '' CHECK (char_length(error) <= 200),
  model text NOT NULL DEFAULT '' CHECK (char_length(model) <= 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, kind, cache_key)
);

REVOKE ALL ON public.ai_outputs FROM anon, authenticated;
GRANT SELECT ON public.ai_outputs TO authenticated;
GRANT ALL ON public.ai_outputs TO service_role;
ALTER TABLE public.ai_outputs ENABLE ROW LEVEL SECURITY;
-- AI text describes the whole wedding's schedule, so Family (own tasks only) doesn't read it.
CREATE POLICY ai_outputs_select_non_family ON public.ai_outputs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(ai_outputs.wedding_id) m WHERE m.role <> 'Family'));
