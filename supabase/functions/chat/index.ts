// Kundchatten på arthena.se (edge-funktion).
//
// Anropas av chattwidgeten i temat (assets/arthena-chat.js) utan inloggning,
// därför verify_jwt = false i supabase/config.toml. Skydd: tillåtna origins,
// spärrar per webbläsare och IP, längdtak och utgiftstak i Claude-kontot.
//
// Åtgärder (POST, JSON med "action"):
//   history    senaste konversationen för webbläsarens nyckel
//   send       kundens meddelande → Claudes svar (text, produktkort, orderkort, formulär)
//   clear      kunden rensar chatten (kopplas loss från nyckeln, raderas efter 90 dagar)
//   escalated  kunden har skickat ärendeformuläret (äldre widget)
//   ticket     ärendeformuläret: sparas och mejlas till kundtjänsten (bilder som bilagor)
//   cancel     kunden bekräftar (eller avböjer) avbokningen i rutan från cancel_order:
//              avbokar hos Gelato och sedan i Shopify med full återbetalning
//
// Hemligheter: ANTHROPIC_API_KEY (krävs), CHAT_MODEL (valfri, standard Haiku 5.5),
// SHOPIFY_STOREFRONT_ACCESS_TOKEN (finns), Shopify Admin via _shared/shopify-admin.ts,
// GELATO_API_KEY (finns, för avbokning), RESEND_API_KEY (mejl till kundtjänsten).

import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { shopifyAdmin, getShopifyDomain } from "../_shared/shopify-admin.ts";
import { cancelGelatoGroup, checkGelatoGroup, type GroupCancel } from "../_shared/gelato-orders.ts";
import { mailFrom, mailTo, sendInternalMail } from "../_shared/internal-mail.ts";
import {
  CANCEL_OFFER_MINUTES, cancelEmail, cancelNote, cancelPrecheck, cancelToolFacts, confirmOutcome,
  shouldCancelInShopify,
  type CancelOfferPart, type CancelOutcome, type CancelResultPart, type CancelToolState, type ShopifyCancel,
} from "../_shared/chat/cancel.ts";
import {
  clip, formatMoney, htmlToText, isSafeHandle, normalizeOrderNumber, redactForLog,
  toChatLocale, toCountry, toRootUrl, type ChatLocale,
} from "../_shared/chat/text.ts";
import {
  buildKnowledgeText, formatLocalTitles, formatPriceTable, KNOWLEDGE_VERSION, knowledgeIsStale, occasionName,
  shippingFor,
  type KArticle, type KCollection, type KDiscount, type KPage, type KPolicy, type KProduct,
  type PriceVariant, type StoreKnowledge,
} from "../_shared/chat/knowledge.ts";
import {
  buildMarketContext, CHAT_TOOLS, RULES, sanitizeReplyLinks, type LinkIndex,
} from "../_shared/chat/prompt.ts";
import { orderCard, orderFactsForModel, verifyOrder, type OrderRow } from "../_shared/chat/orders.ts";
import {
  checkTicket, ticketEmail, ticketTranscript, type TicketEmail, type TicketImage, type TranscriptLine,
} from "../_shared/chat/tickets.ts";
import {
  duePeriods, REPORT_PROMPT, reportStats, reportTranscript,
  type ConvRow, type MsgRow, type ReportPeriod,
} from "../_shared/chat/reports.ts";

const MODEL = Deno.env.get("CHAT_MODEL") || "claude-haiku-5-5";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const SF_VERSION = "2025-07";
const MAX_MESSAGE_CHARS = 800;
const MAX_HISTORY = 16;
const MAX_TOOL_ROUNDS = 4;
const LIMITS = { visitorPerDay: 40, ipPerDay: 150, orderLookupsPerHour: 6, ticketsPerDay: 5, ticketsPerIpPerDay: 20 };
/** Tak för svaret inklusive Claudes tänkande (Haiku 5.5 tänker som standard och det räknas in). */
const MAX_OUTPUT_TOKENS = 4096;
const MAX_BODY_BYTES = 17 * 1024 * 1024;
const LANG_CODE: Record<ChatLocale, string> = { sv: "SV", en: "EN", da: "DA", fi: "FI", de: "DE", fr: "FR" };
const PRICE_PRODUCT = "designa-din-egen-tavla";

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?arthena\.se$/,
  /^https:\/\/wdxugd-yq\.myshopify\.com$/,
  /^https:\/\/[a-z0-9-]+\.shopifypreview\.com$/,
  /^http:\/\/localhost(:\d+)?$/,
];

// ---------------------------------------------------------------------------
// HTTP

function corsFor(origin: string): Record<string, string> {
  const ok = ALLOWED_ORIGINS.some((r) => r.test(origin));
  return {
    "Access-Control-Allow-Origin": ok ? origin : "https://www.arthena.se",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function db(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

async function rateHit(sb: SupabaseClient, bucket: string, max: number, ttl: number): Promise<boolean> {
  const { data, error } = await sb.rpc("chat_rate_hit", { p_bucket: bucket, p_max: max, p_ttl_seconds: ttl });
  if (error) {
    console.warn("[chat] rate check failed", error.message);
    return true; // Spärren får inte stoppa kunder om databasen hickar.
  }
  return data === true;
}

function background(p: Promise<unknown>) {
  const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(p);
  else p.catch(() => {});
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = corsFor(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, code: "method" }, 405, cors);
  if (origin && !ALLOWED_ORIGINS.some((r) => r.test(origin))) {
    return json({ ok: false, code: "origin" }, 403, cors);
  }

  // Ärenden kan ha upp till 5 bilder (högst 12 MB totalt, ca 16 MB som base64).
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return json({ ok: false, code: "too_large" }, 413, cors);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, code: "bad_request" }, 400, cors);
  }
  const key = String(body.key ?? "");
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(key)) return json({ ok: false, code: "bad_key" }, 400, cors);
  const visitor = await sha256(`arthena-chat:${key}`);
  const sb = db();

  try {
    switch (body.action) {
      case "history":
        return json(await history(sb, visitor), 200, cors);
      case "clear":
        await sb.from("chat_conversations")
          .update({ visitor_hash: null, cleared_at: new Date().toISOString() })
          .eq("visitor_hash", visitor);
        return json({ ok: true }, 200, cors);
      case "escalated":
        if (typeof body.conversationId === "string") {
          await sb.from("chat_conversations").update({ escalated: true })
            .eq("id", body.conversationId).eq("visitor_hash", visitor);
        }
        return json({ ok: true }, 200, cors);
      case "send":
        return json(await send(sb, visitor, body, req), 200, cors);
      case "ticket":
        return json(await ticket(sb, visitor, body, req), 200, cors);
      case "cancel":
        return json(await confirmCancel(sb, visitor, body), 200, cors);
      default:
        return json({ ok: false, code: "bad_action" }, 400, cors);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[chat] error", redactForLog(msg).slice(0, 400));
    return json({ ok: false, code: msg === "no_api_key" ? "unavailable" : "error" }, 200, cors);
  }
});

