-- "Request change" round trip: the couple says what to change; the planner revises and resends.
ALTER TABLE public.planner_proposals
  ADD COLUMN decision_note text CHECK (char_length(decision_note) <= 500),
  ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1);
