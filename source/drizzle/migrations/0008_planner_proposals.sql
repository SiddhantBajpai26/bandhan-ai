-- Planner approval requests and the couple's decisions, shared by everyone in the wedding (previously each
-- browser kept its own copy in localStorage, so the planner and couple never saw each other's actions).
CREATE TABLE public.planner_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  detail text NOT NULL CHECK (char_length(detail) BETWEEN 1 AND 1500),
  affects text[] NOT NULL CHECK (cardinality(affects) BETWEEN 1 AND 20),  -- task keys in this wedding
  proposed_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  proposer_key text NOT NULL DEFAULT '' CHECK (char_length(proposer_key) <= 64),
  proposer_name text NOT NULL DEFAULT '' CHECK (char_length(proposer_name) <= 100),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'changes_requested')),
  decided_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  decided_at timestamptz,
  submitted_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX planner_proposals_wedding_idx ON public.planner_proposals (wedding_id, created_at);

REVOKE ALL ON public.planner_proposals FROM anon, authenticated;
GRANT SELECT ON public.planner_proposals TO authenticated;
GRANT ALL ON public.planner_proposals TO service_role;
ALTER TABLE public.planner_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY planner_proposals_select_non_family ON public.planner_proposals FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(planner_proposals.wedding_id) m WHERE m.role <> 'Family'));
