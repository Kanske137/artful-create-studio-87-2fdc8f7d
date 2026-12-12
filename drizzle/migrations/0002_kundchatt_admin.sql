-- Kundchatten (Anders): läsrätt för adminsidan /admin/kundchatt.
--
-- Samma modell som Analytics (20260721120000_admin_read_policies.sql): bara
-- inloggad admin med e-posten akram@arthena.se kan läsa, bundet på
-- databasnivå. Kunder och anonyma besökare kan fortfarande inte läsa något;
-- chattfunktionen skriver med service role som tidigare.
-- Måste hållas i synk med ADMIN_EMAILS i src/lib/admin-auth.ts.

grant select on public.chat_reports to authenticated;
grant select on public.chat_conversations to authenticated;
grant select on public.chat_messages to authenticated;

drop policy if exists "admin_read_chat_reports" on public.chat_reports;
create policy "admin_read_chat_reports" on public.chat_reports
  for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'akram@arthena.se');

drop policy if exists "admin_read_chat_conversations" on public.chat_conversations;
create policy "admin_read_chat_conversations" on public.chat_conversations
  for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'akram@arthena.se');

drop policy if exists "admin_read_chat_messages" on public.chat_messages;
create policy "admin_read_chat_messages" on public.chat_messages
  for select to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'akram@arthena.se');

-- Rapportlistan sorteras på period.
create index if not exists chat_reports_period_idx on public.chat_reports (kind, period_start desc);
-- Rapporterna hämtar dagens meddelanden efter tid.
create index if not exists chat_messages_created_idx on public.chat_messages (created_at);
