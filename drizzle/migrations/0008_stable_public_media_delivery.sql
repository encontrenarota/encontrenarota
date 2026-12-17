-- O site entrega as imagens depois de verificar sua visibilidade; não são mais necessários links públicos do armazenamento.
DROP POLICY IF EXISTS "Public reads published business photo files" ON storage.objects;
DROP POLICY IF EXISTS "Public reads current branding files" ON storage.objects;
DROP FUNCTION IF EXISTS public.is_published_photo_path(text);
DROP FUNCTION IF EXISTS public.is_current_branding_path(text);

CREATE POLICY "Admin reads business photo files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'business-photos' AND public.has_role(auth.uid(), 'admin'));