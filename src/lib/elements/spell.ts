// Grundämnen för periodiska-systemet-lagret: stava ett namn med
// grundämnessymboler, hitta ett grundämne i en text (jubileum) och formatera
// namn och atomvikt per språk. Ren logik utan DOM, delas av editor och tryck.
import { ELEMENTS, type ElementData, type ElementLang } from "./data";

export { ELEMENTS };
export type { ElementData, ElementLang };

export const ELEMENT_BY_Z: ReadonlyMap<number, ElementData> = new Map(ELEMENTS.map((e) => [e.z, e]));
const BY_SYMBOL: ReadonlyMap<string, ElementData> = new Map(ELEMENTS.map((e) => [e.symbol.toLowerCase(), e]));

export type SpellToken =
  /** Ett grundämne. `text` är kundens bokstäver som rutan står för. */
  | { kind: "element"; element: ElementData; text: string }
  /** En bokstav (eller ett tecken) utan grundämne. */
  | { kind: "letter"; text: string }
  /** Mellanrum mellan ord. */
  | { kind: "space" };

export interface SpellResult {
  tokens: SpellToken[];
  /** Bokstäver som blev grundämnen. */
  matchedLetters: number;
  /** Alla bokstäver (utan mellanrum). */
  totalLetters: number;
  /** Antal olika uppdelningar med lika många träffade bokstäver som den bästa. */
  alternatives: number;
  /** Vald uppdelning (0 = bästa). */
  choice: number;
}

type Piece = { kind: "element"; element: ElementData; text: string } | { kind: "letter"; text: string };

const SPACE_RE = /[\s\-_/]+/u;
const LETTER_RE = /\p{L}/u;

/** Alla uppdelningar av ett ord, sorterade: minst omatchade, sedan minst rutor. */
function segmentWord(word: string, limit: number): Piece[][] {
  const chars = Array.from(word);
  const n = chars.length;
  // bästa[i] = (omatchade, rutor) för resten av ordet från i, för att kunna beskära.
  const best: Array<[number, number]> = new Array(n + 1);
  best[n] = [0, 0];
  for (let i = n - 1; i >= 0; i--) {
    const opts: Array<[number, number]> = [];
    if (i + 1 < n && BY_SYMBOL.has((chars[i] + chars[i + 1]).toLowerCase())) {
      const r = best[i + 2];
      opts.push([r[0], r[1] + 1]);
    }
    if (BY_SYMBOL.has(chars[i].toLowerCase())) {
      const r = best[i + 1];
      opts.push([r[0], r[1] + 1]);
    }
    const r = best[i + 1];
    opts.push([r[0] + (LETTER_RE.test(chars[i]) ? 1 : 0), r[1] + 1]);
    opts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    best[i] = opts[0];
  }
  const minUnmatched = best[0][0];

  const out: Array<{ pieces: Piece[]; unmatched: number; tiles: number }> = [];
  const walk = (i: number, acc: Piece[], unmatched: number) => {
    if (out.length >= 4096) return;
    // Beskär grenar som inte kan nå minsta antalet omatchade.
    if (unmatched + best[i][0] > minUnmatched) return;
    if (i === n) {
      out.push({ pieces: acc.slice(), unmatched, tiles: acc.length });
      return;
    }
    if (i + 1 < n) {
      const el = BY_SYMBOL.get((chars[i] + chars[i + 1]).toLowerCase());
      if (el) {
        acc.push({ kind: "element", element: el, text: chars[i] + chars[i + 1] });
        walk(i + 2, acc, unmatched);
        acc.pop();
      }
    }
    const one = BY_SYMBOL.get(chars[i].toLowerCase());
    if (one) {
      acc.push({ kind: "element", element: one, text: chars[i] });
      walk(i + 1, acc, unmatched);
      acc.pop();
    } else {
      acc.push({ kind: "letter", text: chars[i] });
      walk(i + 1, acc, unmatched + (LETTER_RE.test(chars[i]) ? 1 : 0));
      acc.pop();
    }
  };
  walk(0, [], 0);
  out.sort((a, b) => a.tiles - b.tiles);
  return out.slice(0, Math.max(1, limit)).map((o) => o.pieces);
}

/**
 * Stava en text med grundämnessymboler. Varje ord delas upp så att så många
 * bokstäver som möjligt blir grundämnen, och bland de uppdelningarna väljs den
 * med minst antal rutor (tvåbokstavssymboler först). Bokstäver som inte ingår i
 * någon symbol (J, Q, Å, Ä, Ö med flera) blir egna rutor. `choice` väljer en
 * annan uppdelning med lika många träffar, om det finns.
 */
