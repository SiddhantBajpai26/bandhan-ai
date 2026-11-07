-- Phase 3: approved schedule changes. Previews are never stored; only an approval writes, atomically,
-- guarded by a wedding-wide schedule version so concurrent/stale approvals can't both apply.

ALTER TABLE public.weddings ADD COLUMN schedule_version integer NOT NULL DEFAULT 1;

-- What an approved change did to a task, so the plain schedule shows the same statuses the preview showed:
-- 'delayed' = the task whose date was changed; 'affected' = a task pushed by that change.
ALTER TABLE public.tasks ADD COLUMN schedule_flag text CHECK (schedule_flag IN ('delayed', 'affected'));

-- Append-only history of consequential actions. Written only by server RPCs; never updated or deleted.
CREATE TABLE public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id uuid NOT NULL REFERENCES public.weddings (id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  action text NOT NULL CHECK (char_length(action) BETWEEN 1 AND 64),
  entity_type text NOT NULL DEFAULT '' CHECK (char_length(entity_type) <= 64),
  entity_key text NOT NULL DEFAULT '' CHECK (char_length(entity_key) <= 64),
  schedule_version integer,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_wedding_idx ON public.audit_events (wedding_id, created_at DESC);

REVOKE ALL ON public.audit_events FROM anon, authenticated;
GRANT SELECT ON public.audit_events TO authenticated;
GRANT SELECT, INSERT ON public.audit_events TO service_role;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
-- Family members only see their own tasks, so they don't get the wedding-wide history.
CREATE POLICY audit_events_select_non_family ON public.audit_events FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.my_membership(audit_events.wedding_id) m WHERE m.role <> 'Family'));

-- Apply an approved change in one transaction. The server computes the new dates with the engine;
-- this function re-checks authority and the schedule version under a row lock, then writes + audits.
CREATE FUNCTION public.apply_schedule_change(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  w_id uuid := (p->>'weddingId')::uuid;
  actor uuid := (p->>'actorId')::uuid;
  current_version integer;
  n_tasks integer;
  n_edges integer;
BEGIN
  SELECT schedule_version INTO current_version FROM public.weddings WHERE id = w_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'WEDDING_NOT_FOUND'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.wedding_memberships
    WHERE wedding_id = w_id AND user_id = actor AND role IN ('Couple', 'Partner')
  ) THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  IF current_version <> (p->>'expectedVersion')::integer THEN RAISE EXCEPTION 'STALE_VERSION'; END IF;

  UPDATE public.tasks t SET
    start_date = (u->>'start')::date,
    due_date = (u->>'due')::date,
    deadline = (u->>'deadline')::date,
    schedule_flag = coalesce(u->>'flag', t.schedule_flag),
    version = t.version + 1,
    updated_at = now()
  FROM jsonb_array_elements(p->'updates') u
  WHERE t.wedding_id = w_id AND t.key = u->>'key';
  GET DIAGNOSTICS n_tasks = ROW_COUNT;
  IF n_tasks <> jsonb_array_length(p->'updates') THEN RAISE EXCEPTION 'UNKNOWN_TASK'; END IF;

  DELETE FROM public.dependencies d
  WHERE d.wedding_id = w_id AND d.key IN (SELECT jsonb_array_elements_text(p->'removedEdges'));
  GET DIAGNOSTICS n_edges = ROW_COUNT;

  UPDATE public.weddings SET schedule_version = current_version + 1, updated_at = now() WHERE id = w_id;

  INSERT INTO public.audit_events (wedding_id, actor_id, action, entity_type, entity_key, schedule_version, details)
  VALUES (w_id, actor, 'schedule_change_approved', 'task', p->>'taskKey', current_version + 1, p->'audit');

  RETURN jsonb_build_object('scheduleVersion', current_version + 1, 'tasksUpdated', n_tasks, 'edgesRemoved', n_edges);
END;
$$;
REVOKE ALL ON FUNCTION public.apply_schedule_change(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_schedule_change(jsonb) TO service_role;
