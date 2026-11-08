-- Phase 6: real vendors, guests and budget, scoped to the wedding. Family sees none of these.
-- Writes go through role-checked server functions (couple + planner: vendors/guests; couple only: budget).
CREATE TABLE public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 64),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  category text NOT NULL DEFAULT '' CHECK (char_length(category) <= 80),
  contact_name text NOT NULL DEFAULT '' CHECK (char_length(contact_name) <= 100),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30),
  email text NOT NULL DEFAULT '' CHECK (char_length(email) <= 254),
  status text NOT NULL DEFAULT 'In discussion' CHECK (status IN ('In discussion', 'Contract sent', 'Booked', 'Cancelled')),
  event_keys text[] NOT NULL DEFAULT '{}',
  deliverables text[] NOT NULL DEFAULT '{}' CHECK (cardinality(deliverables) <= 20),
  payment_amount_inr bigint CHECK (payment_amount_inr >= 0),
  payment_due date,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, key)
);

CREATE TABLE public.guests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 30),
  city text NOT NULL DEFAULT '' CHECK (char_length(city) <= 80),
  rsvp text NOT NULL DEFAULT 'Pending' CHECK (rsvp IN ('Pending', 'Confirmed', 'Declined')),
  event_keys text[] NOT NULL DEFAULT '{}',
  groups text[] NOT NULL DEFAULT '{}' CHECK (cardinality(groups) <= 10),
  party_size integer NOT NULL DEFAULT 1 CHECK (party_size BETWEEN 1 AND 50),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX guests_wedding_idx ON public.guests (wedding_id, name);

CREATE TABLE public.budget_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  category text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 80),
  estimated_inr bigint NOT NULL DEFAULT 0 CHECK (estimated_inr >= 0),
  committed_inr bigint NOT NULL DEFAULT 0 CHECK (committed_inr >= 0),
  paid_inr bigint NOT NULL DEFAULT 0 CHECK (paid_inr >= 0),
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (paid_inr <= committed_inr OR committed_inr = 0),
  UNIQUE (wedding_id, category)
);

REVOKE ALL ON public.vendors, public.guests, public.budget_lines FROM anon, authenticated;
GRANT SELECT ON public.vendors, public.guests, public.budget_lines TO authenticated;
GRANT ALL ON public.vendors, public.guests, public.budget_lines TO service_role;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY vendors_select_non_family ON public.vendors FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(vendors.wedding_id) m WHERE m.role <> 'Family'));
CREATE POLICY guests_select_non_family ON public.guests FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(guests.wedding_id) m WHERE m.role <> 'Family'));
CREATE POLICY budget_lines_select_non_family ON public.budget_lines FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(budget_lines.wedding_id) m WHERE m.role <> 'Family'));
