// Dataåtkomst för admin-Analytics (Fas 3). Läser sessioner, händelser och
// genereringar via den inloggade admin-sessionen — RLS-läspolicys på
// databasnivå kräver admin-e-posten, så anropen returnerar tomt/fel för
// alla andra. Tabellerna finns ännu inte i den genererade Database-typen,
// därav den otypade vyn av klienten.
import { supabase } from "@/integrations/supabase/client";
import { PORTRAIT_TEST_SESSION_KEY } from "@/lib/portrait-engine";

export interface SessionRow {
  id: string;
  session_key: string;
  created_at: string;
  last_seen_at: string;
  locale: string | null;
  country: string | null;
  device: string | null;
  embedded: boolean | null;
  first_handle: string | null;
  email: string | null;
  email_linked_at: string | null;
}

export interface EventRow {
  id: number;
  session_key: string;
  ts: string;
  type: string;
  design_id: string | null;
  handle: string | null;
  product_type: string | null;
  payload: Record<string, unknown>;
}

export interface GenerationRow {
  id: string;
  session_key: string | null;
  design_id: string | null;
  created_at: string;
  completed_at: string | null;
  handle: string | null;
  layer_id: string | null;
  subject_kind: string | null;
  provider: string | null;
  style_id: string | null;
  style_label: string | null;
  status: string;
  error: string | null;
  duration_ms: number | null;
  input_image_url: string | null;
  /** Alla uppladdade bilder (multiface) — äldre rader har bara singularen. */
  input_image_urls: string[] | null;
  reference_image_url: string | null;
  output_image_url: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyFrom = (table: string): any =>
  (supabase as unknown as { from: (t: string) => unknown }).from(table);

/** Robotsessioner (device = "bot", se lib/analytics currentBot). */
const NOT_BOT = "device.is.null,device.neq.bot";

export async function fetchSessions(limit = 500, includeBots = false): Promise<SessionRow[]> {
  let query = anyFrom("editor_sessions").select("*");
  // Filtrera i databasen — annars fyller robotarna hela hämtningsfönstret.
  if (!includeBots) query = query.or(NOT_BOT);
  const { data, error } = await query
    .order("last_seen_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as SessionRow[];
}

/** Senaste händelserna (nyast först). Aggregat byggs klientsidigt — vid låg
 *  trafik täcker limiten allt; annars visas en "visar senaste N"-notis. */
export async function fetchEvents(limit = 5000, includeBots = false): Promise<EventRow[]> {
  let query = anyFrom("editor_events").select("*");
  if (!includeBots) query = query.neq("type", "bot_visit");
  const { data, error } = await query
    .order("ts", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as EventRow[];
}

/** Adminens motortester (/admin/portratt-test) är inga kundgenereringar. */
const NOT_PORTRAIT_TEST = `session_key.is.null,session_key.neq.${PORTRAIT_TEST_SESSION_KEY}`;

/** Händelser där besökaren gjort något: allt utom editor_opened och
 *  bot_visit. Litet flöde, så robotar och "bara öppnade" trycker inte undan
 *  riktiga kunders händelser ur hämtningsfönstret. */
export async function fetchActionEvents(sinceIso: string, limit = 5000): Promise<EventRow[]> {
  const { data, error } = await anyFrom("editor_events")
    .select("*")
    .not("type", "in", "(editor_opened,bot_visit)")
    .gte("ts", sinceIso)
    .order("ts", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as EventRow[];
}

async function inChunks<T>(keys: string[], fn: (part: string[]) => Promise<T[]>): Promise<T[]> {
  const parts: string[][] = [];
  for (let i = 0; i < keys.length; i += 100) parts.push(keys.slice(i, i + 100));
  const results = await Promise.all(parts.map(fn));
  return results.flat();
}

/** Sessionerna för givna nycklar (för listan med bara aktiva sessioner). */
export async function fetchSessionsByKeys(keys: string[]): Promise<SessionRow[]> {
  return inChunks(keys, async (part) => {
    const { data, error } = await anyFrom("editor_sessions").select("*").in("session_key", part);
    if (error) throw new Error(error.message);
    return (data ?? []) as SessionRow[];
  });
}

/** editor_opened för givna nycklar (vilken mall, webbläsare). */
export async function fetchOpenEventsByKeys(keys: string[]): Promise<EventRow[]> {
  return inChunks(keys, async (part) => {
    const { data, error } = await anyFrom("editor_events")
      .select("*")
      .eq("type", "editor_opened")
      .in("session_key", part)
      .order("ts", { ascending: false })
      .limit(1000);
    if (error) throw new Error(error.message);
    return (data ?? []) as EventRow[];
  });
}

export async function fetchGenerations(limit = 1000): Promise<GenerationRow[]> {
  const { data, error } = await anyFrom("generations")
    .select("*")
    .or(NOT_PORTRAIT_TEST)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as GenerationRow[];
}

/** Adminens motortester för personporträtt, nyast först. */
export async function fetchPortraitTestGenerations(limit = 500): Promise<GenerationRow[]> {
  const { data, error } = await anyFrom("generations")
    .select("*")
    .eq("session_key", PORTRAIT_TEST_SESSION_KEY)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as GenerationRow[];
}

export interface FeedbackRow {
  id: string;
  created_at: string;
  design_id: string;
  session_key: string | null;
  handle: string | null;
  provider: string | null;
  rating: "up" | "down";
  comment: string | null;
}

/** Kundfeedback per generering (Paket B), nyast först. */
export async function fetchFeedback(limit = 1000): Promise<FeedbackRow[]> {
  const { data, error } = await anyFrom("generation_feedback")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as FeedbackRow[];
}

export interface BotVisit {
  session_key: string;
  ts: string;
  handle: string | null;
  bot: string;
}

/** Robotbesök inom perioden (ett per sidladdning), nyast först. */
export async function fetchBotVisits(sinceIso: string, limit = 5000): Promise<BotVisit[]> {
  const { data, error } = await anyFrom("editor_events")
    .select("session_key,ts,handle,payload")
    .eq("type", "bot_visit")
    .gte("ts", sinceIso)
    .order("ts", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data ?? []) as Array<Pick<EventRow, "session_key" | "ts" | "handle" | "payload">>).map(
    (r) => ({
      session_key: r.session_key,
      ts: r.ts,
      handle: r.handle,
      bot: typeof r.payload?.bot === "string" ? (r.payload.bot as string) : "Okänd robot",
    }),
  );
}

export interface SummaryCounts {
  /** Sessioner exklusive robotar om de är dolda. */
  sessions: number;
  /** Robotsessioner inom perioden (räknas alltid). */
  botSessions: number;
  generations: number;
  generationsOk: number;
  cartAdds: number;
  orders: number;
  feedbackUp: number;
  feedbackDown: number;
}

/** Riktiga räknare via count-frågor — påverkas inte av listornas hämtningstak.
 *  Sessioner räknas som aktiva ELLER skapade inom perioden (last_seen_at kan
 *  historiskt släpa — se migration 20260724130000). */
export async function fetchSummaryCounts(
  sinceIso: string,
  includeBots = false,
): Promise<SummaryCounts> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const countOf = async (build: (q: any) => any): Promise<number> => {
    const { count, error } = await build(null);
    if (error) throw new Error(error.message);
    return count ?? 0;
  };
  const inPeriod = `last_seen_at.gte.${sinceIso},created_at.gte.${sinceIso}`;
  const [sessions, botSessions, generations, generationsOk, cartAdds, orders, feedbackUp, feedbackDown] =
    await Promise.all([
      countOf(() =>
        anyFrom("editor_sessions")
          .select("*", { count: "exact", head: true })
          // Ett enda or-villkor (nästlat) i stället för två or-parametrar.
          .or(
            includeBots
              ? inPeriod
              : `and(last_seen_at.gte.${sinceIso},or(${NOT_BOT})),and(created_at.gte.${sinceIso},or(${NOT_BOT}))`,
          ),
      ),
      countOf(() =>
        anyFrom("editor_sessions")
          .select("*", { count: "exact", head: true })
          .eq("device", "bot")
          .or(inPeriod),
      ),
      countOf(() =>
        anyFrom("generations")
          .select("*", { count: "exact", head: true })
          .or(NOT_PORTRAIT_TEST)
          .gte("created_at", sinceIso),
      ),
      countOf(() =>
        anyFrom("generations")
          .select("*", { count: "exact", head: true })
          .eq("status", "succeeded")
          .or(NOT_PORTRAIT_TEST)
          .gte("created_at", sinceIso),
      ),
      countOf(() =>
        anyFrom("editor_events")
          .select("*", { count: "exact", head: true })
          .eq("type", "add_to_cart")
          .gte("ts", sinceIso),
      ),
      countOf(() =>
        anyFrom("editor_events")
          .select("*", { count: "exact", head: true })
          .eq("type", "order_placed")
          .gte("ts", sinceIso),
      ),
      countOf(() =>
        anyFrom("generation_feedback")
          .select("*", { count: "exact", head: true })
          .eq("rating", "up")
          .gte("created_at", sinceIso),
      ),
      countOf(() =>
        anyFrom("generation_feedback")
          .select("*", { count: "exact", head: true })
          .eq("rating", "down")
          .gte("created_at", sinceIso),
      ),
    ]);
  return {
    sessions,
    botSessions,
    generations,
    generationsOk,
    cartAdds,
    orders,
    feedbackUp,
    feedbackDown,
  };
}

/** Publik URL till kundvagnsminiatyren för ett design-id. */
export function cartPreviewUrl(designId: string): string {
  return supabase.storage.from("cart-previews").getPublicUrl(`${designId}.jpg`).data.publicUrl;
}

/** Länk till ordern i Shopify admin. */
export function shopifyOrderAdminUrl(shopifyOrderId: string): string {
  return `https://admin.shopify.com/store/wdxugd-yq/orders/${shopifyOrderId}`;
}

/** Databasen lämnar högst 1 000 rader per fråga, oavsett limit. Hämta därför
 *  sida för sida tills allt är läst. */
const PAGE = 1000;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function fetchAll<T>(build: () => any, max = 40000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

export interface DropoffData {
  sessions: SessionRow[];
  events: EventRow[];
  generations: GenerationRow[];
}

/** Underlaget till avhoppsrapporten: allt besökarna gjort sedan ett datum. */
export async function fetchDropoffData(sinceIso: string): Promise<DropoffData> {
  const [events, generations] = await Promise.all([
    fetchAll<EventRow>(() =>
      anyFrom("editor_events")
        .select("id,session_key,ts,type,handle,payload")
        .not("type", "in", "(editor_opened,bot_visit)")
        .gte("ts", sinceIso)
        .order("id", { ascending: false }),
    ),
    fetchAll<GenerationRow>(() =>
      anyFrom("generations")
        .select("id,session_key,created_at,status,duration_ms,handle")
        .or(NOT_PORTRAIT_TEST)
        .gte("created_at", sinceIso)
        .order("created_at", { ascending: false }),
    ),
  ]);
  const keys = new Set<string>();
  for (const e of events) keys.add(e.session_key);
  for (const g of generations) if (g.session_key) keys.add(g.session_key);
  const list = [...keys];
  const [sessions, opened] = await Promise.all([fetchSessionsByKeys(list), fetchOpenEventsByKeys(list)]);
  return { sessions, events: [...events, ...opened.filter((e) => e.ts >= sinceIso)], generations };
}
