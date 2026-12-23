// Startmallar för platserna ("Skapa mall" → Startmall): en produkt per stad,
// Örebro först. Kunden väljer landmärke i panelen "Plats" och stil i
// stilväljaren: fyra personliga (Linjer, Akvarell, Natt, Retro) och fyra
// informativa (Tidskrift, Ritning, Faktaplansch, Vykort), godkända av Akram
// 22–23 dec 2026.
//
// Platslagret (src/lib/places/render-place.ts) ritar landmärket, noterna,
// måtten, tidslinjen, frimärket och stämpeln. Textlager med placeText fylls
// från landmärket ([[name]], [[type]], [[coords]] …). Namn och egna rader
// skriver kunden i textpanelen. Fälten har samma lager-id i alla stilar när de
// betyder samma sak. Översättningar: src/i18n/template-strings.
import {
  backdropDefaultsSchema,
  defaultLocks,
  placeDefaultsSchema,
  type BackdropDefaults,
  type OrientationLayout,
  type PlaceDefaults,
  type ShapeDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";
import type { PlaceId } from "./ids";

export const PLACE_LAYER_IDS = {
  paper: "pl-paper",
  frame: "pl-frame",
  frame2: "pl-frame2",
  box: "pl-box",
  divider: "pl-divider",
  /** Landmärket. */
  place: "pl-place",
  heading: "pl-heading",
  sub: "pl-sub",
  name: "pl-name",
  line: "pl-line",
  line2: "pl-line2",
  coords: "pl-coords",
  message: "pl-message",
  to: "pl-to",
  to2: "pl-to2",
} as const;

const ids = PLACE_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const SANS = "Montserrat";
const GARAMOND = "Cormorant Garamond";
const MONO = "JetBrains Mono";

/** Teckenstorlek i pt för en storlek i px på en 900 px bred tavla. */
const pt = (px: number) => Math.round(((px * 595) / 900) * 10) / 10;

interface TextOpts {
  font: string;
  sizePx: number;
  color: string;
  spacing?: number;
  upper?: boolean;
  italic?: boolean;
  bold?: boolean;
  align?: "left" | "center" | "right";
  valign?: "top" | "middle" | "bottom";
  lineHeight?: number;
  /** Fylls från platslagret; kunden ändrar inte texten. */
  auto?: boolean;
  /** Flera rader: texten bryts i rutan i stället för att krympas till en rad. */
  wrap?: boolean;
  /** Personligt exempel: kunden måste skriva eget eller dölja raden innan beställning. */
  example?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  const locked = !!o.auto;
  const spans = o.italic || o.bold ? [{ start: 0, end: 300, ...(o.italic ? { italic: true } : {}), ...(o.bold ? { bold: true } : {}) }] : undefined;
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
      valign: o.valign ?? "middle",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.lineHeight ? { lineHeight: o.lineHeight } : {}),
      ...(o.upper ? { uppercase: true } : {}),
      ...(spans ? { spans } : {}),
      ...(o.auto ? { placeText: true } : {}),
      ...(o.example ? { exampleText: true } : {}),
      ...(o.wrap ? {} : { fitWidth: true }),
    },
  } as TemplateLayer;
}

function backdrop(d: BackdropDefaults): TemplateLayer {
  return {
    id: ids.paper,
    name: "Bakgrundsdekor",
    type: "backdrop",
    ...r(0, 0, 100, 100),
    rotation: 0,
    zIndex: 0,
    locks: defaultLocks({ content: true }),
    defaults: backdropDefaultsSchema.parse(d),
  } as TemplateLayer;
}

function shape(id: string, name: string, rect: Rect, z: number, d: ShapeDefaults): TemplateLayer {
  return { id, name, type: "shape", ...rect, rotation: 0, zIndex: z, locks: defaultLocks({ content: true }), defaults: d } as TemplateLayer;
}

const paper = (tone: string, opacity: number) => backdrop({ kind: "paper", color: tone, opacity });

