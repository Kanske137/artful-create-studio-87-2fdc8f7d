-- Kundchatten: kunden avbokar själv en order som inte har gått till tryck.
--
-- Anders kontrollerar ordern hos Gelato och sparar ett erbjudande här, som gäller
-- i 15 minuter. Först när kunden trycker på knappen i chatten avbokar edge-funktionen
-- chat ordern hos Gelato och sedan i Shopify (full återbetalning, Shopify mejlar kunden).
-- Bara service role skriver; admin (akram@arthena.se) kan läsa på /admin/kundchatt.

create table if not exists public.chat_cancellations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  conversation_id uuid references public.chat_conversations(id) on delete set null,
  visitor_hash text,
  order_name text not null,
  shopify_order_id text,
  gelato_order_id text,
  -- Gelatos status när avbokningen erbjöds.
  gelato_status text,
  status text not null default 'offered'
    check (status in ('offered', 'processing', 'cancelled', 'pending', 'too_late', 'already_cancelled', 'expired', 'kept', 'error')),
  expires_at timestamptz not null,
  confirmed_at timestamptz,
  finished_at timestamptz,
  gelato_result text,
  shopify_result text,
  error text,
  email_status text
);

create index if not exists chat_cancellations_created_idx on public.chat_cancellations (created_at desc);
create index if not exists chat_cancellations_visitor_idx on public.chat_cancellations (visitor_hash, order_name);

alter table public.chat_cancellations enable row level security;

grant select on public.chat_cancellations to authenticated;

drop policy if exists "admin_read_chat_cancellations" on public.chat_cancellations;
create policy "admin_read_chat_cancellations" on public.chat_cancellations
  for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'akram@arthena.se');

-- Raderas efter 90 dagar, som chattarna. Shopify och Gelato har egna uppgifter om avbokningen.
do $$
begin
  perform cron.unschedule('arthena-chat-cancellations-retention');
exception when others then
  null;
end
$$;

select cron.schedule(
  'arthena-chat-cancellations-retention',
  '55 2 * * *',
  $cron$
  delete from public.chat_cancellations where created_at < now() - interval '90 days';
  $cron$
);
