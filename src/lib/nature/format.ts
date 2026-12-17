// Faktaplanschens texter: etiketter, mått, månader och mönster ([[name]] …)
// på kundens språk. Samma funktioner används i editorn, i tryckfilen och i
// kundvagnen.
import type { FactKey, L6, Life, MonthsKind, Range, Species, SpeciesGroup, SpeciesLang, Winter } from "./species";

const L = (sv: string, en: string, da: string, fi: string, de: string, fr: string): L6 => ({ sv, en, da, fi, de, fr });

export const LOCALES: Record<SpeciesLang, string> = {
  sv: "sv-SE",
  en: "en-GB",
  da: "da-DK",
  fi: "fi-FI",
  de: "de-DE",
  fr: "fr-FR",
};

export const GROUP_LABELS: Record<SpeciesGroup, L6> = {
  flower: L("Växter", "Plants", "Planter", "Kasvit", "Pflanzen", "Plantes"),
  bird: L("Fåglar", "Birds", "Fugle", "Linnut", "Vögel", "Oiseaux"),
  fish: L("Fiskar", "Fish", "Fisk", "Kalat", "Fische", "Poissons"),
  mammal: L("Däggdjur", "Mammals", "Pattedyr", "Nisäkkäät", "Säugetiere", "Mammifères"),
  insect: L("Insekter", "Insects", "Insekter", "Hyönteiset", "Insekten", "Insectes"),
};

export const FACT_LABELS: Record<Exclude<FactKey, "months">, L6> = {
  height: L("Höjd", "Height", "Højde", "Korkeus", "Höhe", "Hauteur"),
  shoulder: L("Mankhöjd", "Shoulder height", "Skulderhøjde", "Säkäkorkeus", "Schulterhöhe", "Hauteur au garrot"),
  length: L("Längd", "Length", "Længde", "Pituus", "Länge", "Longueur"),
  wingspan: L("Vingbredd", "Wingspan", "Vingefang", "Siipiväli", "Spannweite", "Envergure"),
  weight: L("Vikt", "Weight", "Vægt", "Paino", "Gewicht", "Poids"),
  life: L("Typ", "Type", "Type", "Tyyppi", "Typ", "Type"),
  habitat: L("Livsmiljö", "Habitat", "Levested", "Elinympäristö", "Lebensraum", "Habitat"),
  food: L("Föda", "Food", "Føde", "Ravinto", "Nahrung", "Alimentation"),
  winter: L("Vintern", "Winter", "Vinter", "Talvi", "Winter", "Hiver"),
  color: L("Färg", "Colour", "Farve", "Väri", "Farbe", "Couleur"),
  described: L("Beskriven", "Described", "Beskrevet", "Kuvattu", "Beschrieben", "Description"),
  family: L("Familj", "Family", "Familie", "Heimo", "Familie", "Famille"),
};

export const MONTHS_LABELS: Record<MonthsKind, L6> = {
  flowering: L("Blommar", "Flowers", "Blomstrer", "Kukkii", "Blüht", "Floraison"),
  breeding: L("Häckar", "Breeds", "Yngler", "Pesii", "Brütet", "Nidification"),
  spawning: L("Leker", "Spawns", "Gyder", "Kutee", "Laicht", "Frai"),
  active: L("Vaken", "Active", "Aktiv", "Hereillä", "Aktiv", "Actif"),
  flight: L("Flyger", "Flies", "Flyver", "Lentää", "Fliegt", "Vol"),
  young: L("Ungar föds", "Young born", "Unger fødes", "Poikaset syntyvät", "Nachwuchs", "Naissances"),
};

export const LIFE_LABELS: Record<Life, L6> = {
  perennial: L("Flerårig", "Perennial", "Flerårig", "Monivuotinen", "Mehrjährig", "Vivace"),
  annual: L("Ettårig", "Annual", "Enårig", "Yksivuotinen", "Einjährig", "Annuelle"),
  bulb: L("Flerårig lökväxt", "Perennial bulb", "Flerårig løgplante", "Monivuotinen sipulikasvi", "Mehrjährige Zwiebelpflanze", "Bulbe vivace"),
  shrub: L("Vintergrön buske", "Evergreen shrub", "Stedsegrøn busk", "Ikivihreä pensas", "Immergrüner Strauch", "Arbuste persistant"),
  dwarfshrub: L("Vintergrön dvärgbuske", "Evergreen dwarf shrub", "Stedsegrøn dværgbusk", "Ikivihreä varpu", "Immergrüner Zwergstrauch", "Sous-arbrisseau persistant"),
};