export function spellWithElements(
  text: string,
  opts: { choice?: number; maxAlternativesPerWord?: number } = {},
): SpellResult {
  const words = text.normalize("NFC").trim().split(SPACE_RE).filter(Boolean);
  const perWord = words.map((w) => segmentWord(w, opts.maxAlternativesPerWord ?? 12));
  const alternatives = perWord.reduce((acc, list) => Math.min(acc * list.length, 1e6), 1);
  const choice = Math.max(0, Math.floor(opts.choice ?? 0)) % Math.max(1, alternatives);

  // Blandad bas: sista ordet varierar snabbast.
  const picks: number[] = new Array(perWord.length).fill(0);
  let rest = choice;
  for (let i = perWord.length - 1; i >= 0; i--) {
    const len = perWord[i].length;
    picks[i] = rest % len;
    rest = Math.floor(rest / len);
  }

  const tokens: SpellToken[] = [];
  let matched = 0;
  let total = 0;
  perWord.forEach((list, i) => {
    if (i > 0) tokens.push({ kind: "space" });
    for (const p of list[picks[i]]) {
      tokens.push(p);
      const letters = Array.from(p.text).filter((c) => LETTER_RE.test(c)).length;
      total += letters;
      if (p.kind === "element") matched += letters;
    }
  });
  return { tokens, matchedLetters: matched, totalLetters: total, alternatives, choice };
}

/** Atomnumren som en stavning använder (för att markera rutor i hela systemet). */
export function elementsInSpelling(result: SpellResult): Set<number> {
  const out = new Set<number>();
  for (const t of result.tokens) if (t.kind === "element") out.add(t.element.z);
  return out;
}

// Bröllopsdagar och ord som syftar på ett grundämne utan att vara dess namn.
const EXTRA_WORDS: Record<string, number> = {
  diamant: 6, // sv, da, de, fr: diamantbröllop = kol
  diamond: 6,
  timantti: 6,
};

const NAME_TO_Z: Array<[string, number]> = (() => {
  const pairs: Array<[string, number]> = [];
  for (const e of ELEMENTS) {
    for (const name of Object.values(e.names)) pairs.push([name.toLowerCase(), e.z]);
  }
  for (const [w, z] of Object.entries(EXTRA_WORDS)) pairs.push([w, z]);
  // Längst först så att t.ex. "kvicksilver" vinner över "silver".
  pairs.sort((a, b) => b[0].length - a[0].length);
  return pairs;
})();

/**
 * Hitta ett grundämne i en text: ett atomnummer (1–118), ett grundämnesnamn på
 * något av de sex språken eller början av ett sammansatt ord ("Silverbröllop" ⇒
 * silver, "Diamantbröllop" ⇒ kol), annars en symbol skriven som symbol ("Ag").
 */
export function resolveElement(text: string): ElementData | null {
  const clean = text.normalize("NFC").trim();
  if (!clean) return null;
  const num = clean.match(/^\d{1,3}$/u);
  if (num) return ELEMENT_BY_Z.get(Number(num[0])) ?? null;

  const words = clean.split(/[^\p{L}]+/u).filter(Boolean);
  for (const word of words) {
    const lower = word.toLowerCase();
    for (const [name, z] of NAME_TO_Z) {
      // Korta namn (or, tin, bly, kol) bara som hela ord, längre även som förled.
      if (lower === name || (name.length >= 4 && lower.startsWith(name))) {
        return ELEMENT_BY_Z.get(z) ?? null;
      }
    }
  }
  for (const word of words) {
    if (word.length <= 2) {
      const el = BY_SYMBOL.get(word.toLowerCase());
      if (el && el.symbol === word) return el;
    }
  }
  return null;
}

/** Butiksspråk ("sv", "sv-SE", "da" …) ⇒ språk för grundämnesnamnen. */
export function elementLangFor(locale: string | null | undefined): ElementLang {
  const base = (locale ?? "").toLowerCase().slice(0, 2);
  return base === "sv" || base === "da" || base === "fi" || base === "de" || base === "fr" ? base : "en";
}

/** Namnet med stor begynnelsebokstav, som det skrivs i rutan. */
export function elementName(el: ElementData, lang: ElementLang): string {
  const name = el.names[lang] ?? el.names.en;
  return name.charAt(0).toLocaleUpperCase(lang) + name.slice(1);
}

/** Atomvikt för rutan: högst tre decimaler, decimalkomma utom på engelska,
 *  och [masstal] för ämnen utan standardatomvikt. */
export function formatWeight(el: ElementData, lang: ElementLang): string {
  if (el.massNumber) return `[${el.massNumber}]`;
  const s = String(Number(el.weight.toFixed(3)));
  return lang === "en" ? s : s.replace(".", ",");
}