// ---------------------------------------------------------------------------
// Historik

type Part =
  | { type: "text"; text: string }
  | { type: "products"; items: ProductCard[] }
  | ReturnType<typeof orderCard>
  | { type: "contact_form"; topic: string; summary: string; orderNumber?: string }
  | CancelOfferPart
  | CancelResultPart;

interface ProductCard {
  handle: string;
  title: string;
  image: string | null;
  imageAlt: string;
  price: string;
  url: string;
}

async function latestConversation(sb: SupabaseClient, visitor: string) {
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const { data } = await sb.from("chat_conversations")
    .select("id")
    .eq("visitor_hash", visitor)
    .is("cleared_at", null)
    .gte("last_message_at", since)
    .order("last_message_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.id as string | undefined;
}

async function history(sb: SupabaseClient, visitor: string) {
  const id = await latestConversation(sb, visitor);
  if (!id) return { ok: true, conversationId: null, messages: [] };
  const { data } = await sb.from("chat_messages")
    .select("role, content, cards")
    .eq("conversation_id", id)
    .order("id", { ascending: true })
    .limit(200);
  const messages = (data ?? []).map((m) => ({
    role: m.role,
    parts: Array.isArray(m.cards) && m.cards.length ? m.cards : [{ type: "text", text: m.content }],
  }));
  return { ok: true, conversationId: id, messages };
}

// ---------------------------------------------------------------------------
// Skicka meddelande

async function send(sb: SupabaseClient, visitor: string, body: Record<string, unknown>, req: Request) {
  const text = String(body.message ?? "").trim();
  if (!text) return { ok: false, code: "empty" };
  if (text.length > MAX_MESSAGE_CHARS) return { ok: false, code: "too_long" };

  const day = new Date().toISOString().slice(0, 10);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = (await sha256(`${ip}:${day}`)).slice(0, 24);
  if (!(await rateHit(sb, `msg:${visitor}:${day}`, LIMITS.visitorPerDay, 86400)) ||
      !(await rateHit(sb, `ip:${ipHash}`, LIMITS.ipPerDay, 86400))) {
    return { ok: false, code: "rate_limited" };
  }
  if (!Deno.env.get("ANTHROPIC_API_KEY")) throw new Error("no_api_key");

  const ctx = (body.ctx ?? {}) as Record<string, unknown>;
  const locale = toChatLocale(ctx.locale);
  const country = toCountry(ctx.country);
  const root = toRootUrl(ctx.root);
  const pagePath = typeof ctx.path === "string" ? ctx.path.slice(0, 200) : null;
  const productHandle = isSafeHandle(ctx.product) ? (ctx.product as string) : null;

  // Konversation: fortsätt kundens egen, annars en ny.
  let conversationId = typeof body.conversationId === "string" ? body.conversationId : null;
  if (conversationId) {
    const { data } = await sb.from("chat_conversations").select("id")
      .eq("id", conversationId).eq("visitor_hash", visitor).is("cleared_at", null).maybeSingle();
    if (!data) conversationId = null;
  }
  if (!conversationId) {
    const { data, error } = await sb.from("chat_conversations")
      .insert({ visitor_hash: visitor, locale, country, page_path: pagePath, model: MODEL })
      .select("id").single();
    if (error) throw new Error(`conversation insert: ${error.message}`);
    conversationId = data.id as string;
  }

  // Tidigare meddelanden (bara text + anteckningar om vad som visades).
  const { data: prev } = await sb.from("chat_messages")
    .select("role, content, api_content")
    .eq("conversation_id", conversationId)
    .order("id", { ascending: false })
    .limit(MAX_HISTORY);
  const past = (prev ?? []).reverse().map((m) => ({
    role: m.role as "user" | "assistant",
    content: typeof m.api_content === "string" && m.api_content ? m.api_content : (m.content || "…"),
  }));
  while (past.length && past[0].role !== "user") past.shift();

  await sb.from("chat_messages").insert({ conversation_id: conversationId, role: "user", content: text });

  // Underlag till Claude.
  const kn = await getKnowledge(sb);
  const prices = await getPrices(country, locale);
  const system = [
    { type: "text", text: `${RULES}\n\n# UNDERLAG FRÅN BUTIKEN\n${kn.text}`, cache_control: { type: "ephemeral" } },
    {
      type: "text",
      text: buildMarketContext({
        locale, country, currency: prices.currency, root, pagePath, productHandle,
        today: day, priceTable: formatPriceTable(prices.variants, locale),
        localTitles: formatLocalTitles(kn.k, locale),
        shipping: shippingFor(kn.k, locale),
      }),
    },
  ];

  const messages: Array<{ role: "user" | "assistant"; content: unknown }> = [
    ...past,
    { role: "user", content: text },
  ];

  const parts: Part[] = [];
  const notes: string[] = [];
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const shown: string[] = [];
  let orderLookups = 0;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const res = await callClaude(system, messages);
    usage.input += res.usage?.input_tokens ?? 0;
    usage.output += res.usage?.output_tokens ?? 0;
    usage.cacheRead += res.usage?.cache_read_input_tokens ?? 0;
    usage.cacheWrite += res.usage?.cache_creation_input_tokens ?? 0;

    const blocks = (res.content ?? []) as Array<Record<string, unknown>>;
    const toolResults: Array<Record<string, unknown>> = [];
    for (const b of blocks) {
      if (b.type === "text" && typeof b.text === "string" && b.text.trim()) {
        parts.push({ type: "text", text: sanitizeReplyLinks(b.text.trim(), kn.idx, root) });
      } else if (b.type === "tool_use") {
        const out = await runTool(sb, visitor, conversationId, String(b.name), (b.input ?? {}) as Record<string, unknown>, {
          kn, locale, country, root,
        });
        if (out.part) parts.push(out.part);
        if (out.note) notes.push(out.note);
        if (out.shown) shown.push(...out.shown);
        if (out.orderLookup) orderLookups++;
        toolResults.push({ type: "tool_result", tool_use_id: b.id, content: out.forModel, is_error: !!out.isError });
      }
    }
    if (res.stop_reason !== "tool_use" || !toolResults.length) break;
    // Formuläret behöver ingen följdtext: har Claude redan skrivit något stannar vi här (snabbare, billigare).
    const tools = blocks.filter((b) => b.type === "tool_use").map((b) => String(b.name));
    const wroteText = blocks.some((b) => b.type === "text" && typeof b.text === "string" && b.text.trim());
    if (wroteText && tools.every((n) => n === "open_contact_form")) break;
    messages.push({ role: "assistant", content: blocks });
    messages.push({ role: "user", content: toolResults });
  }

  if (!parts.length) parts.push({ type: "text", text: fallbackText(locale) });
  // Avbokningsrutan (med knapparna) visas sist, efter Anders text.
  const offers = parts.filter((p) => p.type === "cancel_offer");
  if (offers.length) parts.splice(0, parts.length, ...parts.filter((p) => p.type !== "cancel_offer"), ...offers);

  const visibleText = parts.filter((p) => p.type === "text").map((p) => (p as { text: string }).text).join("\n\n");
  const modelText = [visibleText, ...notes.map((n) => `[${n}]`)].filter(Boolean).join("\n");
  await sb.from("chat_messages").insert({
    conversation_id: conversationId,
    role: "assistant",
    content: visibleText,
    cards: parts,
    api_content: modelText,
  });
  await sb.rpc("chat_conversation_touch", {
    p_id: conversationId, p_messages: 2, p_input: usage.input, p_output: usage.output,
    p_cache_read: usage.cacheRead, p_cache_write: usage.cacheWrite, p_products: shown,
    p_order_lookups: orderLookups, p_model: MODEL,
  });

  // Gårdagens (och på måndagar förra veckans) rapport byggs i bakgrunden om den saknas.
  background(
    maybeBuildReports(sb).catch((e) => console.warn("[chat] report failed", redactForLog((e as Error).message).slice(0, 200))),
  );

  return { ok: true, conversationId, message: { role: "assistant", parts } };
}

