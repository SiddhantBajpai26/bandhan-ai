-- Phase 5: task completion with the real permission rule, and planner proposals that can carry a concrete
-- schedule change which, once the couple approves it through the normal preview, actually moves the schedule.

ALTER TABLE public.planner_proposals
  ADD COLUMN change_task_key text CHECK (char_length(change_task_key) <= 64),
  ADD COLUMN change_new_date date,
  ADD COLUMN applied_version integer,
  ADD CONSTRAINT planner_proposals_change_pair CHECK ((change_task_key IS NULL) = (change_new_date IS NULL));

-- Mark done / reopen. Couple (and Partner) may toggle any task; planner and family only tasks they own.
-- Bumps the schedule version (statuses changed) and audits, in one transaction.
CREATE FUNCTION public.set_task_done(p_wedding uuid, p_task_key text, p_done boolean, p_actor uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  m record;
  t record;
  new_version integer;
BEGIN
  SELECT role, person_key INTO m FROM public.wedding_memberships WHERE wedding_id = p_wedding AND user_id = p_actor;
  IF NOT FOUND THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT id, owner_key, base_status INTO t FROM public.tasks WHERE wedding_id = p_wedding AND key = p_task_key FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'UNKNOWN_TASK'; END IF;
  IF m.role NOT IN ('Couple', 'Partner') AND t.owner_key IS DISTINCT FROM m.person_key THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  UPDATE public.tasks SET base_status = CASE WHEN p_done THEN 'done' ELSE 'in_progress' END, version = version + 1, updated_at = now() WHERE id = t.id;
  UPDATE public.weddings SET schedule_version = schedule_version + 1, updated_at = now() WHERE id = p_wedding RETURNING schedule_version INTO new_version;
  INSERT INTO public.audit_events (wedding_id, actor_id, action, entity_type, entity_key, schedule_version, details)
  VALUES (p_wedding, p_actor, CASE WHEN p_done THEN 'task_completed' ELSE 'task_reopened' END, 'task', p_task_key, new_version, jsonb_build_object('from', t.base_status));
  RETURN jsonb_build_object('scheduleVersion', new_version);
END;
$$;
REVOKE ALL ON FUNCTION public.set_task_done(uuid, text, boolean, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.set_task_done(uuid, text, boolean, uuid) TO service_role;

-- apply_schedule_change: optionally settle the planner proposal this change came from, in the same transaction.
CREATE OR REPLACE FUNCTION public.apply_schedule_change(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  w_id uuid := (p->>'weddingId')::uuid;
  actor uuid := (p->>'actorId')::uuid;
  proposal uuid := nullif(p->>'proposalId', '')::uuid;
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
  IF proposal IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.planner_proposals
    WHERE id = proposal AND wedding_id = w_id AND status = 'pending'
      AND change_task_key = p->>'taskKey' AND change_new_date = (p->'audit'->>'to')::date
  ) THEN RAISE EXCEPTION 'PROPOSAL_MISMATCH'; END IF;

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

  IF proposal IS NOT NULL THEN
    UPDATE public.planner_proposals SET status = 'approved', decided_by = actor, decided_at = now(),
      applied_version = current_version + 1, updated_at = now() WHERE id = proposal;
  END IF;

  INSERT INTO public.audit_events (wedding_id, actor_id, action, entity_type, entity_key, schedule_version, details)
  VALUES (w_id, actor, 'schedule_change_approved', 'task', p->>'taskKey', current_version + 1,
          p->'audit' || CASE WHEN proposal IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('proposalId', proposal) END);

  RETURN jsonb_build_object('scheduleVersion', current_version + 1, 'tasksUpdated', n_tasks, 'edgesRemoved', n_edges);
END;
$$;
