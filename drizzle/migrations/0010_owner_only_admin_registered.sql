-- Registers drizzle/migrations/0011_owner_only_admin.sql (applied outside Drizzle) idempotently, plus audit fixes.

DO $$
DECLARE
  owner_uid uuid;
BEGIN
  SELECT id INTO owner_uid
  FROM auth.users
  WHERE lower(btrim(email)) = 'encontrenarota@gmail.com'
  LIMIT 1;

  IF owner_uid IS NULL THEN
    RAISE EXCEPTION 'A conta proprietária encontrenarota@gmail.com não existe em auth.users.';
  END IF;

  DELETE FROM public.user_roles WHERE role = 'admin' AND user_id <> owner_uid;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (owner_uid, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END
$$;

-- Admin only for the authenticated, email-confirmed owner account.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND _user_id = auth.uid()
    AND (
      _role <> 'admin'
      OR EXISTS (
        SELECT 1
        FROM auth.users u
        WHERE u.id = auth.uid()
          AND lower(btrim(u.email)) = 'encontrenarota@gmail.com'
          AND u.email_confirmed_at IS NOT NULL
      )
    )
    AND EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = _role
    )
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.guard_admin_role_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_email text;
BEGIN
  IF NEW.role = 'admin' THEN
    SELECT lower(btrim(email)) INTO target_email
    FROM auth.users
    WHERE id = NEW.user_id;

    IF target_email IS DISTINCT FROM 'encontrenarota@gmail.com' THEN
      RAISE EXCEPTION 'Somente a conta proprietária pode receber o papel de administrador.';
    END IF;
  END IF;

  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS guard_admin_role_assignment ON public.user_roles;
CREATE TRIGGER guard_admin_role_assignment
BEFORE INSERT OR UPDATE OF user_id, role ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.guard_admin_role_assignment();

-- A photo row may only point at a file stored for its own business.
CREATE OR REPLACE FUNCTION public.guard_photo_storage_path()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.storage_path IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.storage_path IS NOT DISTINCT FROM OLD.storage_path
     AND NEW.business_id = OLD.business_id THEN
    RETURN NEW;
  END IF;
  IF position('..' in NEW.storage_path) > 0
     OR split_part(NEW.storage_path, '/', 2) <> NEW.business_id::text THEN
    RAISE EXCEPTION 'Arquivo de foto inválido para este estabelecimento.';
  END IF;
  IF auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'admin')
     AND split_part(NEW.storage_path, '/', 1) <> auth.uid()::text THEN
    RAISE EXCEPTION 'Arquivo de foto inválido para este estabelecimento.';
  END IF;
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS guard_photo_storage_path ON public.business_photos;
CREATE TRIGGER guard_photo_storage_path
BEFORE INSERT OR UPDATE OF storage_path, business_id ON public.business_photos
FOR EACH ROW EXECUTE FUNCTION public.guard_photo_storage_path();

-- Public bucket files stay reachable by URL; visitors can no longer list the bucket.
DROP POLICY IF EXISTS "Public can view commercial banner images" ON storage.objects;

-- Trigger and helper functions are not callable by visitors.
REVOKE EXECUTE ON FUNCTION public.guard_photo_storage_path() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_admin_role_assignment() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.enforce_photo_limit() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_business_fields() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.lock_review_business() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_business_owner(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_business_owner(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.admin_transfer_business(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_business_event_report(uuid, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.expire_commercial_banners() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.expire_business_plan_subscriptions() FROM PUBLIC, anon, authenticated;