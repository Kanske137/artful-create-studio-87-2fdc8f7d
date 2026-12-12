-- Kundchatten (Anders): ärenden från formuläret i chatten.
--
-- Shopifys kontaktformulär går inte att skicka från chatten (robotskyddet
-- stoppar det). Ärendet sparas därför här och mejlas till info@arthena.se
-- av edge-funktionen chat (via Resend, när RESEND_API_KEY finns).
-- Bara service role skriver; admin (akram@arthena.se) kan läsa på /admin/kundchatt.

create table if not exists public.chat_tickets (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  conversation_id uuid references public.chat_conversations(id) on delete set null,
  visitor_hash text,
  locale text,
  country text,
  topic text not null default 'other'
    check (topic in ('damage', 'custom_order', 'order_change', 'payment', 'other')),
  name text not null,
  email text not null,
  message text not null,
  transcript text,
  email_status text not null default 'pending'
    check (email_status in ('pending', 'sent', 'failed', 'skipped')),
  email_error text
);

create index if not exists chat_tickets_created_idx on public.chat_tickets (created_at desc);

alter table public.chat_tickets enable row level security;

grant select on public.chat_tickets to authenticated;

drop policy if exists "admin_read_chat_tickets" on public.chat_tickets;
create policy "admin_read_chat_tickets" on public.chat_tickets
  for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'akram@arthena.se');

-- Ärendena raderas efter 90 dagar, som chattarna. Ren SQL, inga hemligheter.
do $$
begin
  perform cron.unschedule('arthena-chat-tickets-retention');
exception when others then
  null;
end
$$;

select cron.schedule(
  'arthena-chat-tickets-retention',
  '50 2 * * *',
  $cron$
  delete from public.chat_tickets where created_at < now() - interval '90 days';
  $cron$
);
