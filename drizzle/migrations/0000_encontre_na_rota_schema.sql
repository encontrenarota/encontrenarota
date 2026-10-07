
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.handle_first_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created_admin AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_first_admin();

CREATE TABLE public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  subcategory text,
  description text CHECK (char_length(description) <= 600),
  city text NOT NULL,
  address text,
  maps_url text,
  lat double precision,
  lng double precision,
  whatsapp text,
  phone text,
  email text,
  website text,
  instagram text,
  hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  price_range text CHECK (price_range IN ('$','$$','$$$')),
  payments text[] NOT NULL DEFAULT '{}',
  google_reviews_url text,
  plan text NOT NULL DEFAULT 'gratuito' CHECK (plan IN ('gratuito','destaque','premium')),
  verified boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'em_analise' CHECK (status IN ('em_analise','publicado','reprovado')),
  rejection_reason text,
  owner_id uuid,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.businesses TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.businesses TO authenticated;
GRANT ALL ON public.businesses TO service_role;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reads published" ON public.businesses FOR SELECT TO anon, authenticated
  USING (status = 'publicado');
CREATE POLICY "Owner reads own" ON public.businesses FOR SELECT TO authenticated
  USING (owner_id = auth.uid());
CREATE POLICY "Admin reads all" ON public.businesses FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own" ON public.businesses FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owner updates own" ON public.businesses FOR UPDATE TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Admin updates all" ON public.businesses FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin deletes" ON public.businesses FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.protect_business_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE base text; candidate text; n int := 1;
BEGIN
  IF TG_OP = 'INSERT' OR NEW.slug IS DISTINCT FROM OLD.slug THEN
    base := NEW.slug; candidate := base;
    WHILE EXISTS (SELECT 1 FROM public.businesses WHERE slug = candidate AND id <> NEW.id) LOOP
      n := n + 1; candidate := base || '-' || n;
    END LOOP;
    NEW.slug := candidate;
  END IF;
  NEW.updated_at := now();
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'em_analise'; NEW.plan := 'gratuito'; NEW.verified := false;
    NEW.is_sample := false; NEW.owner_id := auth.uid(); NEW.rejection_reason := NULL;
  ELSE
    NEW.plan := OLD.plan; NEW.verified := OLD.verified; NEW.owner_id := OLD.owner_id;
    NEW.is_sample := OLD.is_sample;
    IF NEW.name IS DISTINCT FROM OLD.name OR NEW.category IS DISTINCT FROM OLD.category
       OR NEW.description IS DISTINCT FROM OLD.description OR OLD.status = 'reprovado' THEN
      NEW.status := 'em_analise'; NEW.rejection_reason := NULL;
    ELSE
      NEW.status := OLD.status; NEW.rejection_reason := OLD.rejection_reason;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER businesses_protect BEFORE INSERT OR UPDATE ON public.businesses
  FOR EACH ROW EXECUTE FUNCTION public.protect_business_fields();

CREATE OR REPLACE FUNCTION public.is_business_owner(_business_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.businesses WHERE id = _business_id AND owner_id = auth.uid())
$$;
CREATE OR REPLACE FUNCTION public.is_business_published(_business_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.businesses WHERE id = _business_id AND status = 'publicado')
$$;

CREATE TABLE public.business_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  url text NOT NULL,
  storage_path text,
  position int NOT NULL DEFAULT 0,
  is_main boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.business_photos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_photos TO authenticated;
GRANT ALL ON public.business_photos TO service_role;
ALTER TABLE public.business_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads photos of published" ON public.business_photos FOR SELECT TO anon, authenticated
  USING (public.is_business_published(business_id));
CREATE POLICY "Owner manages photos" ON public.business_photos FOR ALL TO authenticated
  USING (public.is_business_owner(business_id)) WITH CHECK (public.is_business_owner(business_id));
