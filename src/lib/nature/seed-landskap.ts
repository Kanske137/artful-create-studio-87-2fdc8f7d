// Startmall för Tavla med landskapsblomma ("Skapa mall" → Startmall →
// Landskapsblomma). Sex stilar, alla stående (designförslagen i
// design/natur/landskap.mjs, godkända av Akram 17 dec 2026): Landskapsblomman,
// Skolplansch, Två landskap, Linjeteckning, Hembygden och Våra rötter.
//
// Blomlagret (src/lib/nature/render-flowers.ts) ritar landskapsblommorna med
// source "region": kunden väljer landskap (och skriver namn där stilen visar
// namn) i panelen "Landskap". Landskapets namn, blomman, det latinska namnet,
// landskapsdjuret och landskapsfågeln fylls i automatiskt på kundens språk via
// textlager med flowersText ([[region]], [[flower]], [[latin]], [[animal]],
// [[bird]], [[regions]], [[namesand]]). Rubriker, orter och egna rader skriver
// kunden i textpanelen. Fälten har samma lager-id i alla stilar när de betyder
// samma sak. Översättningar: src/i18n/template-strings.
import {
  backdropDefaultsSchema,
  defaultLocks,
  flowersDefaultsSchema,
  type BackdropDefaults,
  type FlowerPerson,
  type FlowersDefaults,
  type OrientationLayout,
  type ShapeDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";

export const LANDSKAP_LAYER_IDS = {
  paper: "ls-paper",
  frame: "ls-frame",
  frame2: "ls-frame2",
  flowers: "ls-flowers",
  /** Landskapets namn, stort: Närke. */
  region: "ls-region",
  /** Blomman och det latinska namnet: GULLVIVA · PRIMULA VERIS. */
  flowerline: "ls-flowerline",
  /** Liten rubrik (Upplands landskapsblomma, Tre generationer …). */
  kicker: "ls-kicker",
  /** Rubrik (Tab. I — Kungsängslilja, Våra rötter). */
  title: "ls-title",
  /** Det latinska namnet för sig. */
  latin: "ls-latin",
  /** Landskapsdjur och landskapsfågel. */
  facts: "ls-facts",
  /** Landskapen med punkter: SKÅNE · DALARNA. */
  regions: "ls-regions",
  /** Namnen i en mening: Anna och Erik. */
  namesand: "ls-names-and",
  /** Landskap och blomma: Östergötland · Blåklint. */
  regionflower: "ls-region-flower",
  /** Orten, stort (Hembygden). */
  place: "ls-place",
  /** Koordinater (Hembygden). */
  coords: "ls-coords",
  /** Egen rad. */
  line: "ls-line",
} as const;

const ids = LANDSKAP_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const SANS = "Montserrat";
const GARAMOND = "Cormorant Garamond";
const BASKERVILLE = "Libre Baskerville";
const PLAYFAIR = "Playfair Display";

/** Teckenstorlek i pt för en storlek i px på designförslagens 900 px breda tavla. */
const pt = (px: number) => Math.round(((px * 595) / 900) * 10) / 10;

interface TextOpts {
  font: string;
  sizePx: number;
  color: string;
  spacing?: number;
  upper?: boolean;
  italic?: boolean;
  bold?: boolean;
  /** Fylls från kundens val ([[region]] …); kunden ändrar inte texten. */
  flowers?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  const locked = !!o.flowers;
  return {
    id,
    name,
    type: "text",
    ...rect,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: locked, visibility: locked }),
    defaults: {
      text: value,
      font: o.font,
      fontSizePt: pt(o.sizePx),
      align: "center",
      valign: "middle",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.upper ? { uppercase: true } : {}),
      ...(o.italic || o.bold ? { spans: [{ start: 0, end: 200, ...(o.italic ? { italic: true } : {}), ...(o.bold ? { bold: true } : {}) }] } : {}),
      ...(o.flowers ? { flowersText: true } : {}),
      fitWidth: true,
    },
  } as TemplateLayer;
}

const P = (name: string, region: string): FlowerPerson => ({ name, month: 1, region });

function flowers(rect: Rect, d: Partial<FlowersDefaults>): TemplateLayer {
  return {
    id: ids.flowers,
    name: "Blommor",
    type: "flowers",
    ...rect,
    rotation: 0,
    zIndex: 2,
    // Kunden väljer landskap i panelen, inte genom att flytta bilden.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: flowersDefaultsSchema.parse({ source: "region", ...d }),
  } as TemplateLayer;
}

function backdrop(rect: Rect, d: BackdropDefaults): TemplateLayer {
  return {
    id: ids.paper,
    name: "Bakgrundsdekor",
    type: "backdrop",
    ...rect,
    rotation: 0,
    zIndex: 0,
    locks: defaultLocks({ content: true }),
    defaults: backdropDefaultsSchema.parse(d),
  } as TemplateLayer;
}

