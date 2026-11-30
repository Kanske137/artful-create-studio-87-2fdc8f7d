// Prisplan 19 november 2026 (beslut av Akram, kalkyl mot Gelatos priser).
//
// - Ramar: förslag B som ordinarie pris, utan jämförpris.
// - Canvas: lämnar julkampanjen. Nytt ordinarie pris ≈ tidigare ordinarie
//   × 0,85, utan jämförpris (prisinformationslagen 7 a § tillåter inte att
//   ett högre pris visas som rea mot 449 kr när canvasen kostat 329 kr).
// - Danmark och Finland (fasta prislistor): ramar, canvas, metall och akryl
//   satta för samma marginal som i Sverige, beräknat på Gelatos kostnader per
//   land. Posters (pågående kampanj) och hängare ändras inte.
// - 30 november 2026: Finland räknat om (se FI nedan). Sverige och Danmark
//   oförändrade.
// - Rabatter: "Köp 2"-rabatten och ARTHENA15 gäller bara posters utan ram och
//   posters med hängare.
//
// Ren modul utan Deno-beroenden så att den kan testas med vitest.

export type Market = "SE" | "DK" | "FI";

type Table = Record<string, Record<string, number>>;

const FRAMES = ["Vit", "Svart", "Ek", "Valnöt"];

function frames(rows: Record<string, [number, number]>): Table {
  // [vit/svart, ek/valnöt]
  const t: Table = {};
  for (const [size, [light, wood]] of Object.entries(rows)) {
    t[size] = { Vit: light, Svart: light, Ek: wood, "Valnöt": wood };
  }
  return t;
}

function canvas(rows: Record<string, [number, number]>): Table {
  const t: Table = {};
  for (const [size, [d2, d4]] of Object.entries(rows)) t[size] = { "2cm": d2, "4cm": d4 };
  return t;
}

function single(rows: Record<string, number>): Table {
  const t: Table = {};
  for (const [size, p] of Object.entries(rows)) t[size] = { Standard: p };
  return t;
}

function hangers(rows: Record<string, [number, number]>): Table {
  // [vit/svart, ek/valnöt]
  const t: Table = {};
  for (const [size, [light, wood]] of Object.entries(rows)) {
    t[size] = {
      "Hängare Vit": light,
      "Hängare Svart": light,
      "Hängare Ek": wood,
      "Hängare Valnöt": wood,
    };
  }
  return t;
}

export interface MarketPlan {
  frame: Table;
  canvas: Table;
  metal: Table;
  acrylic: Table;
  /** Poster utan ram ("Ingen") per storlek. Saknas = ändras inte. */
  poster?: Record<string, number>;
  /** Poster med hängare. Saknas = ändras inte. */
  hanger?: Table;
  /** Rensa jämförpriset på de varianter som skrivs. */
  clearCompareAt?: boolean;
}

