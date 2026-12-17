// Födelseblommor: en blomma per månad (den vanliga engelska listan, som också
// används i Norden). Ritningarna finns i ./draw/flowers.ts (MONTH_FLOWERS).
// Namnen på kundens sex språk; det latinska namnet visas på herbariet.
import type { SpeciesLang } from "./species";

export interface BirthFlower {
  month: number;
  /** Ritningens id i draw/flowers.ts. */
  id: string;
  latin: string;
  names: Record<SpeciesLang, string>;
}

const f = (month: number, id: string, latin: string, sv: string, en: string, da: string, fi: string, de: string, fr: string): BirthFlower => ({
  month,
  id,
  latin,
  names: { sv, en, da, fi, de, fr },
});

export const BIRTH_FLOWERS: BirthFlower[] = [
  f(1, "snodroppe", "Galanthus nivalis", "Snödroppe", "Snowdrop", "Vintergæk", "Lumikello", "Schneeglöckchen", "Perce-neige"),
  f(2, "viol", "Viola odorata", "Viol", "Violet", "Viol", "Tuoksuorvokki", "Veilchen", "Violette"),
  f(3, "pasklilja", "Narcissus pseudonarcissus", "Påsklilja", "Daffodil", "Påskelilje", "Keltanarsissi", "Osterglocke", "Jonquille"),
  f(4, "tusenskona", "Bellis perennis", "Tusensköna", "Daisy", "Tusindfryd", "Kaunokainen", "Gänseblümchen", "Pâquerette"),
  f(5, "liljekonvalj", "Convallaria majalis", "Liljekonvalj", "Lily of the valley", "Liljekonval", "Kielo", "Maiglöckchen", "Muguet"),
  f(6, "ros", "Rosa", "Ros", "Rose", "Rose", "Ruusu", "Rose", "Rose"),
  f(7, "riddarsporre", "Delphinium", "Riddarsporre", "Larkspur", "Ridderspore", "Kukonkannus", "Rittersporn", "Pied-d'alouette"),
  f(8, "vallmo", "Papaver rhoeas", "Vallmo", "Poppy", "Valmue", "Unikko", "Mohn", "Coquelicot"),
  f(9, "aster", "Aster", "Aster", "Aster", "Asters", "Asteri", "Aster", "Aster"),
  f(10, "ringblomma", "Calendula officinalis", "Ringblomma", "Marigold", "Morgenfrue", "Kehäkukka", "Ringelblume", "Souci"),
  f(11, "krysantemum", "Chrysanthemum", "Krysantemum", "Chrysanthemum", "Krysantemum", "Krysanteemi", "Chrysantheme", "Chrysanthème"),
  f(12, "jarnek", "Ilex aquifolium", "Järnek", "Holly", "Kristtorn", "Piikkipaatsama", "Stechpalme", "Houx"),
];

/** Månadens blomma (1–12; annat tal ⇒ januari). */
export function birthFlower(month: number): BirthFlower {
  return BIRTH_FLOWERS[Math.min(12, Math.max(1, Math.round(month))) - 1] ?? BIRTH_FLOWERS[0];
}

/** Hur stor och hög varje blomma är i en bukett (relativt), från designförslagen. */
export const BOUQUET_SIZE: Record<string, { h: number; r: number }> = {
  snodroppe: { h: 0.78, r: 0.8 },
  viol: { h: 0.72, r: 0.72 },
  pasklilja: { h: 0.9, r: 0.85 },
  tusenskona: { h: 0.88, r: 0.82 },
  liljekonvalj: { h: 0.85, r: 0.9 },
  ros: { h: 0.95, r: 0.95 },
  riddarsporre: { h: 1.08, r: 0.85 },
  vallmo: { h: 0.98, r: 0.95 },
  aster: { h: 0.9, r: 0.8 },
  ringblomma: { h: 0.86, r: 0.8 },
  krysantemum: { h: 0.92, r: 0.85 },
  jarnek: { h: 0.8, r: 0.75 },
};
