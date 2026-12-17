// Startmall för molekyltavlan ("Skapa mall" → Startmall → Molekyltavla).
// Åtta stilar, alla stående (godkända av Akram 17 dec 2026):
// Molekylen, Ritning, Guld på svart, Vi två, Akvarell, Skolplansch, Atomen
// och Kulor och pinnar.
//
// Molekylen ritas av molekyllagret (src/lib/molecules). Kunden väljer
// molekyl (två i Vi två, ett grundämne i Atomen) i panelen "Molekyl";
// namn, formel och molmassa fylls i automatiskt på kundens språk via
// textlager med moleculeText ([[name]], [[formula]] …). Egna rader skriver kunden i textpanelen. Fälten
// har samma lager-id i alla stilar, så det kunden skrivit följer med vid byte
// av stil. Översättningar: src/i18n/template-strings.
import {
  backdropDefaultsSchema,
  defaultLocks,
  moleculeDefaultsSchema,
  type BackdropDefaults,
  type MoleculeDefaults,
  type OrientationLayout,
  type ShapeDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";

export const MOLECULE_LAYER_IDS = {
  molecule: "mol",
  paper: "mol-paper",
  grid: "mol-grid",
  frame: "mol-frame",
  frameLine: "mol-frame-line",
  rule: "mol-rule",
  rule2: "mol-rule2",
  heading: "mol-heading",
  kicker: "mol-kicker",
  title: "mol-title",
  title2: "mol-title2",
  formula: "mol-formula",
  mw: "mol-mw",
  facts: "mol-facts",
  labelFormula: "mol-label-formula",
  labelMw: "mol-label-mw",
  fig: "mol-fig",
  name1: "mol-name1",
  name2: "mol-name2",
  line: "mol-line",
  date: "mol-date",
  year: "mol-year",
} as const;

const ids = MOLECULE_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const SANS = "Montserrat";
const GARAMOND = "Cormorant Garamond";
const BASKERVILLE = "Libre Baskerville";
const MONO = "JetBrains Mono";
const HAND = "Caveat";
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
  align?: "left" | "center";
  /** Fyll texten från molekylvalet ([[name]], [[formula]] …); kunden ändrar inte texten. */
  molecule?: boolean;
  /** Fast text i designen (kunden ändrar inte). */
  fixed?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  const locked = !!o.fixed || !!o.molecule;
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
      align: o.align ?? "center",
      valign: "middle",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.upper ? { uppercase: true } : {}),
      ...(o.italic || o.bold ? { spans: [{ start: 0, end: 200, ...(o.italic ? { italic: true } : {}), ...(o.bold ? { bold: true } : {}) }] } : {}),
      ...(o.molecule ? { moleculeText: true } : {}),
      fitWidth: true,
    },
  } as TemplateLayer;
}

function molecule(rect: Rect, d: Partial<MoleculeDefaults>): TemplateLayer {
  return {
    id: ids.molecule,
    name: "Molekyl",
    type: "molecule",
    ...rect,
    rotation: 0,
    zIndex: 2,
    // Kunden väljer molekyl i panelen, inte genom att flytta den.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: moleculeDefaultsSchema.parse(d),
  } as TemplateLayer;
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
  } as TemplateLayer;
}

function shape(id: string, name: string, rect: Rect, z: number, d: ShapeDefaults): TemplateLayer {
  return {
    id,
    name,
    type: "shape",
    ...rect,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: true }),
    defaults: d,
  } as TemplateLayer;
}

const paper = (tone: string, opacity: number) => backdrop(ids.paper, r(0, 0, 100, 100), { kind: "paper", color: tone, opacity });

/** Etikettfärger: syre rostrött, kväve blått (som i förslagen). */
const LABELS_WARM = { oxygen: "#B4532A", nitrogen: "#2F5B8A" };

// ------------------------------------------------------------ stilarna

interface StyleDef {
  key: string;
  name: string;
  bg: string;
  layers: TemplateLayer[];
}

