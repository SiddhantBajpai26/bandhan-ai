-- Follow-up messages after an approved schedule change (PRD FR-14): drafted (by Gemini, or a standard
-- template when AI is unavailable), edited and approved by the couple. No delivery provider is connected,
-- so an approved message stays "not sent"; the app never claims a delivery that didn't happen.
CREATE TABLE public.message_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  change_version integer NOT NULL,           -- the schedule_version the approved change produced
  recipient_key text NOT NULL CHECK (char_length(recipient_key) BETWEEN 1 AND 64),
  recipient_kind text NOT NULL CHECK (recipient_kind IN ('person', 'vendor')),
  recipient_name text NOT NULL CHECK (char_length(recipient_name) BETWEEN 1 AND 100),
  recipient_role text NOT NULL DEFAULT '' CHECK (char_length(recipient_role) <= 100),
  recipient_email text CHECK (char_length(recipient_email) <= 254),
  channel text NOT NULL DEFAULT 'Email' CHECK (channel IN ('Email')),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 160),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 3000),
  source text NOT NULL CHECK (source IN ('ai', 'template')),
  edited boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'dismissed')),
  delivery_status text NOT NULL DEFAULT 'not_sent' CHECK (delivery_status IN ('not_sent')),
  approved_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, change_version, recipient_key)
);

REVOKE ALL ON public.message_drafts FROM anon, authenticated;
GRANT SELECT ON public.message_drafts TO authenticated;
GRANT ALL ON public.message_drafts TO service_role;
ALTER TABLE public.message_drafts ENABLE ROW LEVEL SECURITY;
-- Messages are the couple's to approve; the planner may read them, Family doesn't.
CREATE POLICY message_drafts_select_non_family ON public.message_drafts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(message_drafts.wedding_id) m WHERE m.role <> 'Family'));