function fallbackText(locale: ChatLocale): string {
  const t: Record<ChatLocale, string> = {
    sv: "Förlåt, jag fick inget svar fram. Försök igen, eller skriv till info@arthena.se.",
    en: "Sorry, I couldn't come up with an answer. Please try again or write to info@arthena.se.",
    da: "Beklager, jeg kunne ikke svare. Prøv igen, eller skriv til info@arthena.se.",
    fi: "Valitettavasti en saanut vastausta. Yritä uudelleen tai kirjoita osoitteeseen info@arthena.se.",
    de: "Entschuldige, ich konnte gerade nicht antworten. Versuch es noch einmal oder schreib an info@arthena.se.",
    fr: "Désolé, je n'ai pas pu répondre. Veuillez réessayer ou écrire à info@arthena.se.",
  };
  return t[locale];
}

async function callClaude(system: unknown, messages: unknown) {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("no_api_key");
  const r = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: MODEL, max_tokens: MAX_OUTPUT_TOKENS, system, tools: CHAT_TOOLS, messages }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`anthropic ${r.status}: ${t.slice(0, 300)}`);
  }
  return await r.json();
}

/** Ett vanligt textsvar från Claude, utan verktyg (används för rapporterna). */
async function callClaudeText(system: string, user: string, maxTokens: number): Promise<string> {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("no_api_key");
  const r = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`anthropic ${r.status}: ${t.slice(0, 300)}`);
  }
  const j = await r.json();
  return ((j.content ?? []) as Array<{ type: string; text?: string }>)
    .filter((b) => b.type === "text" && b.text)
    .map((b) => b.text)
    .join("\n");
}

// ---------------------------------------------------------------------------
// Ärenden: formuläret i chatten. Sparas alltid; mejlas när RESEND_API_KEY finns.

async function ticket(sb: SupabaseClient, visitor: string, body: Record<string, unknown>, req: Request) {
  const check = checkTicket(body);
  if (!check.ok) return { ok: false, code: check.code };
  const t = check.ticket;
  const day = new Date().toISOString().slice(0, 10);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = (await sha256(`${ip}:${day}`)).slice(0, 24);
  if (!(await rateHit(sb, `ticket:${visitor}:${day}`, LIMITS.ticketsPerDay, 86400)) ||
      !(await rateHit(sb, `ticket-ip:${ipHash}`, LIMITS.ticketsPerIpPerDay, 86400))) {
    return { ok: false, code: "rate_limited" };
  }

  // Bara kundens eget samtal följer med.
  let conv: { id: string; locale: string | null; country: string | null; page_path: string | null } | null = null;
  if (typeof body.conversationId === "string" && body.conversationId) {
    const { data } = await sb.from("chat_conversations").select("id, locale, country, page_path")
      .eq("id", body.conversationId).eq("visitor_hash", visitor).maybeSingle();
    conv = data ?? null;
  }
  let transcript = "";
  if (conv && t.includeTranscript) {
    const { data } = await sb.from("chat_messages").select("role, content")
      .eq("conversation_id", conv.id).order("id", { ascending: true }).limit(60);
    transcript = ticketTranscript((data ?? []) as TranscriptLine[]);
  }
  const locale = toChatLocale(String(body.locale ?? conv?.locale ?? "sv"));
  const country = toCountry(String(body.country ?? conv?.country ?? "SE"));
  const mail = ticketEmail(t, { locale, country, page: conv?.page_path ?? null, transcript });

  const base = {
    conversation_id: conv?.id ?? null, visitor_hash: visitor, locale, country, topic: t.topic,
    name: t.name, email: t.email, message: t.message, transcript: transcript || null,
  };
  let { data: row, error } = await sb.from("chat_tickets").insert({ ...base, order_number: t.orderNumber })
    .select("id").single();
  if (error && /order_number/.test(error.message)) {
    // Kolumnen saknas tills migrationen 20261212190000 är körd: spara ärendet ändå.
    ({ data: row, error } = await sb.from("chat_tickets").insert(base).select("id").single());
  }
  if (error || !row) throw new Error(`ticket insert: ${error?.message ?? "no row"}`);
  if (conv) await sb.from("chat_conversations").update({ escalated: true }).eq("id", conv.id);

  const sent = await sendTicketEmail(mail, t.email, t.images);
  await sb.from("chat_tickets").update({ email_status: sent.status, email_error: sent.error ?? null }).eq("id", row.id);
  if (sent.status === "failed") console.warn("[chat] ticket mail failed", redactForLog(sent.error ?? "").slice(0, 200));
  return {
    ok: true,
    delivered: sent.status === "sent",
    ...(t.images.length ? { imagesDelivered: sent.imagesSent } : {}),
  };
}

