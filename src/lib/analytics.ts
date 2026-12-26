// Lättviktig händelsespårning för kundeditorn (Fas 2 i analytics-planen).
//
// Principer:
//  - Ett anonymt sessions-id (UUID) i localStorage följer kunden mellan besök
//    och skickas med i varje edge-anrop + som `_session_id` i kundvagnen, så
//    orderwebhooken kan knyta köp → session i efterhand.
//  - All spårning är fire-and-forget och får ALDRIG störa editorn — varje
//    anrop sväljer sina egna fel (t.ex. innan tabellerna finns i databasen).
//  - Klienten (anon) kan bara SKRIVA händelser — aldrig läsa (RLS + revokes i
//    migrationen 20260721090000_editor_analytics.sql).
import { supabase } from "@/integrations/supabase/client";
import { detectBot } from "@/lib/bot-detect";

// Tabellerna är nya och finns ännu inte i den genererade Database-typen —
// otypad vy av samma klient tills typerna regenererats av Lovable.
const db = supabase as unknown as {
  from: (table: string) => {
    insert: (
      row: Record<string, unknown>,
    ) => PromiseLike<{ error: { message: string; code?: string } | null }>;
    update: (patch: Record<string, unknown>) => {
      eq: (
        col: string,
        val: string,
      ) => PromiseLike<{ error: { message: string; code?: string } | null }>;
    };
  };
};

const SESSION_STORAGE_KEY = "arthena-session-key";
let cachedKey: string | null = null;

/** Stabilt anonymt sessions-id per enhet/webbläsare. Faller tillbaka på ett
 *  flyktigt id om localStorage är blockerat (t.ex. hårda iframe-policys). */
export function getSessionKey(): string {
  if (cachedKey) return cachedKey;
  const fresh = () =>
    (crypto as { randomUUID?: () => string }).randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    let k = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!k) {
      k = fresh();
      localStorage.setItem(SESSION_STORAGE_KEY, k);
    }
    cachedKey = k;
  } catch {
    cachedKey = `ephemeral-${fresh()}`;
  }
  return cachedKey;
}

let botChecked = false;
let botName: string | null = null;

/** Robotens namn om editorn laddas av en robot (Googlebot m.fl.), annars null.
 *  Robotsessioner sparas med device = "bot" och loggar bara ett "bot_visit"
 *  per sidladdning, så att de kan döljas i admin och inte trycker undan
 *  riktiga kunders händelser ur hämtningsfönstret. */
export function currentBot(): string | null {
  if (botChecked) return botName;
  botChecked = true;
  try {
    const nav = typeof navigator !== "undefined" ? navigator : undefined;
    botName = detectBot(nav?.userAgent ?? "", Boolean(nav?.webdriver));
  } catch {
    botName = null;
  }
  return botName;
}

export interface SessionContext {
  locale?: string;
  country?: string;
  handle?: string;
}

let sessionInserted = false;

/** Skapa/uppdatera sessionsraden. Anropas vid editor-öppning och produktbyte.
 *  Insert sker en gång per sidladdning; last_seen uppdateras varje gång. */
export function ensureSession(ctx: SessionContext): void {
  const key = getSessionKey();
  void (async () => {
    try {
      if (!sessionInserted) {
        sessionInserted = true;
        const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
        const bot = currentBot();
        const device = bot
          ? "bot"
          : /Mobi|Android|iPhone|iPad|iPod/i.test(ua)
            ? "mobile"
            : "desktop";
        // OBS: vanlig insert, INTE upsert/ON CONFLICT — anon saknar (medvetet)
        // läsrättigheter och ON CONFLICT-konfliktkollen kräver dem. Dublett
        // (23505) betyder bara "sessionen finns redan" och ignoreras tyst.
        const { error: insErr } = await db.from("editor_sessions").insert({
          session_key: key,
          locale: ctx.locale ?? null,
          country: ctx.country ?? null,
          device,
          embedded: typeof window !== "undefined" && window.self !== window.top,
          first_handle: ctx.handle ?? null,
        });
        if (insErr && insErr.code !== "23505") {
          console.warn("[analytics] session insert:", insErr.message);
        }
        if (bot) insertEvent("bot_visit", { bot, handle: ctx.handle });
      }
      const { error: updErr } = await db
        .from("editor_sessions")
        .update({ last_seen_at: new Date().toISOString(), ...(ctx.locale ? { locale: ctx.locale } : {}) })
        .eq("session_key", key);
      if (updErr) console.warn("[analytics] session update:", updErr.message);
    } catch {
      /* spårning får aldrig störa editorn */
    }
  })();
}

