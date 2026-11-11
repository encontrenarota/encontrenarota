DROP POLICY IF EXISTS "Public reads replies" ON public.review_replies;
CREATE POLICY "Read replies of visible businesses" ON public.review_replies FOR SELECT TO anon, authenticated
USING (public.is_business_published(business_id) OR public.is_business_owner(business_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));