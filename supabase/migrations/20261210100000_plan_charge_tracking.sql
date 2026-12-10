-- Registra quando a cobrança da assinatura atual foi enviada pelo administrador.
alter table public.business_plan_subscriptions
  add column if not exists charge_sent_at timestamptz;