interface StyleDef {
  key: string;
  name: string;
  bg: string;
  prefer?: O;
  layers: (o: O, place: (rect: Rect, z: number, d: Partial<PlaceDefaults>) => TemplateLayer) => TemplateLayer[];
}

const INK = "#2B2723";
const SOFT = "#6A5A4A";
const FULL = r(0, 0, 100, 100);

// ============================================================ personliga stilar

const linjer: StyleDef = {
  key: "linjer",
  name: "Linjer",
  bg: "#F7F3EC",
  layers: (o, place) => {
    const p = o === "portrait";
    return [
      paper("#6B5233", 0.3),
      place(FULL, 1, { kind: "scene", look: "line", fade: true, top: p ? 0.07 : 0.06, bottom: p ? 0.755 : 0.76, paper: "#F7F3EC", ink: INK }),
      text(ids.heading, "Rubrik", "Vår plats i Örebro", p ? r(7, 77.6, 86, 7.4) : r(12, 78, 76, 9), 3, { font: GARAMOND, sizePx: 74, color: INK, italic: true }),
      text(ids.line, "Egen rad", "Familjen Lindgren  ·  sedan 2014", p ? r(8, 85.9, 84, 2.8) : r(16, 87.6, 68, 3.4), 4, { font: SANS, sizePx: 17, color: SOFT, spacing: 0.26, upper: true, example: true }),
      text(ids.coords, "Koordinater", "[[name]]  ·  [[coords]]", p ? r(8, 90.4, 84, 2.4) : r(16, 91.6, 68, 2.8), 5, { font: MONO, sizePx: 15, color: "#8A7A68", auto: true }),
    ];
  },
};

const akvarell: StyleDef = {
  key: "akvarell",
  name: "Akvarell",
  bg: "#FAF7F0",
  layers: (o, place) => {
    const p = o === "portrait";
    return [
      paper("#7A6A55", 0.34),
      place(FULL, 1, { kind: "scene", look: "wash", fade: true, top: p ? 0.06 : 0.05, bottom: p ? 0.755 : 0.74, paper: "#FAF7F0", ink: "#3A332C" }),
      text(ids.name, "Namn", "Anna & Erik", p ? r(7, 77.2, 86, 8.8) : r(14, 77, 72, 11), 3, { font: "Great Vibes", sizePx: 96, color: "#34475A", example: true }),
      text(ids.line, "Egen rad", "Här sa vi ja  ·  14 juni 2027", p ? r(8, 87.2, 84, 2.8) : r(16, 88.6, 68, 3.4), 4, { font: SANS, sizePx: 17, color: "#5B6B78", spacing: 0.26, upper: true, example: true }),
      text(ids.coords, "Plats", "[[place]]", p ? r(8, 91.2, 84, 2.2) : r(16, 92, 68, 2.8), 5, { font: SANS, sizePx: 13, color: "#8794A0", spacing: 0.3, upper: true, auto: true }),
    ];
  },
};

const natt: StyleDef = {
  key: "natt",
  name: "Natt",
  bg: "#0A1426",
  layers: (o, place) => {
    const p = o === "portrait";
    return [
      place(FULL, 1, { kind: "scene", look: "night", top: p ? 0.1 : 0.07, bottom: p ? 0.79 : 0.8, paper: "#0A1426", ink: "#F3E9D2" }),
      text(ids.heading, "Rubrik", "Hemma i Örebro", p ? r(7, 82.4, 86, 7.2) : r(14, 82.4, 72, 8.4), 3, { font: GARAMOND, sizePx: 76, color: "#F6EBD0", italic: true }),
      text(ids.line, "Egen rad", "Familjen Lindgren  ·  sedan 2014", p ? r(8, 90.2, 84, 2.8) : r(16, 91, 68, 3.2), 4, { font: SANS, sizePx: 16.5, color: "#D3DEEF", spacing: 0.26, upper: true, example: true }),
    ];
  },
};

