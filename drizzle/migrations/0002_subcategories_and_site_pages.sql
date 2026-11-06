CREATE TABLE public.subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  slug text NOT NULL,
  name text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category, slug)
);
GRANT SELECT ON public.subcategories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subcategories TO authenticated;
GRANT ALL ON public.subcategories TO service_role;
ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads subcategories" ON public.subcategories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin manages subcategories" ON public.subcategories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.subcategories (category, slug, name, position) VALUES
('servicos','pedreiro','Pedreiro',1),('servicos','gesseiro','Gesseiro',2),('servicos','pintor','Pintor',3),
('servicos','eletricista','Eletricista',4),('servicos','encanador','Encanador',5),('servicos','marceneiro','Marceneiro',6),
('servicos','diarista','Diarista',7),('servicos','jardineiro','Jardineiro',8),('servicos','ar-condicionado','Ar-condicionado',9),
('servicos','academia','Academia',10),('servicos','outros','Outros serviços',99),
('comercio','padaria','Padaria',1),('comercio','mercadinho','Mercadinho',2),('comercio','vestuario','Vestuário',3),
('comercio','posto-de-combustivel','Posto de combustível',4);

CREATE TABLE public.site_pages (
  slug text PRIMARY KEY,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_pages TO anon;
GRANT SELECT, UPDATE ON public.site_pages TO authenticated;
GRANT ALL ON public.site_pages TO service_role;
ALTER TABLE public.site_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads pages" ON public.site_pages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin updates pages" ON public.site_pages FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.site_pages (slug, title, body) VALUES
('termos','Termos de Uso', E'O Encontre na Rota é um guia que divulga negócios da Rota Ecológica dos Milagres. As informações de cada estabelecimento são de responsabilidade do próprio comerciante.\n\nAo cadastrar um negócio, você declara ter autorização para divulgá-lo e que os dados e fotos são verdadeiros. Cadastros podem ser revisados, reprovados ou removidos pela administração.\n\nAvaliações devem refletir experiências reais e respeitosas. Conteúdo ofensivo pode ser removido.'),
('privacidade','Política de Privacidade', E'Coletamos apenas os dados necessários: e-mail e nome da conta, dados dos negócios cadastrados e contagens anônimas de visualizações e cliques.\n\nNão vendemos seus dados. Você pode pedir a exclusão da sua conta a qualquer momento pelo WhatsApp de suporte.');