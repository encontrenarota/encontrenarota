CREATE OR REPLACE FUNCTION public.lock_review_business()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.business_id IS DISTINCT FROM OLD.business_id OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot move a review';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS lock_review_business ON public.reviews;
CREATE TRIGGER lock_review_business BEFORE UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.lock_review_business();

CREATE OR REPLACE FUNCTION public.is_published_photo_path(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.business_photos p JOIN public.businesses b ON b.id = p.business_id
    WHERE p.storage_path = _path AND b.status = 'publicado')
$$;
CREATE POLICY "Public reads published business photo files" ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'business-photos' AND public.is_published_photo_path(name));

DROP POLICY IF EXISTS "Anyone registers interest" ON public.plan_interests;
CREATE POLICY "Anyone registers valid interest" ON public.plan_interests FOR INSERT TO anon, authenticated
WITH CHECK (
  char_length(btrim(name)) BETWEEN 1 AND 120
  AND char_length(email) <= 254 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  AND (whatsapp IS NULL OR char_length(whatsapp) <= 30)
  AND plan IN ('gratuito','destaque','premium')
);