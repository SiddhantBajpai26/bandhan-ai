-- Phase 2: events, tasks, dependencies, plan generation + review. Browsers read through RLS; all writes go
-- through validated server functions (service_role), and multi-row writes run in one transaction (RPCs below).

-- Memberships double as the wedding's people list: a person may have no login and no email (e.g. Partner 2).
ALTER TABLE public.wedding_memberships DROP CONSTRAINT wedding_memberships_check;
ALTER TABLE public.wedding_memberships
  ADD CONSTRAINT wedding_memberships_person_key_unique UNIQUE (wedding_id, person_key),
  ADD CONSTRAINT wedding_memberships_display_name_or_login CHECK (user_id IS NOT NULL OR invited_email IS NOT NULL OR display_name <> '');

-- The caller's role + person key in a wedding (SECURITY DEFINER avoids recursive RLS).
CREATE FUNCTION public.my_membership(target_wedding uuid)
RETURNS TABLE (role public.wedding_role, person_key text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT m.role, m.person_key FROM public.wedding_memberships m
  WHERE m.wedding_id = target_wedding AND m.user_id = (SELECT auth.uid())
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.my_membership(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_membership(uuid) TO authenticated;

CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 64),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  event_date date NOT NULL,
  time_of_day text NOT NULL CHECK (time_of_day IN ('Morning', 'Afternoon', 'Evening')),
  venue text NOT NULL DEFAULT '' CHECK (char_length(venue) <= 200),
  venue_area text NOT NULL DEFAULT '' CHECK (char_length(venue_area) <= 100),
  guest_count integer NOT NULL CHECK (guest_count >= 0),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  sort integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, key),
  UNIQUE (wedding_id, id)
);

CREATE TABLE public.plan_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('seed-template', 'ai')),
  template_version text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'activated', 'discarded')),
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  activated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  activated_at timestamptz,
  UNIQUE (wedding_id, id)
);
CREATE UNIQUE INDEX plan_generations_one_draft ON public.plan_generations (wedding_id) WHERE status = 'draft';
CREATE UNIQUE INDEX plan_generations_one_active ON public.plan_generations (wedding_id) WHERE status = 'activated';

-- Each proposed milestone/task/edge and the couple's decision. `proposed` is what the generator produced;
-- `payload` is the current (possibly edited) version that activation uses.
CREATE TABLE public.plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL,
  generation_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('milestone', 'task', 'dependency')),
  item_key text NOT NULL CHECK (char_length(item_key) BETWEEN 1 AND 64),
  sort integer NOT NULL DEFAULT 0,
  proposed jsonb NOT NULL,
  payload jsonb NOT NULL,
  decision text NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending', 'accepted', 'rejected')),
  decided_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  decided_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (wedding_id, generation_id) REFERENCES public.plan_generations (wedding_id, id) ON DELETE CASCADE,
  UNIQUE (generation_id, kind, item_key)
);

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 64),
  event_id uuid,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  category text NOT NULL DEFAULT '' CHECK (char_length(category) <= 100),
  milestone text NOT NULL DEFAULT '' CHECK (char_length(milestone) <= 100),
  owner_key text NOT NULL CHECK (char_length(owner_key) BETWEEN 1 AND 64),
  owner_name text NOT NULL DEFAULT '' CHECK (char_length(owner_name) <= 100),
  vendor_key text CHECK (char_length(vendor_key) <= 64),
  start_date date NOT NULL,
  due_date date NOT NULL,
  deadline date NOT NULL,
  base_status text NOT NULL DEFAULT 'not_started' CHECK (base_status IN ('done', 'in_progress', 'not_started', 'blocked')),
  priority text NOT NULL DEFAULT 'Medium' CHECK (priority IN ('High', 'Medium', 'Low')),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  generation_id uuid REFERENCES public.plan_generations (id) ON DELETE SET NULL,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (start_date <= due_date),
  UNIQUE (wedding_id, key),
  UNIQUE (wedding_id, id),
  FOREIGN KEY (wedding_id, event_id) REFERENCES public.events (wedding_id, id) ON DELETE SET NULL (event_id)
);
CREATE INDEX tasks_owner_idx ON public.tasks (wedding_id, owner_key);