// 1. Molekylen — klassisk på krämvitt papper.
const molekylen: StyleDef = {
  key: "molekylen",
  name: "Molekylen",
  bg: "#F6F1E7",
  layers: [
    paper("#5E4B37", 0.45),
    molecule(r(14, 17, 72, 42), {
      molecule: "koffein",
      line: "#2B2A28",
      label: "#2B2A28",
      labelFont: SANS,
      ...LABELS_WARM,
      lineW: 0.05,
    }),
    text(ids.title, "Molekylnamn", "[[name]]", r(8, 64.5, 84, 11), 3, { font: GARAMOND, sizePx: 96, color: "#2B2A28", italic: true, molecule: true }),
    text(ids.formula, "Formel", "[[formula]]", r(8, 75.2, 84, 3.6), 4, { font: SANS, sizePx: 22, color: "#6A625A", spacing: 0.18, molecule: true }),
    shape(ids.rule, "Linje", r(46.7, 80.3, 6.6, 0.4), 5, { kind: "line-horizontal", strokeMm: 0.35, color: "#2B2A28" }),
    text(ids.line, "Egen rad", "Mammas bränsle sedan 1987", r(8, 82.6, 84, 4.8), 6, { font: GARAMOND, sizePx: 34, color: "#4A443E" }),
  ],
};

