// Rapporter för kundchatten: vilka perioder som ska rapporteras, statistik och
// underlaget till sammanfattningen. Rena funktioner (testas i vitest).
// Hämtning, Claude-anrop och lagring sker i chat/index.ts.
//
// Rapporterna byggs i bakgrunden när någon chattar: första samtalet efter
// midnatt (svensk tid) bygger gårdagens rapport, och på måndagar även förra
// veckans. Inga cron-jobb eller hemligheter behövs.

import { clip } from "./text.ts";

export type ReportKind = "daily" | "weekly";

export interface ReportPeriod {
  kind: ReportKind;
  start: Date;
  end: Date;
  /** Läsbar period, t.ex. "2026-12-11" eller "2026-12-07 – 2026-12-13". */
  label: string;
}

const TZ = "Europe/Stockholm";
const DAY_MS = 86_400_000;

interface LocalDate { y: number; m: number; d: number; weekday: number }

/** Datum och veckodag (0 = söndag) i Stockholm för ett ögonblick. */
export function stockholmDate(at: Date): LocalDate {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short",
  });
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  return {
    y: Number(p.year), m: Number(p.month), d: Number(p.day),
    weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday),
  };
}

/** Stockholms avvikelse från UTC i minuter vid ett ögonblick (60 vintertid, 120 sommartid). */
function offsetMinutes(at: Date): number {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return Math.round((asUtc - at.getTime()) / 60_000);
}

/** När ett datum börjar (midnatt) i Stockholm, som ett UTC-ögonblick. */
export function stockholmMidnight(y: number, m: number, d: number): Date {
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - offsetMinutes(new Date(guess)) * 60_000;
  const again = offsetMinutes(new Date(t));
  if (again !== offsetMinutes(new Date(guess))) t = guess - again * 60_000;
  return new Date(t);
}

function ymd(x: LocalDate): string {
  return `${x.y}-${String(x.m).padStart(2, "0")}-${String(x.d).padStart(2, "0")}`;
}

/** Perioder som ska ha en rapport vid `now`: gårdagen, och på måndagar även förra veckan (mån–sön). */
export function duePeriods(now: Date): ReportPeriod[] {
  const t = stockholmDate(now);
  const today = stockholmMidnight(t.y, t.m, t.d);
  // Mitt på gårdagen respektive förra måndagen, så att sommartidsbyten inte flyttar datumet.
  const y = stockholmDate(new Date(today.getTime() - DAY_MS / 2));
  const out: ReportPeriod[] = [
    { kind: "daily", start: stockholmMidnight(y.y, y.m, y.d), end: today, label: ymd(y) },
  ];
  if (t.weekday === 1) {
    const w = stockholmDate(new Date(today.getTime() - 6.5 * DAY_MS));
    out.push({ kind: "weekly", start: stockholmMidnight(w.y, w.m, w.d), end: today, label: `${ymd(w)} – ${ymd(y)}` });
  }
  return out;
}

export interface ConvRow {
  id: string;
  locale: string | null;
  country: string | null;
  products_shown: string[] | null;
  order_lookups: number | null;
  escalated: boolean | null;
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_read_tokens?: number | null;
  cache_write_tokens?: number | null;
}

export interface MsgRow {
  conversation_id: string;
  role: string;
  content: string | null;
}

export interface ReportStats {
  conversations: number;
  customerMessages: number;
  orderLookups: number;
  escalations: number;
  locales: Record<string, number>;
  countries: Record<string, number>;
  /** Produkter som visades som kort, flest samtal först. */
  topProducts: Array<[string, number]>;
  /** Tokens för samtalen i perioden (hela samtalen, även delar utanför perioden). */
  tokens: { input: number; output: number; cacheRead: number; cacheWrite: number };
}

/** Siffrorna för en period. Räknar bara samtal som har meddelanden i perioden. */
export function reportStats(convs: ConvRow[], msgs: MsgRow[]): ReportStats {
  const active = new Set(msgs.map((m) => m.conversation_id));
  const list = convs.filter((c) => active.has(c.id));
  const count = (key: (c: ConvRow) => string | null) => {
    const out: Record<string, number> = {};
    for (const c of list) {
      const k = key(c) || "okänt";
      out[k] = (out[k] ?? 0) + 1;
    }
    return out;
  };
  const products = new Map<string, number>();
  for (const c of list) for (const h of c.products_shown ?? []) products.set(h, (products.get(h) ?? 0) + 1);
  const sum = (f: (c: ConvRow) => number | null | undefined) => list.reduce((s, c) => s + (f(c) ?? 0), 0);
  return {
    conversations: list.length,
    customerMessages: msgs.filter((m) => m.role === "user").length,
    orderLookups: sum((c) => c.order_lookups),
    escalations: list.filter((c) => c.escalated).length,
    locales: count((c) => c.locale),
    countries: count((c) => c.country),
    topProducts: [...products.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10),
    tokens: {
      input: sum((c) => c.input_tokens),
      output: sum((c) => c.output_tokens),
      cacheRead: sum((c) => c.cache_read_tokens),
      cacheWrite: sum((c) => c.cache_write_tokens),
    },
  };
}

/** Mejl, ordernummer och telefonnummer bort innan texten lämnar databasen. */
export function redactPersonal(s: string): string {
  return s
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[mejl]")
    .replace(/#\s?\d{3,}/g, "[ordernr]")
    .replace(/\+?\d[\d\s-]{6,}\d/g, "[nummer]");
}

/** Samtalen som text för sammanfattningen (K = kund, A = Anders), kortade och utan personuppgifter. */
export function reportTranscript(msgs: MsgRow[], maxChars = 40_000): string {
  const byConv = new Map<string, MsgRow[]>();
  for (const m of msgs) {
    if (!byConv.has(m.conversation_id)) byConv.set(m.conversation_id, []);
    byConv.get(m.conversation_id)!.push(m);
  }
  const blocks: string[] = [];
  let used = 0;
  for (const list of byConv.values()) {
    const lines = list.map((m) => {
      const text = redactPersonal(String(m.content ?? "").replace(/\s+/g, " ").trim());
      return `${m.role === "user" ? "K" : "A"}: ${clip(text, m.role === "user" ? 300 : 160)}`;
    });
    const block = `Samtal ${blocks.length + 1}:\n${lines.join("\n")}`;
    if (used + block.length > maxChars) break;
    blocks.push(block);
    used += block.length + 2;
  }
  return blocks.join("\n\n");
}

export const REPORT_PROMPT = `Du sammanfattar kundchatten på arthena.se (personliga väggtavlor som kunden designar själv) för butiksägaren. Underlaget är samtal mellan kunder (K) och chattassistenten Anders (A).

Skriv på svenska, sakligt och kort, högst cirka 350 ord. Ingen fetstil och inga rubriker med #. Använd exakt dessa fyra delar, var och en med rubrikraden följd av punkter som börjar med "- ":
Vanligaste frågorna: 3–8 teman, med ungefärligt antal samtal per tema och ett kort omskrivet exempel.
Obesvarat eller till kundtjänsten: frågor där Anders inte kunde svara säkert, svarade fel eller öppnade formuläret.
Efterfrågat som saknas: produkter, motiv, storlekar eller funktioner som kunder bad om men som inte finns.
Förslag: 1–3 konkreta förbättringar av sajten, produktsidorna eller Anders underlag.

Ta aldrig med namn, mejladresser, ordernummer, telefonnummer eller andra personuppgifter. Finns inget att säga under en del: skriv "- Inget särskilt."`;