-- Composite FKs guarantee both ends of an edge belong to the edge's wedding. Cycles are rejected by the
-- server's validateGraph() before any write (activation can only keep a subset of a validated DAG).
CREATE TABLE public.dependencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 64),
  from_task_id uuid NOT NULL,
  to_task_id uuid NOT NULL,
  reason text NOT NULL DEFAULT '' CHECK (char_length(reason) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_task_id <> to_task_id),
  UNIQUE (wedding_id, key),
  UNIQUE (wedding_id, from_task_id, to_task_id),
  FOREIGN KEY (wedding_id, from_task_id) REFERENCES public.tasks (wedding_id, id) ON DELETE CASCADE,
  FOREIGN KEY (wedding_id, to_task_id) REFERENCES public.tasks (wedding_id, id) ON DELETE CASCADE
);

REVOKE ALL ON public.events, public.plan_generations, public.plan_items, public.tasks, public.dependencies FROM anon, authenticated;
GRANT SELECT ON public.events, public.plan_generations, public.plan_items, public.tasks, public.dependencies TO authenticated;
GRANT ALL ON public.events, public.plan_generations, public.plan_items, public.tasks, public.dependencies TO service_role;

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dependencies ENABLE ROW LEVEL SECURITY;

CREATE POLICY events_select_member ON public.events FOR SELECT TO authenticated
  USING (public.is_wedding_member(wedding_id));

-- Family members see only the tasks they own; everyone else in the wedding sees all of them.
CREATE POLICY tasks_select_member ON public.tasks FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.my_membership(tasks.wedding_id) m
    WHERE m.role <> 'Family' OR m.person_key = tasks.owner_key
  ));

CREATE POLICY dependencies_select_non_family ON public.dependencies FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(dependencies.wedding_id) m WHERE m.role <> 'Family'));

CREATE POLICY plan_generations_select_non_family ON public.plan_generations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(plan_generations.wedding_id) m WHERE m.role <> 'Family'));

CREATE POLICY plan_items_select_non_family ON public.plan_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(plan_items.wedding_id) m WHERE m.role <> 'Family'));