async function sendTicketEmail(
  mail: TicketEmail,
  replyTo: string,
  images: TicketImage[] = [],
): Promise<{ status: "sent" | "failed" | "skipped"; imagesSent: boolean; error?: string }> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return { status: "skipped", imagesSent: false };
  // Utan verifierad domän får Resends testavsändare bara skicka till kontots egen adress.
  const from = mailFrom();
  const to = mailTo();
  const post = (text: string, withImages: boolean) => fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      from, to: [to], reply_to: replyTo, subject: mail.subject, text,
      // Resend läser bildtypen från filändelsen, som följer den riktiga bildtypen.
      ...(withImages ? { attachments: images.map((i) => ({ filename: i.filename, content: i.base64 })) } : {}),
    }),
  });
  try {
    const r = await post(mail.text, images.length > 0);
    if (r.ok) return { status: "sent", imagesSent: images.length > 0 };
    const error = `${r.status}: ${(await r.text()).slice(0, 200)}`;
    if (!images.length) return { status: "failed", imagesSent: false, error };
    // Gick det inte med bilagorna: skicka ärendet ändå, utan bilder.
    const note = "\n\nOBS: Bilderna kunde inte skickas med. Be kunden skicka dem som svar på ditt mejl.";
    const r2 = await post(mail.text + note, false);
    if (r2.ok) return { status: "sent", imagesSent: false, error: `bilagor: ${error}` };
    return { status: "failed", imagesSent: false, error };
  } catch (e) {
    return { status: "failed", imagesSent: false, error: (e as Error).message.slice(0, 200) };
  }
}

// ---------------------------------------------------------------------------
// Rapporter (dagliga och veckovisa), läses på adminsidan /admin/kundchatt

let reportsCheckedFor = "";

async function maybeBuildReports(sb: SupabaseClient) {
  const due = duePeriods(new Date());
  const tag = due.map((p) => `${p.kind}:${p.start.toISOString()}`).join("|");
  if (reportsCheckedFor === tag) return;
  reportsCheckedFor = tag;
  for (const p of due) {
    const { data } = await sb.from("chat_reports").select("id")
      .eq("kind", p.kind).eq("period_start", p.start.toISOString()).maybeSingle();
    if (data) continue;
    // En instans bygger rapporten; dubbletter stoppas också av unique (kind, period_start).
    if (!(await rateHit(sb, `report:${p.kind}:${p.start.toISOString()}`, 1, 2 * 86400))) continue;
    await buildReport(sb, p);
  }
}

async function buildReport(sb: SupabaseClient, p: ReportPeriod) {
  const startIso = p.start.toISOString();
  const endIso = p.end.toISOString();
  const { data: msgData, error } = await sb.from("chat_messages")
    .select("conversation_id, role, content")
    .gte("created_at", startIso).lt("created_at", endIso)
    .order("conversation_id").order("id")
    .limit(1000);
  if (error) throw new Error(`report messages: ${error.message}`);
  const msgs = (msgData ?? []) as MsgRow[];
  const ids = [...new Set(msgs.map((m) => m.conversation_id))];
  let convs: ConvRow[] = [];
  for (let i = 0; i < ids.length; i += 150) {
    const { data } = await sb.from("chat_conversations")
      .select("id, locale, country, products_shown, order_lookups, escalated, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens")
      .in("id", ids.slice(i, i + 150));
    convs = convs.concat((data ?? []) as ConvRow[]);
  }
  const stats = reportStats(convs, msgs);
  let report = "Inga chattar under perioden.";
  if (stats.customerMessages > 0) {
    const text = await callClaudeText(REPORT_PROMPT, `Period: ${p.label}\n\n${reportTranscript(msgs)}`, MAX_OUTPUT_TOKENS);
    report = text.trim() || "Sammanfattningen kunde inte skapas.";
  }
  const { error: saveError } = await sb.from("chat_reports").upsert(
    { kind: p.kind, period_start: startIso, period_end: endIso, stats, report },
    { onConflict: "kind,period_start", ignoreDuplicates: true },
  );
  if (saveError) throw new Error(`report save: ${saveError.message}`);
}

// ---------------------------------------------------------------------------
// Verktyg

interface ToolCtx {
  kn: Knowledge;
  locale: ChatLocale;
  country: string;
  root: string;
}

interface ToolOut {
  forModel: string;
  part?: Part;
  note?: string;
  shown?: string[];
  orderLookup?: boolean;
  isError?: boolean;
}

async function runTool(
  sb: SupabaseClient,
  visitor: string,
  conversationId: string,
  name: string,
  input: Record<string, unknown>,
  c: ToolCtx,
): Promise<ToolOut> {
  if (name === "show_products") {
    const wanted = Array.isArray(input.handles) ? input.handles : [];
    const known = new Set(c.kn.k.products.map((p) => p.handle));
    const handles = [...new Set(wanted.filter((h) => isSafeHandle(h) && known.has(h as string)))].slice(0, 3) as string[];
    const unknown = wanted.filter((h) => !handles.includes(h as string));
    if (!handles.length) {
      return { forModel: `Inga kort visades. Okända handles: ${unknown.join(", ")}. Använd bara handles från produktlistan.`, isError: true };
    }
    const items = await productCards(handles, c);
    if (!items.length) return { forModel: "Korten kunde inte hämtas just nu. Beskriv produkterna i text i stället, utan länkar.", isError: true };
    return {
      forModel: `Korten visas för kunden: ${items.map((i) => `${i.handle} (${i.title}, från ${i.price})`).join("; ")}.` +
        (unknown.length ? ` Okända handles hoppades över: ${unknown.join(", ")}.` : ""),
      part: { type: "products", items },
      note: `Visade produktkort: ${items.map((i) => i.handle).join(", ")}`,
      shown: items.map((i) => i.handle),
    };
  }

  if (name === "lookup_order") {
    const hour = new Date().toISOString().slice(0, 13);
    if (!(await rateHit(sb, `order:${visitor}:${hour}`, LIMITS.orderLookupsPerHour, 3600))) {
      return { forModel: "För många orderuppslag den senaste timmen. Erbjud kontaktformuläret.", isError: true, orderLookup: true };
    }
    const nameNo = normalizeOrderNumber(input.order_number);
    const email = String(input.email ?? "").trim();
    if (!nameNo || !email.includes("@")) {
      return { forModel: "Ordernummer eller mejl saknas eller ser fel ut. Be kunden om båda.", isError: true, orderLookup: true };
    }
    const row = await findOrder(sb, nameNo);
    const ok = verifyOrder(row, email);
    if (!ok) {
      return { forModel: `Ingen order hittades med ordernummer ${nameNo} och den mejladressen.`, orderLookup: true, note: `Orderuppslag ${nameNo}: ingen träff` };
    }
    const card = orderCard(ok, nameNo);
    return { forModel: orderFactsForModel(card), part: card, note: `Orderstatus ${nameNo}: ${card.stage}`, orderLookup: true };
  }

  if (name === "cancel_order") {
    const hour = new Date().toISOString().slice(0, 13);
    if (!(await rateHit(sb, `order:${visitor}:${hour}`, LIMITS.orderLookupsPerHour, 3600))) {
      return { forModel: "För många orderuppslag den senaste timmen. Erbjud kontaktformuläret.", isError: true, orderLookup: true };
    }
    const nameNo = normalizeOrderNumber(input.order_number);
    const email = String(input.email ?? "").trim();
    if (!nameNo || !email.includes("@")) {
      return { forModel: "Ordernummer eller mejl saknas eller ser fel ut. Be kunden om båda.", isError: true, orderLookup: true };
    }
    const row = verifyOrder(await findOrder(sb, nameNo), email);
    if (!row) {
      return { forModel: `Ingen order hittades med ordernummer ${nameNo} och den mejladressen.`, orderLookup: true, note: `Avbokning ${nameNo}: ingen träff` };
    }
    const offer = await offerCancellation(sb, visitor, conversationId, nameNo, row);
    return {
      forModel: cancelToolFacts(nameNo, offer.state),
      ...(offer.part ? { part: offer.part } : {}),
      note: offer.state === "offered" ? `Avbokningsruta visad för ${nameNo} (inte avbokad än)` : `Avbokning ${nameNo}: ${offer.state}`,
      orderLookup: true,
    };
  }

  if (name === "open_contact_form") {
    const topic = ["damage", "custom_order", "order_change", "payment", "other"].includes(String(input.topic))
      ? String(input.topic) : "other";
    const summary = clip(String(input.summary ?? "").trim(), 400);
    const orderNumber = normalizeOrderNumber(input.order_number);
    return {
      forModel: "Formuläret visas nu för kunden. Avsluta med en kort mening.",
      part: { type: "contact_form", topic, summary, ...(orderNumber ? { orderNumber } : {}) },
      note: `Ärendeformulär öppnat (${topic})`,
    };
  }

  return { forModel: `Okänt verktyg ${name}.`, isError: true };
}