export const PLAN: Record<Market, MarketPlan> = {
  SE: {
    frame: frames({
      "13x18": [399, 419], "21x30": [449, 479], "30x40": [649, 679],
      "40x50": [849, 889], "50x70": [1049, 1099], "70x100": [1599, 1699],
    }),
    canvas: canvas({
      "20x25": [259, 269], "20x30": [299, 319], "30x40": [379, 419], "40x50": [509, 549],
      "40x60": [599, 649], "50x70": [679, 739], "60x80": [849, 929], "70x100": [1099, 1189],
    }),
    // Metall och akryl ändras inte i Sverige.
    metal: {},
    acrylic: {},
  },
  DK: {
    frame: frames({
      "13x18": [289, 299], "21x30": [329, 359], "30x40": [469, 499],
      "40x50": [639, 669], "50x70": [859, 899], "70x100": [1299, 1349],
    }),
    canvas: canvas({
      "20x25": [159, 189], "20x30": [189, 229], "30x40": [209, 269], "40x50": [339, 389],
      "40x60": [389, 509], "50x70": [529, 619], "60x80": [659, 779], "70x100": [829, 989],
    }),
    metal: single({ "20x30": 289, "30x40": 319, "40x50": 469, "50x70": 609, "70x100": 859 }),
    acrylic: single({ "20x30": 319, "30x40": 499, "40x50": 639, "50x70": 789, "70x100": 1149 }),
  },
  // Finland: nya priser 30 november 2026. Gelato+-rabatten gäller inte vid
  // tryck i Finland, så kostnaden är högre än i Sverige; priserna är satta
  // för samma marginal som i Sverige (lägsta ,95-pris med marginal ≥ SE − 1 pp).
  // Gäller alla varianter inklusive poster utan ram och hängare. Jämförpris
  // rensas (sätts aldrig som rea).
  FI: {
    frame: frames({
      "13x18": [64.95, 69.95], "21x30": [69.95, 74.95], "30x40": [79.95, 84.95],
      "40x50": [114.95, 119.95], "50x70": [149.95, 154.95], "70x100": [219.95, 229.95],
    }),
    canvas: canvas({
      "20x25": [29.95, 54.95], "20x30": [32.95, 74.95], "30x40": [38.95, 79.95], "40x50": [54.95, 84.95],
      "40x60": [79.95, 89.95], "50x70": [94.95, 114.95], "60x80": [114.95, 159.95], "70x100": [149.95, 194.95],
    }),
    metal: single({ "20x30": 69.95, "30x40": 74.95, "40x50": 99.95, "50x70": 139.95, "70x100": 189.95 }),
    acrylic: single({ "20x30": 74.95, "30x40": 104.95, "40x50": 134.95, "50x70": 174.95, "70x100": 249.95 }),
    poster: {
      "13x18": 22.95, "21x30": 28.95, "30x40": 33.95, "40x50": 36.95, "50x70": 40.95, "70x100": 64.95,
    },
    hanger: hangers({
      "21x30": [69.95, 74.95], "30x40": [84.95, 89.95], "40x50": [89.95, 94.95],
      "50x70": [104.95, 109.95], "70x100": [124.95, 129.95],
    }),
    clearCompareAt: true,
  },
};

export interface ParsedTitle {
  type: string;
  size: string;
  variant: string;
}

/** "Poster / 30x40 / Vit" → { type: "Poster", size: "30x40", variant: "Vit" } */
export function parseVariantTitle(title: string): ParsedTitle | null {
  const parts = (title ?? "").split(" / ").map((s) => s.trim());
  if (parts.length !== 3) return null;
  return { type: parts[0], size: parts[1], variant: parts[2] };
}

/** Nytt pris för en variant på en marknad, eller null om varianten inte ändras. */
export function targetPrice(market: Market, title: string): number | null {
  const p = parseVariantTitle(title);
  if (!p) return null;
  const plan = PLAN[market];
  if (p.type === "Poster" && FRAMES.includes(p.variant)) return plan.frame[p.size]?.[p.variant] ?? null;
  if (p.type === "Poster" && p.variant === "Ingen") return plan.poster?.[p.size] ?? null;
  if (p.type === "Poster" && p.variant.startsWith("Hängare")) return plan.hanger?.[p.size]?.[p.variant] ?? null;
  if (p.type === "Canvas") return plan.canvas[p.size]?.[p.variant] ?? null;
  if (p.type === "Metallposter") return plan.metal[p.size]?.[p.variant] ?? null;
  if (p.type === "Plexiglas") return plan.acrylic[p.size]?.[p.variant] ?? null;
  return null;
}

/** Varianter som "Köp 2"-rabatten och ARTHENA15 gäller: poster utan ram och poster med hängare. */
export function isPosterOrHanger(title: string): boolean {
  const p = parseVariantTitle(title);
  if (!p || p.type !== "Poster") return false;
  return p.variant === "Ingen" || p.variant.startsWith("Hängare");
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
