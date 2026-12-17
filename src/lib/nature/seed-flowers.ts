// Startmall för Födelseblommor ("Skapa mall" → Startmall → Födelseblommor).
// Åtta stilar, alla stående (designförslagen i design/natur/fodelseblommor.mjs,
// godkända av Akram 17 dec 2026): Buketten, Rad med namn, Kransen, En blomma,
// Vasen, Herbarium, Linjeteckning och Pressade blommor.
//
// Blommorna ritas av blomlagret (src/lib/nature/render-flowers.ts). Kunden
// skriver namn och väljer födelsemånad i panelen "Blommor"; namnlistor och
// månader fylls i automatiskt på kundens språk via textlager med flowersText
// ([[names]], [[months]] …). Rubriker och egna rader skriver kunden i
// textpanelen. Fälten har samma lager-id i alla stilar när de betyder samma
// sak, så det kunden skrivit följer med vid byte av stil. Översättningar:
// src/i18n/template-strings.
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

export const FLOWERS_LAYER_IDS = {
  paper: "bf-paper",
  frame: "bf-frame",
  frame2: "bf-frame2",
  flowers: "bf-flowers",
  /** Rubriken (Familjen Lind, Mormors trädgård …). */
  title: "bf-title",
  /** Liten rubrik ovanför (Familjen, Våra födelseblommor …). */
  kicker: "bf-kicker",
  /** Kransens efternamn i mitten. */
  surname: "bf-surname",
  /** Namnen med punkter: ANNA · ERIK · ELSA. */
  names: "bf-names",
  /** Namnen i en mening: Anna, Erik och Elsa. */
  namesand: "bf-names-and",
  /** Månaderna: Juni, augusti, maj. */
  months: "bf-months",
  /** En blomma: personens namn. */
  person: "bf-person",
  /** En blomma: Född i maj · Liljekonvalj. */
  born: "bf-born",
  /** Egen rad (Vi blommar tillsammans, sedan 2015, ett datum …). */
  line: "bf-line",
} as const;

const ids = FLOWERS_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const SANS = "Montserrat";
const GARAMOND = "Cormorant Garamond";
const BASKERVILLE = "Libre Baskerville";
const HAND = "Caveat";

/** Teckenstorlek i pt för en storlek i px på designförslagens 900 px breda tavla. */
const pt = (px: number) => Math.round(((px * 595) / 900) * 10) / 10;

interface TextOpts {
  font: string;
  sizePx: number;
  color: string;
  spacing?: number;
  upper?: boolean;
  italic?: boolean;
  weight600?: boolean;
  /** Fyll texten från kundens lista ([[names]] …); kunden ändrar inte texten. */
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
      ...(o.italic || o.weight600 ? { spans: [{ start: 0, end: 200, ...(o.italic ? { italic: true } : {}), ...(o.weight600 ? { bold: true } : {}) }] } : {}),
      ...(o.flowers ? { flowersText: true } : {}),
      fitWidth: true,
    },
  } as TemplateLayer;
}

const P = (name: string, month: number): FlowerPerson => ({ name, month });