export const WINTER_LABELS: Record<Winter, L6> = {
  hibernates: L("Sover hela vintern", "Sleeps all winter", "Sover hele vinteren", "Nukkuu talven yli", "Hält Winterschlaf", "Hiberne tout l'hiver"),
  awake: L("Går inte i ide", "Does not hibernate", "Går ikke i hi", "Ei vaivu talviuneen", "Hält keinen Winterschlaf", "N'hiberne pas"),
  resident: L("Stannfågel", "Resident", "Standfugl", "Paikkalintu", "Standvogel", "Sédentaire"),
  partial: L("Delvis flyttfågel", "Partial migrant", "Delvis trækfugl", "Osittain muuttava", "Teilzieher", "Migrateur partiel"),
  adult: L("Övervintrar som fjäril", "Overwinters as a butterfly", "Overvintrer som sommerfugl", "Talvehtii aikuisena", "Überwintert als Falter", "Hiverne à l'état adulte"),
  beetle: L("Övervintrar som skalbagge", "Overwinters as an adult beetle", "Overvintrer som voksen bille", "Talvehtii aikuisena", "Überwintert als Käfer", "Hiverne à l'état adulte"),
  queen: L("Bara unga drottningar övervintrar", "Only young queens overwinter", "Kun unge dronninger overvintrer", "Vain nuoret kuningattaret talvehtivat", "Nur junge Königinnen überwintern", "Seules les jeunes reines hivernent"),
};

/** "Aktiv på natten" (barnstilens måne). */
export const NIGHT_LABEL = L("Vaken på natten", "Awake at night", "Vågen om natten", "Hereillä öisin", "Nachts unterwegs", "Actif la nuit");
export const FUN_LABEL = L("Visste du?", "Did you know?", "Vidste du?", "Tiesitkö?", "Schon gewusst?", "Le saviez-vous\u00A0?");
const UP_TO = L("upp till", "up to", "op til", "jopa", "bis zu", "jusqu'à");
/** "Skala 1:5" under linjalen. */
export const SCALE_LABEL = L("Skala", "Scale", "Målestok", "Mittakaava", "Maßstab", "Échelle");

const NBSP = "\u00A0";

export function capitalize(s: string, lang: SpeciesLang): string {
  return s ? s.charAt(0).toLocaleUpperCase(LOCALES[lang]) + s.slice(1) : s;
}

function num(v: number, lang: SpeciesLang): string {
  return new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: 1 }).format(v);
}

/** "12,5–14 cm", "upp till 10 m" (eller "12.5–14 cm" på engelska). */
export function formatRange(r: Range, lang: SpeciesLang): string {
  const max = num(r.max, lang);
  if (r.min === undefined) return `${UP_TO[lang]} ${max}${NBSP}${r.unit}`;
  if (r.min === r.max) return `${max}${NBSP}${r.unit}`;
  return `${num(r.min, lang)}–${max}${NBSP}${r.unit}`;
}

/** Månadens namn på språket ("maj", "May", "toukokuu"). */
export function monthName(m: number, lang: SpeciesLang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, m - 1, 15)));
}

/** Första bokstaven i varje månad (månadsraden): J F M … eller T H M … */
export function monthLetters(lang: SpeciesLang): string[] {
  return Array.from({ length: 12 }, (_, i) => monthName(i + 1, lang).charAt(0).toLocaleUpperCase(LOCALES[lang]));
}

/** Sammanhängande perioder ur en lista med månader. Hanterar årsskiftet (nov–feb). */
export function monthRuns(months: number[]): Array<[number, number]> {
  const on = new Set(months.filter((m) => m >= 1 && m <= 12));
  if (on.size === 0) return [];
  if (on.size === 12) return [[1, 12]];
  // Börja efter en månad som saknas, så att en period över nyår hålls ihop.
  let start = 1;
  while (on.has(start)) start = (start % 12) + 1;
  const runs: Array<[number, number]> = [];
  let cur: [number, number] | null = null;
  for (let k = 0; k < 12; k++) {
    const m = ((start - 1 + k) % 12) + 1;
    if (on.has(m)) {
      if (cur) cur[1] = m;
      else cur = [m, m];
    } else if (cur) {
      runs.push(cur);
      cur = null;
    }
  }
  if (cur) runs.push(cur);
  return runs;
}

