CREATE OR REPLACE FUNCTION public.admin_transfer_business(_business_id uuid, _email text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT id INTO uid FROM auth.users WHERE lower(email) = lower(trim(_email)) LIMIT 1;
  IF uid IS NULL THEN RETURN 'not_found'; END IF;
  UPDATE public.businesses SET owner_id = uid, is_sample = false WHERE id = _business_id;
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.admin_transfer_business(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_transfer_business(uuid, text) TO authenticated;