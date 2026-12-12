-- Kundchatten på arthena.se (12 dec 2026).
--
-- Tabellerna nås bara av edge-funktionen `chat` (service role). RLS är på
-- utan policyer, så anon/authenticated kan varken läsa eller skriva.
--
--   chat_conversations  en konversation per webbläsare och tillfälle. Kunden
--                       identifieras bara av sha256 av en slumpad nyckel i
--                       webbläsaren (visitor_hash), aldrig av namn eller IP.
--   chat_messages       meddelandena, inklusive produktkort och verktygssteg.
--   chat_knowledge      butikens kunskapsbas (produkter, sidor, villkor) som
--                       funktionen läser in från Shopify högst en gång per dygn.
--   chat_rate           räknare för spärrar (meddelanden per dag, orderuppslag
--                       per timme).
--   chat_reports        dagliga och veckovisa rapporter (byggs i nästa steg).
--
-- Gallring: konversationer raderas 90 dagar efter senaste meddelandet (pg_cron,
-- ren SQL, inga hemligheter i migrationen).

create table if not exists public.chat_conversations (
  id               uuid primary key default gen_random_uuid(),
  visitor_hash     text,
  locale           text not null default 'sv',
  country          text,
  page_path        text,
  model            text,
  started_at       timestamptz not null default now(),
  last_message_at  timestamptz not null default now(),
  message_count    integer not null default 0,
  input_tokens     integer not null default 0,
  output_tokens    integer not null default 0,
  cache_read_tokens   integer not null default 0,
  cache_write_tokens  integer not null default 0,
  products_shown   text[] not null default '{}',
  order_lookups    integer not null default 0,
  escalated        boolean not null default false,
  cleared_at       timestamptz
);

create index if not exists chat_conversations_visitor_idx
  on public.chat_conversations (visitor_hash, last_message_at desc);
create index if not exists chat_conversations_started_idx
  on public.chat_conversations (started_at desc);

create table if not exists public.chat_messages (
  id               bigint generated always as identity primary key,
  conversation_id  uuid not null references public.chat_conversations(id) on delete cascade,
  role             text not null check (role in ('user', 'assistant')),
  -- Texten som visas i chatten.
  content          text not null default '',
  -- Kort och formulär som visades med svaret (produktkort, orderstatus, ärendeformulär).
  cards            jsonb,
  -- Hela svaret i Claude-format (text, tool_use, tool_result) så att samtalet
  -- kan fortsätta med samma sammanhang.
  api_content      jsonb,
  created_at       timestamptz not null default now()
);

create index if not exists chat_messages_conversation_idx
  on public.chat_messages (conversation_id, id);

create table if not exists public.chat_knowledge (
  key         text primary key,
  content     jsonb not null,
  updated_at  timestamptz not null default now()
);

create table if not exists public.chat_rate (
  bucket      text primary key,
  count       integer not null default 0,
  expires_at  timestamptz not null
);

create table if not exists public.chat_reports (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('daily', 'weekly')),
  period_start  timestamptz not null,
  period_end    timestamptz not null,
  stats         jsonb not null default '{}'::jsonb,
  report        text not null default '',
  created_at    timestamptz not null default now(),
  unique (kind, period_start)
);

alter table public.chat_conversations enable row level security;
alter table public.chat_messages      enable row level security;
alter table public.chat_knowledge     enable row level security;
alter table public.chat_rate          enable row level security;
alter table public.chat_reports       enable row level security;

-- Räknar ett försök i en spärr-hink och svarar om det fortfarande är tillåtet.
-- Atomiskt, så samtidiga anrop kan inte smita förbi taket.
create or replace function public.chat_rate_hit(p_bucket text, p_max integer, p_ttl_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  c integer;
begin
  insert into public.chat_rate as r (bucket, count, expires_at)
  values (p_bucket, 1, now() + make_interval(secs => p_ttl_seconds))
  on conflict (bucket) do update set
    count = case when r.expires_at < now() then 1 else r.count + 1 end,
    expires_at = case when r.expires_at < now()
      then now() + make_interval(secs => p_ttl_seconds)
      else r.expires_at end
  returning r.count into c;
  return c <= p_max;
end;
$$;

revoke all on function public.chat_rate_hit(text, integer, integer) from public;
revoke all on function public.chat_rate_hit(text, integer, integer) from anon, authenticated;

-- Räknar upp en konversations nyckeltal i ett enda anrop.
create or replace function public.chat_conversation_touch(
  p_id uuid,
  p_messages integer,
  p_input integer,
  p_output integer,
  p_cache_read integer,
  p_cache_write integer,
  p_products text[],
  p_order_lookups integer,
  p_model text
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.chat_conversations set
    last_message_at = now(),
    message_count = message_count + p_messages,
    input_tokens = input_tokens + p_input,
    output_tokens = output_tokens + p_output,
    cache_read_tokens = cache_read_tokens + p_cache_read,
    cache_write_tokens = cache_write_tokens + p_cache_write,
    products_shown = (
      select coalesce(array_agg(distinct p), '{}')
      from unnest(products_shown || coalesce(p_products, '{}')) as p
    ),
    order_lookups = order_lookups + p_order_lookups,
    model = coalesce(p_model, model)
  where id = p_id;
$$;

revoke all on function public.chat_conversation_touch(uuid, integer, integer, integer, integer, integer, text[], integer, text) from public;
revoke all on function public.chat_conversation_touch(uuid, integer, integer, integer, integer, integer, text[], integer, text) from anon, authenticated;

-- Nattlig gallring kl 02:45: chattar äldre än 90 dagar och utgångna spärrar.
create extension if not exists pg_cron;

do $$
begin
  perform cron.unschedule('arthena-chat-retention');
exception when others then
  null;
end
$$;

select cron.schedule(
  'arthena-chat-retention',
  '45 2 * * *',
  $cron$
  delete from public.chat_conversations where last_message_at < now() - interval '90 days';
  delete from public.chat_rate where expires_at < now() - interval '1 day';
  $cron$
);