/** Logga en händelse. designId/handle/productType i payload lyfts till egna
 *  kolumner (indexerade); resten hamnar i jsonb-payloaden. Robotar loggar
 *  inga vanliga händelser (se currentBot). */
export function track(
  type: string,
  payload: Record<string, unknown> = {},
): void {
  if (currentBot()) return;
  insertEvent(type, payload);
}

function insertEvent(type: string, payload: Record<string, unknown>): void {
  const { designId, handle, productType, ...rest } = payload;
  void (async () => {
    try {
      const { error } = await db.from("editor_events").insert({
        session_key: getSessionKey(),
        type,
        design_id: (designId as string | undefined) ?? null,
        handle: (handle as string | undefined) ?? null,
        product_type: (productType as string | undefined) ?? null,
        payload: rest,
      });
      if (error) console.warn("[analytics] event insert:", error.message);
    } catch {
      /* spårning får aldrig störa editorn */
    }
  })();
}

/** Enkel klientinfo i editor_opened, för att kunna känna igen robotar som
 *  inte säger att de är robotar. Ingen personinfo: webbläsarsträng,
 *  skärmstorlek och antal språk. */
export function clientInfo(): Record<string, unknown> {
  try {
    const nav = navigator;
    return {
      ua: (nav.userAgent ?? "").slice(0, 300),
      screen: `${window.screen?.width ?? 0}x${window.screen?.height ?? 0}`,
      langs: nav.languages?.length ?? 0,
      wd: Boolean(nav.webdriver),
    };
  } catch {
    return {};
  }
}

let interactionWatched = false;
let interacted = false;

/** Som track, men bara när besökaren själv har klickat eller skrivit något.
 *  För val som editorn också gör på egen hand när en mall öppnas (layout,
 *  låtläge), så att de inte ser ut som kundens egna. */
export function trackIfInteracted(type: string, payload: Record<string, unknown> = {}): void {
  if (interacted) track(type, payload);
}

/** Loggar "interacted" en gång per sidladdning, vid första klick, tryck
 *  eller tangent i editorn. Skilj på besökare som gör något och de som bara
 *  öppnar (och robotar, som aldrig klickar). Scroll räknas inte. */
export function watchFirstInteraction(handle?: string): void {
  if (interactionWatched || typeof window === "undefined") return;
  if (currentBot()) return;
  interactionWatched = true;
  const onFirst = () => {
    interacted = true;
    window.removeEventListener("pointerdown", onFirst, true);
    window.removeEventListener("keydown", onFirst, true);
    track("interacted", { handle });
  };
  window.addEventListener("pointerdown", onFirst, true);
  window.addEventListener("keydown", onFirst, true);
}

const trackedOnce = new Set<string>();
/** Loggar en händelse högst en gång per sidladdning och nyckel. */
export function trackOnce(type: string, key: string, payload: Record<string, unknown> = {}): void {
  const k = `${type}:${key}`;
  if (trackedOnce.has(k)) return;
  trackedOnce.add(k);
  track(type, payload);
}

const LEFT_MAX = 5;
let leavingWatched = false;
let leftCount = 0;

/** Loggar "editor_left" när kunden lämnar eller byter bort fliken efter att ha
 *  gjort något: hur länge hon hållit på, vilken flik som var öppen och vad som
 *  fortfarande saknades för att beställa. Visar var editorn är svår att förstå. */
export function watchLeaving(describe: () => Record<string, unknown>): void {
  if (leavingWatched || typeof document === "undefined") return;
  if (currentBot()) return;
  leavingWatched = true;
  const opened = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden" || !interacted || leftCount >= LEFT_MAX) return;
    leftCount++;
    let info: Record<string, unknown> = {};
    try {
      info = describe();
    } catch {
      /* spårning får aldrig störa editorn */
    }
    track("editor_left", { sec: Math.round((Date.now() - opened) / 1000), ...info });
  });
}