-- Create a wedding, its people/invitations, events and a draft plan in one transaction.
-- Input is built and validated by the server (src/lib/plan.server.ts); service_role only.
CREATE FUNCTION public.create_wedding_with_plan(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  w_id uuid;
  g_id uuid;
BEGIN
  INSERT INTO public.weddings (seed_key, couple_names, partner_a, partner_b, city, wedding_date, guest_count, budget_inr, planning_mode, has_planner, created_by)
  SELECT p->>'seedKey', p->>'coupleNames', p->>'partnerA', p->>'partnerB', p->>'city', (p->>'weddingDate')::date,
         (p->>'guestCount')::integer, (p->>'budgetInr')::bigint, p->>'planningMode', (p->>'hasPlanner')::boolean, (p->>'createdBy')::uuid
  RETURNING id INTO w_id;

  INSERT INTO public.wedding_memberships (wedding_id, user_id, invited_email, role, display_name, relation, person_key)
  SELECT w_id, (m->>'userId')::uuid, nullif(m->>'invitedEmail', ''), (m->>'role')::public.wedding_role,
         coalesce(m->>'displayName', ''), coalesce(m->>'relation', ''), m->>'personKey'
  FROM jsonb_array_elements(p->'memberships') m;

  -- Invitees who already have an account are attached now; new sign-ups are attached by handle_new_user().
  UPDATE public.wedding_memberships m SET user_id = u.id, updated_at = now()
  FROM auth.users u
  WHERE m.wedding_id = w_id AND m.user_id IS NULL AND m.invited_email IS NOT NULL AND lower(u.email) = m.invited_email;

  INSERT INTO public.events (wedding_id, key, name, event_date, time_of_day, venue, venue_area, guest_count, sort)
  SELECT w_id, e->>'key', e->>'name', (e->>'date')::date, e->>'timeOfDay', e->>'venue', e->>'venueArea', (e->>'guestCount')::integer, (e->>'sort')::integer
  FROM jsonb_array_elements(p->'events') e;

  INSERT INTO public.plan_generations (wedding_id, source, template_version, created_by)
  VALUES (w_id, 'seed-template', p->>'templateVersion', (p->>'createdBy')::uuid)
  RETURNING id INTO g_id;

  INSERT INTO public.plan_items (wedding_id, generation_id, kind, item_key, sort, proposed, payload, decision)
  SELECT w_id, g_id, i.value->>'kind', i.value->>'key', i.ordinality::integer, i.value->'payload', i.value->'payload',
         coalesce(i.value->>'decision', 'pending')
  FROM jsonb_array_elements(p->'items') WITH ORDINALITY i;

  RETURN jsonb_build_object('weddingId', w_id, 'generationId', g_id);
END;
$$;

-- Turn the accepted items of a draft plan into real tasks + dependencies, atomically.
-- Edges whose task was rejected are skipped (reported back). p_actor NULL = trusted seed script.
CREATE FUNCTION public.activate_plan(p_generation uuid, p_actor uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  g public.plan_generations;
  n_tasks integer;
  n_edges integer;
  n_accepted_edges integer;
BEGIN
  SELECT * INTO g FROM public.plan_generations WHERE id = p_generation FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PLAN_NOT_FOUND'; END IF;
  IF g.status <> 'draft' THEN RAISE EXCEPTION 'PLAN_NOT_DRAFT'; END IF;
  IF p_actor IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.wedding_memberships
    WHERE wedding_id = g.wedding_id AND user_id = p_actor AND role IN ('Couple', 'Partner')
  ) THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF EXISTS (SELECT 1 FROM public.tasks WHERE wedding_id = g.wedding_id) THEN RAISE EXCEPTION 'PLAN_ALREADY_ACTIVE'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.plan_items WHERE generation_id = g.id AND kind = 'task' AND decision = 'accepted') THEN
    RAISE EXCEPTION 'NO_ACCEPTED_TASKS';
  END IF;

  INSERT INTO public.tasks (wedding_id, key, event_id, title, category, milestone, owner_key, owner_name, vendor_key,
                            start_date, due_date, deadline, base_status, priority, description, generation_id)
  SELECT g.wedding_id, i.item_key, e.id, i.payload->>'title', i.payload->>'category', i.payload->>'milestone',
         i.payload->>'ownerKey', i.payload->>'ownerName', i.payload->>'vendorKey',
         (i.payload->>'start')::date, (i.payload->>'due')::date, (i.payload->>'deadline')::date,
         i.payload->>'baseStatus', i.payload->>'priority', i.payload->>'description', g.id
  FROM public.plan_items i
  LEFT JOIN public.events e ON e.wedding_id = g.wedding_id AND e.key = i.payload->>'eventKey'
  WHERE i.generation_id = g.id AND i.kind = 'task' AND i.decision = 'accepted'
  ORDER BY i.sort;
  GET DIAGNOSTICS n_tasks = ROW_COUNT;

  INSERT INTO public.dependencies (wedding_id, key, from_task_id, to_task_id, reason)
  SELECT g.wedding_id, i.item_key, f.id, t.id, i.payload->>'reason'
  FROM public.plan_items i
  JOIN public.tasks f ON f.wedding_id = g.wedding_id AND f.key = i.payload->>'from'
  JOIN public.tasks t ON t.wedding_id = g.wedding_id AND t.key = i.payload->>'to'
  WHERE i.generation_id = g.id AND i.kind = 'dependency' AND i.decision = 'accepted';
  GET DIAGNOSTICS n_edges = ROW_COUNT;

  SELECT count(*) INTO n_accepted_edges FROM public.plan_items
  WHERE generation_id = g.id AND kind = 'dependency' AND decision = 'accepted';

  UPDATE public.plan_generations SET status = 'activated', activated_at = now(), activated_by = p_actor WHERE id = g.id;
  RETURN jsonb_build_object('tasks', n_tasks, 'dependencies', n_edges, 'skippedDependencies', n_accepted_edges - n_edges);
END;
$$;

REVOKE ALL ON FUNCTION public.create_wedding_with_plan(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.activate_plan(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_wedding_with_plan(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.activate_plan(uuid, uuid) TO service_role;
