CREATE POLICY "Admin uploads business photo files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'business-photos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin deletes business photo files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'business-photos' AND public.has_role(auth.uid(), 'admin'));