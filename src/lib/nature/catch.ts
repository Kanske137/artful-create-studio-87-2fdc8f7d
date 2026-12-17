// Fångsttavla: fiskarna kunden kan välja, deras namn på sex språk och texterna
// som fylls från kundens fångst ([[title]], [[fish]], [[weight]] …). Samma
// funktioner används i editorn, i tryckfilen och i kundvagnen.
//
// Fiskarna ritas i draw/fish.ts. Namnen följer kundens språk; för gädda,
// abborre, öring, gös och lax är de desamma som i Faktaplanschen (species.ts).
import type { CatchEntry } from "@/lib/template-schema";
import { LOCALES } from "./format";
import type { L6, SpeciesLang } from "./species";

const N = (sv: string, en: string, da: string, fi: string, de: string, fr: string): L6 => ({ sv, en, da, fi, de, fr });

export interface CatchFish {
  id: string;
  latin: string;
  names: L6;
  /** Franskans genus (le/la) för rubriken "Le brochet d'Erik". */
  fr: "m" | "f";
}

/** I den ordning de visas i kundpanelen: insjöns rovfiskar, laxfiskarna,
 *  karpfiskarna och havets fiskar. */
export const CATCH_FISH: CatchFish[] = [
  { id: "gadda", latin: "Esox lucius", names: N("Gädda", "Pike", "Gedde", "Hauki", "Hecht", "Brochet"), fr: "m" },
  { id: "abborre", latin: "Perca fluviatilis", names: N("Abborre", "Perch", "Aborre", "Ahven", "Flussbarsch", "Perche"), fr: "f" },
  { id: "gos", latin: "Sander lucioperca", names: N("Gös", "Zander", "Sandart", "Kuha", "Zander", "Sandre"), fr: "m" },
  { id: "oring", latin: "Salmo trutta", names: N("Öring", "Brown trout", "Ørred", "Taimen", "Forelle", "Truite commune"), fr: "f" },
  { id: "havsoring", latin: "Salmo trutta", names: N("Havsöring", "Sea trout", "Havørred", "Meritaimen", "Meerforelle", "Truite de mer"), fr: "f" },
  { id: "regnbage", latin: "Oncorhynchus mykiss", names: N("Regnbåge", "Rainbow trout", "Regnbueørred", "Kirjolohi", "Regenbogenforelle", "Truite arc-en-ciel"), fr: "f" },
  { id: "lax", latin: "Salmo salar", names: N("Lax", "Atlantic salmon", "Laks", "Lohi", "Lachs", "Saumon atlantique"), fr: "m" },
  { id: "roding", latin: "Salvelinus alpinus", names: N("Röding", "Arctic char", "Fjeldørred", "Nieriä", "Seesaibling", "Omble chevalier"), fr: "m" },
  { id: "harr", latin: "Thymallus thymallus", names: N("Harr", "Grayling", "Stalling", "Harjus", "Äsche", "Ombre commun"), fr: "m" },
  { id: "karp", latin: "Cyprinus carpio", names: N("Karp", "Common carp", "Karpe", "Karppi", "Karpfen", "Carpe commune"), fr: "f" },
  { id: "mal", latin: "Silurus glanis", names: N("Mal", "Wels catfish", "Malle", "Monni", "Wels", "Silure glane"), fr: "m" },
  { id: "torsk", latin: "Gadus morhua", names: N("Torsk", "Cod", "Torsk", "Turska", "Dorsch", "Morue"), fr: "f" },
  { id: "makrill", latin: "Scomber scombrus", names: N("Makrill", "Mackerel", "Makrel", "Makrilli", "Makrele", "Maquereau"), fr: "m" },
];

const BY_ID = new Map(CATCH_FISH.map((f) => [f.id, f]));

/** Fisken med id, annars gäddan. */
export function catchFish(id: string | undefined): CatchFish {
  return (id && BY_ID.get(id)) || CATCH_FISH[0]!;
}

export const isCatchFish = (id: string | undefined): boolean => !!id && BY_ID.has(id);

/** Fiskens namn som rubrik eller i en lista: "Gädda", "Atlantic salmon". */
export function fishName(id: string, lang: SpeciesLang): string {
  return catchFish(id).names[lang];
}

