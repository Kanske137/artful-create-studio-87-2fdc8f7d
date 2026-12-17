// Startmall för Fågelplanschen ("Skapa mall" → Startmall → Fågelplansch). Tre
// stilar, alla stående (designförslagen i design/natur/fagel.mjs, godkända av
// Akram 17 dec 2026): Fåglarna vid vårt hus, Familjen på grenen och
// Skolplansch.
//
// Fågellagret (src/lib/nature/render-birds.ts) ritar fåglarna, kvistarna,
// numren och namnen under fåglarna. Kunden väljer fåglarna (och på grenen
// namn och storlek) i panelen "Fåglar"; textlager med birdsText fylls i
// automatiskt ([[figs]]). Rubriker och egna rader skriver kunden i
// textpanelen. Fälten har samma lager-id i alla stilar när de betyder samma
// sak. Översättningar: src/i18n/template-strings.
import {
  backdropDefaultsSchema,
  birdsDefaultsSchema,
  defaultLocks,
  type BackdropDefaults,
  type BirdsDefaults,
  type OrientationLayout,
  type ShapeDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";

export const BIRDS_LAYER_IDS = {
  paper: "fg-paper",
  frame: "fg-frame",
  frame2: "fg-frame2",
  /** Fåglarna med kvistar, nummer och namn. */
  birds: "fg-birds",
  /** Rubriken: Fåglarna vid Lindgården, Familjen Lind, Svenska fåglar. */
  heading: "fg-heading",
  /** Raden under rubriken. */
  sub: "fg-sub",
  /** Egen rad längst ner. */
  line: "fg-line",
  /** Fig. 1–4 (fylls från antalet fåglar). */
  fig: "fg-fig",
} as const;

const ids = BIRDS_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const SANS = "Montserrat";
const GARAMOND = "Cormorant Garamond";
const BASKERVILLE = "Libre Baskerville";

/** Teckenstorlek i pt för en storlek i px på designförslagens 900 px breda tavla. */
const pt = (px: number) => Math.round(((px * 595) / 900) * 10) / 10;

interface TextOpts {
  font: string;
  sizePx: number;
  color: string;
  spacing?: number;
  upper?: boolean;
  italic?: boolean;
  /** Fylls från kundens fåglar ([[figs]]); kunden ändrar inte texten. */
  birdsText?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  const locked = !!o.birdsText;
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
      ...(o.italic ? { spans: [{ start: 0, end: 200, italic: true }] } : {}),
      ...(o.birdsText ? { birdsText: true } : {}),
      fitWidth: true,
    },
  } as TemplateLayer;
}

function birdsLayer(rect: Rect, z: number, d: Partial<BirdsDefaults>): TemplateLayer {
  return {
    id: ids.birds,
    name: "Fåglarna",
    type: "birds",
    ...rect,
    rotation: 0,
    zIndex: z,
    // Kunden väljer fåglarna i panelen, inte genom att flytta bilden.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: birdsDefaultsSchema.parse(d),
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

const INK = "#33302C";
const SOFT = "#77706A";
const FAGELBORDET = [{ species: "talgoxe" }, { species: "blames" }, { species: "domherre" }, { species: "rodhake" }];

// 1. Fåglarna vid vårt hus — fåglarna på var sin kvist, numrerade med en förklaring.
const huset: StyleDef = {
  key: "faglarna-vid-vart-hus",
  name: "Fåglarna vid vårt hus",
  bg: "#FBF8F2",
  layers: [
    paper("#5E4B37", 0.25),
    text(ids.heading, "Rubrik", "Fåglarna vid Lindgården", r(6, 10, 88, 7.6), 3, { font: GARAMOND, sizePx: 70, color: INK, italic: true }),
    text(ids.sub, "Underrubrik", "Våra vintergäster  ·  Örebro", r(10, 18.1, 80, 2.2), 4, { font: SANS, sizePx: 14, color: SOFT, spacing: 0.4, upper: true }),
    birdsLayer(r(8, 22.5, 84, 66), 2, {
      layout: "house",
      mode: "color",
      birds: FAGELBORDET,
      paper: "#FBF8F2",
      ink: INK,
      soft: SOFT,
      namePt: pt(30),
      labelPt: pt(11),
    }),
  ],
};

// 2. Familjen på grenen — en fågel per person på samma gren.
const grenen: StyleDef = {
  key: "familjen-pa-grenen",
  name: "Familjen på grenen",
  bg: "#F4F1EA",
  layers: [
    paper("#5E4B37", 0.25),
    text(ids.heading, "Rubrik", "Familjen Lind", r(6, 12.6, 88, 9.2), 3, { font: GARAMOND, sizePx: 86, color: INK, italic: true }),
    text(ids.sub, "Underrubrik", "Vi sitter på samma gren", r(10, 21.6, 80, 2.2), 4, { font: SANS, sizePx: 14, color: SOFT, spacing: 0.4, upper: true }),
    birdsLayer(r(4, 26.5, 92, 51.5), 2, {
      layout: "branch",
      mode: "color",
      birds: [
        { species: "domherre", name: "Erik" },
        { species: "talgoxe", name: "Anna" },
        { species: "blames", name: "Elsa", small: true },
        { species: "rodhake", name: "Noah", small: true },
      ],
      paper: "#F4F1EA",
      ink: INK,
      soft: SOFT,
      namePt: pt(38),
      labelPt: pt(11),
    }),
    text(ids.line, "Egen rad", "Hemma i Örebro sedan 2015", r(10, 81.5, 80, 3.6), 5, { font: GARAMOND, sizePx: 32, color: SOFT, italic: true }),
  ],
};

// 3. Skolplansch — gammal fågelplansch med nummer, namn och latin.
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
    text(ids.heading, "Rubrik", "Svenska fåglar", r(12, 11.3, 76, 2.8), 3, { font: BASKERVILLE, sizePx: 24, color: HERB_INK, spacing: 0.35, upper: true }),
    text(ids.sub, "Underrubrik", "Tab. II — Vid fågelbordet", r(12, 14.8, 76, 3.6), 4, { font: GARAMOND, sizePx: 32, color: HERB_SOFT, italic: true }),
    birdsLayer(r(12, 21.5, 76, 62), 2, {
      layout: "plate",
      mode: "vintage",
      birds: FAGELBORDET,
      paper: "#EDE1C8",
      ink: HERB_INK,
      soft: HERB_SOFT,
      twig: "#6B5A4C",
      labelFont: BASKERVILLE,
      labelWeight: 400,
      labelItalic: true,
      namePt: pt(28),
      labelPt: pt(13),
    }),
    text(ids.line, "Egen rad", "Ur familjen Linds samling", r(14, 85.2, 72, 2.4), 5, { font: BASKERVILLE, sizePx: 14, color: HERB_SOFT, spacing: 0.2 }),
    text(ids.fig, "Figurerna", "Fig. [[figs]]", r(30, 88.4, 40, 2), 6, { font: BASKERVILLE, sizePx: 12, color: HERB_SOFT, spacing: 0.3, birdsText: true }),
  ],
};

export const BIRDS_STYLES: StyleDef[] = [huset, grenen, skolplansch];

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

/** Fågelplansch: tre stilar med kundens fåglar. */
export function applyBirdsSeed(base: Template): Template {
  const [standard, ...rest] = BIRDS_STYLES;
  return {
    ...base,
    orientations: ["portrait"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `fg-${s.key}`,
      name: s.name,
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}