async function findOrder(sb: SupabaseClient, name: string): Promise<OrderRow | null> {
  const cols = "id, shopify_order_name, shopify_order_id, shopify_order_gid, gelato_order_id, status, last_status, " +
    "tracking_code, tracking_url, carrier, fulfilled_at, delivered_at, created_at, payload";
  const a = await sb.from("gelato_orders").select(cols).eq("shopify_order_name", name).limit(1).maybeSingle();
  if (a.data) return a.data as OrderRow;
  const b = await sb.from("gelato_orders").select(cols).eq("payload->>orderReferenceId", name).limit(1).maybeSingle();
  return (b.data as OrderRow) ?? null;
}

// ---------------------------------------------------------------------------
// Avbokning: erbjudandet (verktyget cancel_order) och kundens knapptryck (åtgärden cancel).
// Reglerna finns i _shared/chat/cancel.ts och _shared/gelato-orders.ts.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function offerCancellation(
  sb: SupabaseClient,
  visitor: string,
  conversationId: string,
  name: string,
  row: OrderRow,
): Promise<{ state: CancelToolState; part?: CancelOfferPart }> {
  const pre = cancelPrecheck(row);
  if (pre !== "check_gelato") return { state: pre };
  const key = Deno.env.get("GELATO_API_KEY");
  if (!key) {
    console.warn("[chat] avbokning: GELATO_API_KEY saknas");
    return { state: "error" };
  }
  // Fråga Gelato direkt: vår egen status kan ligga efter.
  const check = await checkGelatoGroup(key, row.gelato_order_id as string);
  if (check.verdict === "too_late" || check.verdict === "already_cancelled") return { state: check.verdict };
  if (check.verdict !== "cancellable") {
    console.warn(`[chat] avbokning ${name}: gelato ${check.verdict}`, redactForLog(check.detail ?? check.before.join(", ")).slice(0, 200));
    return { state: check.verdict === "unknown" ? "manual" : "error" };
  }
  // Samma webbläsare och order: återanvänd ett erbjudande som fortfarande gäller.
  const nowIso = new Date().toISOString();
  const { data: existing } = await sb.from("chat_cancellations").select("id, expires_at")
    .eq("visitor_hash", visitor).eq("order_name", name).eq("status", "offered").gt("expires_at", nowIso)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) {
    return { state: "offered", part: { type: "cancel_offer", id: existing.id as string, name, expiresAt: existing.expires_at as string } };
  }
  const expiresAt = new Date(Date.now() + CANCEL_OFFER_MINUTES * 60_000).toISOString();
  const { data, error } = await sb.from("chat_cancellations").insert({
    conversation_id: conversationId, visitor_hash: visitor, order_name: name,
    shopify_order_id: row.shopify_order_id ?? null, gelato_order_id: row.gelato_order_id,
    gelato_status: check.before.join(", ").slice(0, 300), status: "offered", expires_at: expiresAt,
  }).select("id").single();
  if (error || !data) {
    console.warn("[chat] avbokning: erbjudandet kunde inte sparas", error?.message);
    return { state: "error" };
  }
  return { state: "offered", part: { type: "cancel_offer", id: data.id as string, name, expiresAt } };
}

interface OfferRow {
  id: string;
  conversation_id: string | null;
  order_name: string;
}

