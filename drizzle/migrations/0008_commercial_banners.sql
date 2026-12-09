-- Banners comerciais da página inicial, com pagamento e validade controlados manualmente.
create table if not exists public.commercial_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null default 'outros',
  image_url text not null,
  storage_path text,
  target_url text not null,
  whatsapp text,
  position integer not null default 1,
  starts_at date not null default current_date,
  expires_at date not null,
  amount numeric(10,2),
  paid_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'active', 'paused', 'expired')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint commercial_banners_dates_check check (expires_at >= starts_at),
  constraint commercial_banners_position_check check (position between 1 and 99)
);

create index if not exists commercial_banners_public_idx
  on public.commercial_banners (status, starts_at, expires_at, position);

alter table public.commercial_banners enable row level security;
grant select on public.commercial_banners to anon, authenticated;
grant insert, update, delete on public.commercial_banners to authenticated;
grant all on public.commercial_banners to service_role;

drop policy if exists "Public can view current commercial banners" on public.commercial_banners;
create policy "Public can view current commercial banners"
  on public.commercial_banners for select to anon, authenticated
  using (status = 'active' and starts_at <= (now() at time zone 'America/Maceio')::date and expires_at >= (now() at time zone 'America/Maceio')::date);

drop policy if exists "Admins manage commercial banners" on public.commercial_banners;
create policy "Admins manage commercial banners"
  on public.commercial_banners for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Bucket público apenas para leitura das imagens; somente administradores podem enviar ou excluir.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('commercial-banners', 'commercial-banners', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public can view commercial banner images" on storage.objects;
create policy "Public can view commercial banner images"
  on storage.objects for select to public
  using (bucket_id = 'commercial-banners');

drop policy if exists "Admins manage commercial banner images" on storage.objects;
create policy "Admins manage commercial banner images"
  on storage.objects for all to authenticated
  using (bucket_id = 'commercial-banners' and public.has_role(auth.uid(), 'admin'))
  with check (bucket_id = 'commercial-banners' and public.has_role(auth.uid(), 'admin'));

-- Três exemplos iniciais para preencher o carrossel. Podem ser editados ou removidos no painel.
insert into public.commercial_banners
  (id, title, description, category, image_url, target_url, position, starts_at, expires_at, status, is_demo)
values
  ('a1000000-0000-4000-8000-000000000001', 'Sua pousada em destaque na Rota', 'Mostre sua hospedagem para quem está planejando viajar.', 'hospedagem', 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1600&q=85', '/planos', 1, current_date, current_date + 3650, 'active', true),
  ('a1000000-0000-4000-8000-000000000002', 'Seu imóvel pode estar aqui', 'Espaço para imobiliárias divulgarem imóveis à venda.', 'imoveis', 'https://images.unsplash.com/photo-1600595220890-5e3d5a3c1c7b?auto=format&fit=crop&w=1600&q=85', '/planos', 2, current_date, current_date + 3650, 'active', true),
  ('a1000000-0000-4000-8000-000000000003', 'Divulgue sua casa de temporada', 'Apresente sua casa para quem busca descansar na região.', 'temporada', 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1600&q=85', '/planos', 3, current_date, current_date + 3650, 'active', true)
on conflict (id) do nothing;

create or replace function public.expire_commercial_banners()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare affected integer;
begin
  update public.commercial_banners
     set status = 'expired', updated_at = now()
   where status = 'active' and expires_at < (now() at time zone 'America/Maceio')::date;
  get diagnostics affected = row_count;
  return affected;
end;
$$;

revoke all on function public.expire_commercial_banners() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
      from cron.job
     where jobname = 'expire-commercial-banners';
    perform cron.schedule(
      'expire-commercial-banners',
      '10 3 * * *',
      'select public.expire_commercial_banners();'
    );
  end if;
exception when undefined_table or undefined_function then
  raise notice 'pg_cron indisponível: agende expire_commercial_banners() no Supabase.';
end $$;