function shape(id: string, name: string, rect: Rect, z: number, d: ShapeDefaults): TemplateLayer {
  return { id, name, type: "shape", ...rect, rotation: 0, zIndex: z, locks: defaultLocks({ content: true }), defaults: d } as TemplateLayer;
}

const paper = (tone: string, opacity: number) => backdrop(r(0, 0, 100, 100), { kind: "paper", color: tone, opacity });

// ------------------------------------------------------------ stilarna

interface StyleDef {
  key: string;
  name: string;
  bg: string;
  layers: TemplateLayer[];
}

const INK = "#3B3430";
const SOFT2 = "#7A6F66";

// 1. Landskapsblomman — stor akvarell med landskapets namn.
const landskapsblomman: StyleDef = {
  key: "landskapsblomman",
  name: "Landskapsblomman",
  bg: "#FBF8F2",
  layers: [
    paper("#5E4B37", 0.35),
    flowers(r(22, 5.5, 56, 64.5), { layout: "single", people: [P("", "smaland")], maxPeople: 1, paper: "#FBF8F2" }),
    text(ids.region, "Landskapet", "[[region]]", r(8, 70.2, 84, 11), 3, { font: GARAMOND, sizePx: 116, color: INK, italic: true, flowers: true }),
    text(ids.flowerline, "Blomma och latin", "[[flower]]  ·  [[latin]]", r(8, 82.2, 84, 2.6), 4, { font: SANS, sizePx: 15, color: SOFT2, spacing: 0.35, upper: true, flowers: true }),
    text(ids.line, "Egen rad", "Familjen Lind, Örebro", r(10, 85.6, 80, 3.8), 5, { font: GARAMOND, sizePx: 32, color: SOFT2, italic: true }),
  ],
};