const TEAL = "#23403F";
const CREAM = "#FBF1DC";
const retro: StyleDef = {
  key: "retro",
  name: "Retro",
  bg: CREAM,
  layers: (o, place) => {
    const p = o === "portrait";
    return [
      place(p ? r(5, 3.75, 90, 92.5) : r(3.75, 5, 92.5, 90), 1, { kind: "scene", look: "retro", band: p ? 0.795 : 0.775, top: p ? 0.05 : 0.04, bottom: p ? 0.93 : 0.95, paper: "#F4E6C8", ink: TEAL }),
      text(ids.heading, "Rubrik", "Örebro", p ? r(9, 79.6, 82, 9) : r(12, 77.2, 76, 10.4), 3, { font: "Anton", sizePx: 100, color: CREAM, spacing: 0.08, upper: true }),
      text(ids.line, "Egen rad", "Där allt började  ·  2014", p ? r(9, 88.4, 82, 3) : r(12, 87.4, 76, 3.6), 4, { font: "Bebas Neue", sizePx: 34, color: "#F2B96B", spacing: 0.16, example: true }),
      text(ids.coords, "Plats", "[[type]]", p ? r(9, 91.7, 82, 2.4) : r(12, 91, 76, 2.8), 5, { font: SANS, sizePx: 14, color: "#CFE0D6", spacing: 0.26, upper: true, auto: true }),
    ];
  },
};

// ============================================================ informativa stilar

const CORAL = "#D9583F";
const tidskrift: StyleDef = {
  key: "tidskrift",
  name: "Tidskrift",
  bg: CORAL,
  layers: (o, place) => {
    const p = o === "portrait";
    return [
      // Över rubrikens gemener: landmärket mellan Ö och b, kundens nummer och datum till höger.
      text(ids.coords, "Plats", "[[name]]", p ? r(28, 4.2, 21.5, 2) : r(36.5, 4.2, 17, 2.4), 2, { font: SANS, sizePx: 16, color: CREAM, spacing: 0.12, upper: true, bold: true, align: "left", auto: true }),
      text(ids.sub, "Nummer och datum", "Nr 1  ·  Juni 2027", p ? r(58, 4.2, 36, 2) : r(58, 4.2, 36, 2.4), 2, { font: SANS, sizePx: 16, color: CREAM, spacing: 0.12, upper: true, bold: true, align: "right" }),
      text(ids.heading, "Tidskriftens namn", "Örebro", p ? r(5, 8.1, 90, 15.6) : r(14, 8, 72, 19), 1, { font: "Abril Fatface", sizePx: p ? 262 : 198, color: CREAM, lineHeight: 0.8 }),
      place(FULL, 3, { kind: "cover", look: "retro", sky: false, top: p ? 0.115 : 0.1, bottom: p ? 0.845 : 0.84, paper: CORAL, ink: CREAM, soft: CREAM, accent: "#FFE3A8", headFont: "Playfair Display", headWeight: 700 }),
      text(ids.name, "Omslagets rubrik", "Familjen Lindgren", p ? r(6, 85.6, 88, 5) : r(14, 85, 72, 6), 4, { font: "Playfair Display", sizePx: 52, color: CREAM, bold: true, example: true }),
      text(ids.line, "Egen rad", "Därför valde de Örebro", p ? r(6, 90.8, 88, 2.8) : r(14, 91, 72, 3.2), 5, { font: SANS, sizePx: 20, color: "#FFE3A8", bold: true }),
    ];
  },
};

