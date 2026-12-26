// Alfabet per språk och tolkning av kundens text (namn, syskonrader,
// egenskaper) för barntavlorna.

export const KIDS_LANGS = ["sv", "da", "fi", "en", "de", "fr"] as const;
export type KidsLang = (typeof KIDS_LANGS)[number];

const AZ = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export const ALPHABETS: Record<KidsLang, string[]> = {
  sv: [...AZ, "Å", "Ä", "Ö"],
  fi: [...AZ, "Å", "Ä", "Ö"],
  da: [...AZ, "Æ", "Ø", "Å"],
  en: AZ,
  de: [...AZ, "Ä", "Ö", "Ü"],
  fr: AZ,
};

/** Butikens språk → alfabetets språk (okända språk ⇒ engelska A–Z). */
export function kidsLangFor(locale: string | null | undefined): KidsLang {
  const base = (locale ?? "sv").toLowerCase().split(/[-_]/)[0] ?? "sv";
  if (base === "nb" || base === "no" || base === "nn") return "da";
  return (KIDS_LANGS as readonly string[]).includes(base) ? (base as KidsLang) : "en";
}

const upper = (s: string, lang: KidsLang) => s.toLocaleUpperCase(lang === "sv" || lang === "fi" ? "sv" : lang);

/** Bokstaven som den motsvarar i språkets alfabet (för markering i ABC:t):
 *  É → E, Ü → U (sv) eller Ü (de), Ø → Ö (sv) eller Ø (da). */
export function toAlphabet(ch: string, lang: KidsLang): string | null {
  const u = upper(ch, lang);
  const abc = ALPHABETS[lang];
  if (abc.includes(u)) return u;
  const swaps: Record<string, string[]> = {
    Ø: ["Ö", "O"],
    Ö: ["Ø", "O"],
    Æ: ["Ä", "A"],
    Ä: ["Æ", "A"],
    Å: ["A"],
    Ü: ["U", "Y"],
  };
  for (const alt of swaps[u] ?? []) if (abc.includes(alt)) return alt;
  const base = u.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return abc.includes(base) ? base : null;
}

/** Är tecknet en bokstav (alla skriftsystem)? */
export function isLetter(ch: string): boolean {
  return /\p{L}/u.test(ch);
}

/** Första ordet i texten (namnet utan efternamn), utan siffror och tecken. */
export function firstWord(text: string): string {
  const t = (text ?? "").trim();
  const m = t.match(/[\p{L}][\p{L}'’-]*/u);
  return m ? m[0] : "";
}

/** Namnets bokstäver i versaler (bindestreck och apostrofer bort). */
export function nameLetters(text: string, lang: KidsLang, max = 12): string[] {
  const word = firstWord(text);
  return Array.from(upper(word, lang))
    .filter(isLetter)
    .slice(0, max);
}

/** Där ett långt namn (n bokstäver) delas på två rader: vid bindestrecket
 *  (Åsa-Lisa ⇒ ÅSA och LISA, Ann-Charlotte ⇒ ANN och CHARLOTTE), annars på mitten. */
export function splitAt(text: string, lang: KidsLang, n: number): number {
  const half = Math.ceil(n / 2);
  const word = firstWord(text);
  const i = word.indexOf("-");
  if (i < 0) return half;
  const first = nameLetters(word.slice(0, i), lang).length;
  return first > 0 && first < n && Math.max(first, n - first) <= 9 ? first : half;
}

/** Första bokstaven i namnet, i versal. Tomt namn ⇒ fallback. */
export function firstLetter(text: string, lang: KidsLang, fallback = "A"): string {
  return nameLetters(text, lang, 1)[0] ?? fallback;
}

/** Bokstäverna i namnet som finns i alfabetet (för markering i ABC:t). */
export function alphabetHits(text: string, lang: KidsLang): Set<string> {
  const hits = new Set<string>();
  for (const ch of nameLetters(text, lang, 40)) {
    const a = toAlphabet(ch, lang);
    if (a) hits.add(a);
  }
  return hits;
}

export interface Sibling {
  name: string;
  detail: string;
  letter: string;
}

/** Syskonrader: "Alva 2019", "Nils 3 maj 2022". Namnet är allt före första
 *  ordet med en siffra; resten är detaljen. Högst max rader. */
export function parseSiblings(text: string, lang: KidsLang, max = 4): Sibling[] {
  const out: Sibling[] = [];
  for (const raw of (text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    const i = parts.findIndex((p) => /\d/.test(p));
    const name = (i < 0 ? parts : parts.slice(0, i)).join(" ").replace(/[,;·–-]+$/, "").trim();
    const detail = i < 0 ? "" : parts.slice(i).join(" ");
    const letter = firstLetter(name, lang, "");
    if (!name || !letter) continue;
    out.push({ name, detail, letter });
    if (out.length >= max) break;
  }
  return out;
}

/** Egna egenskaper: en per rad (eller kommaseparerade på en rad). */
export function parseTraits(text: string): string[] {
  const t = (text ?? "").trim();
  if (!t) return [];
  const lines = t.split(/\r?\n/).map((s) => s.trim());
  if (lines.length === 1 && lines[0]!.includes(",")) return lines[0]!.split(",").map((s) => s.trim());
  return lines;
}