// 2. Ritning — vita linjer på blått rutpapper.
const ritning: StyleDef = {
  key: "ritning",
  name: "Ritning",
  bg: "#1F3A5F",
  layers: [
    backdrop(ids.grid, r(0, 0, 100, 100), { kind: "grid", color: "#FFFFFF", opacity: 0.16, spacingMm: 5 }),
    shape(ids.frameLine, "Ram", r(8, 8, 84, 84), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#BCC4CF" }),
    text(ids.title, "Molekylnamn", "[[name]]", r(12, 11.5, 76, 5), 3, { font: MONO, sizePx: 44, color: "#FFFFFF", spacing: 0.35, upper: true, molecule: true }),
    text(ids.kicker, "Underrubrik", "Fig. 1", r(12, 17.4, 76, 3), 4, { font: MONO, sizePx: 20, color: "#C7CED7", fixed: true }),
    molecule(r(15, 26, 70, 42), {
      molecule: "dopamin",
      line: "#FFFFFF",
      label: "#FFFFFF",
      labelFont: MONO,
      lineW: 0.045,
    }),
    shape(ids.rule, "Linje", r(15, 74.8, 70, 0.4), 5, { kind: "line-horizontal", strokeMm: 0.4, color: "#A5B0BF" }),
    text(ids.formula, "Formel", "[[formula]] · [[mw]] g/mol", r(10, 77.2, 80, 3.6), 6, { font: MONO, sizePx: 22, color: "#FFFFFF", molecule: true }),
    text(ids.line, "Egen rad", "Ritad för Elsa · 3 maj 2027", r(12, 84, 76, 3.6), 7, { font: MONO, sizePx: 20, color: "#D2D8DF", spacing: 0.08 }),
  ],
};

// 3. Guld på svart — kärleksmolekylen.
const guld: StyleDef = {
  key: "guld",
  name: "Guld på svart",
  bg: "#121416",
  layers: [
    paper("#000000", 0.5),
    molecule(r(8, 12, 84, 50), {
      molecule: "oxytocin",
      line: "#D9B862",
      label: "#E9D49A",
      labelFont: GARAMOND,
      labelWeight: 600,
      lineW: 0.06,
    }),
    text(ids.title, "Molekylnamn", "[[name]]", r(8, 65.5, 84, 11), 3, { font: GARAMOND, sizePx: 92, color: "#D9B862", italic: true, molecule: true }),
    text(ids.formula, "Formel", "[[formula]]", r(8, 75.8, 84, 3.4), 4, { font: SANS, sizePx: 18, color: "#BFA86B", spacing: 0.4, molecule: true }),
    text(ids.line, "Egen rad", "Anna & Erik", r(8, 82, 84, 6), 5, { font: GARAMOND, sizePx: 46, color: "#E9DDBF" }),
    text(ids.date, "Datum", "14.02.2027", r(8, 88.3, 84, 3.4), 6, { font: SANS, sizePx: 18, color: "#9C8A5C", spacing: 0.3 }),
  ],
};

// 4. Vi två — två molekyler med ett hjärta emellan.
const viTva: StyleDef = {
  key: "vi-tva",
  name: "Vi två",
  bg: "#F7EEEA",
  layers: [
    paper("#7A4B4B", 0.35),
    text(ids.heading, "Rubrik", "Vi har kemi", r(8, 8, 84, 9), 3, { font: GARAMOND, sizePx: 86, color: "#4A2F33", italic: true }),
    molecule(r(8, 20, 84, 42), {
      layout: "pair",
      molecule: "dopamin",
      molecule2: "serotonin",
      line: "#4A2F33",
      label: "#4A2F33",
      labelFont: SANS,
      oxygen: "#B05C5C",
      nitrogen: "#5C6FA8",
      lineW: 0.055,
      maxBondPct: 0.155,
      rotate: 90,
      heart: "#B05C5C",
    }),
    // Under var sin halva (halvorna är 44 % av lagrets bredd).
    text(ids.title, "Molekylnamn", "[[name]]", r(8, 65.5, 37, 5), 4, { font: GARAMOND, sizePx: 44, color: "#4A2F33", italic: true, molecule: true }),
    text(ids.title2, "Molekylnamn 2", "[[secondname]]", r(55, 65.5, 37, 5), 5, { font: GARAMOND, sizePx: 44, color: "#4A2F33", italic: true, molecule: true }),
    text(ids.name1, "Namn 1", "Anna", r(8, 70.8, 37, 3.4), 6, { font: SANS, sizePx: 18, color: "#8C6A6A", spacing: 0.35, upper: true }),
    text(ids.name2, "Namn 2", "Erik", r(55, 70.8, 37, 3.4), 7, { font: SANS, sizePx: 18, color: "#8C6A6A", spacing: 0.35, upper: true }),
    text(ids.line, "Egen rad", "Du gör mig lycklig", r(8, 80.5, 84, 5), 8, { font: GARAMOND, sizePx: 44, color: "#4A2F33" }),
    text(ids.year, "Årtal", "Sedan 2015", r(8, 85.8, 84, 3.4), 9, { font: SANS, sizePx: 17, color: "#8C6A6A", spacing: 0.35, upper: true }),
  ],
};

// 5. Akvarell — mjuka färgfält och handskrift.
const akvarell: StyleDef = {
  key: "akvarell",
  name: "Akvarell",
  bg: "#FBF8F2",
  layers: [
    paper("#6B5845", 0.3),
    molecule(r(16, 19, 68, 42), {
      molecule: "teobromin",
      line: "#4A3326",
      label: "#4A3326",
      labelFont: SANS,
      oxygen: "#B5513C",
      nitrogen: "#3E6A9A",
      lineW: 0.05,
      wash: ["#EE9C80", "#F2C978", "#97BFA2", "#B9A6DE"],
    }),
    text(ids.title, "Molekylnamn", "[[name]]", r(8, 64.5, 84, 13), 3, { font: HAND, sizePx: 116, color: "#4A3326", bold: true, molecule: true }),
    text(ids.line, "Egen rad", "choklad gör allt bättre", r(8, 75.5, 84, 6), 4, { font: HAND, sizePx: 54, color: "#8C5E45" }),
    text(ids.formula, "Formel", "[[formula]]", r(8, 83.3, 84, 3.4), 5, { font: SANS, sizePx: 20, color: "#8C7A6A", spacing: 0.2, molecule: true }),
  ],
};

// 6. Skolplansch — vintage med ram och fakta.
const SCHOOL_INK = "#2E241B";
const SCHOOL_SOFT = "#5E4B37";
const skolplansch: StyleDef = {
  key: "skolplansch",
  name: "Skolplansch",
  bg: "#EDE1C8",
  layers: [
    paper(SCHOOL_SOFT, 0.6),
    backdrop(ids.frame, r(8, 8, 84, 84), { kind: "frame", color: SCHOOL_INK, opacity: 0.8, insetPct: 0 }),
    text(ids.kicker, "Underrubrik", "Molekyler", r(12, 10.6, 76, 3), 3, { font: BASKERVILLE, sizePx: 26, color: SCHOOL_INK, spacing: 0.35, upper: true, fixed: true }),
    text(ids.title, "Molekylnamn", "Tab. II — [[name]]", r(12, 14.8, 76, 3.4), 4, { font: GARAMOND, sizePx: 30, color: SCHOOL_SOFT, italic: true, molecule: true }),
    molecule(r(18, 22, 64, 38), {
      molecule: "koffein",
      line: SCHOOL_INK,
      label: SCHOOL_INK,
      labelFont: BASKERVILLE,
      oxygen: "#8C2F23",
      nitrogen: "#2C4A72",
      lineW: 0.05,
    }),
    text(ids.labelFormula, "Etikett", "Formel", r(30, 65.4, 20, 3.2), 5, { font: BASKERVILLE, sizePx: 20, color: SCHOOL_SOFT, align: "left", fixed: true }),
    text(ids.formula, "Formel", "[[formula]]", r(50, 65.4, 22, 3.2), 6, { font: BASKERVILLE, sizePx: 20, color: SCHOOL_INK, align: "left", molecule: true }),
    shape(ids.rule, "Linje", r(30, 68.7, 42, 0.3), 7, { kind: "line-horizontal", strokeMm: 0.25, color: "#BDB29D" }),
    text(ids.labelMw, "Etikett", "Molmassa", r(30, 70.4, 20, 3.2), 8, { font: BASKERVILLE, sizePx: 20, color: SCHOOL_SOFT, align: "left", fixed: true }),
    text(ids.mw, "Molmassa", "[[mw]] g/mol", r(50, 70.4, 22, 3.2), 9, { font: BASKERVILLE, sizePx: 20, color: SCHOOL_INK, align: "left", molecule: true }),
    shape(ids.rule2, "Linje", r(30, 73.7, 42, 0.3), 10, { kind: "line-horizontal", strokeMm: 0.25, color: "#BDB29D" }),
    text(ids.line, "Egen rad", "Familjen Lind", r(12, 78.8, 76, 6), 11, { font: GARAMOND, sizePx: 50, color: SCHOOL_INK, italic: true }),
    text(ids.fig, "Etikett", "Fig. 2", r(12, 86.4, 76, 2.8), 12, { font: BASKERVILLE, sizePx: 16, color: SCHOOL_SOFT, spacing: 0.4, upper: true, fixed: true }),
  ],
};

// 7. Atomen — skalmodell, "Du är mitt syre".
const atomen: StyleDef = {
  key: "atomen",
  name: "Atomen",
  bg: "#F3EEE6",
  layers: [
    paper("#22303C", 0.35),
    molecule(r(13, 12.5, 74, 55), {
      layout: "atom",
      element: 8,
      labelFont: SANS,
      orbit: "#22303C",
      electron: "#B4532A",
      nucleus: "#22303C",
      symbolColor: "#F3EEE6",
    }),
    text(ids.heading, "Rubrik", "Du är mitt syre", r(8, 68, 84, 10), 3, { font: GARAMOND, sizePx: 80, color: "#22303C", italic: true }),
    text(ids.facts, "Fakta", "[[symbol]] · ATOMNUMMER [[z]] · [[weight]]", r(8, 77.3, 84, 3.4), 4, { font: SANS, sizePx: 18, color: "#6B7580", spacing: 0.3, molecule: true }),
    text(ids.line, "Egen rad", "Anna & Erik", r(8, 83.3, 84, 5.4), 5, { font: GARAMOND, sizePx: 44, color: "#22303C" }),
  ],
};

// 8. Kulor och pinnar — retro med färgade atomer.
const kulor: StyleDef = {
  key: "kulor",
  name: "Kulor och pinnar",
  bg: "#E3EDE8",
  layers: [
    paper("#2F4A44", 0.3),
    molecule(r(8, 14, 84, 50), {
      molecule: "koffein",
      mode: "ballstick",
      line: "#5B6670",
      label: "#FFFFFF",
      labelFont: SANS,
      ballText: "#FFFFFF",
    }),
    text(ids.title, "Molekylnamn", "[[name]]", r(8, 66.5, 84, 11), 3, { font: PLAYFAIR, sizePx: 78, color: "#2F3B3F", spacing: 0.08, upper: true, bold: true, molecule: true }),
    text(ids.formula, "Formel", "[[formula]]", r(8, 76.7, 84, 3.6), 4, { font: SANS, sizePx: 22, color: "#5B6670", spacing: 0.25, molecule: true }),
    text(ids.line, "Egen rad", "Men först kaffe", r(8, 83.3, 84, 5.4), 5, { font: PLAYFAIR, sizePx: 40, color: "#B4532A", italic: true }),
  ],
};

export const MOLECULE_STYLES: StyleDef[] = [molekylen, ritning, guld, viTva, akvarell, skolplansch, atomen, kulor];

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

/** Molekyltavla: åtta stilar med molekyl (eller grundämne) och egna rader. */
export function applyMoleculeSeed(base: Template): Template {
  const [standard, ...rest] = MOLECULE_STYLES;
  return {
    ...base,
    orientations: ["portrait"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `mol-${s.key}`,
      name: s.name,
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}