const BLUE = "#1C4A76";
const WHITE = "#EEF5FA";
const PALE = "#BFD3E3";
const ritning: StyleDef = {
  key: "ritning",
  name: "Ritning",
  bg: BLUE,
  layers: (o, place) => {
    const p = o === "portrait";
    // Ritningshuvudet: namnet och fakta till vänster, kundens rader till höger.
    const b = p ? r(6.5, 78.4, 87, 15.4) : r(5.2, 75.4, 89.6, 18.6);
    const cell = (x: number, y: number, w: number, h: number): Rect => r(b.xPct + (b.wPct * x) / 100, b.yPct + (b.hPct * y) / 100, (b.wPct * w) / 100, (b.hPct * h) / 100);
    return [
      backdrop({ kind: "grid", color: "#FFFFFF", opacity: 0.1, spacingMm: 10 }),
      shape(ids.frame, "Ram", p ? r(3.8, 2.8, 92.4, 94.4) : r(2.8, 3.8, 94.4, 92.4), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#DDE8F1" }),
      shape(ids.frame2, "Ram", p ? r(4.7, 3.5, 90.6, 93) : r(3.5, 4.7, 93, 90.6), 1, { kind: "frame-rect", strokeMm: 0.25, color: "#C9D9E6" }),
      place(p ? r(6.5, 5.6, 87, 70.6) : r(5.2, 7.4, 89.6, 65.6), 2, { kind: "plan", look: "line", paper: BLUE, ink: WHITE, soft: PALE }),
      shape(ids.box, "Ritningshuvud", b, 3, { kind: "frame-rect", strokeMm: 0.35, color: "#DDE8F1" }),
      shape(ids.divider, "Linje", cell(55, 12, 0.6, 76), 3, { kind: "line-vertical", strokeMm: 0.25, color: "#C9D9E6" }),
      text(ids.heading, "Rubrik", "[[name]]", cell(2.4, 9, 50, 25), 4, { font: MONO, sizePx: 32, color: WHITE, spacing: 0.08, upper: true, bold: true, auto: true, align: "left" }),
      text(ids.sub, "Fakta", "[[sheet]]", cell(2.4, 39, 50, 52), 5, { font: MONO, sizePx: 14.5, color: PALE, auto: true, align: "left", valign: "top", lineHeight: 1.5, wrap: true }),
      text(ids.name, "Namn", "Ritad för familjen Lindgren", cell(58, 12, 39.6, 20), 6, { font: MONO, sizePx: 17.5, color: WHITE, bold: true, align: "left", example: true }),
      text(ids.line, "Ort och år", "Örebro 2027  ·  Blad 1/1", cell(58, 38, 39.6, 17), 7, { font: MONO, sizePx: 14.5, color: PALE, align: "left" }),
      text(ids.coords, "Koordinater", "[[coords]]", cell(58, 71, 39.6, 17), 8, { font: MONO, sizePx: 13.5, color: PALE, auto: true, align: "left" }),
    ];
  },
};

const faktaplansch: StyleDef = {
  key: "faktaplansch",
  name: "Faktaplansch",
  bg: "#F6F0E3",
  layers: (o, place) => {
    const p = o === "portrait";
    return [
      paper("#6B5233", 0.34),
      text(ids.sub, "Ort", "[[type]]", p ? r(8, 4.2, 84, 2.4) : r(6, 4.6, 88, 2.8), 3, { font: SANS, sizePx: 16, color: "#A4533A", spacing: 0.32, upper: true, bold: true, auto: true }),
      text(ids.heading, "Rubrik", "[[name]]", p ? r(8, 7.4, 84, 8) : r(6, 7.8, 88, 9.4), 3, { font: "Playfair Display", sizePx: 88, color: INK, bold: true, auto: true }),
      place(p ? r(6, 16.2, 88, 74.6) : r(5, 17.6, 90, 72.4), 2, { kind: "facts", look: "wash", fade: true, paper: "#F6F0E3", ink: INK, soft: "#6B5B4B", accent: "#C4553B", headFont: "Playfair Display", headWeight: 700 }),
      text(ids.line, "Egen rad", "Familjen Lindgren  ·  Örebro", p ? r(10, 91.8, 80, 2.8) : r(20, 91.4, 60, 3.2), 4, { font: GARAMOND, sizePx: 27, color: "#5A4A3A", italic: true, example: true }),
    ];
  },
};

const vykort: StyleDef = {
  key: "vykort",
  name: "Vykort",
  bg: "#DCD0BB",
  layers: (o, place) => {
    if (o === "landscape")
      return [
        place(FULL, 1, { kind: "card", look: "retro", paper: "#F4E6C8", ink: TEAL }),
        shape(ids.frame, "Ram", r(3, 4, 94, 92), 2, { kind: "frame-rect", strokeMm: 1.2, color: CREAM }),
        text(ids.line, "Egen rad", "Kram från Elsa och Noah", r(20, 88.4, 60, 6.2), 3, { font: "Caveat", sizePx: 48, color: "#FFFBF2", bold: true, example: true }),
      ];
    // Kortets baksida: hälsningen till vänster, adressen till höger.
    return [
      paper("#5E4B37", 0.4),
      place(r(6, 4.6, 88, 90.8), 1, { kind: "card", look: "retro", paper: "#F4E6C8", ink: "#35506B", soft: "#8C7A66", accent: CORAL }),
      text(ids.message, "Hälsning", "Hej mormor! Nu bor vi här, med utsikt från köksbordet. Kom och hälsa på, vi bjuder på kaffe och kanelbullar.", r(10.2, 55.6, 40.6, 28.4), 3, { font: "Caveat", sizePx: 40, color: "#2F4A66", align: "left", valign: "top", lineHeight: 1.2, wrap: true, example: true }),
      text(ids.line, "Avsändare", "Kram från Elsa och Noah", r(10.2, 85.6, 40.6, 6.2), 4, { font: "Caveat", sizePx: 41, color: "#2F4A66", bold: true, align: "left", example: true }),
      text(ids.to, "Till", "Mormor Anna", r(60, 72.7, 28.8, 4.6), 5, { font: "Caveat", sizePx: 38, color: "#2F4A66", align: "left", valign: "bottom", example: true }),
      text(ids.to2, "Till, rad 2", "Världens bästa", r(60, 77.8, 28.8, 4.6), 6, { font: "Caveat", sizePx: 38, color: "#2F4A66", align: "left", valign: "bottom", example: true }),
    ];
  },
};

export const PLACE_STYLES: StyleDef[] = [linjer, akvarell, natt, retro, tidskrift, ritning, faktaplansch, vykort];

// ============================================================ gemensamt

function apply(base: Template, places: PlaceId[]): Template {
  const place = (rect: Rect, z: number, d: Partial<PlaceDefaults>): TemplateLayer =>
    ({
      id: ids.place,
      name: "Plats",
      type: "place",
      ...rect,
      rotation: 0,
      zIndex: z,
      // Kunden väljer i panelen, inte genom att flytta bilden.
      locks: defaultLocks({ content: true, visibility: true }),
      defaults: placeDefaultsSchema.parse({ place: places[0], places, ...d }),
    }) as TemplateLayer;
  const layout = (o: O, s: StyleDef): OrientationLayout => ({ aspect: o === "portrait" ? "3:4" : "4:3", background: { color: s.bg }, layers: s.layers(o, place) });
  const block = (s: StyleDef) => ({ portrait: layout("portrait", s), landscape: layout("landscape", s) });
  const [standard, ...rest] = PLACE_STYLES;
  return {
    ...base,
    orientations: ["portrait", "landscape"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `pl-${s.key}`,
      name: s.name,
      ...(s.prefer ? { preferredOrientation: s.prefer } : {}),
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}

/** Städerna med färdiga ritningar. Fler läggs till när landmärkena är uppmätta. */
export const PLACE_SEEDS = {
  placeOrebro: { label: "Örebro tavla", hint: "Svampen eller Örebro slott, åtta stilar", places: ["svampen", "slottet"] as PlaceId[], apply: (base: Template) => apply(base, ["svampen", "slottet"]) },
} as const;
export type PlaceSeedKey = keyof typeof PLACE_SEEDS;
