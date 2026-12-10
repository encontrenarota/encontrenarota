-- Versões específicas dos banners comerciais para desktop e mobile.
alter table public.commercial_banners
  add column if not exists mobile_image_url text,
  add column if not exists mobile_storage_path text;