async function confirmCancel(sb: SupabaseClient, visitor: string, body: Record<string, unknown>) {
  const id = String(body.cancellationId ?? "");
  if (!UUID_RE.test(id)) return { ok: false, code: "bad_request" };
  const decline = body.decline === true;
  const nowIso = new Date().toISOString();
  // Ett erbjudande kan bara användas en gång, av samma webbläsare och inom 15 minuter.
  const { data: claimed, error } = await sb.from("chat_cancellations")
    .update({ status: decline ? "kept" : "processing", confirmed_at: nowIso })
    .eq("id", id).eq("visitor_hash", visitor).eq("status", "offered").gt("expires_at", nowIso)
    .select("id, conversation_id, order_name").maybeSingle();
  if (error) throw new Error(`cancel claim: ${error.message}`);
  if (!claimed) {
    const { data: row } = await sb.from("chat_cancellations").select("id, conversation_id, order_name, status")
      .eq("id", id).eq("visitor_hash", visitor).maybeSingle();
    if (!row) return { ok: false, code: "not_found" };
    if (row.status === "processing") return { ok: false, code: "busy" };
    if (row.status === "offered") {
      // Tiden gick ut innan kunden bekräftade.
      const { data: expired } = await sb.from("chat_cancellations").update({ status: "expired" })
        .eq("id", id).eq("status", "offered").select("id").maybeSingle();
      if (expired) return await finishCancel(sb, row as OfferRow, "expired", {});
      return { ok: false, code: "busy" };
    }
    // Redan avgjord (dubbelklick, flera flikar): samma svar igen.
    const outcome = row.status as CancelOutcome;
    return { ok: true, outcome, part: { type: "cancel_result", id, name: row.order_name as string, outcome } };
  }
  const offer = claimed as OfferRow;
  if (decline) return await finishCancel(sb, offer, "kept", {});

  // 1. Gelato först: det är där tryckningen stoppas.
  const order = await findOrder(sb, offer.order_name);
  const key = Deno.env.get("GELATO_API_KEY");
  let gelato: GroupCancel;
  if (!key || !order?.gelato_order_id) {
    gelato = {
      outcome: "error", before: [], cancelled: [],
      failed: [{ id: order?.gelato_order_id ?? "-", result: "error", status: 0, detail: key ? "ingen Gelato-order" : "GELATO_API_KEY saknas" }],
    };
  } else {
    gelato = await cancelGelatoGroup(key, order.gelato_order_id);
  }
  if (order?.id && (gelato.outcome === "cancelled" || gelato.outcome === "already_cancelled")) {
    await sb.from("gelato_orders").update({ status: "cancelled", last_status: "canceled" }).eq("id", order.id);
  } else if (order?.id && gelato.outcome === "partial") {
    await sb.from("gelato_orders").update({ status: "cancel_partial" }).eq("id", order.id);
  }

  // 2. Shopify: full återbetalning till kundens betalsätt, Shopify mejlar kunden.
  let shopify: ShopifyCancel = "skipped";
  let shopifyDetail: string | undefined;
  const gid = order?.shopify_order_gid || (order?.shopify_order_id ? `gid://shopify/Order/${order.shopify_order_id}` : null);
  if (shouldCancelInShopify(gelato.outcome)) {
    if (gid) {
      const r = await cancelInShopify(gid, `Avbokad av kunden i kundchatten (Gelato: ${gelato.outcome}).`);
      shopify = r.result;
      shopifyDetail = r.detail;
    } else {
      shopifyDetail = "Shopify-ordern saknas i gelato_orders";
    }
  }
  const outcome = confirmOutcome(gelato.outcome, shopify);

  // 3. Mejl till kundtjänsten (svara-till = kundens mejl).
  const adminUrl = order?.shopify_order_id ? `https://admin.shopify.com/store/${storeHandle()}/orders/${order.shopify_order_id}` : null;
  const customerEmail = order?.payload?.shippingAddress?.email ?? null;
  const mail = cancelEmail({ name: offer.order_name, outcome, gelato, shopify, shopifyDetail, adminUrl });
  const sent = mail ? await sendInternalMail(mail.subject, mail.text, customerEmail) : { status: "skipped" as const, error: undefined };
  if (sent.status === "failed") console.warn("[chat] avbokningsmejlet misslyckades", redactForLog(sent.error ?? "").slice(0, 200));
  if (shopify === "started" && gid) background(verifyShopifyCancel(gid, offer.order_name, adminUrl, customerEmail));
  console.log(`[chat] avbokning ${offer.order_name}: gelato=${gelato.outcome} shopify=${shopify} → ${outcome}`);
  return await finishCancel(sb, offer, outcome, { gelato, shopify, shopifyDetail, emailStatus: sent.status });
}

/** Sparar utfallet och lägger det i chattens historik, så att Anders vet vad som hände. */
async function finishCancel(
  sb: SupabaseClient,
  offer: OfferRow,
  outcome: CancelOutcome,
  info: { gelato?: GroupCancel; shopify?: ShopifyCancel; shopifyDetail?: string; emailStatus?: string },
) {
  const patch: Record<string, unknown> = { status: outcome, finished_at: new Date().toISOString() };
  if (info.gelato) {
    patch.gelato_result = `${info.gelato.outcome}; före: ${info.gelato.before.join(", ") || "okänd"}`.slice(0, 500);
    patch.error = info.gelato.failed.length ? JSON.stringify(info.gelato.failed).slice(0, 500) : null;
  }
  if (info.shopify) patch.shopify_result = `${info.shopify}${info.shopifyDetail ? `: ${info.shopifyDetail}` : ""}`.slice(0, 500);
  if (info.emailStatus) patch.email_status = info.emailStatus;
  await sb.from("chat_cancellations").update(patch).eq("id", offer.id);

  const part: CancelResultPart = { type: "cancel_result", id: offer.id, name: offer.order_name, outcome };
  if (offer.conversation_id) {
    const note = cancelNote(offer.order_name, outcome);
    await sb.from("chat_messages").insert({
      conversation_id: offer.conversation_id, role: "assistant", content: note, cards: [part], api_content: `[${note}]`,
    });
    await sb.rpc("chat_conversation_touch", {
      p_id: offer.conversation_id, p_messages: 1, p_input: 0, p_output: 0, p_cache_read: 0, p_cache_write: 0,
      p_products: [], p_order_lookups: 0, p_model: MODEL,
    });
  }
  return { ok: true, outcome, part };
}

const ORDER_CANCELLED_AT = `query($id: ID!) { order(id: $id) { cancelledAt } }`;
const ORDER_CANCEL = `mutation($orderId: ID!, $staffNote: String) {
  orderCancel(orderId: $orderId, reason: CUSTOMER, restock: false, notifyCustomer: true,
    refundMethod: { originalPaymentMethodsRefund: true }, staffNote: $staffNote) {
    job { id done }
    orderCancelUserErrors { field message code }
  }
}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** null = inte avbokad, sträng = avbokad, undefined = ordern finns inte. */
async function shopifyCancelledAt(gid: string): Promise<string | null | undefined> {
  const d = await shopifyAdmin<{ order: { cancelledAt: string | null } | null }>(ORDER_CANCELLED_AT, { id: gid });
  return d.order ? d.order.cancelledAt : undefined;
}

async function cancelInShopify(gid: string, staffNote: string): Promise<{ result: ShopifyCancel; detail?: string }> {
  try {
    const before = await shopifyCancelledAt(gid);
    if (before === undefined) return { result: "failed", detail: "ordern finns inte i Shopify" };
    if (before) return { result: "already" };
    const r = await shopifyAdmin<{ orderCancel: { orderCancelUserErrors: Array<{ message: string }> } | null }>(
      ORDER_CANCEL, { orderId: gid, staffNote: staffNote.slice(0, 255) },
    );
    const errs = r.orderCancel?.orderCancelUserErrors ?? [];
    if (errs.length) return { result: "failed", detail: errs.map((e) => e.message).join("; ").slice(0, 300) };
    // Shopify avbokar i ett jobb; vänta en kort stund på att det blir klart.
    for (let i = 0; i < 4; i++) {
      await sleep(1500);
      if (await shopifyCancelledAt(gid)) return { result: "cancelled" };
    }
    return { result: "started" };
  } catch (e) {
    return { result: "failed", detail: redactForLog((e as Error).message).slice(0, 300) };
  }
}

/** En halv minut senare: blev Shopify-jobbet inte klart mejlas kundtjänsten. */
async function verifyShopifyCancel(gid: string, name: string, adminUrl: string | null, replyTo: string | null) {
  await sleep(30_000);
  try {
    if (await shopifyCancelledAt(gid)) return;
  } catch { /* mejla nedan */ }
  await sendInternalMail(
    `Kundchatten: ÅTGÄRD – kontrollera avbokningen av order ${name} i Shopify`,
    `Kunden avbokade order ${name} i kundchatten. Gelato-ordern är avbokad, men ordern var inte avbokad i Shopify efter en halv minut.\n\n` +
      "Kontrollera ordern i Shopify. Är den inte avbokad: välj Mer åtgärder och Avbryt order, återbetala hela beloppet och låt Shopify mejla kunden." +
      (adminUrl ? `\n\nOrdern i Shopify: ${adminUrl}` : ""),
    replyTo,
  );
}

function storeHandle(): string {
  return getShopifyDomain().replace(/\.myshopify\.com$/, "");
}

// ---------------------------------------------------------------------------
// Shopify Storefront

async function storefront<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const token = Deno.env.get("SHOPIFY_STOREFRONT_ACCESS_TOKEN");
  if (!token) throw new Error("storefront token missing");
  const r = await fetch(`https://${getShopifyDomain()}/api/${SF_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Storefront-Access-Token": token },
    body: JSON.stringify({ query, variables }),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.errors) throw new Error(`storefront ${r.status}: ${JSON.stringify(j?.errors ?? j).slice(0, 300)}`);
  return j.data as T;
}

