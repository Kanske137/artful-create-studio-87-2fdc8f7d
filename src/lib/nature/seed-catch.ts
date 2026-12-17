// Startmall för Fångsttavlan ("Skapa mall" → Startmall → Fångsttavla). Fem
// stilar, alla stående (designförslagen i design/natur/fangst.mjs, godkända av
// Akram 17 dec 2026): Fångsten, Måttbandet, Skolplansch, Säsongens fångster och
// Linjeteckning.
//
// Fångstlagret (src/lib/nature/render-catch.ts) ritar fisken, linjalen, måtten
// och fångstbeviset. Kunden väljer fisk och fyller i vikt, längd, datum, plats
// och namn i panelen "Fångst"; textlager med catchText fylls i automatiskt på
// kundens språk ([[title]], [[fish]], [[latin]], [[name]], [[weight]],
// [[length]], [[date]], [[year]], [[place]]). Rubriker och egna rader skriver
// kunden i textpanelen. Fälten har samma lager-id i alla stilar när de betyder
// samma sak. Översättningar: src/i18n/template-strings.
import {
  backdropDefaultsSchema,
  catchDefaultsSchema,
  defaultLocks,
  type BackdropDefaults,
  type CatchDefaults,
  type OrientationLayout,
  type ShapeDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";

export const CATCH_LAYER_IDS = {
  paper: "fa-paper",
  frame: "fa-frame",
  frame2: "fa-frame2",
  /** Fisken (stort, på linjalen eller flera under varandra). */
  fish: "fa-fish",
  /** Vikt, längd och dag i kolumner (Fångsten). */
  stats: "fa-stats",
  /** Fångstbeviset med etiketter och värden (Skolplansch). */
  table: "fa-table",
  rule1: "fa-rule1",
  rule2: "fa-rule2",
  /** Rubriken från namnet och fisken: Eriks gädda. */
  title: "fa-title",
  /** Egen rubrik (Personligt rekord, Fiskeåret 2027, Fångad och släppt, Fångstbevis). */
  heading: "fa-heading",
  /** Platsen under rubriken. */
  sub: "fa-sub",
  /** Fisken och det latinska namnet: Gädda · Esox lucius. */
  species: "fa-species",
  /** Tab. IV — Öring. */
  tab: "fa-tab",
  /** Det latinska namnet för sig. */
  latin: "fa-latin",
  /** Längden stort: 46 cm. */
  length: "fa-length",
  /** Vikt, plats och datum på en rad. */
  facts: "fa-facts",
  /** Fiskarens namn. */
  name: "fa-name",
  /** Fisken och längden: Öring, 72 cm. */
  fishlen: "fa-fishlen",
  /** Plats och datum. */
  where: "fa-where",
  /** FIG. 1 */
  fig: "fa-fig",
  /** Egen rad. */
  line: "fa-line",
} as const;

const ids = CATCH_LAYER_IDS;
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
  /** Fylls från kundens fångst ([[title]] …); kunden ändrar inte texten. */
  catchText?: boolean;
  /** Dekor som kunden inte ändrar (FIG. 1). */
  locked?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  const locked = !!o.catchText || !!o.locked;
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
      ...(o.catchText ? { catchText: true } : {}),
      fitWidth: true,
    },
  } as TemplateLayer;
}