function flowers(rect: Rect, d: Partial<FlowersDefaults>): TemplateLayer {
  return {
    id: ids.flowers,
    name: "Blommor",
    type: "flowers",
    ...rect,
    rotation: 0,
    zIndex: 2,
    // Kunden skriver namn och månader i panelen, inte genom att flytta bilden.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: flowersDefaultsSchema.parse(d),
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
const SOFT = "#6E655D";
const SOFT2 = "#7A6F66";
const FAMILY = [P("Anna", 6), P("Erik", 8), P("Elsa", 5), P("Noah", 2), P("Alva", 4)];

// 1. Buketten — akvarell på krämvitt, rosett och namnen under.
const buketten: StyleDef = {
  key: "buketten",
  name: "Buketten",
  bg: "#FBF8F2",
  layers: [
    paper("#5E4B37", 0.35),
    flowers(r(13.3, 5, 73.4, 62), { layout: "bouquet", people: FAMILY, maxPeople: 8, paper: "#FBF8F2", ribbon: "#D8A7A2" }),
    text(ids.title, "Rubrik", "Familjen Lind", r(8, 70.2, 84, 8.4), 3, { font: GARAMOND, sizePx: 76, color: INK, italic: true }),
    text(ids.names, "Namnen", "[[names]]", r(8, 79.2, 84, 5.2), 4, { font: SANS, sizePx: 17, color: SOFT, spacing: 0.32, upper: true, flowers: true }),
    text(ids.line, "Egen rad", "Vi blommar tillsammans", r(10, 85, 80, 3.8), 5, { font: GARAMOND, sizePx: 30, color: SOFT2, italic: true }),
  ],
};

// 2. Rad med namn — varje blomma med sitt namn och sin månad.
const rad: StyleDef = {
  key: "rad",
  name: "Rad med namn",
  bg: "#F7F3EA",
  layers: [
    paper("#5E4B37", 0.35),
    text(ids.title, "Rubrik", "Mormors trädgård", r(8, 9.6, 84, 7.4), 3, { font: GARAMOND, sizePx: 70, color: INK, italic: true }),
    text(ids.kicker, "Liten rubrik", "Våra födelseblommor", r(10, 17.9, 80, 2.6), 4, { font: SANS, sizePx: 15, color: SOFT2, spacing: 0.4, upper: true }),
    flowers(r(8.3, 23, 83.4, 57), {
      layout: "row",
      people: [P("Anna", 1), P("Erik", 3), P("Elsa", 6), P("Noah", 8), P("Alva", 9)],
      maxPeople: 6,
      paper: "#F7F3EA",
      namePt: pt(36),
      labelPt: pt(13),
    }),
  ],
};

// 3. Kransen — blommor i en krans, efternamnet i mitten.
const kransen: StyleDef = {
  key: "kransen",
  name: "Kransen",
  bg: "#FBF8F2",
  layers: [
    paper("#5E4B37", 0.35),
    flowers(r(11.7, 14.6, 76.6, 57.5), {
      layout: "wreath",
      people: [P("Anna", 6), P("Erik", 8), P("Alva", 4), P("Noah", 2), P("Elsa", 5), P("Olle", 9)],
      maxPeople: 8,
      paper: "#FBF8F2",
    }),
    text(ids.kicker, "Liten rubrik", "Familjen", r(30, 37.9, 40, 2.6), 3, { font: SANS, sizePx: 16, color: SOFT2, spacing: 0.45, upper: true }),
    text(ids.surname, "Efternamn", "Lind", r(22, 40.6, 56, 9.4), 4, { font: GARAMOND, sizePx: 104, color: INK, italic: true }),
    text(ids.line, "Egen rad", "sedan 2015", r(30, 49.6, 40, 3.6), 5, { font: GARAMOND, sizePx: 30, color: SOFT2, italic: true }),
    text(ids.names, "Namnen", "[[names]]", r(8, 75.6, 84, 5), 6, { font: SANS, sizePx: 17, color: SOFT, spacing: 0.32, upper: true, flowers: true }),
    text(ids.months, "Månaderna", "[[months]]", r(10, 81, 80, 6.6), 7, { font: GARAMOND, sizePx: 28, color: SOFT2, italic: true, flowers: true }),
  ],
};

// 4. En blomma — barnets egen blomma, namnet stort under.
const enBlomma: StyleDef = {
  key: "en-blomma",
  name: "En blomma",
  bg: "#F6F1EA",
  layers: [
    paper("#5E4B37", 0.35),
    flowers(r(22, 5.5, 56, 64.5), { layout: "single", people: [P("Elsa", 5)], maxPeople: 1, paper: "#F6F1EA" }),
    text(ids.person, "Namnet", "[[name]]", r(8, 70.4, 84, 11), 3, { font: GARAMOND, sizePx: 128, color: INK, italic: true, flowers: true }),
    text(ids.born, "Månad och blomma", "Född i [[month]]  ·  [[flower]]", r(8, 82.6, 84, 2.6), 4, { font: SANS, sizePx: 15, color: SOFT2, spacing: 0.35, upper: true, flowers: true }),
    text(ids.line, "Egen rad", "3 maj 2027", r(10, 85.8, 80, 3.6), 5, { font: GARAMOND, sizePx: 30, color: SOFT2, italic: true }),
  ],
};

// 5. Vasen — buketten i en målad vas.
const vasen: StyleDef = {
  key: "vasen",
  name: "Vasen",
  bg: "#F4EFE6",
  layers: [
    paper("#5E4B37", 0.35),
    flowers(r(10, 6.2, 80, 70.5), {
      layout: "vase",
      people: [P("Anna", 2), P("Erik", 11), P("Elsa", 7), P("Noah", 6), P("Alva", 10), P("Olle", 9)],
      maxPeople: 8,
      paper: "#F4EFE6",
      vase: "#5E7FB8",
    }),
    text(ids.title, "Rubrik", "Mammas bukett", r(8, 77.6, 84, 7), 3, { font: GARAMOND, sizePx: 64, color: INK, italic: true }),
    text(ids.names, "Namnen", "[[names]]", r(8, 85.1, 84, 4.8), 4, { font: SANS, sizePx: 15, color: SOFT, spacing: 0.3, upper: true, flowers: true }),
  ],
};

// 6. Herbarium — skolplansch med numrerade blommor och latinska namn.
const HERB_INK = "#2E241B";
const HERB_SOFT = "#5E4B37";
const herbarium: StyleDef = {
  key: "herbarium",
  name: "Herbarium",
  bg: "#EDE1C8",
  layers: [
    paper("#5E4B37", 0.45),
    shape(ids.frame, "Ram", r(8, 6, 84, 88), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#4A3B2C" }),
    shape(ids.frame2, "Ram", r(9.1, 6.85, 81.8, 86.3), 1, { kind: "frame-rect", strokeMm: 0.25, color: "#6E5E4C" }),
    text(ids.kicker, "Liten rubrik", "Familjens herbarium", r(12, 11, 76, 3), 3, { font: BASKERVILLE, sizePx: 25, color: HERB_INK, spacing: 0.32, upper: true }),
    text(ids.title, "Rubrik", "Tab. I — Familjen Lind", r(12, 14.6, 76, 3.4), 4, { font: GARAMOND, sizePx: 30, color: HERB_SOFT, italic: true }),
    flowers(r(11, 20.5, 78, 70), {
      layout: "herbarium",
      mode: "vintage",
      people: [P("Anna", 6), P("Erik", 8), P("Elsa", 5), P("Noah", 2), P("Alva", 4), P("Olle", 12)],
      maxPeople: 12,
      paper: "#EDE1C8",
      ink: HERB_INK,
      soft: HERB_SOFT,
      labelFont: BASKERVILLE,
      labelWeight: 400,
      namePt: pt(28),
      labelPt: pt(11.5),
    }),
  ],
};

// 7. Linjeteckning — svart tusch på vitt, minimalistisk.
const LINE = "#1E1C1A";
const linje: StyleDef = {
  key: "linjeteckning",
  name: "Linjeteckning",
  bg: "#FCFBF8",
  layers: [
    paper("#5E4B37", 0.25),
    flowers(r(13.3, 5.8, 73.4, 62), { layout: "bouquet", mode: "line", people: FAMILY, maxPeople: 8, paper: "#FCFBF8", lineColor: LINE, ink: LINE, ribbon: "#FFFFFF" }),
    text(ids.title, "Rubrik", "Familjen Lind", r(8, 74.4, 84, 3.6), 3, { font: SANS, sizePx: 24, color: LINE, spacing: 0.55, upper: true }),
    text(ids.namesand, "Namnen i en mening", "[[namesand]]", r(8, 78.6, 84, 8), 4, { font: GARAMOND, sizePx: 34, color: LINE, italic: true, flowers: true }),
  ],
};

// 8. Pressade blommor — tejpade blommor med handskrivna etiketter.
const pressade: StyleDef = {
  key: "pressade",
  name: "Pressade blommor",
  bg: "#EFE7D8",
  layers: [
    paper("#5E4B37", 0.45),
    text(ids.title, "Rubrik", "Mormors pressade blommor", r(6, 9.6, 88, 7.4), 3, { font: HAND, sizePx: 70, color: "#4A3B30", weight600: true }),
    flowers(r(7.8, 23.4, 84.4, 57.6), {
      layout: "pressed",
      people: [P("Anna", 8), P("Erik", 2), P("Elsa", 6), P("Noah", 4)],
      maxPeople: 6,
      paper: "#EFE7D8",
      ink: "#3B3430",
      soft: "#7A6F66",
      nameFont: HAND,
      nameWeight: 600,
      nameItalic: false,
      namePt: pt(38),
    }),
    text(ids.line, "Egen rad", "Sommaren 2027", r(10, 84.2, 80, 4.4), 5, { font: HAND, sizePx: 40, color: "#6E5E50" }),
  ],
};

export const FLOWERS_STYLES: StyleDef[] = [buketten, rad, kransen, enBlomma, vasen, herbarium, linje, pressade];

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

/** Födelseblommor: åtta stilar med blommorna, namnen och egna rader. */
export function applyFlowersSeed(base: Template): Template {
  const [standard, ...rest] = FLOWERS_STYLES;
  return {
    ...base,
    orientations: ["portrait"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `bf-${s.key}`,
      name: s.name,
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}
