// Startmallar för kemitavlorna ("Skapa mall" → Startmall):
// - Periodiska systemet med namn: Klassisk, Marin, Vintage och Atelier (hela
//   systemet med namnet markerat), Atomer, Laboratorium, Skolplansch (namnet i
//   grundämnen) och Familjen (familjen som molekyl)
// - Vi har kemi: paret som två atomer med hjärta, Guldbröllop och Silverbröllop
//
// Kunden skriver bara i vanliga textfält. Namnfältet är samma lager-id i alla
// stilar, så det kunden skrivit följer med vid byte av stil. Allt kunden ser
// ligger inom 8 % säkerhetsmarginal. Översättningar: src/i18n/template-strings.
import {
  backdropDefaultsSchema,
  defaultLocks,
  elementsDefaultsSchema,
  type BackdropDefaults,
  type ElementsDefaults,
  type OrientationLayout,
  type ShapeDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";
import { CHEM_NAME_LAYER_ID } from "./name-param";

// Egna id:n för det som är unikt för en stil (familjelistan, paret, rubriker
// och datum med annan betydelse), så att text kunden ändrat bara följer med
// till stilar där den betyder samma sak.
export const CHEM_LAYER_IDS = {
  name: CHEM_NAME_LAYER_ID,
  couple: "chem-couple",
  family: "chem-family",
  familyTitle: "chem-family-title",
  familyLine: "chem-family-line",
  tiles: "chem-tiles",
  title: "chem-title",
  kickerAtoms: "chem-kicker-atoms",
  kickerLab: "chem-kicker-lab",
  kickerSchool: "chem-kicker-school",
  kickerFamily: "chem-kicker-family",
  line: "chem-line",
  labDate: "chem-lab-date",
  date: "chem-date",
  metDate: "chem-met-date",
  dateTiles: "chem-date-tiles",
  occasion: "chem-occasion",
  caption: "chem-caption",
  caption2: "chem-caption2",
  paper: "chem-paper",
  grid: "chem-grid",
  frame: "chem-frame",
  orbits: "chem-orbits",
  rule: "chem-rule",
  label: "chem-label",
  labelTitle: "chem-label-title",
  fig: "chem-fig",
} as const;

type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
type O = "portrait" | "landscape";
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });
const ids = CHEM_LAYER_IDS;

const SANS = "Montserrat";
const SERIF = "Playfair Display";
const GARAMOND = "Cormorant Garamond";
const BASKERVILLE = "Libre Baskerville";
const MONO = "JetBrains Mono";
const HAND = "Caveat";
const ITALIC = [{ start: 0, end: 200, italic: true }];

interface TextOpts {
  font: string;
  sizePt: number;
  color: string;
  spacing?: number;
  upper?: boolean;
  italic?: boolean;
  bold?: boolean;
  /** Kunden skriver här men texten ritas bara via ett grundämneslager. */
  inputOnly?: boolean;
  /** Dold tills kunden slår på den. */
  hidden?: boolean;
  /** Fast text i designen (kunden ändrar inte). */
  fixed?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  return {
    id,
    name,
    type: "text",
    ...rect,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: !!o.fixed, visibility: !!o.inputOnly || !!o.fixed }),
    ...(o.hidden ? { hiddenByDefault: true } : {}),
    defaults: {
      text: value,
      font: o.font,
      fontSizePt: o.sizePt,
      align: "center",
      valign: "middle",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.upper ? { uppercase: true } : {}),
      ...(o.italic || o.bold ? { spans: [{ ...ITALIC[0], italic: !!o.italic, ...(o.bold ? { bold: true } : {}) }] } : {}),
      ...(o.inputOnly ? { inputOnly: true } : {}),
      fitWidth: true,
    },
  };
}

interface Palette {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
}

function tiles(id: string, source: string, rect: Rect, z: number, p: Palette, d: Partial<ElementsDefaults>): TemplateLayer {
  return {
    id,
    name: "Grundämnen",
    type: "elements",
    ...rect,
    rotation: 0,
    zIndex: z,
    // Följer textfältet; kunden flyttar eller döljer inte rutorna själv.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: elementsDefaultsSchema.parse({
      sourceTextLayerId: source,
      font: SANS,
      inkColor: p.ink,
      accentColor: p.accent,
      accentInkColor: p.accentInk,
      mutedColor: p.muted,
      ...d,
    }),
  };
}