function catchLayer(id: string, name: string, rect: Rect, z: number, d: Partial<CatchDefaults>): TemplateLayer {
  return {
    id,
    name,
    type: "catch",
    ...rect,
    rotation: 0,
    zIndex: z,
    // Kunden fyller i fångsten i panelen, inte genom att flytta bilden.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: catchDefaultsSchema.parse(d),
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

const INK = "#2E3236";
const SOFT = "#6B7176";

const GADDA = { species: "gadda", weight: 11.4, length: 108, date: "2027-05-14", place: "Vänern" };

// 1. Fångsten — fisken stort, måtten i kolumner mellan två linjer.
const fangsten: StyleDef = {
  key: "fangsten",
  name: "Fångsten",
  bg: "#F7F4EE",
  layers: [
    paper("#5E4B37", 0.3),
    text(ids.title, "Rubrik", "[[title]]", r(6, 11.2, 88, 9.2), 3, { font: GARAMOND, sizePx: 84, color: INK, italic: true, catchText: true }),
    text(ids.sub, "Platsen", "[[place]]", r(10, 20.8, 80, 2.2), 4, { font: SANS, sizePx: 15, color: SOFT, spacing: 0.4, upper: true, catchText: true }),
    catchLayer(ids.fish, "Fisken", r(8, 29, 84, 29.5), 2, { layout: "single", catches: [GADDA], angler: "Erik", paper: "#F7F4EE", ink: INK, soft: SOFT }),
    text(ids.species, "Fisken och latin", "[[fish]]  ·  [[latin]]", r(8, 61.5, 84, 3.6), 5, { font: GARAMOND, sizePx: 34, color: SOFT, italic: true, catchText: true }),
    shape(ids.rule1, "Linje", r(16.7, 67.8, 66.6, 0.3), 6, { kind: "line-horizontal", strokeMm: 0.25, color: "#C9C6BE" }),
    catchLayer(ids.stats, "Måtten", r(14, 70, 72, 8.6), 7, {
      layout: "stats",
      catches: [GADDA],
      angler: "Erik",
      ink: INK,
      soft: SOFT,
      valueFont: GARAMOND,
      valuePt: pt(44),
      labelPt: pt(13),
    }),
    shape(ids.rule2, "Linje", r(16.7, 80.3, 66.6, 0.3), 8, { kind: "line-horizontal", strokeMm: 0.25, color: "#C9C6BE" }),
    text(ids.line, "Egen rad", "Fångad med spinnfluga en blåsig morgon", r(8, 83.8, 84, 3.4), 9, { font: GARAMOND, sizePx: 30, color: SOFT, italic: true }),
  ],
};

// 2. Måttbandet — fisken på en linjal i rätt skala.
const ABBORRE = { species: "abborre", weight: 1.6, length: 46, date: "2027-08-03", place: "Hjälmaren" };
const mattbandet: StyleDef = {
  key: "mattbandet",
  name: "Måttbandet",
  bg: "#EEF1EF",
  layers: [
    paper("#5E4B37", 0.25),
    text(ids.heading, "Rubrik", "Personligt rekord", r(6, 10.6, 88, 7.8), 3, { font: GARAMOND, sizePx: 72, color: INK, italic: true }),
    text(ids.species, "Fisken och latin", "[[fish]]  ·  [[latin]]", r(8, 19, 84, 2.2), 4, { font: SANS, sizePx: 15, color: SOFT, spacing: 0.35, upper: true, catchText: true }),
    catchLayer(ids.fish, "Fisken på linjalen", r(9, 33, 82, 31.5), 2, {
      layout: "ruler",
      catches: [ABBORRE],
      angler: "",
      paper: "#EEF1EF",
      ink: INK,
      soft: SOFT,
      accent: "#B4532A",
      rule: "#E6D9B8",
      labelPt: pt(14),
    }),
    text(ids.length, "Längden", "[[length]]", r(10, 67.5, 80, 10), 5, { font: PLAYFAIR, sizePx: 96, color: INK, bold: true, catchText: true }),
    text(ids.facts, "Vikt, plats och datum", "[[weight]]  ·  [[place]]  ·  [[date]]", r(8, 78.2, 84, 2.2), 6, { font: SANS, sizePx: 15, color: SOFT, spacing: 0.3, upper: true, catchText: true }),
    text(ids.line, "Egen rad", "Noah, 9 år", r(10, 82.6, 80, 4.4), 7, { font: GARAMOND, sizePx: 40, color: INK, italic: true }),
  ],
};

// 3. Skolplansch — fångstbevis i gammal stil.
const HERB_INK = "#2E241B";
const HERB_SOFT = "#5E4B37";
const ORING = { species: "oring", weight: 3.2, length: 64, date: "2027-04-21", place: "Mörrumsån" };
const skolplansch: StyleDef = {
  key: "skolplansch",
  name: "Skolplansch",
  bg: "#EDE1C8",
  layers: [
    paper("#5E4B37", 0.45),
    shape(ids.frame, "Ram", r(8, 6, 84, 88), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#4A3B2C" }),
    shape(ids.frame2, "Ram", r(9.1, 6.85, 81.8, 86.3), 1, { kind: "frame-rect", strokeMm: 0.25, color: "#6E5E4C" }),
    text(ids.heading, "Rubrik", "Fångstbevis", r(12, 11.3, 76, 2.8), 3, { font: BASKERVILLE, sizePx: 24, color: HERB_INK, spacing: 0.35, upper: true }),
    text(ids.tab, "Tavlans nummer", "Tab. IV — [[fish]]", r(12, 14.8, 76, 3.6), 4, { font: GARAMOND, sizePx: 32, color: HERB_SOFT, italic: true, catchText: true }),
    catchLayer(ids.fish, "Fisken", r(12, 27.5, 76, 24), 2, { layout: "single", mode: "vintage", catches: [ORING], angler: "Anna Lind", paper: "#EDE1C8", ink: HERB_INK, soft: HERB_SOFT }),
    text(ids.latin, "Latinskt namn", "[[latin]]", r(12, 52.9, 76, 2.6), 5, { font: BASKERVILLE, sizePx: 19, color: HERB_INK, italic: true, catchText: true }),
    catchLayer(ids.table, "Fångstbeviset", r(32.2, 59, 36.7, 22), 6, {
      layout: "table",
      mode: "vintage",
      catches: [ORING],
      angler: "Anna Lind",
      ink: HERB_INK,
      soft: HERB_SOFT,
      valueFont: GARAMOND,
      valueItalic: true,
      valuePt: pt(30),
      labelFont: BASKERVILLE,
      labelWeight: 400,
      labelPt: pt(17),
    }),
    text(ids.fig, "Figur", "FIG. 1", r(30, 87.5, 40, 2), 7, { font: BASKERVILLE, sizePx: 13, color: HERB_SOFT, spacing: 0.4, locked: true }),
  ],
};

// 4. Säsongens fångster — flera fiskar med en rad under varje.
const sasongen: StyleDef = {
  key: "sasongens-fangster",
  name: "Säsongens fångster",
  bg: "#F7F4EE",
  layers: [
    paper("#5E4B37", 0.3),
    text(ids.heading, "Rubrik", "Fiskeåret 2027", r(6, 9.6, 88, 8.6), 3, { font: GARAMOND, sizePx: 80, color: INK, italic: true }),
    text(ids.name, "Namnet", "[[name]]", r(10, 18.4, 80, 2.2), 4, { font: SANS, sizePx: 15, color: SOFT, spacing: 0.45, upper: true, catchText: true }),
    catchLayer(ids.fish, "Fångsterna", r(8, 23.5, 84, 63), 2, {
      layout: "list",
      maxCatches: 4,
      catches: [
        { species: "gadda", weight: 9.2, length: 98, date: "2027-05-10", place: "Vänern" },
        { species: "gos", weight: 4.1, length: 71, date: "2027-06-12", place: "Hjälmaren" },
        { species: "abborre", weight: 1.3, length: 42, date: "2027-07-08", place: "Ånnaboda" },
      ],
      angler: "Erik Lind",
      paper: "#F7F4EE",
      ink: INK,
      soft: SOFT,
      valueFont: GARAMOND,
      valueItalic: true,
      valuePt: pt(28),
    }),
  ],
};

// 5. Linjeteckning — tusch på vitt, fångad och släppt.
const LINE = "#1E1C1A";
const linje: StyleDef = {
  key: "linjeteckning",
  name: "Linjeteckning",
  bg: "#FCFBF8",
  layers: [
    paper("#5E4B37", 0.2),
    text(ids.heading, "Rubrik", "Fångad och släppt", r(8, 14.6, 84, 3.4), 3, { font: SANS, sizePx: 30, color: LINE, spacing: 0.45, upper: true }),
    catchLayer(ids.fish, "Fisken", r(10, 31.5, 80, 25), 2, {
      layout: "single",
      mode: "line",
      catches: [{ species: "oring", length: 72, date: "2027-07-15", place: "Abisko" }],
      angler: "",
      paper: "#FCFBF8",
      ink: LINE,
      lineColor: LINE,
    }),
    text(ids.fishlen, "Fisken och längden", "[[fish]], [[length]]", r(8, 60.5, 84, 6), 4, { font: GARAMOND, sizePx: 56, color: LINE, italic: true, catchText: true }),
    text(ids.where, "Plats och datum", "[[place]]  ·  [[date]]", r(8, 68.3, 84, 2.2), 5, { font: SANS, sizePx: 15, color: "#55504A", spacing: 0.32, upper: true, catchText: true }),
    text(ids.line, "Egen rad", "Pappa & jag, sommaren 2027", r(10, 73.3, 80, 3.4), 6, { font: GARAMOND, sizePx: 34, color: "#55504A", italic: true }),
  ],
};

export const CATCH_STYLES: StyleDef[] = [fangsten, mattbandet, skolplansch, sasongen, linje];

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

/** Fångsttavla: fem stilar med kundens fisk, mått, plats och datum. */
export function applyCatchSeed(base: Template): Template {
  const [standard, ...rest] = CATCH_STYLES;
  return {
    ...base,
    orientations: ["portrait"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `fa-${s.key}`,
      name: s.name,
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}
