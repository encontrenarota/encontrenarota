CREATE TABLE public.site_branding (
 slot text PRIMARY KEY CHECK (slot IN ('header', 'footer')),
 url text NOT NULL,
 storage_path text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_branding TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_branding TO authenticated;
GRANT ALL ON public.site_branding TO service_role;
ALTER TABLE public.site_branding ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads branding" ON public.site_branding FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin manages branding" ON public.site_branding FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin uploads branding" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'site-branding' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin reads branding files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'site-branding' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin deletes branding files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'site-branding' AND public.has_role(auth.uid(), 'admin'));