function backdrop(id: string, rect: Rect, d: BackdropDefaults): TemplateLayer {
  return {
    id,
    name: "Bakgrundsdekor",
    type: "backdrop",
    ...rect,
    rotation: 0,
    zIndex: 0,
    locks: defaultLocks({ content: true }),
    defaults: backdropDefaultsSchema.parse(d),
  };
}

function shape(id: string, rect: Rect, z: number, d: ShapeDefaults): TemplateLayer {
  return {
    id,
    name: "Linje",
    type: "shape",
    ...rect,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: true }),
    defaults: d,
  };
}

const paper = (color: string, opacity: number) => backdrop(ids.paper, r(0, 0, 100, 100), { kind: "paper", color, opacity });

function ownLine(rect: Rect, z: number, o: Omit<TextOpts, "hidden">, value = "Född 3 maj 2027", hidden = true): TemplateLayer {
  return text(ids.line, "Egen rad", value, rect, z, { ...o, hidden });
}

// ------------------------------------------------------------ paletter

const CLASSIC: Palette = { bg: "#F7F3EC", ink: "#1A1A1A", muted: "#E8E2D6", accent: "#1F3A5F", accentInk: "#FFFFFF" };
const NAVY: Palette = { bg: "#1F3A5F", ink: "#F4F1EA", muted: "#2C4A72", accent: "#E9C46A", accentInk: "#1F3A5F" };
const ATELIER: Palette = { bg: "#F3EEE6", ink: "#22303C", muted: "#E6DED2", accent: "#B4532A", accentInk: "#FFF8F0" };
const VINTAGE: Palette = { bg: "#EDE1C8", ink: "#2E241B", muted: "#E0D2B6", accent: "#8C2F23", accentInk: "#F5E9D3" };
const LAB: Palette = { bg: "#FBFAF6", ink: "#1E3557", muted: "#EEF2F7", accent: "#FBFAF6", accentInk: "#1E3557" };
const FAMILY: Palette = { ...ATELIER, accent: "#1F4E5A", accentInk: "#F3EEE6" };
const ROSE: Palette = { bg: "#F6EFEA", ink: "#3A2A2D", muted: "#EADCD8", accent: "#9C3D4C", accentInk: "#FFF6F2" };
const GOLD: Palette = { bg: "#111315", ink: "#E9DDBF", muted: "#1C1F22", accent: "#D9B862", accentInk: "#111315" };
const SILVER: Palette = { bg: "#15181C", ink: "#DCE0E4", muted: "#1F2328", accent: "#C9CED3", accentInk: "#15181C" };

interface StyleDef {
  key: string;
  name: string;
  palette: Palette;
  layers: (o: O, p: Palette) => TemplateLayer[];
}

// ------------------------------------------------------------ hela systemet

/** Klassisk och Marin (som i första versionen, som Akram gillade). */
function simpleTable(theme: ElementsDefaults["theme"]) {
  return (o: O, p: Palette): TemplateLayer[] => {
    const R =
      o === "portrait"
        ? { title: r(8, 9, 84, 4), tiles: r(8, 17, 84, 40), name: r(8, 62, 84, 11), line: r(8, 76, 84, 5) }
        : { title: r(8, 8, 84, 5), tiles: r(8, 15, 84, 60), name: r(8, 76, 84, 9), line: r(8, 86, 84, 5) };
    return [
      text(ids.title, "Rubrik", "Grundämnenas periodiska system", R.title, 3, { font: SANS, sizePt: 9, color: p.ink, spacing: 0.22, upper: true }),
      tiles(ids.tiles, ids.name, R.tiles, 2, p, { mode: "table", theme }),
      text(ids.name, "Namn", "Kristina", R.name, 4, { font: SERIF, sizePt: 40, color: p.ink, italic: true, bold: true }),
      ownLine(R.line, 5, { font: SANS, sizePt: 11, color: p.ink, spacing: 0.08 }),
    ];
  };
}