/** Engelska namn som behåller stor bokstav mitt i en mening. */
const KEEP_CASE = new Set(["Atlantic salmon", "Arctic char"]);

/** Fiskens namn mitt i en mening: "gädda", "Hecht" (tyskans substantiv behåller
 *  stor bokstav), "Arctic char". */
export function fishInSentence(id: string, lang: SpeciesLang): string {
  const n = fishName(id, lang);
  if (lang === "de" || KEEP_CASE.has(n)) return n;
  return n.charAt(0).toLocaleLowerCase(LOCALES[lang]) + n.slice(1);
}

const capitalize = (s: string, lang: SpeciesLang) => (s ? s.charAt(0).toLocaleUpperCase(LOCALES[lang]) + s.slice(1) : s);

/** Rubriken: fiskarens namn i genitiv och fisken. "Eriks gädda", "Erik's
 *  pike", "Erikin hauki", "Eriks Hecht", "Le brochet d'Erik". Utan namn blir
 *  det bara fiskens namn. */
export function catchTitle(angler: string, id: string, lang: SpeciesLang): string {
  const name = angler.trim();
  if (!name) return fishName(id, lang);
  const fish = fishInSentence(id, lang);
  const sibilant = /[sxzß]$/i.test(name);
  switch (lang) {
    case "sv":
      return `${sibilant ? name : `${name}s`} ${fish}`;
    case "da":
    case "de":
      return `${sibilant ? `${name}'` : `${name}s`} ${fish}`;
    case "en":
      return `${name}'s ${fish}`;
    case "fi":
      return `${/[aeiouyåäö]$/i.test(name) ? `${name}n` : `${name}in`} ${fish}`;
    case "fr": {
      const f = catchFish(id);
      const vowelFish = /^[aeiouyàâäéèêëîïôöùûüh]/i.test(fish);
      const article = vowelFish ? "L'" : f.fr === "f" ? "La " : "Le ";
      const de = /^[aeiouyàâäéèêëîïôöùûüh]/i.test(name) ? "d'" : "de ";
      return `${article}${fish} ${de}${name}`;
    }
  }
}

// ------------------------------------------------------------ mått och datum

const num = (v: number, lang: SpeciesLang, max = 2) =>
  new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: max, useGrouping: false }).format(v);

/** "11,4 kg" (tom sträng utan vikt). */
export function formatWeight(kg: number | undefined, lang: SpeciesLang): string {
  return kg && kg > 0 ? `${num(kg, lang)} kg` : "";
}

/** "108 cm" (tom sträng utan längd). */
export function formatLength(cm: number | undefined, lang: SpeciesLang): string {
  return cm && cm > 0 ? `${num(cm, lang, 1)} cm` : "";
}

/** ÅÅÅÅ-MM-DD → datum i UTC (så att dagen inte flyttas av tidszonen). */
function parseDate(iso: string | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  if (!m) return null;
  const [y, mo, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(y, mo - 1, day));
  // 2027-02-30 och liknande ogiltiga datum blir inte en dag i nästa månad.
  return d.getUTCFullYear() === y && d.getUTCMonth() === mo - 1 && d.getUTCDate() === day ? d : null;
}

const dateFmt = (iso: string | undefined, lang: SpeciesLang, o: Intl.DateTimeFormatOptions) => {
  const d = parseDate(iso);
  return d ? new Intl.DateTimeFormat(LOCALES[lang], { ...o, timeZone: "UTC" }).format(d) : "";
};

/** "14 maj 2027". */
export const formatDate = (iso: string | undefined, lang: SpeciesLang) => dateFmt(iso, lang, { day: "numeric", month: "long", year: "numeric" });
/** "14 maj". */
export const formatDayMonth = (iso: string | undefined, lang: SpeciesLang) => dateFmt(iso, lang, { day: "numeric", month: "long" });
/** "maj". */
export const formatMonth = (iso: string | undefined, lang: SpeciesLang) => dateFmt(iso, lang, { month: "long" });
/** "2027". */
export const formatYear = (iso: string | undefined) => (parseDate(iso) ? iso!.slice(0, 4) : "");

/** Raden under fisken i Säsongens fångster: "Gädda · 9,2 kg · 98 cm · Vänern, maj". */
export function catchLine(c: CatchEntry, lang: SpeciesLang): string {
  const where = [c.place?.trim(), formatMonth(c.date, lang)].filter(Boolean).join(", ");
  return [fishName(c.species, lang), formatWeight(c.weight, lang), formatLength(c.length, lang), where].filter(Boolean).join("  ·  ");
}

