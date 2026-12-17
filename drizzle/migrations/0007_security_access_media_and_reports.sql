-- O primeiro cadastro não pode mais assumir a administração automaticamente.
DROP TRIGGER IF EXISTS on_auth_user_created_admin ON auth.users;
DROP FUNCTION IF EXISTS public.handle_first_admin();

-- O verificador de papéis só responde sobre o usuário autenticado atual.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL
    AND _user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = _role)
$$;

-- Separa leituras públicas das leituras privilegiadas antes de revogar acesso anônimo à função.
DROP POLICY IF EXISTS "Public reads reviews" ON public.reviews;
CREATE POLICY "Public reads published reviews" ON public.reviews FOR SELECT TO anon, authenticated
  USING (public.is_business_published(business_id));
CREATE POLICY "Owner/admin read reviews" ON public.reviews FOR SELECT TO authenticated
  USING (public.is_business_owner(business_id) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Read replies of visible businesses" ON public.review_replies;
CREATE POLICY "Public reads published replies" ON public.review_replies FOR SELECT TO anon, authenticated
  USING (public.is_business_published(business_id));
CREATE POLICY "Owner/admin read replies" ON public.review_replies FOR SELECT TO authenticated
  USING (public.is_business_owner(business_id) OR public.has_role(auth.uid(), 'admin'));

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- A limpeza de planos vencidos é interna, não uma RPC pública.
REVOKE EXECUTE ON FUNCTION public.expire_business_plan_subscriptions() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_business_plan_subscriptions() TO service_role;

-- O limite também vale quando uma foto existente muda de estabelecimento.
CREATE OR REPLACE FUNCTION public.enforce_photo_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p text; lim int; cnt int;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.business_id = OLD.business_id THEN
    RETURN NEW;
  END IF;
  SELECT plan INTO p FROM public.businesses WHERE id = NEW.business_id;
  lim := CASE p WHEN 'premium' THEN 10 WHEN 'destaque' THEN 6 ELSE 3 END;
  SELECT count(*) INTO cnt FROM public.business_photos WHERE business_id = NEW.business_id;
  IF cnt >= lim THEN
    RAISE EXCEPTION 'Limite de % fotos atingido para o seu plano', lim;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS photos_limit ON public.business_photos;
CREATE TRIGGER photos_limit BEFORE INSERT OR UPDATE OF business_id ON public.business_photos
  FOR EACH ROW EXECUTE FUNCTION public.enforce_photo_limit();

-- O armazenamento só autoriza novos links para a logomarca atualmente configurada.
CREATE OR REPLACE FUNCTION public.is_current_branding_path(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.site_branding WHERE storage_path = _path)
$$;
REVOKE EXECUTE ON FUNCTION public.is_current_branding_path(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_branding_path(text) TO anon, authenticated, service_role;
CREATE POLICY "Public reads current branding files" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'site-branding' AND public.is_current_branding_path(name));

-- URLs persistentes não são mais necessárias: cada leitura gera um link curto.
UPDATE public.business_photos SET url = '' WHERE storage_path IS NOT NULL;
UPDATE public.site_branding SET url = '';

-- Comerciantes não consultam mais eventos brutos diretamente; administração mantém seu painel.
DROP POLICY IF EXISTS "Owner/admin read events" ON public.business_events;
CREATE POLICY "Admin reads events" ON public.business_events FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.get_business_event_report(_business_id uuid, _days integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  business_owner uuid;
  business_plan text;
  admin_access boolean;
  report_days integer;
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
    'daily', CASE WHEN admin_access OR business_plan = 'premium' THEN COALESCE((
      SELECT jsonb_agg(jsonb_build_object('d', event_day, 'kind', kind, 'n', total) ORDER BY event_day, kind) FROM (
        SELECT created_at::date AS event_day, kind, count(*) AS total
        FROM public.business_events
        WHERE business_id = _business_id
          AND created_at >= now() - make_interval(days => report_days)
        GROUP BY created_at::date, kind
      ) daily
    ), '[]'::jsonb) ELSE '[]'::jsonb END
  );
END $$;
REVOKE EXECUTE ON FUNCTION public.get_business_event_report(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_business_event_report(uuid, integer) TO authenticated, service_role;