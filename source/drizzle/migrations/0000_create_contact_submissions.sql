CREATE TABLE public.contact_submissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
 email text NOT NULL CHECK (char_length(email) <= 254),
 phone text NOT NULL DEFAULT '' CHECK (char_length(phone) <= 25),
 enquiry_type text NOT NULL CHECK (enquiry_type IN ('Big wedding', 'Couple or family', 'Planner', 'Other')),
 message text NOT NULL CHECK (char_length(message) BETWEEN 10 AND 2000)
);
GRANT ALL ON public.contact_submissions TO service_role;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.contact_submissions IS 'Private contact enquiries; server-validated inserts only. No browser read, update or delete policies.';