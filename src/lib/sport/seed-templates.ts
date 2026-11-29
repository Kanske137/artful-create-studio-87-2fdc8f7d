// Färdiga startmallar för sporttavlorna ("Skapa mall" → Startmall):
// Triathlontavla, Vasaloppstavla och Klassikertavla samt fotbollstavlorna
// (Fotbollskort, Matchtavla, Fotbollströja med namn, Drömelvan, Arenatavla
// och Lagtavla). Fotbollstavlorna har lagfärger som innehållsvarianter: varje
// variant byter grafiken och färgen på de texter som följer laget.
//
// Formspråk: en figur eller grafik för grenen plus namn, lopp, sträckor och
// tider (inte lopptavlans ruttkarta). Varje mall har fyra stilar som kunden
// växlar mellan; alla stilar delar fält-id, så det kunden fyllt i följer
// med vid byte. Lagren byggs av scripts/sport-seeds/build.py, som också
// ritar grafiken i public/sport/ — ändra där och kör om skriptet i stället
// för att redigera JSON-filerna för hand.
import type { Template } from "@/lib/template-schema";
import triathlon from "./seeds/triathlon.json";
import vasaloppet from "./seeds/vasaloppet.json";
import klassiker from "./seeds/klassiker.json";
import fotbollskort from "./seeds/fotbollskort.json";
import matchtavla from "./seeds/matchtavla.json";
import fotbollstroja from "./seeds/fotbollstroja.json";
import dromelvan from "./seeds/dromelvan.json";
import arenatavla from "./seeds/arenatavla.json";
import lagtavla from "./seeds/lagtavla.json";

export type SportSeedKey =
  | "triathlon"
  | "vasaloppet"
  | "klassiker"
  | "fotbollskort"
  | "matchtavla"
  | "fotbollstroja"
  | "dromelvan"
  | "arenatavla"
  | "lagtavla";

type SeedPart = Pick<
  Template,
  | "orientations"
  | "defaultOrientation"
  | "defaultLayoutName"
  | "defaultLayout"
  | "extraLayouts"
  | "contentVariants"
  | "contentVariantLabel"
  | "defaultContentVariantId"
  | "i18n"
>;

export const SPORT_SEEDS: Record<SportSeedKey, SeedPart> = {
  triathlon: triathlon as unknown as SeedPart,
  vasaloppet: vasaloppet as unknown as SeedPart,
  klassiker: klassiker as unknown as SeedPart,
  fotbollskort: fotbollskort as unknown as SeedPart,
  matchtavla: matchtavla as unknown as SeedPart,
  fotbollstroja: fotbollstroja as unknown as SeedPart,
  dromelvan: dromelvan as unknown as SeedPart,
  arenatavla: arenatavla as unknown as SeedPart,
  lagtavla: lagtavla as unknown as SeedPart,
};

/** Fotbollstavlornas textrutor (trupp, målskyttar, bortaresor) rymmer
 *  flera rader. */
const FOOTBALL_MAX_CHARS = 160;

/** Förslag på titel och handle när startmallen väljs i "Skapa mall". */
export const SPORT_PRESET_META: Record<
  SportSeedKey,
  { label: string; hint: string; title: string; maxChars?: number }
> = {
  triathlon: { label: "Triathlontavla", hint: "Sim, cykel, löpning, fyra stilar", title: "Triathlontavla" },
  vasaloppet: { label: "Vasaloppstavla", hint: "Sälen–Mora, kontroller, fyra stilar", title: "Vasaloppstavla" },
  klassiker: { label: "Klassikertavla", hint: "En svensk klassiker, fyra stilar", title: "Klassikertavla" },
  fotbollskort: { label: "Fotbollskort", hint: "Eget foto som spelarkort, fyra stilar, lagfärger", title: "Fotbollskort", maxChars: FOOTBALL_MAX_CHARS },
  matchtavla: { label: "Matchtavla", hint: "Resultat, mål och datum, fyra stilar, lagfärger", title: "Matchtavla", maxChars: FOOTBALL_MAX_CHARS },
  fotbollstroja: { label: "Fotbollströja med namn", hint: "Tröja med namn och nummer, fyra stilar, lagfärger", title: "Fotbollströja med namn", maxChars: FOOTBALL_MAX_CHARS },
  dromelvan: { label: "Drömelvan", hint: "Startelva med egna namn, fyra uppställningar, lagfärger", title: "Drömelvan", maxChars: FOOTBALL_MAX_CHARS },
  arenatavla: { label: "Arenatavla", hint: "Hemmaplan, planritning, arenor, bortaresor, lagfärger", title: "Arenatavla", maxChars: FOOTBALL_MAX_CHARS },
  lagtavla: { label: "Lagtavla", hint: "Lagbild, trupp och säsong, fyra stilar, lagfärger", title: "Lagtavla", maxChars: FOOTBALL_MAX_CHARS },
};

/** Kundens textfält tål längre texter än standardmallarnas 24 tecken
 *  (t.ex. "Mitt första långdistanstriathlon"). */
export const SPORT_MAX_CHARS = 60;

/** Max antal tecken för sporttavlans fält i "Skapa mall". */
export function sportMaxChars(key: SportSeedKey): number {
  return SPORT_PRESET_META[key].maxChars ?? SPORT_MAX_CHARS;
}

/** Lägg sporttavlans stilar, varianter och översättningar på en mall med
 *  valda produkttyper (storlekar och material kommer från basmallen). */
export function applySportSeed(base: Template, key: SportSeedKey): Template {
  const seed = SPORT_SEEDS[key];
  return {
    ...base,
    ...structuredClone(seed),
    productOptions: { ...base.productOptions, allowedFonts: undefined },
    sizeOverrides: {},
  };
}
