// Startmall för Faktaplansch med valfri art ("Skapa mall" → Startmall →
// Faktaplansch). Åtta stilar, alla stående (godkända av Akram 17 dec 2026):
// Faktaplansch, Skolplansch, Fältguide, Minimal, Naturlig storlek,
// Favoritdjuret, Linjeteckning och Herbarieark.
//
// Arten ritas av artlagren (src/lib/nature). Kunden väljer art i panelen
// "Art"; namn, latinskt namn, familj och fakta fylls i automatiskt på kundens
// språk via textlager med speciesText ([[name]], [[latin]] …). Egna rader
// skriver kunden i textpanelen. Fälten har samma lager-id i alla stilar, så
// det kunden valt och skrivit följer med vid byte av stil. Herbariearket tar
// bara växter. Översättningar: src/i18n/template-strings.
import {
  backdropDefaultsSchema,
  defaultLocks,
  speciesDefaultsSchema,
  type BackdropDefaults,
  type OrientationLayout,
  type ShapeDefaults,
  type SpeciesDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";

export const SPECIES_LAYER_IDS = {
  paper: "fp-paper",
  frame: "fp-frame",
  frame2: "fp-frame2",
  figure: "fp-fig",
  figure2: "fp-fig2",
  facts: "fp-facts",
  months: "fp-months",
  card: "fp-card",
  chip: "fp-chip",
  rule: "fp-rule",
  rule2: "fp-rule2",
  kicker: "fp-kicker",
  group: "fp-group",
  latinFamily: "fp-latin-family",
  familyWhen: "fp-family-when",
  kidsTitle: "fp-kids-title",
  herbTitle: "fp-herb-title",
  title: "fp-title",
  latin: "fp-latin",
  family: "fp-family",
  when: "fp-when",
  fun: "fp-fun",
  fig1: "fp-fig1-caption",
  fig2: "fp-fig2-caption",
  line: "fp-line",
  line2: "fp-line2",
  cardTitle: "fp-card-title",
  labelName: "fp-label-name",
  labelLatin: "fp-label-latin",
  labelFamily: "fp-label-family",
  labelPlace: "fp-label-place",
  labelDate: "fp-label-date",
  labelLeg: "fp-label-leg",
  valueName: "fp-value-name",
  valueLatin: "fp-value-latin",
  valueFamily: "fp-value-family",
  place: "fp-place",
  date: "fp-date",
  leg: "fp-leg",
} as const;

const ids = SPECIES_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const SANS = "Montserrat";
const GARAMOND = "Cormorant Garamond";
const BASKERVILLE = "Libre Baskerville";
const PLAYFAIR = "Playfair Display";
const HAND = "Caveat";
const ROUND = "Fredoka";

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
  weight600?: boolean;
  align?: "left" | "center";
  /** Fyll texten från artvalet ([[name]], [[latin]] …); kunden ändrar inte texten. */
  species?: boolean;
  /** Fast text i designen (kunden ändrar inte). */
  fixed?: boolean;
  /** Radbryt i stället för att krympa till en rad (fakta i en mening). */
  wrap?: boolean;
  lineHeight?: number;
  /** Egen rad vars exempel bara passar stilens förvalda art: artneutral text
   *  som visas när kunden valt en annan art (speciesAltText). */
  alt?: string;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  const locked = !!o.fixed || !!o.species;
  const bold = o.bold || o.weight600;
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
      ...(o.lineHeight ? { lineHeight: o.lineHeight } : {}),
      ...(o.upper ? { uppercase: true } : {}),
      ...(o.italic || bold ? { spans: [{ start: 0, end: 200, ...(o.italic ? { italic: true } : {}), ...(bold ? { bold: true } : {}) }] } : {}),
      ...(o.species ? { speciesText: true } : {}),
      ...(o.alt ? { speciesAltText: o.alt } : {}),
      ...(o.wrap ? {} : { fitWidth: true }),
    },
  } as TemplateLayer;
}

