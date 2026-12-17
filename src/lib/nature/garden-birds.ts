// Fågelplanschen: fåglarna kunden kan välja, deras namn på sex språk och
// texterna som fylls från kundens fåglar ([[figs]], [[birds]]). Samma
// funktioner används i editorn, i tryckfilen och i kundvagnen.
//
// Fåglarna ritas i draw/birds.ts. Namnen på talgoxe, blåmes, domherre,
// rödhake, koltrast och bofink är desamma som i Faktaplanschen (species.ts).
// Alla tjugo finns vid fågelborden i Sverige, Danmark, Finland, Tyskland och
// Frankrike (sidensvansen som vintergäst).
import type { BirdEntry } from "@/lib/template-schema";
import { LOCALES } from "./format";
import type { L6, SpeciesLang } from "./species";

const N = (sv: string, en: string, da: string, fi: string, de: string, fr: string): L6 => ({ sv, en, da, fi, de, fr });

export interface GardenBird {
  id: string;
  latin: string;
  names: L6;
}

/** Ordningen spelar ingen roll för kunden (panelen sorterar efter namn), men
 *  index ger varje art en egen penseldrag-seed. */
export const GARDEN_BIRDS: GardenBird[] = [
  { id: "talgoxe", latin: "Parus major", names: N("Talgoxe", "Great tit", "Musvit", "Talitiainen", "Kohlmeise", "Mésange charbonnière") },
  { id: "blames", latin: "Cyanistes caeruleus", names: N("Blåmes", "Blue tit", "Blåmejse", "Sinitiainen", "Blaumeise", "Mésange bleue") },
  { id: "domherre", latin: "Pyrrhula pyrrhula", names: N("Domherre", "Bullfinch", "Dompap", "Punatulkku", "Gimpel", "Bouvreuil pivoine") },
  { id: "rodhake", latin: "Erithacus rubecula", names: N("Rödhake", "Robin", "Rødhals", "Punarinta", "Rotkehlchen", "Rougegorge familier") },
  { id: "koltrast", latin: "Turdus merula", names: N("Koltrast", "Blackbird", "Solsort", "Mustarastas", "Amsel", "Merle noir") },
  { id: "bofink", latin: "Fringilla coelebs", names: N("Bofink", "Chaffinch", "Bogfinke", "Peippo", "Buchfink", "Pinson des arbres") },
  { id: "grasparv", latin: "Passer domesticus", names: N("Gråsparv", "House sparrow", "Gråspurv", "Varpunen", "Haussperling", "Moineau domestique") },
  { id: "pilfink", latin: "Passer montanus", names: N("Pilfink", "Tree sparrow", "Skovspurv", "Pikkuvarpunen", "Feldsperling", "Moineau friquet") },
  { id: "gronfink", latin: "Chloris chloris", names: N("Grönfink", "Greenfinch", "Grønirisk", "Viherpeippo", "Grünfink", "Verdier d'Europe") },
  { id: "steglits", latin: "Carduelis carduelis", names: N("Steglits", "Goldfinch", "Stillits", "Tikli", "Stieglitz", "Chardonneret élégant") },
  { id: "notvacka", latin: "Sitta europaea", names: N("Nötväcka", "Nuthatch", "Spætmejse", "Pähkinänakkeli", "Kleiber", "Sittelle torchepot") },
  { id: "stjartmes", latin: "Aegithalos caudatus", names: N("Stjärtmes", "Long-tailed tit", "Halemejse", "Pyrstötiainen", "Schwanzmeise", "Mésange à longue queue") },
  { id: "gardsmyg", latin: "Troglodytes troglodytes", names: N("Gärdsmyg", "Wren", "Gærdesmutte", "Peukaloinen", "Zaunkönig", "Troglodyte mignon") },
  { id: "sidensvans", latin: "Bombycilla garrulus", names: N("Sidensvans", "Waxwing", "Silkehale", "Tilhi", "Seidenschwanz", "Jaseur boréal") },
  { id: "tofsmes", latin: "Lophophanes cristatus", names: N("Tofsmes", "Crested tit", "Topmejse", "Töyhtötiainen", "Haubenmeise", "Mésange huppée") },
  { id: "svartmes", latin: "Periparus ater", names: N("Svartmes", "Coal tit", "Sortmejse", "Kuusitiainen", "Tannenmeise", "Mésange noire") },
  { id: "skata", latin: "Pica pica", names: N("Skata", "Magpie", "Husskade", "Harakka", "Elster", "Pie bavarde") },
  { id: "gulsparv", latin: "Emberiza citrinella", names: N("Gulsparv", "Yellowhammer", "Gulspurv", "Keltasirkku", "Goldammer", "Bruant jaune") },
  { id: "stare", latin: "Sturnus vulgaris", names: N("Stare", "Starling", "Stær", "Kottarainen", "Star", "Étourneau sansonnet") },
  { id: "kungsfagel", latin: "Regulus regulus", names: N("Kungsfågel", "Goldcrest", "Fuglekonge", "Hippiäinen", "Wintergoldhähnchen", "Roitelet huppé") },
];

const BY_ID = new Map(GARDEN_BIRDS.map((b) => [b.id, b]));

/** Fågeln med id, annars talgoxen. */
export function gardenBird(id: string | undefined): GardenBird {
  return (id && BY_ID.get(id)) || GARDEN_BIRDS[0]!;
}

export const isGardenBird = (id: string | undefined): boolean => !!id && BY_ID.has(id);

/** Penseldragens seed per art (samma fågel ser likadan ut i alla stilar). */
export const birdSeed = (id: string): number => 11 + Math.max(0, GARDEN_BIRDS.findIndex((b) => b.id === id));

/** Fågelns namn som rubrik eller i en förklaring: "Talgoxe", "Great tit". */
export function birdName(id: string, lang: SpeciesLang): string {
  return gardenBird(id).names[lang];
}

/** Fågelns namn mitt i en mening: "talgoxe", "Kohlmeise" (tyskans substantiv
 *  behåller stor bokstav). */
export function birdInSentence(id: string, lang: SpeciesLang): string {
  const n = birdName(id, lang);
  return lang === "de" ? n : n.toLocaleLowerCase(LOCALES[lang]);
}

const AND: L6 = N("och", "and", "og", "ja", "und", "et");

function andList(xs: string[], lang: SpeciesLang): string {
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} ${AND[lang]} ${xs[xs.length - 1]}`;
}

export const BIRDS_TOKENS = ["figs", "birds"] as const;
const TOKEN_RE = /\[\[(figs|birds)\]\]/g;

/** Fyller texterna från fåglarna som tavlan visar: [[figs]] = "1–4" (figurernas
 *  nummer) och [[birds]] = "talgoxe, blåmes och domherre". */
export function birdsTextFor(pattern: string, birds: BirdEntry[], lang: SpeciesLang): string {
  const n = Math.max(1, birds.length);
  const values: Record<(typeof BIRDS_TOKENS)[number], string> = {
    figs: n === 1 ? "1" : `1–${n}`,
    birds: andList(
      birds.map((b) => birdInSentence(b.species, lang)),
      lang,
    ),
  };
  return pattern.replace(TOKEN_RE, (_, k: (typeof BIRDS_TOKENS)[number]) => values[k] ?? "");
}
