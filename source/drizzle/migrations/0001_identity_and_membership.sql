-- Phase 1: identity + wedding membership. Roles live only in wedding_memberships, never in profiles.
CREATE TYPE public.wedding_role AS ENUM ('Couple', 'Partner', 'Family', 'Planner');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (char_length(email) <= 254),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.weddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seed_key text UNIQUE,
  couple_names text NOT NULL CHECK (char_length(couple_names) BETWEEN 1 AND 200),
  partner_a text NOT NULL DEFAULT '' CHECK (char_length(partner_a) <= 100),
  partner_b text NOT NULL DEFAULT '' CHECK (char_length(partner_b) <= 100),
  city text NOT NULL DEFAULT '' CHECK (char_length(city) <= 100),
  wedding_date date NOT NULL,
  guest_count integer NOT NULL CHECK (guest_count >= 0),
  budget_inr bigint NOT NULL CHECK (budget_inr >= 0),
  planning_mode text NOT NULL DEFAULT '' CHECK (char_length(planning_mode) <= 100),
  has_planner boolean NOT NULL DEFAULT false,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- A row with user_id NULL is a pending invitation; it is claimed when that email signs up.
CREATE TABLE public.wedding_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users (id) ON DELETE CASCADE,
  invited_email text CHECK (invited_email = lower(btrim(invited_email)) AND char_length(invited_email) <= 254),
  role public.wedding_role NOT NULL,
  display_name text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 100),
  relation text NOT NULL DEFAULT '' CHECK (char_length(relation) <= 100),
  person_key text CHECK (char_length(person_key) <= 64),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR invited_email IS NOT NULL),
  UNIQUE (wedding_id, user_id),
  UNIQUE (wedding_id, invited_email)
);
CREATE INDEX wedding_memberships_user_idx ON public.wedding_memberships (user_id);
CREATE INDEX wedding_memberships_email_idx ON public.wedding_memberships (invited_email) WHERE user_id IS NULL;

-- Membership check used by policies. SECURITY DEFINER avoids recursive RLS on wedding_memberships.
CREATE FUNCTION public.is_wedding_member(target_wedding uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.wedding_memberships m
    WHERE m.wedding_id = target_wedding AND m.user_id = (SELECT auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.is_wedding_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_wedding_member(uuid) TO authenticated;

-- New auth user → profile, and claim any invitations sent to that email.
CREATE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    left(coalesce(
      nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(NEW.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(NEW.email, ''), '@', 1),
      'Guest'
    ), 100),
    lower(coalesce(NEW.email, ''))
  )
  ON CONFLICT (id) DO NOTHING;

  IF NEW.email IS NOT NULL THEN
    UPDATE public.wedding_memberships
    SET user_id = NEW.id, updated_at = now()
    WHERE invited_email = lower(NEW.email) AND user_id IS NULL;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Grants: nothing for anon; authenticated reads through RLS; writes go through the server (service_role) this phase.
REVOKE ALL ON public.profiles, public.weddings, public.wedding_memberships FROM anon, authenticated;
GRANT SELECT ON public.profiles, public.weddings, public.wedding_memberships TO authenticated;
GRANT UPDATE (full_name, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles, public.weddings, public.wedding_memberships TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wedding_memberships ENABLE ROW LEVEL SECURITY;

-- Profiles: yourself, plus people you share a wedding with.
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.wedding_memberships m
      WHERE m.user_id = profiles.id AND public.is_wedding_member(m.wedding_id)
    )
  );
CREATE POLICY profiles_update_own ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY weddings_select_member ON public.weddings FOR SELECT TO authenticated
  USING (public.is_wedding_member(id));

CREATE POLICY memberships_select_member ON public.wedding_memberships FOR SELECT TO authenticated
  USING (public.is_wedding_member(wedding_id));
