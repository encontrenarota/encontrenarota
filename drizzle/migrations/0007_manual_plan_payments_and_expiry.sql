-- Controle manual de planos, pagamentos Pix e vencimentos.
create table if not exists public.business_plan_subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  plan text not null check (plan in ('destaque','premium')),
  amount numeric(10,2),
  whatsapp text,
  paid_at timestamptz not null default now(),
  expires_at date not null,
  created_at timestamptz not null default now()
);

create index if not exists business_plan_subscriptions_due_idx
  on public.business_plan_subscriptions (expires_at);
create index if not exists business_plan_subscriptions_business_idx
  on public.business_plan_subscriptions (business_id, created_at desc);

alter table public.business_plan_subscriptions enable row level security;
grant select, insert, update, delete on public.business_plan_subscriptions to authenticated;
grant all on public.business_plan_subscriptions to service_role;

drop policy if exists "Admins manage plan subscriptions" on public.business_plan_subscriptions;
create policy "Admins manage plan subscriptions"
  on public.business_plan_subscriptions for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Expira somente anúncios com assinatura paga registrada e vencida.
create or replace function public.expire_business_plan_subscriptions()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare affected integer;
begin
  update public.businesses b
     set status = 'em_analise',
         rejection_reason = 'Plano vencido. Aguardando confirmação de renovação.'
   where b.status = 'publicado'
     and exists (
       select 1 from public.business_plan_subscriptions s
        where s.business_id = b.id
          and s.expires_at < current_date
          and s.created_at = (
            select max(s2.created_at)
              from public.business_plan_subscriptions s2
             where s2.business_id = b.id
          )
     );
  get diagnostics affected = row_count;
  return affected;
end;
$$;

-- Ativa o agendamento diário pelo pg_cron (disponível no Supabase).
create extension if not exists pg_cron with schema pg_catalog;

do $
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
      from cron.job
     where jobname = 'expire-business-plan-subscriptions';
    perform cron.schedule(
      'expire-business-plan-subscriptions',
      '5 3 * * *',
      'select public.expire_business_plan_subscriptions();'
    );
  end if;
exception when undefined_table or undefined_function then
  raise notice 'pg_cron indisponível: agende expire_business_plan_subscriptions() no Supabase.';
end $$;
