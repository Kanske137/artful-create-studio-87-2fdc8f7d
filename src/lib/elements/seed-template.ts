// Startmallar för kemitavlorna ("Skapa mall" → Startmall):
// - Periodiska systemet med namn: Klassisk, Marin, Salvia (hela systemet),
//   Namnet (stavat med grundämnen) och Familjen (egna grundämnen per person)
// - Vi har kemi: paret som egna grundämnen och dagen ni träffades, samt
//   jubileum i silver och guld
//
// Kunden skriver bara i vanliga textfält. Namnfältet är samma lager-id i alla
// stilar, så det kunden skrivit följer med vid byte av stil. Allt hålls inom
// 8 % säkerhetsmarginal. Översättningar: src/i18n/template-strings.
import {
  defaultLocks,
  elementsDefaultsSchema,
  type ElementsDefaults,
  type OrientationLayout,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";

export const CHEM_LAYER_IDS = {
  name: "chem-name",
  tiles: "chem-tiles",
  title: "chem-title",
  line: "chem-line",
  date: "chem-date",
  dateTiles: "chem-date-tiles",
  occasion: "chem-occasion",
} as const;

type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
type O = "portrait" | "landscape";

interface Palette {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
}

const SANS = "Montserrat";
const SERIF = "Playfair Display";
const ids = CHEM_LAYER_IDS;

interface TextOpts {
  font: string;
  sizePt: number;
  color: string;
  spacing?: number;
  upper?: boolean;
  /** Kunden skriver här men texten ritas bara via grundämneslagret. */
  inputOnly?: boolean;
  /** Dold tills kunden slår på den. */
  hidden?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  return {
    id,
    name,
    type: "text",
    ...rect,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: false, visibility: !!o.inputOnly }),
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
      ...(o.inputOnly ? { inputOnly: true } : {}),
      fitWidth: true,
    },
  };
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

const own = (p: Palette, rect: Rect, z: number) =>
  text(ids.line, "Egen rad", "Född 3 maj 2027", rect, z, { font: SANS, sizePt: 11, color: p.ink, spacing: 0.08, hidden: true });

// ------------------------------------------------------------ Periodiska systemet

interface StyleDef {
  key: string;
  name: string;
  palette: Palette;
  layers: (o: O, p: Palette) => TemplateLayer[];
}

const TABLE_RECTS = {
  portrait: { title: r(8, 9, 84, 4), tiles: r(8, 17, 84, 40), name: r(8, 62, 84, 11), line: r(8, 76, 84, 5) },
  landscape: { title: r(8, 8, 84, 5), tiles: r(8, 15, 84, 60), name: r(8, 76, 84, 9), line: r(8, 86, 84, 5) },
};

function r(xPct: number, yPct: number, wPct: number, hPct: number): Rect {
  return { xPct, yPct, wPct, hPct };
}

function tableStyle(theme: ElementsDefaults["theme"]) {
  return (o: O, p: Palette): TemplateLayer[] => {
    const R = TABLE_RECTS[o];
    return [
      text(ids.title, "Rubrik", "Grundämnenas periodiska system", R.title, 3, {
        font: SANS, sizePt: 9, color: p.ink, spacing: 0.22, upper: true,
      }),
      tiles(ids.tiles, ids.name, R.tiles, 2, p, { mode: "table", theme }),
      text(ids.name, "Namn", "Kristina", R.name, 4, { font: SERIF, sizePt: 40, color: p.ink }),
      own(p, R.line, 5),
    ];
  };
}

const PERIODIC_STYLES: StyleDef[] = [
  {
    key: "klassisk",
    name: "Klassisk",
    palette: { bg: "#F7F3EC", ink: "#1A1A1A", muted: "#E8E2D6", accent: "#1F3A5F", accentInk: "#FFFFFF" },
    layers: tableStyle("classic"),
  },
  {
    key: "marin",
    name: "Marin",
    palette: { bg: "#1F3A5F", ink: "#F4F1EA", muted: "#2C4A72", accent: "#E9C46A", accentInk: "#1F3A5F" },
    layers: tableStyle("outline"),
  },
  {
    key: "salvia",
    name: "Salvia",
    palette: { bg: "#EEF0E8", ink: "#2F3E36", muted: "#DCE3D6", accent: "#2F3E36", accentInk: "#F4F1EA" },
    layers: tableStyle("tone"),
  },
  {
    key: "namnet",
    name: "Namnet",
    palette: { bg: "#F7F3EC", ink: "#1F3A5F", muted: "#E8E2D6", accent: "#1F3A5F", accentInk: "#FFFFFF" },
    layers: (o, p) => {
      const R =
        o === "portrait"
          ? { tiles: r(8, 26, 84, 34), name: r(8, 64, 84, 8), line: r(8, 74, 84, 5) }
          : { tiles: r(8, 20, 84, 44), name: r(8, 68, 84, 9), line: r(8, 79, 84, 5) };
      return [
        tiles(ids.tiles, ids.name, R.tiles, 2, p, { mode: "spell", theme: "tone", maxRows: 3 }),
        text(ids.name, "Namn", "Kristina", R.name, 3, { font: SERIF, sizePt: 26, color: p.ink }),
        own(p, R.line, 4),
      ];
    },
  },
  {
    key: "familjen",
    name: "Familjen",
    palette: { bg: "#F7F3EC", ink: "#1A1A1A", muted: "#E8E2D6", accent: "#1F3A5F", accentInk: "#FFFFFF" },
    layers: (o, p) => {
      const R =
        o === "portrait"
          ? { title: r(8, 9, 84, 9), tiles: r(8, 22, 84, 54), line: r(8, 79, 84, 5) }
          : { title: r(8, 9, 84, 10), tiles: r(8, 22, 84, 56), line: r(8, 81, 84, 5) };
      return [
        text(ids.title, "Rubrik", "Vår familj", R.title, 3, { font: SERIF, sizePt: 36, color: p.ink }),
        tiles(ids.tiles, ids.name, R.tiles, 2, p, { mode: "custom", customNumber: "age", maxRows: 3 }),
        text(ids.name, "Namn, ett per rad", "Anna 1988\nErik 1986\nSaga 2019", r(8, 90, 84, 1), 4, {
          font: SANS, sizePt: 10, color: p.ink, inputOnly: true,
        }),
        own(p, R.line, 5),
      ];
    },
  },
];