function vintageTable(o: O, p: Palette): TemplateLayer[] {
  const R =
    o === "portrait"
      ? { title: r(11, 12, 78, 4), tiles: r(11, 18, 78, 34), name: r(11, 57, 78, 8), caption: r(16, 66, 68, 3), line: r(11, 71, 78, 3) }
      : { title: r(11, 11.5, 78, 4), tiles: r(11, 16.5, 78, 55), name: r(11, 73.5, 78, 6.5), caption: r(20, 81, 60, 3), line: r(11, 85, 78, 2.8) };
  return [
    paper("#5A4630", 0.75),
    backdrop(ids.frame, r(8, 8, 84, 84), { kind: "frame", color: "#3B2E22", opacity: 0.9, insetPct: 0 }),
    text(ids.title, "Rubrik", "Grundämnenas periodiska system", R.title, 3, { font: BASKERVILLE, sizePt: 12, color: p.ink, spacing: 0.3, upper: true }),
    tiles(ids.tiles, ids.name, R.tiles, 2, p, {
      mode: "table", theme: "vintage", tileStyle: "letterpress", font: BASKERVILLE, labelFont: BASKERVILLE, radiusPct: 1, gapPct: 6,
    }),
    text(ids.name, "Namn", "Kristina", R.name, 4, { font: BASKERVILLE, sizePt: 36, color: p.ink, italic: true }),
    tiles(ids.caption, ids.name, R.caption, 5, p, { mode: "caption", captionStyle: "equation", labelFont: BASKERVILLE, letterSpacingEm: 0.04 }),
    ownLine(R.line, 6, { font: BASKERVILLE, sizePt: 9, color: p.ink, spacing: 0.2 }),
  ];
}

function atelierTable(o: O, p: Palette): TemplateLayer[] {
  const R =
    o === "portrait"
      ? { title: r(8, 10, 84, 3), tiles: r(8, 16, 84, 36), name: r(8, 57, 84, 9), caption: r(14, 67, 72, 2.6), line: r(8, 72, 84, 3) }
      : { title: r(8, 9, 84, 3), tiles: r(8, 14, 84, 58), name: r(8, 73.5, 84, 9), caption: r(20, 84, 60, 2.6), line: r(8, 88, 84, 3) };
  return [
    paper("#5E4B37", 0.5),
    text(ids.title, "Rubrik", "Grundämnenas periodiska system", R.title, 3, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.4, upper: true }),
    tiles(ids.tiles, ids.name, R.tiles, 2, p, {
      mode: "table", theme: "outline", font: GARAMOND, labelFont: MONO, symbolWeight: 600, radiusPct: 6, gapPct: 10,
    }),
    text(ids.name, "Namn", "Kristina", R.name, 4, { font: GARAMOND, sizePt: 48, color: p.ink, italic: true }),
    tiles(ids.caption, ids.name, R.caption, 5, p, { mode: "caption", captionStyle: "names", labelFont: MONO }),
    ownLine(R.line, 6, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.3 }),
  ];
}

// ------------------------------------------------------------ namnet

function atomsStyle(o: O, p: Palette): TemplateLayer[] {
  const R =
    o === "portrait"
      ? {
          title: r(8, 10, 84, 3), atoms: r(8, 14, 84, 44), name: r(8, 61, 84, 12), rule: r(45, 74.8, 10, 0.4),
          caption: r(12, 77.5, 76, 3.2), caption2: r(16, 82, 68, 2.4), line: r(8, 86, 84, 3),
        }
      : {
          title: r(8, 9, 84, 3), atoms: r(8, 13, 84, 46), name: r(8, 61, 84, 11), rule: r(45, 73.8, 10, 0.4),
          caption: r(16, 76.5, 68, 3.2), caption2: r(20, 81, 60, 2.4), line: r(8, 85.5, 84, 3),
        };
  return [
    paper("#5E4B37", 0.55),
    text(ids.kickerAtoms, "Underrubrik", "Sammansatt av", R.title, 3, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.35, upper: true }),
    tiles(ids.tiles, ids.name, R.atoms, 2, p, {
      mode: "atoms", maxRows: 2, font: GARAMOND, labelFont: MONO, symbolWeight: 600,
    }),
    text(ids.name, "Namn", "Kristina", R.name, 4, { font: GARAMOND, sizePt: 66, color: p.ink, italic: true }),
    shape(ids.rule, R.rule, 5, { kind: "line-horizontal", strokeMm: 0.35, color: p.ink }),
    tiles(ids.caption, ids.name, R.caption, 6, p, { mode: "caption", captionStyle: "names", labelFont: MONO }),
    tiles(ids.caption2, ids.name, R.caption2, 7, { ...p, ink: "#6B7480" }, { mode: "caption", captionStyle: "protons", labelFont: MONO }),
    ownLine(R.line, 8, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.3 }),
  ];
}