async function productCards(handles: string[], c: ToolCtx): Promise<ProductCard[]> {
  const fields = `handle title availableForSale
    featuredImage { url(transform: { maxWidth: 480, maxHeight: 480 }) altText }
    priceRange { minVariantPrice { amount currencyCode } }`;
  const vars: Record<string, unknown> = { country: c.country, language: LANG_CODE[c.locale] };
  const defs = handles.map((_, i) => `$h${i}: String!`).join(", ");
  const sel = handles.map((h, i) => {
    vars[`h${i}`] = h;
    return `p${i}: product(handle: $h${i}) { ${fields} }`;
  }).join("\n");
  const q = `query Cards($country: CountryCode, $language: LanguageCode, ${defs})
    @inContext(country: $country, language: $language) { ${sel} }`;
  try {
    const data = await storefront<Record<string, any>>(q, vars);
    return handles.map((_, i) => data[`p${i}`]).filter(Boolean).map((p: any) => ({
      handle: p.handle,
      title: p.title,
      image: p.featuredImage?.url ?? null,
      imageAlt: p.featuredImage?.altText ?? p.title,
      price: formatMoney(p.priceRange.minVariantPrice.amount, p.priceRange.minVariantPrice.currencyCode, c.locale),
      url: `${c.root}/products/${p.handle}`,
    }));
  } catch (e) {
    console.warn("[chat] product cards failed", (e as Error).message.slice(0, 200));
    return [];
  }
}

const priceCache = new Map<string, { at: number; variants: PriceVariant[]; currency: string }>();

/**
 * Prislistan för kundens land, med kundens språk på materialen och ramarna.
 * Alternativen läses efter position (Produkttyp, Storlek, Utförande) eftersom
 * namnen är översatta per marknad ("Storlek" heter "Größe" i Tyskland).
 */
async function getPrices(country: string, locale: ChatLocale): Promise<{ variants: PriceVariant[]; currency: string }> {
  const key = `${country}:${locale}`;
  const hit = priceCache.get(key);
  if (hit && Date.now() - hit.at < 3600_000) return hit;
  const run = async (language: string | null) => {
    const data = await storefront<any>(
      language
        ? `query Prices($country: CountryCode, $language: LanguageCode, $handle: String!) @inContext(country: $country, language: $language) {
            product(handle: $handle) { variants(first: 100) { nodes {
              selectedOptions { value } price { amount currencyCode } compareAtPrice { amount } } } } }`
        : `query Prices($country: CountryCode, $handle: String!) @inContext(country: $country) {
            product(handle: $handle) { variants(first: 100) { nodes {
              selectedOptions { value } price { amount currencyCode } compareAtPrice { amount } } } } }`,
      language ? { country, language, handle: PRICE_PRODUCT } : { country, handle: PRICE_PRODUCT },
    );
    const nodes = data?.product?.variants?.nodes ?? [];
    return nodes.map((v: any): PriceVariant => {
      const [type, size, finish] = (v.selectedOptions ?? []).map((o: any) => String(o.value ?? ""));
      return {
        options: { Produkttyp: type ?? "", Storlek: size ?? "", ...(finish ? { "Utförande": finish } : {}) },
        amount: v.price.amount,
        currency: v.price.currencyCode,
        compareAt: v.compareAtPrice?.amount ?? null,
      };
    });
  };
  try {
    let variants: PriceVariant[] = [];
    try {
      variants = await run(LANG_CODE[locale]);
    } catch (e) {
      console.warn("[chat] prices with language failed, retrying", (e as Error).message.slice(0, 200));
    }
    if (!variants.length) variants = await run(null);
    if (!variants.length) throw new Error("no price variants");
    const entry = { at: Date.now(), variants, currency: variants[0].currency };
    priceCache.set(key, entry);
    return entry;
  } catch (e) {
    console.warn("[chat] prices failed", (e as Error).message.slice(0, 200));
    return { variants: [], currency: country === "SE" ? "SEK" : "EUR" };
  }
}

// ---------------------------------------------------------------------------
// Kunskapsbas: läses från databasen, byggs om från Shopify högst en gång per dygn.

interface Knowledge {
  k: StoreKnowledge;
  text: string;
  idx: LinkIndex;
}

let knowledgeMem: (Knowledge & { at: number }) | null = null;

async function getKnowledge(sb: SupabaseClient): Promise<Knowledge> {
  if (knowledgeMem && Date.now() - knowledgeMem.at < 10 * 60_000) return knowledgeMem;
  const { data } = await sb.from("chat_knowledge").select("content").eq("key", "store").maybeSingle();
  let k = data?.content as StoreKnowledge | undefined;
  if (!k || k.version !== KNOWLEDGE_VERSION) {
    k = await syncKnowledge(sb);
  } else if (knowledgeIsStale(k.builtAt)) {
    background(
      (async () => {
        if (await rateHit(sb, "sync:store", 1, 900)) await syncKnowledge(sb);
      })().catch((e) => console.warn("[chat] background sync failed", (e as Error).message)),
    );
  }
  const entry = { k, text: buildKnowledgeText(k), idx: linkIndex(k), at: Date.now() };
  knowledgeMem = entry;
  return entry;
}

