// Dataåtkomst för adminsidan Kundchatt (Anders). Läser rapporter, samtal och
// meddelanden via den inloggade admin-sessionen; RLS-läspolicys på databasnivå
// kräver admin-e-posten (migration 20261212150000_kundchatt_admin.sql), så
// alla andra får tomt svar.
import { supabase } from "@/integrations/supabase/client";

/** Samma form som ReportStats i supabase/functions/_shared/chat/reports.ts. */
export interface ChatReportStats {
  conversations: number;
  customerMessages: number;
  orderLookups: number;
  escalations: number;
  locales: Record<string, number>;
  countries: Record<string, number>;
  topProducts: Array<[string, number]>;
  tokens: { input: number; output: number; cacheRead: number; cacheWrite: number };
}

export interface ChatReport {
  id: string;
  kind: "daily" | "weekly";
  periodStart: string;
  periodEnd: string;
  stats: ChatReportStats;
  report: string;
}

export interface ChatConversation {
  id: string;
  startedAt: string;
  lastMessageAt: string;
  locale: string;
  country: string | null;
  pagePath: string | null;
  messageCount: number;
  productsShown: string[];
  orderLookups: number;
  escalated: boolean;
  cleared: boolean;
  tokens: number;
}

export interface ChatCardSummary {
  type: string;
  label: string;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  cards: ChatCardSummary[];
}

const EMPTY_STATS: ChatReportStats = {
  conversations: 0, customerMessages: 0, orderLookups: 0, escalations: 0,
  locales: {}, countries: {}, topProducts: [], tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
};

export async function fetchChatReports(limit = 40): Promise<ChatReport[]> {
  const { data, error } = await supabase
    .from("chat_reports")
    .select("id, kind, period_start, period_end, stats, report")
    .order("period_start", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    kind: r.kind === "weekly" ? "weekly" : "daily",
    periodStart: r.period_start,
    periodEnd: r.period_end,
    stats: { ...EMPTY_STATS, ...((r.stats ?? {}) as Partial<ChatReportStats>) },
    report: r.report ?? "",
  }));
}

export async function fetchChatConversations(days = 30, limit = 300): Promise<ChatConversation[]> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data, error } = await supabase
    .from("chat_conversations")
    .select("id, started_at, last_message_at, locale, country, page_path, message_count, products_shown, order_lookups, escalated, cleared_at, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens")
    .gte("last_message_at", since)
    .order("last_message_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((c) => ({
    id: c.id,
    startedAt: c.started_at,
    lastMessageAt: c.last_message_at,
    locale: c.locale,
    country: c.country,
    pagePath: c.page_path,
    messageCount: c.message_count,
    productsShown: c.products_shown ?? [],
    orderLookups: c.order_lookups,
    escalated: c.escalated,
    cleared: !!c.cleared_at,
    tokens: c.input_tokens + c.output_tokens + c.cache_read_tokens + c.cache_write_tokens,
  }));
}

/** Kort beskrivning av korten och formulären som visades med ett svar. */
export function summarizeCards(cards: unknown): ChatCardSummary[] {
  if (!Array.isArray(cards)) return [];
  const out: ChatCardSummary[] = [];
  for (const c of cards as Array<Record<string, unknown>>) {
    if (c?.type === "products" && Array.isArray(c.items)) {
      const names = (c.items as Array<Record<string, unknown>>).map((i) => String(i.handle ?? i.title ?? "")).filter(Boolean);
      out.push({ type: "products", label: `Produktkort: ${names.join(", ")}` });
    } else if (c?.type === "order") {
      out.push({ type: "order", label: `Orderstatus ${String(c.name ?? "")}: ${String(c.stage ?? "")}`.trim() });
    } else if (c?.type === "contact_form") {
      out.push({ type: "contact_form", label: `Kundtjänstformulär (${String(c.topic ?? "other")})` });
    } else if (c?.type === "cancel_offer") {
      out.push({ type: "cancel_offer", label: `Avbokningsruta ${String(c.name ?? "")}`.trim() });
    } else if (c?.type === "cancel_result") {
      out.push({ type: "cancel_result", label: `Avbokning ${String(c.name ?? "")}: ${CANCEL_STATUS[String(c.outcome)] ?? String(c.outcome ?? "")}` });
    }
  }
  return out;
}

export async function fetchChatMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from("chat_messages")
    .select("id, role, content, cards, created_at")
    .eq("conversation_id", conversationId)
    .order("id", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((m) => ({
    id: m.id,
    role: m.role === "user" ? "user" : "assistant",
    content: m.content,
    createdAt: m.created_at,
    cards: summarizeCards(m.cards),
  }));
}