function labStyle(o: O, p: Palette): TemplateLayer[] {
  const R =
    o === "portrait"
      ? {
          title: r(8, 14, 84, 3), tiles: r(8, 21, 84, 26), name: r(8, 50, 84, 14), caption: r(10, 66, 80, 3.6),
          label: r(24, 75, 52, 11), labelTitle: r(26, 76.6, 48, 2.4), caption2: r(26, 79.4, 48, 2.6), line: r(26, 82.4, 48, 2.6),
        }
      : {
          title: r(8, 10, 84, 3), tiles: r(8, 16, 84, 30), name: r(8, 48, 84, 13), caption: r(14, 63, 72, 3.6),
          label: r(33, 70, 34, 16), labelTitle: r(35, 71.6, 30, 2.8), caption2: r(35, 75.6, 30, 3), line: r(35, 79.8, 30, 3),
        };
  return [
    backdrop(ids.grid, r(0, 0, 100, 100), { kind: "grid", color: "#6E8FB8", opacity: 0.6, spacingMm: 5 }),
    text(ids.kickerLab, "Underrubrik", "Analys av ett namn", R.title, 3, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.35, upper: true }),
    tiles(ids.tiles, ids.name, R.tiles, 2, p, {
      mode: "spell", theme: "outline", tileStyle: "letterpress", showShells: true, font: MONO, labelFont: MONO, symbolWeight: 500, radiusPct: 3,
      letterColor: p.ink,
    }),
    text(ids.name, "Namn", "Kristina", R.name, 4, { font: HAND, sizePt: 72, color: p.ink }),
    tiles(ids.caption, ids.name, R.caption, 5, p, { mode: "caption", captionStyle: "equation", labelFont: MONO }),
    shape(ids.label, R.label, 6, { kind: "frame-double", strokeMm: 0.45, gapMm: 1.2, color: p.ink }),
    text(ids.labelTitle, "Etikett", "Prov", R.labelTitle, 7, { font: MONO, sizePt: 7, color: p.ink, spacing: 0.35, upper: true, fixed: true }),
    tiles(ids.caption2, ids.name, R.caption2, 8, p, { mode: "caption", captionStyle: "protons", labelFont: MONO, letterSpacingEm: 0.02 }),
    text(ids.labDate, "Datum", "14.02.2027", R.line, 9, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.1 }),
  ];
}

function schoolStyle(o: O, p: Palette): TemplateLayer[] {
  const R =
    o === "portrait"
      ? {
          title: r(11, 15, 78, 3.5), subtitle: r(11, 19.5, 78, 3), tiles: r(12, 27, 76, 30), name: r(11, 61, 78, 9),
          caption: r(14, 72, 72, 3), line: r(11, 77, 78, 3), fig: r(11, 83, 78, 2.5),
        }
      : {
          title: r(11, 13, 78, 4), subtitle: r(11, 17.5, 78, 3.5), tiles: r(14, 24, 72, 36), name: r(11, 62, 78, 9),
          caption: r(18, 73, 64, 3), line: r(11, 77.5, 78, 3), fig: r(11, 83, 78, 2.5),
        };
  return [
    paper("#5A4630", 0.75),
    backdrop(ids.frame, r(8, 8, 84, 84), { kind: "frame", color: "#3B2E22", opacity: 0.9, insetPct: 0 }),
    text(ids.title, "Rubrik", "Grundämnen", R.title, 3, { font: BASKERVILLE, sizePt: 12, color: p.ink, spacing: 0.3, upper: true }),
    text(ids.kickerSchool, "Underrubrik", "Tab. I — ett namn i det periodiska systemet", R.subtitle, 3, {
      font: GARAMOND, sizePt: 14, color: p.ink, italic: true,
    }),
    tiles(ids.tiles, ids.name, R.tiles, 2, p, {
      mode: "spell", theme: "vintage", tileStyle: "letterpress", showShells: true, font: BASKERVILLE, labelFont: BASKERVILLE, radiusPct: 2,
    }),
    text(ids.name, "Namn", "Kristina", R.name, 4, { font: BASKERVILLE, sizePt: 46, color: p.ink, italic: true }),
    tiles(ids.caption, ids.name, R.caption, 5, p, { mode: "caption", captionStyle: "names", labelFont: BASKERVILLE, letterSpacingEm: 0.04 }),
    ownLine(R.line, 6, { font: BASKERVILLE, sizePt: 9, color: p.ink, spacing: 0.2 }),
    text(ids.fig, "Figur", "Fig. 1", R.fig, 7, { font: BASKERVILLE, sizePt: 8, color: p.ink, spacing: 0.3, upper: true, fixed: true }),
  ];
}