function linkIndex(k: StoreKnowledge): LinkIndex {
  return {
    pages: new Set(k.pages.map((p) => p.handle)),
    collections: new Set(k.collections.map((c) => c.handle)),
    products: new Set(k.products.map((p) => p.handle)),
    articles: new Set(k.articles.map((a) => `${a.blog}/${a.handle}`)),
  };
}

async function syncKnowledge(sb: SupabaseClient): Promise<StoreKnowledge> {
  const missing: string[] = [];
  const attempt = async <T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch (e) {
      missing.push(label);
      console.warn(`[chat] sync ${label} failed`, (e as Error).message.slice(0, 200));
      return fallback;
    }
  };

  const products = await attempt<KProduct[]>("products", async () => {
    const d = await storefront<any>(`query @inContext(country: SE, language: SV) {
      products(first: 100, sortKey: TITLE) { nodes {
        handle title productType tags description
        collections(first: 12) { nodes { title } } } } }`);
    return d.products.nodes.map((p: any) => ({
      handle: p.handle,
      title: p.title,
      type: p.productType || undefined,
      tags: p.tags ?? [],
      description: clip(String(p.description ?? "").replace(/\s+/g, " "), 600),
      collections: p.collections.nodes.map((c: any) => c.title),
    }));
  }, []);

  // SEO-introtext och presenttillfällen finns bara i Admin (inte publika i Storefront).
  await attempt("product_metafields", async () => {
    const d = await shopifyAdmin<any>(`{ products(first: 100, query: "status:active") { nodes {
      handle
      intro: metafield(namespace: "seo", key: "intro_short") { value }
      occ: metafield(namespace: "marketing", key: "gift_occasions") {
        references(first: 10) { nodes { ... on Metaobject { displayName } } } } } } }`);
    const byHandle = new Map<string, any>(d.products.nodes.map((n: any) => [n.handle, n]));
    for (const p of products) {
      const n = byHandle.get(p.handle);
      if (!n) continue;
      if (n.intro?.value) p.intro = String(n.intro.value);
      const occ = n.occ?.references?.nodes?.map((r: any) => occasionName(r?.displayName)).filter(Boolean) ?? [];
      if (occ.length) p.occasions = occ;
    }
  }, undefined);

  const collections = await attempt<KCollection[]>("collections", async () => {
    const d = await storefront<any>(`query @inContext(country: SE, language: SV) {
      collections(first: 100, sortKey: TITLE) { nodes { handle title } } }`);
    return d.collections.nodes.filter((c: any) => isSafeHandle(c.handle))
      .map((c: any) => ({ handle: c.handle, title: c.title }));
  }, []);

  const pages = await attempt<KPage[]>("pages", async () => {
    const d = await storefront<any>(`query @inContext(country: SE, language: SV) {
      pages(first: 50) { nodes { handle title body } } }`);
    return d.pages.nodes.filter((p: any) => isSafeHandle(p.handle))
      .map((p: any) => ({ handle: p.handle, title: p.title, text: htmlToText(p.body, 2500) }));
  }, []);

  const policies = await attempt<KPolicy[]>("policies", async () => {
    const d = await storefront<any>(`query @inContext(country: SE, language: SV) { shop {
      refundPolicy { title handle body } shippingPolicy { title handle body }
      privacyPolicy { title handle body } termsOfService { title handle body } } }`);
    return ["shippingPolicy", "refundPolicy", "termsOfService", "privacyPolicy"]
      .map((k) => d.shop[k])
      .filter((p: any) => p?.handle)
      .map((p: any) => ({ title: p.title, path: `/policies/${p.handle}`, text: htmlToText(p.body, 4000) }));
  }, []);

  const articles = await attempt<KArticle[]>("articles", async () => {
    const d = await storefront<any>(`query @inContext(country: SE, language: SV) {
      articles(first: 80, sortKey: PUBLISHED_AT, reverse: true) { nodes {
        handle title excerpt content(truncateAt: 220) blog { handle } } } }`);
    return d.articles.nodes.filter((a: any) => isSafeHandle(a.handle) && isSafeHandle(a.blog?.handle))
      .map((a: any) => ({
        handle: a.handle, blog: a.blog.handle, title: a.title,
        excerpt: htmlToText(a.excerpt || a.content, 220),
      }));
  }, []);

  const discounts = await attempt<KDiscount[]>("discounts", async () => {
    const d = await shopifyAdmin<any>(`{ discountNodes(first: 20, query: "method:automatic status:active") {
      nodes { discount {
        __typename
        ... on DiscountAutomaticBasic { title summary status }
        ... on DiscountAutomaticBxgy { title summary status }
        ... on DiscountAutomaticFreeShipping { title summary status } } } } }`);
    return d.discountNodes.nodes
      .map((n: any) => n.discount)
      .filter((a: any) => a?.status === "ACTIVE" && a.title)
      .map((a: any) => ({ title: a.title, summary: htmlToText(a.summary, 300) }));
  }, []);

  const titles: Record<string, Record<string, string>> = {};
  const shipping: Partial<Record<ChatLocale, string>> = {};
  const svShipping = policies.find((p) => p.path.includes("shipping"));
  if (svShipping) shipping.sv = svShipping.text;
  for (const loc of ["en", "da", "fi", "de", "fr"] as ChatLocale[]) {
    const got = await attempt<{ titles: Record<string, string>; shipping: string }>(`lang_${loc}`, async () => {
      const d = await storefront<any>(
        `query T($language: LanguageCode) @inContext(language: $language) {
          products(first: 100) { nodes { handle title } }
          shop { shippingPolicy { body } } }`,
        { language: LANG_CODE[loc] },
      );
      return {
        titles: Object.fromEntries(d.products.nodes.map((p: any) => [p.handle, p.title])),
        shipping: htmlToText(d.shop?.shippingPolicy?.body ?? "", 2000),
      };
    }, { titles: {}, shipping: "" });
    titles[loc] = got.titles;
    if (got.shipping) shipping[loc] = got.shipping;
  }

  if (!products.length) throw new Error("knowledge: no products");

  const k: StoreKnowledge = {
    version: KNOWLEDGE_VERSION,
    builtAt: new Date().toISOString(),
    products, collections, pages, policies, articles, discounts, titles, shipping, missing,
  };
  const { error } = await sb.from("chat_knowledge")
    .upsert({ key: "store", content: k, updated_at: k.builtAt });
  if (error) console.warn("[chat] knowledge save failed", error.message);
  knowledgeMem = null;
  return k;
}
