-- Restringe permanentemente o papel de administrador à conta proprietária.
-- A proteção é aplicada no banco, não apenas na interface do painel.

DO $$
DECLARE
  owner_id uuid;
BEGIN
  SELECT id INTO owner_id
  FROM auth.users
  WHERE lower(btrim(email)) = 'encontrenarota@gmail.com'
  LIMIT 1;

  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'A conta proprietária encontrenarota@gmail.com não existe em auth.users. Crie/confirme essa conta antes de aplicar esta migração.';
  END IF;

  DELETE FROM public.user_roles
  WHERE role = 'admin' AND user_id <> owner_id;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (owner_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END
$$;

-- Mesmo que outra linha admin seja inserida por engano no futuro,
-- somente a conta proprietária autenticada será reconhecida como admin.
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

-- Impede atribuição acidental do papel admin a outra conta.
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