/** "maj–juni", "mars–maj, juli–september" (finska: "touko–kesäkuu"). */
export function formatMonths(months: number[], lang: SpeciesLang): string {
  const runs = monthRuns(months);
  if (runs.length === 1 && runs[0]![0] === 1 && runs[0]![1] === 12) {
    return L("hela året", "all year", "hele året", "ympäri vuoden", "ganzjährig", "toute l'année")[lang];
  }
  return runs
    .map(([a, b]) => {
      if (a === b) return monthName(a, lang);
      const first = monthName(a, lang);
      const last = monthName(b, lang);
      // Finska: "touko–kesäkuu" i stället för "toukokuu–kesäkuu".
      const head = lang === "fi" && first.endsWith("kuu") ? first.slice(0, -3) : first;
      return `${head}–${last}`;
    })
    .join(", ");
}

/** Beskriven av: "Linné, 1753" (engelska "Linnaeus, 1753"). */
export function describedBy(s: Species, lang: SpeciesLang): string {
  const who = s.author === "L." ? (lang === "en" ? "Linnaeus" : "Linné") : s.author;
  return `${who}, ${s.year}`;
}

export interface FactRow {
  key: FactKey;
  label: string;
  value: string;
}

export function factLabel(s: Species, key: FactKey, lang: SpeciesLang): string {
  return key === "months" ? MONTHS_LABELS[s.monthsKind][lang] : FACT_LABELS[key][lang];
}

/** Ett faktum som text, eller null om arten saknar det. */
export function factValue(s: Species, key: FactKey, lang: SpeciesLang): string | null {
  switch (key) {
    case "height":
    case "shoulder":
    case "length":
    case "wingspan":
    case "weight": {
      const r = s[key];
      return r ? formatRange(r, lang) : null;
    }
    case "months":
      return s.months.length ? capitalize(formatMonths(s.months, lang), lang) : null;
    case "life":
      return s.life ? LIFE_LABELS[s.life][lang] : null;
    case "winter":
      return s.winter ? WINTER_LABELS[s.winter][lang] : null;
    case "habitat":
    case "food":
    case "color":
      return s[key]?.[lang] ?? null;
    case "described":
      return describedBy(s, lang);
    case "family":
      return s.family[lang];
  }
}

/** Faktarutorna i artens ordning (de som finns). */
export function factRows(s: Species, lang: SpeciesLang, max = 6): FactRow[] {
  const rows: FactRow[] = [];
  for (const key of s.facts) {
    const value = factValue(s, key, lang);
    if (value) rows.push({ key, label: factLabel(s, key, lang), value });
    if (rows.length >= max) break;
  }
  return rows;
}

/** Storleksmåttet som visas med linjalen: höjd för växter, vingbredd för fjärilar, annars längd. */
export function sizeFact(s: Species): "height" | "length" | "wingspan" | null {
  if (s.height) return "height";
  if (s.wingspan) return "wingspan";
  if (s.length) return "length";
  return null;
}

export const SPECIES_TOKENS = ["name", "latin", "family", "group", "fun", "months", "when", "size", "funlabel"] as const;
export type SpeciesToken = (typeof SPECIES_TOKENS)[number];
const TOKEN_RE = new RegExp(`\\[\\[(${SPECIES_TOKENS.join("|")})\\]\\]`, "g");

/** Fyll i ett textmönster ([[name]], [[latin]], [[fun]] …) för arten på språket. */
export function speciesTextFor(pattern: string, s: Species, lang: SpeciesLang): string {
  const size = sizeFact(s);
  const values: Record<SpeciesToken, string> = {
    name: s.names[lang],
    latin: s.latin,
    family: s.family[lang],
    group: GROUP_LABELS[s.group][lang],
    fun: s.fun[lang],
    funlabel: FUN_LABEL[lang],
    months: s.months.length ? capitalize(formatMonths(s.months, lang), lang) : "",
    when: s.months.length ? `${MONTHS_LABELS[s.monthsKind][lang]} ${formatMonths(s.months, lang)}` : "",
    size: size ? `${FACT_LABELS[size][lang]} ${formatRange(s[size]!, lang)}` : "",
  };
  return pattern.replace(TOKEN_RE, (_, k: SpeciesToken) => values[k] ?? "");
}