function species(id: string, name: string, rect: Rect, z: number, d: Partial<SpeciesDefaults>): TemplateLayer {
  return {
    id,
    name,
    type: "species",
    ...rect,
    rotation: 0,
    zIndex: z,
    // Kunden väljer art i panelen, inte genom att flytta bilden.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: speciesDefaultsSchema.parse(d),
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

// ------------------------------------------------------------ stilarna

interface StyleDef {
  key: string;
  name: string;
  bg: string;
  layers: TemplateLayer[];
}

const INK = "#33302C";
const SOFT = "#7A716A";

// 1. Faktaplansch — modern med fakta i rutnät (igelkott).
const faktaplansch: StyleDef = {
  key: "faktaplansch",
  name: "Faktaplansch",
  bg: "#F5F1E8",
  layers: [
    paper("#5E4B37", 0.4),
    text(ids.kicker, "Grupp och familj", "[[group]]  ·  [[family]]", r(10, 8, 80, 3), 3, { font: SANS, sizePx: 13, color: SOFT, spacing: 0.4, upper: true, species: true }),
    text(ids.title, "Artens namn", "[[name]]", r(8, 10.9, 84, 9.6), 4, { font: GARAMOND, sizePx: 108, color: INK, italic: true, species: true }),
    text(ids.latin, "Latinskt namn", "[[latin]]", r(8, 20.6, 84, 3.5), 5, { font: GARAMOND, sizePx: 30, color: SOFT, italic: true, species: true }),
    species(ids.figure, "Art", r(10, 25.2, 80, 32.3), 2, { layout: "figure", species: "igelkott", paper: "#F5F1E8", valign: "bottom" }),
    shape(ids.rule, "Linje", r(12.2, 58.3, 75.6, 0.4), 6, { kind: "line-horizontal", strokeMm: 0.2, color: "#B9B0A6" }),
    species(ids.facts, "Fakta", r(12.2, 60.6, 75.6, 15.3), 7, {
      layout: "facts",
      species: "igelkott",
      cols: 3,
      ink: INK,
      soft: SOFT,
      labelFont: SANS,
      valueFont: GARAMOND,
      labelPt: pt(11),
      valuePt: pt(27),
    }),
    shape(ids.rule2, "Linje", r(12.2, 77.3, 75.6, 0.4), 8, { kind: "line-horizontal", strokeMm: 0.2, color: "#B9B0A6" }),
    text(ids.fun, "Visste du", "[[fun]]", r(10, 79, 80, 7.4), 9, { font: GARAMOND, sizePx: 26, color: INK, italic: true, species: true, wrap: true, lineHeight: 1.25 }),
    text(ids.line, "Egen rad", "Stugans igelkott · sommaren 2026", r(10, 88.8, 80, 3), 10, { font: SANS, sizePx: 13, color: SOFT, spacing: 0.4, upper: true, alt: "Sommaren vid stugan · 2026" }),
  ],
};

// 2. Skolplansch — gammal plansch med två figurer (påfågelöga).
const SKOL_INK = "#3A2E22";
const SKOL_SOFT = "#6E5E4C";
const skolplansch: StyleDef = {
  key: "skolplansch",
  name: "Skolplansch",
  bg: "#EBDFC6",
  layers: [
    paper("#5E4B37", 0.5),
    shape(ids.frame, "Ram", r(7.1, 5.3, 85.8, 89.4), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#5A4A3A" }),
    shape(ids.frame2, "Ram", r(8.3, 6.25, 83.4, 87.5), 1, { kind: "frame-rect", strokeMm: 0.25, color: "#7A6A58" }),
    text(ids.group, "Grupp", "[[group]]", r(12, 10.6, 76, 3.6), 3, { font: BASKERVILLE, sizePx: 30, color: SKOL_INK, spacing: 0.5, upper: true, species: true }),
    text(ids.title, "Artens namn", "Tab. IV — [[name]]", r(12, 14.8, 76, 3.8), 4, { font: GARAMOND, sizePx: 30, color: SKOL_SOFT, italic: true, species: true }),
    species(ids.figure, "Art", r(12, 18.6, 76, 37.6), 2, { layout: "figure", species: "pafageloga", mode: "vintage", paper: "#EBDFC6" }),
    text(ids.fig1, "Figur 1", "Fig. 1.", r(12, 56.3, 76, 2.8), 5, { font: GARAMOND, sizePx: 22, color: SKOL_SOFT, italic: true, fixed: true }),
    species(ids.figure2, "Art, figur 2", r(13.5, 60, 36, 19.2), 2, { layout: "figure", species: "pafageloga", mode: "vintage", variant: "alt", paper: "#EBDFC6", ink: SKOL_SOFT }),
    text(ids.fig2, "Figur 2", "Fig. 2.", r(13.5, 80.8, 36, 2.6), 6, { font: GARAMOND, sizePx: 20, color: SKOL_SOFT, italic: true, fixed: true }),
    species(ids.facts, "Fakta", r(54.5, 62, 33.5, 21.5), 7, {
      layout: "facts",
      species: "pafageloga",
      factsStyle: "inline",
      ink: SKOL_INK,
      soft: SKOL_SOFT,
      labelFont: BASKERVILLE,
      labelWeight: 400,
      valueFont: BASKERVILLE,
      valueWeight: 400,
      labelPt: pt(11),
      valuePt: pt(17),
    }),
    shape(ids.rule, "Linje", r(16.7, 86.4, 66.6, 0.4), 8, { kind: "line-horizontal", strokeMm: 0.2, color: "#8C7A66" }),
    text(ids.line, "Egen rad", "Elsas fjärilar · Gotland 2026", r(12, 88, 76, 3.9), 9, { font: GARAMOND, sizePx: 30, color: SKOL_INK, italic: true, alt: "Elsas favorit · Gotland 2026" }),
  ],
};

// 3. Fältguide — blomningskalender och måttstreck (gullviva).
const GOLD = "#D9B23A";
const faltguide: StyleDef = {
  key: "faltguide",
  name: "Fältguide",
  bg: "#FAF7F0",
  layers: [
    paper("#5E4B37", 0.3),
    text(ids.title, "Artens namn", "[[name]]", r(10, 9.2, 56, 7), 3, { font: PLAYFAIR, sizePx: 70, color: INK, align: "left", species: true }),
    text(ids.latin, "Latinskt namn", "[[latin]]", r(10.2, 16.2, 56, 3.6), 4, { font: GARAMOND, sizePx: 30, color: SOFT, italic: true, align: "left", species: true }),
    shape(ids.chip, "Etikett", r(66, 10.7, 24, 3.4), 5, { kind: "frame-rounded", strokeMm: 0.3, color: GOLD, cornerRadiusPct: 50 }),
    text(ids.family, "Familj", "[[family]]", r(67, 10.95, 22, 2.9), 6, { font: SANS, sizePx: 12, color: "#8A6D12", spacing: 0.3, upper: true, weight600: true, species: true }),
    species(ids.figure, "Art", r(10, 23.5, 52, 51.5), 2, { layout: "figure", species: "gullviva", paper: "#FAF7F0", sizeBar: true, valign: "bottom", labelPt: pt(11) }),
    species(ids.facts, "Fakta", r(66, 26, 26, 46), 7, {
      layout: "facts",
      species: "gullviva",
      factsStyle: "list",
      maxFacts: 4,
      skip: ["height", "length", "wingspan", "months"],
      ink: INK,
      soft: SOFT,
      labelFont: SANS,
      valueFont: GARAMOND,
      labelPt: pt(11),
      valuePt: pt(25),
    }),
    text(ids.when, "Säsong", "[[when]]", r(9.6, 77.2, 80.8, 2.4), 8, { font: SANS, sizePx: 11, color: SOFT, spacing: 0.35, upper: true, align: "left", species: true }),
    species(ids.months, "Månader", r(9.6, 79.9, 80.8, 2.9), 9, { layout: "months", species: "gullviva", accent: GOLD, soft: SOFT, paper: "#FFFFFF", labelFont: SANS }),
    text(ids.fun, "Visste du", "[[fun]]", r(9, 83.5, 82, 4.8), 10, { font: GARAMOND, sizePx: 23, color: SOFT, italic: true, species: true, wrap: true, lineHeight: 1.2 }),
    text(ids.line, "Egen rad", "Mormors äng i Närke", r(10, 88.4, 80, 3.6), 11, { font: GARAMOND, sizePx: 34, color: INK, italic: true }),
  ],
};

// 4. Minimal — stort namn och arten (gädda).
const minimal: StyleDef = {
  key: "minimal",
  name: "Minimal",
  bg: "#F2EFE7",
  layers: [
    paper("#5E4B37", 0.3),
    text(ids.title, "Artens namn", "[[name]]", r(8, 13.5, 84, 14.5), 3, { font: GARAMOND, sizePx: 170, color: INK, species: true }),
    text(ids.latin, "Latinskt namn", "[[latin]]", r(10, 28.8, 80, 3), 4, { font: SANS, sizePx: 14, color: SOFT, spacing: 0.6, upper: true, species: true }),
    species(ids.figure, "Art", r(8, 36, 84, 30), 2, { layout: "figure", species: "gadda", paper: "#F2EFE7" }),
    text(ids.familyWhen, "Familj och säsong", "[[family]]  ·  [[when]]", r(8, 68.8, 84, 2.6), 5, { font: SANS, sizePx: 12, color: SOFT, spacing: 0.35, upper: true, species: true }),
    shape(ids.rule, "Linje", r(43.3, 74.8, 13.4, 0.4), 6, { kind: "line-horizontal", strokeMm: 0.25, color: "#9A9088" }),
    text(ids.line, "Egen rad", "Eriks första gädda", r(10, 78.2, 80, 5.6), 7, { font: GARAMOND, sizePx: 46, color: INK, italic: true, alt: "Eriks favorit" }),
    text(ids.line2, "Rad 2", "Hjälmaren · 3 juni 2026", r(10, 84.9, 80, 2.8), 8, { font: SANS, sizePx: 13, color: SOFT, spacing: 0.4, upper: true }),
  ],
};

// 5. Naturlig storlek — arten i verklig storlek med linjal (talgoxe).
const naturlig: StyleDef = {
  key: "naturlig",
  name: "Naturlig storlek",
  bg: "#F7F4EC",
  layers: [
    paper("#5E4B37", 0.3),
    text(ids.group, "Grupp", "[[group]]", r(10, 8.4, 80, 2.8), 3, { font: SANS, sizePx: 13, color: SOFT, spacing: 0.5, upper: true, species: true }),
    text(ids.title, "Artens namn", "[[name]]", r(8, 11.3, 84, 9.2), 4, { font: GARAMOND, sizePx: 96, color: INK, italic: true, species: true }),
    text(ids.latinFamily, "Latinskt namn och familj", "[[latin]]  ·  [[family]]", r(8, 20.3, 84, 3.4), 5, { font: GARAMOND, sizePx: 28, color: SOFT, italic: true, species: true }),
    species(ids.figure, "Art", r(8, 25, 84, 45), 2, {
      layout: "figure",
      species: "talgoxe",
      paper: "#F7F4EC",
      scaleMode: "true",
      ruler: true,
      ink: INK,
      soft: SOFT,
      labelFont: SANS,
      labelPt: pt(11),
    }),
    species(ids.facts, "Fakta", r(13.3, 71.2, 73.4, 8.6), 6, {
      layout: "facts",
      species: "talgoxe",
      cols: 3,
      maxFacts: 3,
      ink: INK,
      soft: SOFT,
      labelFont: SANS,
      valueFont: GARAMOND,
      labelPt: pt(11),
      valuePt: pt(27),
    }),
    text(ids.fun, "Visste du", "[[fun]]", r(9, 80.6, 82, 5.6), 7, { font: GARAMOND, sizePx: 25, color: INK, italic: true, species: true, wrap: true, lineHeight: 1.2 }),
    text(ids.line, "Egen rad", "Fågelbordet hos farmor", r(10, 87.4, 80, 4.4), 8, { font: GARAMOND, sizePx: 36, color: INK, italic: true, alt: "I farmors trädgård" }),
  ],
};

// 6. Favoritdjuret — för barnrummet, valv och tre roliga fakta (igelkott).
const KID_INK = "#5A4636";
const favorit: StyleDef = {
  key: "favorit",
  name: "Favoritdjuret",
  bg: "#F6E8DA",
  layers: [
    paper("#8C6A50", 0.25),
    text(ids.kidsTitle, "Rubrik", "Elsas favorit", r(8, 8, 84, 7), 3, { font: ROUND, sizePx: 66, color: KID_INK, weight600: true }),
    species(ids.figure, "Art", r(16.7, 17, 66.6, 50), 2, { layout: "arch", species: "igelkott", paper: "#F4EBDD", border: KID_INK }),
    text(ids.title, "Artens namn", "[[name]]", r(10, 69.4, 80, 4.6), 4, { font: ROUND, sizePx: 40, color: KID_INK, spacing: 0.2, upper: true, weight600: true, species: true }),
    species(ids.facts, "Fakta", r(8, 76.5, 84, 15.5), 5, {
      layout: "icons",
      species: "igelkott",
      ink: KID_INK,
      valueFont: ROUND,
      valueWeight: 500,
      valuePt: pt(23),
    }),
  ],
};

// 7. Linjeteckning — bara tusch och lite text (påfågelöga).
const linje: StyleDef = {
  key: "linje",
  name: "Linjeteckning",
  bg: "#FBFAF6",
  layers: [
    paper("#5E4B37", 0.2),
    species(ids.figure, "Art", r(10, 18, 80, 43), 2, { layout: "figure", species: "pafageloga", mode: "line", ink: "#2E2B28", paper: "#FBFAF6" }),
    text(ids.title, "Artens namn", "[[name]]", r(10, 69.8, 80, 3.8), 3, { font: SANS, sizePx: 24, color: INK, spacing: 0.55, upper: true, species: true }),
    text(ids.latin, "Latinskt namn", "[[latin]]", r(10, 74.2, 80, 3.8), 4, { font: GARAMOND, sizePx: 32, color: SOFT, italic: true, species: true }),
    shape(ids.rule, "Linje", r(46.7, 80.3, 6.6, 0.4), 5, { kind: "line-horizontal", strokeMm: 0.25, color: "#9A9088" }),
    text(ids.line, "Egen rad", "Juli 2026 · trädgården i Visby", r(10, 83, 80, 2.8), 6, { font: SANS, sizePx: 12, color: SOFT, spacing: 0.4, upper: true }),
  ],
};

// 8. Herbarieark — pressad växt med etikett (blåklint). Bara växter.
const HERB_INK = "#4A3C2E";
const HERB_SOFT = "#6E5E4C";
const HERB_HAND = "#2F3A5C";
const rowY = (i: number) => 77.6 + i * 2.333;
const herbarium: StyleDef = {
  key: "herbarium",
  name: "Herbarieark",
  bg: "#F3EEE2",
  layers: [
    paper("#5E4B37", 0.35),
    shape(ids.frame, "Ram", r(5.6, 4.2, 88.8, 91.6), 1, { kind: "frame-rect", strokeMm: 0.2, color: "#C9BFB1" }),
    text(ids.herbTitle, "Rubrik", "Elsas herbarium · nr 12", r(10, 8, 60, 4.4), 3, { font: HAND, sizePx: 40, color: "#5A4A3A", align: "left" }),
    species(ids.figure, "Art", r(15, 17.5, 52, 70), 2, { layout: "figure", species: "blaklint", mode: "pressed", paper: "#F3EEE2", groups: ["flower"], valign: "bottom" }),
    species(ids.card, "Etikett", r(56.6, 73.3, 35.4, 18.7), 4, { layout: "card", species: "blaklint", groups: ["flower"], fill: "#FBF8F0", border: "#463A2C" }),
    text(ids.cardTitle, "Etikettens rubrik", "Herbarium", r(57.8, 74.3, 33, 2.4), 5, { font: BASKERVILLE, sizePx: 13, color: HERB_INK, spacing: 0.4, upper: true, fixed: true }),
    shape(ids.rule, "Linje", r(58.1, 76.85, 32.4, 0.3), 5, { kind: "line-horizontal", strokeMm: 0.15, color: "#8C7A66" }),
    text(ids.labelName, "Etikett: art", "Art", r(58.4, rowY(0), 8, 2.333), 6, { font: BASKERVILLE, sizePx: 11, color: HERB_SOFT, align: "left", fixed: true }),
    text(ids.labelLatin, "Etikett: latin", "Lat.", r(58.4, rowY(1), 8, 2.333), 6, { font: BASKERVILLE, sizePx: 11, color: HERB_SOFT, align: "left", fixed: true }),
    text(ids.labelFamily, "Etikett: familj", "Fam.", r(58.4, rowY(2), 8, 2.333), 6, { font: BASKERVILLE, sizePx: 11, color: HERB_SOFT, align: "left", fixed: true }),
    text(ids.labelPlace, "Etikett: fyndort", "Fyndort", r(58.4, rowY(3), 8, 2.333), 6, { font: BASKERVILLE, sizePx: 11, color: HERB_SOFT, align: "left", fixed: true }),
    text(ids.labelDate, "Etikett: datum", "Datum", r(58.4, rowY(4), 8, 2.333), 6, { font: BASKERVILLE, sizePx: 11, color: HERB_SOFT, align: "left", fixed: true }),
    text(ids.labelLeg, "Etikett: insamlad av", "Leg.", r(58.4, rowY(5), 8, 2.333), 6, { font: BASKERVILLE, sizePx: 11, color: HERB_SOFT, align: "left", fixed: true }),
    text(ids.valueName, "Art", "[[name]]", r(66.8, rowY(0), 24.4, 2.333), 7, { font: HAND, sizePx: 25, color: HERB_HAND, align: "left", species: true }),
    text(ids.valueLatin, "Latinskt namn", "[[latin]]", r(66.8, rowY(1), 24.4, 2.333), 7, { font: HAND, sizePx: 25, color: HERB_HAND, align: "left", species: true }),
    text(ids.valueFamily, "Familj", "[[family]]", r(66.8, rowY(2), 24.4, 2.333), 7, { font: HAND, sizePx: 25, color: HERB_HAND, align: "left", species: true }),
    text(ids.place, "Fyndort", "Åkerkanten, Ödeshög", r(66.8, rowY(3), 24.4, 2.333), 7, { font: HAND, sizePx: 25, color: HERB_HAND, align: "left" }),
    text(ids.date, "Datum", "14 juli 2026", r(66.8, rowY(4), 24.4, 2.333), 7, { font: HAND, sizePx: 25, color: HERB_HAND, align: "left" }),
    text(ids.leg, "Insamlad av", "Elsa Lind", r(66.8, rowY(5), 24.4, 2.333), 7, { font: HAND, sizePx: 25, color: HERB_HAND, align: "left" }),
  ],
};

export const SPECIES_STYLES: StyleDef[] = [faktaplansch, skolplansch, faltguide, minimal, naturlig, favorit, linje, herbarium];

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

/** Faktaplansch med valfri art: åtta stilar med arten, fakta och egna rader. */
export function applySpeciesSeed(base: Template): Template {
  const [standard, ...rest] = SPECIES_STYLES;
  return {
    ...base,
    orientations: ["portrait"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `fp-${s.key}`,
      name: s.name,
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}