function familyStyle(o: O, p: Palette): TemplateLayer[] {
  const R =
    o === "portrait"
      ? { title: r(8, 9, 84, 10), subtitle: r(8, 19.5, 84, 2.5), molecule: r(8, 25, 84, 54), line: r(8, 83, 84, 2.5) }
      : { title: r(8, 8, 84, 10), subtitle: r(8, 18.5, 84, 2.5), molecule: r(12, 22, 76, 60), line: r(8, 85, 84, 2.5) };
  return [
    paper("#5E4B37", 0.55),
    text(ids.familyTitle, "Rubrik", "Familjen Lind", R.title, 3, { font: GARAMOND, sizePt: 58, color: p.ink, italic: true }),
    text(ids.kickerFamily, "Underrubrik", "Vår molekyl", R.subtitle, 3, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.35, upper: true }),
    tiles(ids.tiles, ids.family, R.molecule, 2, p, { mode: "molecule", font: GARAMOND, labelFont: GARAMOND, symbolWeight: 600 }),
    text(ids.family, "Namn, ett per rad", "Anna 1988\nErik 1986\nSaga 2015\nLiam 2018\nElla 2021", r(8, 90, 84, 1), 4, {
      font: MONO, sizePt: 8, color: p.ink, inputOnly: true,
    }),
    text(ids.familyLine, "Egen rad", "Sedan 2012", R.line, 5, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.35, upper: true }),
  ];
}

const PERIODIC_STYLES: StyleDef[] = [
  { key: "klassisk", name: "Klassisk", palette: CLASSIC, layers: simpleTable("classic") },
  { key: "marin", name: "Marin", palette: NAVY, layers: simpleTable("outline") },
  { key: "vintage", name: "Vintage", palette: VINTAGE, layers: vintageTable },
  { key: "atelier", name: "Atelier", palette: ATELIER, layers: atelierTable },
  { key: "atomer", name: "Atomer", palette: ATELIER, layers: atomsStyle },
  { key: "laboratorium", name: "Laboratorium", palette: LAB, layers: labStyle },
  { key: "skolplansch", name: "Skolplansch", palette: VINTAGE, layers: schoolStyle },
  { key: "familjen", name: "Familjen", palette: FAMILY, layers: familyStyle },
];

// ------------------------------------------------------------ Vi har kemi

function pairStyle(o: O, p: Palette): TemplateLayer[] {
  const R =
    o === "portrait"
      ? { title: r(8, 9, 84, 10), pair: r(8, 22, 84, 40), date: r(22, 66, 56, 10), line: r(8, 79, 84, 2.5) }
      : { title: r(8, 8, 84, 10), pair: r(14, 20, 72, 46), date: r(30, 69, 40, 10), line: r(8, 82, 84, 2.5) };
  return [
    paper("#6B4B4B", 0.5),
    text(ids.title, "Rubrik", "Vi har kemi", R.title, 3, { font: GARAMOND, sizePt: 60, color: p.ink, italic: true }),
    tiles(ids.tiles, ids.couple, R.pair, 2, p, { mode: "molecule", font: GARAMOND, labelFont: GARAMOND, symbolWeight: 600 }),
    text(ids.couple, "Namn, ett per rad", "Anna 1990\nErik 1988", r(8, 90, 84, 1), 4, { font: MONO, sizePt: 8, color: p.ink, inputOnly: true }),
    tiles(ids.dateTiles, ids.metDate, R.date, 2, { ...p, accent: p.bg, accentInk: p.accent }, {
      mode: "numbers", theme: "outline", tileStyle: "letterpress", font: GARAMOND, labelFont: MONO, symbolWeight: 600, radiusPct: 3, maxRows: 1,
    }),
    text(ids.metDate, "Dagen ni träffades", "14.02.2019", r(8, 91, 84, 1), 5, { font: MONO, sizePt: 8, color: p.ink, inputOnly: true }),
    ownLine(R.line, 6, { font: MONO, sizePt: 8, color: p.ink, spacing: 0.35, upper: true }, "Dagen vi träffades", false),
  ];
}