CREATE POLICY "Admin manages photos" ON public.business_photos FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.enforce_photo_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p text; lim int; cnt int;
BEGIN
  SELECT plan INTO p FROM public.businesses WHERE id = NEW.business_id;
  lim := CASE p WHEN 'premium' THEN 10 WHEN 'destaque' THEN 6 ELSE 3 END;
  SELECT count(*) INTO cnt FROM public.business_photos WHERE business_id = NEW.business_id;
  IF cnt >= lim THEN
    RAISE EXCEPTION 'Limite de % fotos atingido para o seu plano', lim;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER photos_limit BEFORE INSERT ON public.business_photos
  FOR EACH ROW EXECUTE FUNCTION public.enforce_photo_limit();

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT 'Visitante',
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text CHECK (char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, user_id)
);
GRANT SELECT ON public.reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads reviews" ON public.reviews FOR SELECT TO anon, authenticated
  USING (public.is_business_published(business_id) OR public.is_business_owner(business_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users write own review" ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_business_published(business_id) AND NOT public.is_business_owner(business_id));
CREATE POLICY "Users edit own review" ON public.reviews FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Admin deletes reviews" ON public.reviews FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.review_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL UNIQUE REFERENCES public.reviews(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.review_replies TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.review_replies TO authenticated;
GRANT ALL ON public.review_replies TO service_role;
ALTER TABLE public.review_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads replies" ON public.review_replies FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Owner writes replies" ON public.review_replies FOR INSERT TO authenticated
  WITH CHECK (public.is_business_owner(business_id)
    AND EXISTS (SELECT 1 FROM public.reviews r WHERE r.id = review_id AND r.business_id = review_replies.business_id));
CREATE POLICY "Owner edits replies" ON public.review_replies FOR UPDATE TO authenticated
  USING (public.is_business_owner(business_id)) WITH CHECK (public.is_business_owner(business_id));

CREATE TABLE public.review_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','resolvida')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.review_reports TO authenticated;
GRANT ALL ON public.review_reports TO service_role;
ALTER TABLE public.review_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reports" ON public.review_reports FOR INSERT TO authenticated
  WITH CHECK (public.is_business_owner(business_id));
CREATE POLICY "Owner/admin read reports" ON public.review_reports FOR SELECT TO authenticated
  USING (public.is_business_owner(business_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin updates reports" ON public.review_reports FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.business_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('view','whatsapp','phone','website','instagram')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX business_events_idx ON public.business_events (business_id, created_at);
GRANT INSERT ON public.business_events TO anon;
GRANT SELECT, INSERT ON public.business_events TO authenticated;
GRANT ALL ON public.business_events TO service_role;
ALTER TABLE public.business_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone logs events" ON public.business_events FOR INSERT TO anon, authenticated
  WITH CHECK (public.is_business_published(business_id));
CREATE POLICY "Owner/admin read events" ON public.business_events FOR SELECT TO authenticated
  USING (public.is_business_owner(business_id) OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.plan_interests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) <= 120),
  email text NOT NULL CHECK (char_length(email) <= 200),
  whatsapp text CHECK (char_length(whatsapp) <= 20),
  plan text NOT NULL CHECK (plan IN ('destaque','premium')),
  business_id uuid REFERENCES public.businesses(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.plan_interests TO anon;
GRANT SELECT, INSERT ON public.plan_interests TO authenticated;
GRANT ALL ON public.plan_interests TO service_role;
ALTER TABLE public.plan_interests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone registers interest" ON public.plan_interests FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admin reads interests" ON public.plan_interests FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users read own photo files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'business-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users upload own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'business-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'business-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Sample data. To remove: DELETE FROM public.businesses WHERE is_sample = true;
INSERT INTO public.businesses (slug, name, category, subcategory, description, city, address, lat, lng, whatsapp, phone, instagram, hours, price_range, payments, plan, verified, status, is_sample) VALUES
('pousada-mar-de-milagres','Pousada Mar de Milagres','hoteis-e-pousadas',NULL,'Pousada pé na areia com bangalôs de madeira, café da manhã regional e vista para as piscinas naturais. Ideal para casais que buscam sossego.','sao-miguel-dos-milagres','Rua da Praia, 120 - Praia do Toque',-9.2655,-35.3720,'82999990001','8232950001','pousadamardemilagres','{"all":{"allDay":true}}','$$$','{dinheiro,pix,cartao}','premium',true,'publicado',true),
('pousada-recanto-do-patacho','Pousada Recanto do Patacho','hoteis-e-pousadas',NULL,'Charmosa pousada familiar a poucos passos da Praia do Patacho, com quartos amplos, jardim tropical e piscina.','porto-de-pedras','Estrada do Patacho, km 2',-9.1620,-35.2980,'82999990002',NULL,'recantodopatacho','{"all":{"allDay":true}}','$$','{dinheiro,pix,cartao}','destaque',true,'publicado',true),
('restaurante-sabor-da-rota','Restaurante Sabor da Rota','bares-e-restaurantes',NULL,'Peixe fresco, moquecas e frutos do mar preparados com receitas da família. Ambiente rústico de frente para o mar.','sao-miguel-dos-milagres','Av. Beira Mar, 45 - Centro',-9.2700,-35.3750,'82999990003','8232950003','saborderota','{"seg":{"closed":true},"ter":{"open":"11:30","close":"22:00"},"qua":{"open":"11:30","close":"22:00"},"qui":{"open":"11:30","close":"22:00"},"sex":{"open":"11:30","close":"23:00"},"sab":{"open":"11:30","close":"23:00"},"dom":{"open":"11:30","close":"17:00"}}','$$','{dinheiro,pix,cartao}','destaque',false,'publicado',true),
('bar-do-coqueiral','Bar do Coqueiral','bares-e-restaurantes',NULL,'Petiscos, caipirinhas de frutas da estação e música ao vivo no fim de semana, sob os coqueiros.','passo-de-camaragibe','Praia de Barra de Camaragibe, s/n',-9.3190,-35.4100,'82999990004',NULL,'bardocoqueiral','{"seg":{"closed":true},"ter":{"closed":true},"qua":{"open":"16:00","close":"23:00"},"qui":{"open":"16:00","close":"23:00"},"sex":{"open":"16:00","close":"23:59"},"sab":{"open":"12:00","close":"23:59"},"dom":{"open":"12:00","close":"20:00"}}','$','{dinheiro,pix}','gratuito',false,'publicado',true),
('pizzaria-forno-da-vila','Pizzaria Forno da Vila','pizzas-burgers-lanches',NULL,'Pizzas artesanais em forno a lenha, com massa de fermentação natural e ingredientes locais. Delivery na região.','porto-de-pedras','Rua Principal, 300 - Centro',-9.1580,-35.3050,'82999990005',NULL,'fornodavila','{"seg":{"closed":true},"ter":{"open":"18:00","close":"23:00"},"qua":{"open":"18:00","close":"23:00"},"qui":{"open":"18:00","close":"23:00"},"sex":{"open":"18:00","close":"23:59"},"sab":{"open":"18:00","close":"23:59"},"dom":{"open":"18:00","close":"23:00"}}','$$','{dinheiro,pix,cartao}','gratuito',false,'publicado',true),
('milagres-receptivo','Milagres Receptivo','receptivos',NULL,'Transfer do aeroporto de Maceió e Recife, city tours e roteiros personalizados por toda a Rota Ecológica.','sao-miguel-dos-milagres','Rua do Comércio, 18',-9.2680,-35.3780,'82999990006','8232950006','milagresreceptivo','{"seg":{"open":"07:00","close":"19:00"},"ter":{"open":"07:00","close":"19:00"},"qua":{"open":"07:00","close":"19:00"},"qui":{"open":"07:00","close":"19:00"},"sex":{"open":"07:00","close":"19:00"},"sab":{"open":"07:00","close":"14:00"},"dom":{"closed":true}}','$$','{pix,cartao}','destaque',true,'publicado',true),
('jangada-piscinas-naturais','Jangada Piscinas Naturais','passeios',NULL,'Passeio de jangada até as piscinas naturais na maré baixa, com guia local, máscara de snorkel e muita vida marinha.','sao-miguel-dos-milagres','Praia do Toque - ponto das jangadas',-9.2600,-35.3690,'82999990007',NULL,'jangadamilagres','{"all":{"open":"06:00","close":"16:00"}}','$$','{dinheiro,pix}','premium',true,'publicado',true),
('buggy-rota-ecologica','Buggy Rota Ecológica','passeios',NULL,'Passeios de buggy pelas praias e mirantes da rota, com paradas para banho e fotos. Saídas diárias.','passo-de-camaragibe','Rua da Barra, 77',-9.3150,-35.4150,'82999990008',NULL,NULL,'{"all":{"open":"07:00","close":"17:00"}}','$$','{dinheiro,pix,cartao}','gratuito',false,'publicado',true),
('ze-pintor','Zé Pintor','servicos','pintor','Pintura residencial e comercial, textura, grafiato e reparos. Mais de 15 anos atendendo a região com capricho.','passo-de-camaragibe','Atende toda a rota',-9.2400,-35.4900,'82999990009',NULL,NULL,'{"seg":{"open":"07:00","close":"17:00"},"ter":{"open":"07:00","close":"17:00"},"qua":{"open":"07:00","close":"17:00"},"qui":{"open":"07:00","close":"17:00"},"sex":{"open":"07:00","close":"17:00"},"sab":{"open":"07:00","close":"12:00"},"dom":{"closed":true}}','$','{dinheiro,pix}','gratuito',false,'publicado',true),
('gesso-arte-milagres','Gesso Arte Milagres','servicos','gesseiro','Forros, sancas, molduras e drywall. Orçamento sem compromisso e acabamento de qualidade.','sao-miguel-dos-milagres','Rua Nova, 210',-9.2720,-35.3800,'82999990010',NULL,'gessoartemilagres','{"seg":{"open":"07:00","close":"17:00"},"ter":{"open":"07:00","close":"17:00"},"qua":{"open":"07:00","close":"17:00"},"qui":{"open":"07:00","close":"17:00"},"sex":{"open":"07:00","close":"17:00"},"sab":{"closed":true},"dom":{"closed":true}}','$$','{dinheiro,pix}','gratuito',false,'publicado',true),
('farmacia-saude-da-rota','Farmácia Saúde da Rota','farmacias',NULL,'Medicamentos, perfumaria e protetor solar. Entrega rápida para pousadas da região.','porto-de-pedras','Praça da Matriz, 5',-9.1600,-35.3020,'82999990011','8232950011',NULL,'{"seg":{"open":"07:00","close":"22:00"},"ter":{"open":"07:00","close":"22:00"},"qua":{"open":"07:00","close":"22:00"},"qui":{"open":"07:00","close":"22:00"},"sex":{"open":"07:00","close":"22:00"},"sab":{"open":"07:00","close":"22:00"},"dom":{"open":"08:00","close":"14:00"}}','$$','{dinheiro,pix,cartao}','gratuito',true,'publicado',true),
('deposito-materiais-litoral','Depósito Materiais Litoral','deposito-de-construcao',NULL,'Cimento, areia, tijolos, ferragens e tintas. Entregamos em toda a Rota Ecológica.','passo-de-camaragibe','Rodovia AL-101 Norte, km 40',-9.2450,-35.4850,'82999990012','8232950012',NULL,'{"seg":{"open":"07:00","close":"17:00"},"ter":{"open":"07:00","close":"17:00"},"qua":{"open":"07:00","close":"17:00"},"qui":{"open":"07:00","close":"17:00"},"sex":{"open":"07:00","close":"17:00"},"sab":{"open":"07:00","close":"12:00"},"dom":{"closed":true}}','$$','{dinheiro,pix,cartao}','gratuito',false,'publicado',true);

INSERT INTO public.business_photos (business_id, url, position, is_main)
SELECT id, '/images/samples/' || category || '.jpg', 0, true FROM public.businesses
WHERE is_sample = true AND category IN ('hoteis-e-pousadas','bares-e-restaurantes','pizzas-burgers-lanches','receptivos','passeios','servicos','deposito-de-construcao','farmacias');
