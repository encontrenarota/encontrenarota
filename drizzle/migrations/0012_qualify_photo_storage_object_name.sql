DROP POLICY IF EXISTS "Owners read business photo files" ON storage.objects;
DROP POLICY IF EXISTS "Owners upload business photo files" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete business photo files" ON storage.objects;
CREATE POLICY "Owners read business photo files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'business-photos' AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id::text = (storage.foldername(objects.name))[2] AND b.owner_id = (select auth.uid())));
CREATE POLICY "Owners upload business photo files" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'business-photos' AND (storage.foldername(objects.name))[1] = (select auth.uid())::text AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id::text = (storage.foldername(objects.name))[2] AND b.owner_id = (select auth.uid())));
CREATE POLICY "Owners delete business photo files" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'business-photos' AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id::text = (storage.foldername(objects.name))[2] AND b.owner_id = (select auth.uid())));