function jubileeStyle(
  occasion: string,
  years: string,
  /** Atomnummer som visas om kundens tillfälle inte är ett grundämne. */
  fallbackZ: number,
  foil: ElementsDefaults["foil"],
  orbit: string,
  colors: { title: string; names: string; date: string },
) {
  return (o: O, p: Palette): TemplateLayer[] => {
    const R =
      o === "portrait"
        ? { orbits: r(8, 8, 84, 52), tile: r(31, 18, 38, 30), occasion: r(8, 59, 84, 9), names: r(8, 68.5, 84, 5), date: r(8, 75, 84, 2.5) }
        : { orbits: r(8, 10, 44, 80), tile: r(16, 22, 28, 56), occasion: r(54, 33, 38, 11), names: r(54, 46, 38, 7), date: r(54, 55, 38, 3) };
    return [
      backdrop(ids.orbits, R.orbits, { kind: "orbits", color: orbit, opacity: 0.55 }),
      tiles(ids.tiles, ids.occasion, R.tile, 2, p, {
        mode: "single", placeholder: String(fallbackZ), tileStyle: "foil", foil, font: GARAMOND, labelFont: GARAMOND, symbolWeight: 600, radiusPct: 4,
      }),
      text(ids.occasion, "Tillfälle", occasion, R.occasion, 3, { font: GARAMOND, sizePt: 62, color: colors.title }),
      text(ids.name, "Namn", "Anna & Erik", R.names, 4, { font: GARAMOND, sizePt: 30, color: colors.names, italic: true }),
      text(ids.date, "Datum", years, R.date, 5, { font: MONO, sizePt: 9, color: colors.date, spacing: 0.35 }),
    ];
  };
}

const LOVE_STYLES: StyleDef[] = [
  { key: "vi-har-kemi", name: "Vi har kemi", palette: ROSE, layers: pairStyle },
  {
    key: "guld",
    name: "Guldbröllop",
    palette: GOLD,
    layers: jubileeStyle("Guldbröllop", "1977 — 2027", 79, "gold", "#C9A24A", { title: "#D9B862", names: "#E9DDBF", date: "#BFA86B" }),
  },
  {
    key: "silver",
    name: "Silverbröllop",
    palette: SILVER,
    layers: jubileeStyle("Silverbröllop", "2002 — 2027", 47, "silver", "#AEB4BA", { title: "#DCE0E4", names: "#C9CED3", date: "#9EA5AC" }),
  },
];

// ------------------------------------------------------------ gemensamt

function layout(o: O, s: StyleDef): OrientationLayout {
  return {
    aspect: o === "portrait" ? "3:4" : "4:3",
    background: { color: s.palette.bg },
    layers: s.layers(o, s.palette),
  };
}

const block = (s: StyleDef) => ({ portrait: layout("portrait", s), landscape: layout("landscape", s) });

function apply(base: Template, styles: StyleDef[], prefix: string, orientation: O): Template {
  const [standard, ...rest] = styles;
  return {
    ...base,
    orientations: ["portrait", "landscape"],
    defaultOrientation: orientation,
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({ id: `${prefix}-${s.key}`, name: s.name, defaultLayout: block(s) })),
    contentVariants: [],
  };
}

/** Periodiska systemet med namn: Klassisk (hela systemet) är standard. */
export function applyPeriodicSeed(base: Template): Template {
  return apply(base, PERIODIC_STYLES, "chem", "landscape");
}

/** Vi har kemi: paret som två atomer, plus guld- och silverbröllop. */
export function applyChemLoveSeed(base: Template): Template {
  return apply(base, LOVE_STYLES, "chemlove", "portrait");
}