// ------------------------------------------------------------ etiketter

export const CATCH_LABELS: Record<"angler" | "weight" | "length" | "place" | "date", L6> = {
  angler: N("Fångad av", "Caught by", "Fanget af", "Kalastaja", "Gefangen von", "Pêché par"),
  weight: N("Vikt", "Weight", "Vægt", "Paino", "Gewicht", "Poids"),
  length: N("Längd", "Length", "Længde", "Pituus", "Länge", "Longueur"),
  place: N("Plats", "Place", "Sted", "Paikka", "Ort", "Lieu"),
  date: N("Datum", "Date", "Dato", "Päivämäärä", "Datum", "Date"),
};

// ------------------------------------------------------------ textmönster

/** Fälten som texterna och lagren kan använda (kundpanelen visar bara dem). */
export type CatchField = "angler" | "weight" | "length" | "date" | "place";

export const CATCH_TOKENS = ["title", "fish", "latin", "name", "weight", "length", "date", "daymonth", "year", "place"] as const;
const TOKEN_FIELD: Partial<Record<(typeof CATCH_TOKENS)[number], CatchField>> = {
  title: "angler",
  name: "angler",
  weight: "weight",
  length: "length",
  date: "date",
  daymonth: "date",
  year: "date",
  place: "place",
};

/** Fälten ett textmönster använder ([[weight]] → vikt …). */
export function catchFieldsIn(pattern: string): CatchField[] {
  const out = new Set<CatchField>();
  for (const m of pattern.matchAll(/\[\[([a-z]+)\]\]/g)) {
    const f = TOKEN_FIELD[m[1] as (typeof CATCH_TOKENS)[number]];
    if (f) out.add(f);
  }
  return [...out];
}

function tokenValue(token: string, c: CatchEntry, angler: string, lang: SpeciesLang): string | null {
  switch (token) {
    case "title":
      return catchTitle(angler, c.species, lang);
    case "fish":
      return fishName(c.species, lang);
    case "latin":
      return catchFish(c.species).latin;
    case "name":
      return angler.trim();
    case "weight":
      return formatWeight(c.weight, lang);
    case "length":
      return formatLength(c.length, lang);
    case "date":
      return formatDate(c.date, lang);
    case "daymonth":
      return formatDayMonth(c.date, lang);
    case "year":
      return formatYear(c.date);
    case "place":
      return c.place?.trim() ?? "";
    default:
      return null;
  }
}

/** Fyller [[title]], [[fish]], [[latin]], [[name]], [[weight]], [[length]],
 *  [[date]], [[daymonth]], [[year]] och [[place]] från den första fångsten.
 *  Delar som skiljs med " · " och blir tomma tas bort, så att det aldrig står
 *  "· Hjälmaren ·" när kunden lämnat vikten tom. */
export function catchTextFor(pattern: string, catches: CatchEntry[], angler: string, lang: SpeciesLang): string {
  const c = catches[0];
  if (!c) return pattern;
  return pattern
    .split("\n")
    .map((line) => {
      const parts = line.split(/(\s+·\s+)/);
      const kept: string[] = [];
      let sep = "  ·  ";
      for (let i = 0; i < parts.length; i += 2) {
        const seg = parts[i]!;
        if (i > 0) sep = parts[i - 1]!;
        let hadToken = false;
        let empty = true;
        const filled = seg.replace(/\[\[([a-z]+)\]\]/g, (all, t: string) => {
          const v = tokenValue(t, c, angler, lang);
          if (v === null) return all;
          hadToken = true;
          if (v) empty = false;
          return v;
        });
        if (hadToken && empty && !filled.replace(/[\s,·:–—-]/g, "")) continue;
        // Tomma värden får inte lämna kommatecken efter sig ("Öring, " utan längd).
        const clean = hadToken ? filled.replace(/^[\s,]*,\s*/, "").replace(/\s*,[\s,]*$/, "").replace(/,\s*,/g, ",") : filled;
        kept.push(hadToken && empty ? clean.trim() : clean);
      }
      return kept.join(sep);
    })
    .join("\n");
}
