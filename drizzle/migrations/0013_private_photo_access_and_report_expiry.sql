-- Owner photo reads/deletes now go through the authenticated application handler.
-- Without SELECT, owners cannot mint reusable storage signing tokens.
DROP POLICY IF EXISTS "Owners read business photo files" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete business photo files" ON storage.objects;

CREATE OR REPLACE FUNCTION public.get_business_event_report(_business_id uuid, _days integer)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  business_owner uuid;
  business_plan text;
  admin_access boolean;
  report_days integer;
  latest_expiry date;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  admin_access := public.has_role(auth.uid(), 'admin');
  SELECT owner_id, plan INTO business_owner, business_plan
    FROM public.businesses WHERE id = _business_id;

  IF NOT FOUND OR (business_owner IS DISTINCT FROM auth.uid() AND NOT admin_access) THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;

  -- Deterministic latest record; absence preserves existing manual plan grants.
  SELECT expires_at INTO latest_expiry
    FROM public.business_plan_subscriptions
    WHERE business_id = _business_id
    ORDER BY created_at DESC, id DESC LIMIT 1;

  report_days := GREATEST(1, LEAST(COALESCE(_days, 30), 365));

  RETURN jsonb_build_object(
    'totals', COALESCE((
      SELECT jsonb_object_agg(kind, total) FROM (
        SELECT kind, count(*) AS total
        FROM public.business_events
        WHERE business_id = _business_id
          AND created_at >= now() - make_interval(days => report_days)
        GROUP BY kind
      ) totals
    ), '{}'::jsonb),
    'daily', CASE WHEN admin_access OR (business_plan = 'premium' AND (latest_expiry IS NULL OR latest_expiry >= current_date)) THEN COALESCE((
      SELECT jsonb_agg(jsonb_build_object('d', event_day, 'kind', kind, 'n', total) ORDER BY event_day, kind) FROM (
        SELECT created_at::date AS event_day, kind, count(*) AS total
        FROM public.business_events
        WHERE business_id = _business_id
          AND created_at >= now() - make_interval(days => report_days)
        GROUP BY created_at::date, kind
      ) daily
    ), '[]'::jsonb) ELSE '[]'::jsonb END
  );
END
$$;
REVOKE EXECUTE ON FUNCTION public.get_business_event_report(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_business_event_report(uuid, integer) TO authenticated, service_role;