// ------------------------------------------------------------ Vi har kemi

const LOVE_PALETTE: Palette = { bg: "#F7F1EE", ink: "#3A2A2D", muted: "#EADCD8", accent: "#8E3B46", accentInk: "#FFFFFF" };

function jubileeStyle(key: string, name: string, occasion: string, p: Palette): StyleDef {
  return {
    key,
    name,
    palette: p,
    layers: (o, pal) => {
      const R =
        o === "portrait"
          ? { tile: r(22, 11, 56, 40), occasion: r(8, 55, 84, 9), names: r(8, 65, 84, 7), date: r(8, 73, 84, 5) }
          : { tile: r(8, 14, 40, 72), occasion: r(52, 30, 40, 12), names: r(52, 45, 40, 9), date: r(52, 56, 40, 6) };
      return [
        tiles(ids.tiles, ids.occasion, R.tile, 2, pal, { mode: "single" }),
        text(ids.occasion, "Tillfälle", occasion, R.occasion, 3, { font: SERIF, sizePt: 34, color: pal.ink }),
        text(ids.name, "Namn", "Anna & Erik", R.names, 4, { font: SANS, sizePt: 16, color: pal.ink, spacing: 0.06 }),
        text(ids.date, "Datum", "2002–2027", R.date, 5, { font: SANS, sizePt: 11, color: pal.ink, spacing: 0.16 }),
      ];
    },
  };
}

const LOVE_STYLES: StyleDef[] = [
  {
    key: "vi-har-kemi",
    name: "Vi har kemi",
    palette: LOVE_PALETTE,
    layers: (o, p) => {
      const R =
        o === "portrait"
          ? { title: r(8, 9, 84, 8), pair: r(8, 21, 84, 33), date: r(18, 59, 64, 13), line: r(8, 76, 84, 5) }
          : { title: r(8, 8, 84, 9), pair: r(8, 20, 84, 40), date: r(22, 64, 56, 13), line: r(8, 81, 84, 5) };
      return [
        text(ids.title, "Rubrik", "Vi har kemi", R.title, 3, { font: SERIF, sizePt: 38, color: p.ink }),
        tiles(ids.tiles, ids.name, R.pair, 2, p, { mode: "custom", separator: "heart", customNumber: "age", maxRows: 1 }),
        text(ids.name, "Namn, ett per rad", "Anna 1990\nErik 1988", r(8, 90, 84, 1), 4, {
          font: SANS, sizePt: 10, color: p.ink, inputOnly: true,
        }),
        tiles(ids.dateTiles, ids.date, R.date, 2, p, { mode: "numbers", theme: "tone", maxRows: 1 }),
        text(ids.date, "Dagen ni träffades", "14.02.2019", r(8, 91, 84, 1), 5, {
          font: SANS, sizePt: 10, color: p.ink, inputOnly: true,
        }),
        text(ids.line, "Egen rad", "Dagen vi träffades", R.line, 6, { font: SANS, sizePt: 11, color: p.ink, spacing: 0.08 }),
      ];
    },
  },
  jubileeStyle("silver", "Silver", "Silverbröllop", { bg: "#F4F4F2", ink: "#2B2B2B", muted: "#E6E6E3", accent: "#8E959C", accentInk: "#FFFFFF" }),
  jubileeStyle("guld", "Guld", "Guldbröllop", { bg: "#FAF6EC", ink: "#3A3226", muted: "#EFE6CF", accent: "#B8902F", accentInk: "#FFFFFF" }),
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

/** Periodiska systemet med namn: hela systemet är standard (fungerar för alla namn). */
export function applyPeriodicSeed(base: Template): Template {
  return apply(base, PERIODIC_STYLES, "chem", "landscape");
}

/** Vi har kemi: paret som egna grundämnen, plus jubileum i silver och guld. */
export function applyChemLoveSeed(base: Template): Template {
  return apply(base, LOVE_STYLES, "chemlove", "portrait");
}

/** Alla svenska texter i startmallarna (för översättningstestet). */
export const CHEM_SEED_STYLE_NAMES = [...PERIODIC_STYLES, ...LOVE_STYLES].map((s) => s.name);