// 2. Skolplansch — landskapets blomma som en gammal plansch med djur och fågel.
const HERB_INK = "#2E241B";
const HERB_SOFT = "#5E4B37";
const skolplansch: StyleDef = {
  key: "skolplansch",
  name: "Skolplansch",
  bg: "#EDE1C8",
  layers: [
    paper("#5E4B37", 0.45),
    shape(ids.frame, "Ram", r(8, 6, 84, 88), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#4A3B2C" }),
    shape(ids.frame2, "Ram", r(9.1, 6.85, 81.8, 86.3), 1, { kind: "frame-rect", strokeMm: 0.25, color: "#6E5E4C" }),
    text(ids.kicker, "Liten rubrik", "[[region]]s landskapsblomma", r(12, 10.8, 76, 3), 3, { font: BASKERVILLE, sizePx: 23, color: HERB_INK, spacing: 0.3, upper: true, flowers: true }),
    text(ids.title, "Rubrik", "Tab. I — [[flower]]", r(12, 14.4, 76, 3.6), 4, { font: GARAMOND, sizePx: 32, color: HERB_SOFT, italic: true, flowers: true }),
    flowers(r(22, 19.5, 56, 55), {
      layout: "single",
      mode: "vintage",
      people: [P("", "uppland")],
      maxPeople: 1,
      paper: "#EDE1C8",
      ink: HERB_INK,
      soft: HERB_SOFT,
    }),
    text(ids.latin, "Latinskt namn", "[[latin]]", r(12, 75.6, 76, 3), 5, { font: BASKERVILLE, sizePx: 20, color: HERB_INK, italic: true, flowers: true }),
    text(ids.facts, "Djur och fågel", "Landskapsdjur: [[animal]]  ·  Landskapsfågel: [[bird]]", r(12, 80.2, 76, 2.6), 6, { font: BASKERVILLE, sizePx: 12, color: HERB_SOFT, spacing: 0.22, upper: true, flowers: true }),
    text(ids.line, "Egen rad", "Ur familjen Linds herbarium", r(12, 85.2, 76, 4), 7, { font: GARAMOND, sizePx: 32, color: HERB_INK, italic: true }),
  ],
};

// 3. Två landskap — när två landskap möts.
const tvaLandskap: StyleDef = {
  key: "tva-landskap",
  name: "Två landskap",
  bg: "#F8F3EC",
  layers: [
    paper("#5E4B37", 0.35),
    flowers(r(13, 6, 74, 62), { layout: "pair", people: [P("Anna", "skane"), P("Erik", "dalarna")], maxPeople: 2, paper: "#F8F3EC" }),
    text(ids.namesand, "Namnen i en mening", "[[namesand]]", r(8, 70.4, 84, 9), 3, { font: GARAMOND, sizePx: 86, color: INK, italic: true, flowers: true }),
    text(ids.regions, "Landskapen", "[[regions]]", r(8, 80.6, 84, 3), 4, { font: SANS, sizePx: 16, color: SOFT2, spacing: 0.4, upper: true, flowers: true }),
    text(ids.line, "Egen rad", "Där våra rötter möts", r(10, 85, 80, 3.8), 5, { font: GARAMOND, sizePx: 32, color: SOFT2, italic: true }),
  ],
};

// 4. Linjeteckning — tusch på vitt, landskapets namn stort.
const LINE = "#1E1C1A";
const linje: StyleDef = {
  key: "linjeteckning",
  name: "Linjeteckning",
  bg: "#FCFBF8",
  layers: [
    paper("#5E4B37", 0.25),
    text(ids.region, "Landskapet", "[[region]]", r(8, 10.6, 84, 6.4), 3, { font: SANS, sizePx: 58, color: LINE, spacing: 0.5, upper: true, flowers: true }),
    flowers(r(22, 19, 56, 58), { layout: "single", mode: "line", people: [P("", "dalarna")], maxPeople: 1, paper: "#FCFBF8", lineColor: LINE, ink: LINE }),
    text(ids.flowerline, "Blomma och latin", "[[flower]]  ·  [[latin]]", r(8, 79, 84, 3.8), 4, { font: GARAMOND, sizePx: 32, color: LINE, italic: true, flowers: true }),
    text(ids.line, "Egen rad", "Mormors stuga, Leksand", r(10, 84.6, 80, 2.8), 5, { font: SANS, sizePx: 15, color: "#55504A", spacing: 0.35, upper: true }),
  ],
};

// 5. Hembygden — blomman med ort och koordinater.
const NAVY = "#2A3442";
const SLATE = "#5E6B7C";
const hembygden: StyleDef = {
  key: "hembygden",
  name: "Hembygden",
  bg: "#F3F0EA",
  layers: [
    paper("#5E4B37", 0.3),
    flowers(r(22, 5.5, 56, 61), { layout: "single", people: [P("", "ostergotland")], maxPeople: 1, paper: "#F3F0EA" }),
    text(ids.place, "Orten", "Linköping", r(8, 67.8, 84, 9), 3, { font: PLAYFAIR, sizePx: 84, color: NAVY, bold: true }),
    text(ids.coords, "Koordinater", "58,41° N  ·  15,62° Ö", r(10, 77.8, 80, 2.8), 4, { font: SANS, sizePx: 17, color: SLATE, spacing: 0.3 }),
    text(ids.regionflower, "Landskap och blomma", "[[region]]  ·  [[flower]]", r(8, 81.4, 84, 3.6), 5, { font: GARAMOND, sizePx: 32, color: SLATE, italic: true, flowers: true }),
    text(ids.line, "Egen rad", "Här växte jag upp", r(10, 85.6, 80, 3.8), 6, { font: GARAMOND, sizePx: 32, color: NAVY, italic: true }),
  ],
};

// 6. Våra rötter — tre generationer, tre landskap.
const rotter: StyleDef = {
  key: "vara-rotter",
  name: "Våra rötter",
  bg: "#F7F3EA",
  layers: [
    paper("#5E4B37", 0.35),
    text(ids.title, "Rubrik", "Våra rötter", r(8, 9.4, 84, 7.6), 3, { font: GARAMOND, sizePx: 80, color: INK, italic: true }),
    text(ids.kicker, "Liten rubrik", "Tre generationer, tre landskap", r(10, 17.6, 80, 2.4), 4, { font: SANS, sizePx: 14, color: SOFT2, spacing: 0.4, upper: true }),
    flowers(r(8.3, 25, 83.4, 61), {
      layout: "row",
      people: [P("Karin", "varmland"), P("Anna", "smaland"), P("Elsa", "dalarna")],
      maxPeople: 4,
      paper: "#F7F3EA",
      namePt: pt(36),
      labelPt: pt(13),
    }),
  ],
};

export const LANDSKAP_STYLES: StyleDef[] = [landskapsblomman, skolplansch, tvaLandskap, linje, hembygden, rotter];

// ------------------------------------------------------------ gemensamt

// Tavlan är stående; den liggande layouten finns bara för att mallen kräver
// båda (orienteringen går inte att välja).
function layout(o: O, s: StyleDef): OrientationLayout {
  return {
    aspect: o === "portrait" ? "3:4" : "4:3",
    background: { color: s.bg },
    layers: s.layers,
  };
}

const block = (s: StyleDef) => ({ portrait: layout("portrait", s), landscape: layout("landscape", s) });

/** Tavla med landskapsblomma: sex stilar med landskapets blomma, namn och egna rader. */
export function applyLandskapSeed(base: Template): Template {
  const [standard, ...rest] = LANDSKAP_STYLES;
  return {
    ...base,
    orientations: ["portrait"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `ls-${s.key}`,
      name: s.name,
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}
