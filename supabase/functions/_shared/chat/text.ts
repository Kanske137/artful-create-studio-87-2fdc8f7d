// Rena hjälpfunktioner för kundchatten (inga Deno- eller nätverksberoenden,
// så de kan testas med vitest i src/test/chat-backend.test.ts).

/** Språk som chattens gränssnitt och regler stöder fullt ut. */
export const CHAT_LOCALES = ["sv", "en", "da", "fi", "de", "fr"] as const;
export type ChatLocale = (typeof CHAT_LOCALES)[number];

export function toChatLocale(raw: unknown): ChatLocale {
  const s = String(raw ?? "").toLowerCase().slice(0, 2);
  return (CHAT_LOCALES as readonly string[]).includes(s) ? (s as ChatLocale) : "sv";
}

/** Landskod för priser och produktkort. Okänd eller saknad → Sverige. */
export function toCountry(raw: unknown): string {
  const s = String(raw ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(s) ? s : "SE";
}

/** Butikens rot-URL för marknaden ("/" eller "/de-de"), utan avslutande snedstreck. */
export function toRootUrl(raw: unknown): string {
  const s = String(raw ?? "/").trim();
  if (!/^\/[a-z]{2}(-[a-z]{2,4})?\/?$/i.test(s)) return "";
  return s.replace(/\/$/, "").toLowerCase();
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'",
  "&nbsp;": " ", "&ndash;": "–", "&mdash;": "—", "&hellip;": "…", "&rsquo;": "’", "&lsquo;": "‘",
  "&rdquo;": "”", "&ldquo;": "“", "&aring;": "å", "&auml;": "ä", "&ouml;": "ö", "&Aring;": "Å",
  "&Auml;": "Ä", "&Ouml;": "Ö", "&eacute;": "é", "&uuml;": "ü", "&times;": "×",
};

/** HTML → ren text med radbrytningar vid block. Kortas till maxLen tecken. */
export function htmlToText(html: string | null | undefined, maxLen = 4000): string {
  if (!html) return "";
  let s = String(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, " ");
  s = s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-zA-Z]+;|&#39;/g, (m) => ENTITIES[m] ?? " ");
  s = s.replace(/[ \t\f\v]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return clip(s, maxLen);
}

export function clip(s: string, maxLen: number): string {
  if (s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const sp = cut.lastIndexOf(" ");
  return (sp > maxLen * 0.6 ? cut.slice(0, sp) : cut).trimEnd() + " …";
}

/**
 * Tar bort sådant chatten aldrig får återge: tryckpartnerns namn och
 * telefonnummer. Körs på all butikstext innan den blir kunskapsbas.
 */
export function scrubStoreText(s: string): string {
  return s
    .replace(/\bgelato\b(\.com)?/gi, "vår tryckpartner")
    // Telefonnummer: +46 70-123 45 67, 070-123 45 67, 0701234567 m.fl.
    .replace(/(?:\+|00)\d{1,3}[\s-]?\(?\d{1,4}\)?(?:[\s-]?\d{2,4}){2,4}/g, "[telefon borttaget]")
    .replace(/\b0\d{1,3}[\s-]?\d{2,3}(?:[\s-]?\d{2}){2,3}\b/g, "[telefon borttaget]");
}

/** Produkt-, sid- och kollektionshandles: bara a–z, 0–9 och bindestreck. */
export function isSafeHandle(h: unknown): h is string {
  return typeof h === "string" && /^[a-z0-9][a-z0-9-]{0,99}$/.test(h);
}

/** Mejl jämförs utan hänsyn till skiftläge och omgivande blanksteg. */
export function sameEmail(a: unknown, b: unknown): boolean {
  const x = String(a ?? "").trim().toLowerCase();
  const y = String(b ?? "").trim().toLowerCase();
  return x.length > 3 && x.includes("@") && x === y;
}

/** "#1384", "1384", "order 1384", "nr. 1384" → "#1384". Annars null. */
export function normalizeOrderNumber(raw: unknown): string | null {
  const m = String(raw ?? "").match(/(\d{3,7})/);
  return m ? `#${m[1]}` : null;
}

/** Belopp med valuta enligt språk, utan decimaler när beloppet är jämnt. */
export function formatMoney(amount: number | string, currency: string, locale: string): string {
  const n = typeof amount === "string" ? Number(amount) : amount;
  if (!Number.isFinite(n)) return "";
  const whole = Math.abs(n - Math.round(n)) < 0.005;
  try {
    return new Intl.NumberFormat(localeTag(locale), {
      style: "currency",
      currency,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}

function localeTag(locale: string): string {
  switch (locale) {
    case "sv": return "sv-SE";
    case "da": return "da-DK";
    case "fi": return "fi-FI";
    case "de": return "de-DE";
    case "fr": return "fr-FR";
    default: return "en-IE";
  }
}

/** Kort, stabil text för loggar: tar bort mejladresser och långa siffersekvenser. */
export function redactForLog(s: string): string {
  return s
    .replace(/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, "[mejl]")
    .replace(/\d{6,}/g, "[nummer]");
}