/** Siffror för samtal som hade aktivitet de senaste `days` dagarna. */
export function recentTotals(convs: ChatConversation[], days: number, now = Date.now()) {
  const since = now - days * 86_400_000;
  const list = convs.filter((c) => new Date(c.lastMessageAt).getTime() >= since);
  const locales: Record<string, number> = {};
  for (const c of list) locales[c.locale] = (locales[c.locale] ?? 0) + 1;
  return {
    conversations: list.length,
    customerMessages: list.reduce((s, c) => s + Math.ceil(c.messageCount / 2), 0),
    orderLookups: list.reduce((s, c) => s + c.orderLookups, 0),
    escalations: list.filter((c) => c.escalated).length,
    tokens: list.reduce((s, c) => s + c.tokens, 0),
    locales: Object.entries(locales).sort((a, b) => b[1] - a[1]),
  };
}

export interface ChatTicket {
  id: string;
  createdAt: string;
  topic: string;
  name: string;
  email: string;
  message: string;
  transcript: string | null;
  locale: string | null;
  country: string | null;
  emailStatus: "pending" | "sent" | "failed" | "skipped";
  emailError: string | null;
  /** Ordernummer från formuläret (#1384), om kunden angav ett. */
  orderNumber: string | null;
}

interface TicketRow {
  id: string;
  created_at: string;
  topic: string;
  name: string;
  email: string;
  message: string;
  transcript: string | null;
  locale: string | null;
  country: string | null;
  email_status: string;
  email_error: string | null;
  order_number?: string | null;
}

type UntypedQuery<R> = {
  select: (cols: string) => UntypedQuery<R>;
  order: (col: string, opts: { ascending: boolean }) => UntypedQuery<R>;
  limit: (n: number) => Promise<{ data: R[] | null; error: { message: string } | null }>;
};

/** Tabeller som ännu inte finns i den genererade Database-typen. */
function untyped<R>(table: string): UntypedQuery<R> {
  return (supabase as unknown as { from: (t: string) => UntypedQuery<R> }).from(table);
}

/** Ärenden från formuläret i chatten (tabellen chat_tickets, migration 20261212170000). */
export async function fetchChatTickets(limit = 50): Promise<ChatTicket[]> {
  // Tabellen finns ännu inte i den genererade Database-typen, därav den otypade vyn av klienten.
  const table = untyped<TicketRow>("chat_tickets");
  const { data, error } = await table
    // Alla kolumner, så att sidan fungerar även innan kolumnen order_number finns.
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((t) => ({
    id: t.id,
    createdAt: t.created_at,
    topic: t.topic,
    name: t.name,
    email: t.email,
    message: t.message,
    transcript: t.transcript,
    locale: t.locale,
    country: t.country,
    emailStatus: (["pending", "sent", "failed", "skipped"].includes(t.email_status) ? t.email_status : "pending") as ChatTicket["emailStatus"],
    emailError: t.email_error,
    orderNumber: t.order_number ?? null,
  }));
}


/** Svenska namn på avbokningarnas status (tabellen chat_cancellations). */
export const CANCEL_STATUS: Record<string, string> = {
  offered: "Erbjuden, inte bekräftad",
  processing: "Pågår",
  cancelled: "Avbokad",
  pending: "Kräver åtgärd",
  too_late: "För sent, redan i tryck",
  already_cancelled: "Redan avbokad",
  expired: "Tiden gick ut",
  kept: "Kunden behöll ordern",
  error: "Misslyckades",
};

export interface ChatCancellation {
  id: string;
  createdAt: string;
  orderName: string;
  status: string;
  gelatoStatus: string | null;
  gelatoResult: string | null;
  shopifyResult: string | null;
  error: string | null;
  emailStatus: string | null;
}

interface CancellationRow {
  id: string;
  created_at: string;
  order_name: string;
  status: string;
  gelato_status: string | null;
  gelato_result: string | null;
  shopify_result: string | null;
  error: string | null;
  email_status: string | null;
}

/** Avbokningar i chatten (tabellen chat_cancellations, migration 20261212210000). */
export async function fetchChatCancellations(limit = 30): Promise<ChatCancellation[]> {
  const { data, error } = await untyped<CancellationRow>("chat_cancellations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((c) => ({
    id: c.id,
    createdAt: c.created_at,
    orderName: c.order_name,
    status: c.status,
    gelatoStatus: c.gelato_status,
    gelatoResult: c.gelato_result,
    shopifyResult: c.shopify_result,
    error: c.error,
    emailStatus: c.email_status,
  }));
}
