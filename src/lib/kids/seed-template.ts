// Startmallar för barntavlorna ("Skapa mall" → Startmall). Tre produkter som
// delar bokstäver, djur och detaljer (barnlagret, src/lib/kids):
// - Bokstavsposter med djur: Ängen, Morgonsolen, Regnbågen, Ballongerna,
//   Syskon och Urtiden (stående)
// - Namntavla med djur: Namnet med djur, Namnet med egenskaper och Syskon
//   (stående)
// - ABC-tavla med namn: ABC med vänner (liggande) och Alfabetet runt havet
//   (stående), båda i båda orienteringarna
//
// Kunden skriver namn och datum i vanliga textfält och väljer djur, mönster
// och färg i panelen "Djur & färg". Fälten har samma lager-id i alla stilar,
// så det kunden skrivit följer med vid byte av stil. Textfärgen följer vald
// färg (kidsInk). Översättningar: src/i18n/template-strings.
import { defaultLocks, kidsDefaultsSchema, type KidsDefaults, type OrientationLayout, type Template, type TemplateLayer } from "@/lib/template-schema";
import { KIDS_PALETTES, kidsInkColor } from "./colors";
import type { KidsPaletteId } from "./ids";

export const KIDS_LAYER_IDS = {
  scene: "kids-scene",
  name: "kids-name",
  date: "kids-date",
  greeting: "kids-greeting",
  siblings: "kids-siblings",
  family: "kids-family",
  traits: "kids-traits",
  line: "kids-line",
  bornLabel: "kids-born-label",
  timeLabel: "kids-time-label",
  weightLabel: "kids-weight-label",
  lengthLabel: "kids-length-label",
  born: "kids-born",
  time: "kids-time",
  weight: "kids-weight",
  length: "kids-length",
} as const;

const ids = KIDS_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const NAME_FONT = "Fredoka";
const DETAIL_FONT = "Quicksand";

/** Teckenstorlek i pt (mot A4:ans kortsida) för en andel av tavlans kortsida. */
const pt = (fracOfShort: number) => Math.round(fracOfShort * 595 * 10) / 10;

interface TextOpts {
  font: string;
  weight?: 500 | 600 | 700;
  sizePt: number;
  ink: "ink" | "soft" | "accent";
  palette: KidsPaletteId;
  spacing?: number;
  upper?: boolean;
  /** Kunden skriver här men texten ritas bara av barnlagret. */
  inputOnly?: boolean;
  /** Fast text i designen (kunden ändrar inte). */
  fixed?: boolean;
  hidden?: boolean;
  formGroup?: string;
  formHalf?: boolean;
}

function text(id: string, name: string, value: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  const bold = (o.weight ?? 500) >= 600;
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
      color: kidsInkColor(KIDS_PALETTES[o.palette], o.ink),
      letterSpacingEm: o.spacing ?? 0,
      ...(o.upper ? { uppercase: true } : {}),
      // Hela texten i halvfet (Fredoka 600 / Quicksand 600–700).
      ...(bold ? { spans: [{ start: 0, end: 200, bold: true }] } : {}),
      ...(o.inputOnly ? { inputOnly: true } : {}),
      ...(o.formGroup ? { formGroup: o.formGroup } : {}),
      ...(o.formHalf ? { formHalf: true } : {}),
      kidsInk: o.ink,
      fitWidth: true,
    },
  } as TemplateLayer;
}

function scene(d: Partial<KidsDefaults>): TemplateLayer {
  return {
    id: ids.scene,
    name: "Barnmotiv",
    type: "kids",
    ...r(0, 0, 100, 100),
    rotation: 0,
    zIndex: 1,
    // Kunden väljer djur, mönster och färg i panelen, inte genom att flytta.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: kidsDefaultsSchema.parse({ sourceTextLayerId: ids.name, ...d }),
  } as TemplateLayer;
}

/** Namnet (Fredoka) och datumraden (Quicksand, versaler). */
function nameAndDate(
  pal: KidsPaletteId,
  o: { name: string; nameRect: Rect; namePt: number; date?: string; dateRect?: Rect; datePt?: number; dateName?: string },
): TemplateLayer[] {
  const out = [text(ids.name, "Namn", o.name, o.nameRect, 3, { font: NAME_FONT, weight: 600, sizePt: o.namePt, ink: "ink", palette: pal })];
  if (o.date && o.dateRect) {
    out.push(
      text(ids.date, o.dateName ?? "Datum", o.date, o.dateRect, 4, {
        font: DETAIL_FONT,
        weight: 600,
        sizePt: o.datePt ?? pt(0.0226),
        ink: "soft",
        palette: pal,
        spacing: 0.22,
        upper: true,
      }),
    );
  }
  return out;
}

// ------------------------------------------------------------ stilarna

interface StyleDef {
  key: string;
  name: string;
  palette: KidsPaletteId;
  prefer?: O;
  layers: (o: O) => TemplateLayer[];
}

/** Datumraden längst ned, inom 8 % säkerhetsmarginal (även med hängare). */
const DATE_PORTRAIT = (y = 88.2) => r(10, y, 80, 3.6);

const meadow: StyleDef = {
  key: "angen",
  name: "Ängen",
  palette: "salvia",
  layers: () => [
    scene({ design: "meadow", palette: "salvia", pattern: "flowers", animal: "nalle", placeholder: "Elsa" }),
    ...nameAndDate("salvia", { name: "Elsa", nameRect: r(8, 77.5, 84, 11), namePt: pt(0.113), date: "Född 3 maj 2027", dateRect: DATE_PORTRAIT() }),
  ],
};

const sunrise: StyleDef = {
  key: "morgonsolen",
  name: "Morgonsolen",
  palette: "dimbla",
  layers: () => {
    const pal: KidsPaletteId = "dimbla";
    const cols = [0.215, 0.405, 0.595, 0.785];
    const stats: Array<[string, string, string, string, string]> = [
      [ids.bornLabel, ids.born, "Född", "3 maj 2027", "Född"],
      [ids.timeLabel, ids.time, "Tid", "06.42", "Tid"],
      [ids.weightLabel, ids.weight, "Vikt", "3 540 g", "Vikt"],
      [ids.lengthLabel, ids.length, "Längd", "51 cm", "Längd"],
    ];
    const out: TemplateLayer[] = [
      scene({ design: "sunrise", palette: pal, pattern: "stripes", animal: "rav", placeholder: "Liam" }),
      ...nameAndDate(pal, { name: "Liam", nameRect: r(8, 72, 84, 10.5), namePt: pt(0.107) }),
    ];
    stats.forEach(([labelId, valueId, label, value, field], i) => {
      const cx = cols[i]! * 100;
      out.push(
        text(labelId, label, label, r(cx - 9, 83.6, 18, 2.6), 5, {
          font: DETAIL_FONT,
          weight: 600,
          sizePt: pt(0.0155),
          ink: "soft",
          palette: pal,
          spacing: 0.25,
          upper: true,
          fixed: true,
        }),
        text(valueId, field, value, r(cx - 9.5, 86, 19, 4.2), 6, {
          font: NAME_FONT,
          weight: 500,
          sizePt: pt(0.03),
          ink: "ink",
          palette: pal,
          formGroup: "Födelseuppgifter",
          formHalf: true,
        }),
      );
    });
    return out;
  },
};

const rainbowStyle: StyleDef = {
  key: "regnbagen",
  name: "Regnbågen",
  palette: "rosa",
  layers: () => [
    scene({ design: "rainbow", palette: "rosa", pattern: "dots", animal: "kanin", placeholder: "Saga", listTextLayerId: ids.greeting }),
    ...nameAndDate("rosa", { name: "Saga", nameRect: r(8, 74, 84, 11), namePt: pt(0.113), date: "Född 14 juni 2027 i Örebro", dateRect: DATE_PORTRAIT(85.2) }),
    text(ids.greeting, "Hälsning", "Välkommen till världen", r(10, 5, 80, 4), 7, {
      font: DETAIL_FONT,
      weight: 700,
      sizePt: pt(0.032),
      ink: "accent",
      palette: "rosa",
      inputOnly: true,
    }),
  ],
};

const balloonsStyle: StyleDef = {
  key: "ballongerna",
  name: "Ballongerna",
  palette: "dimbla",
  layers: () => [
    scene({ design: "balloons", palette: "dimbla", pattern: "balloon", animal: "nalle", placeholder: "Nora" }),
    ...nameAndDate("dimbla", { name: "Nora", nameRect: r(8, 79, 84, 9.5), namePt: pt(0.1), date: "Född 2 februari 2027", dateRect: DATE_PORTRAIT() }),
  ],
};

const siblingsStyle: StyleDef = {
  key: "syskon",
  name: "Syskon",
  palette: "sand",
  layers: () => [
    scene({ design: "siblings", palette: "sand", pattern: "flowers", animal: "kanin", placeholder: "Alva", sourceTextLayerId: undefined, listTextLayerId: ids.siblings }),
    text(ids.family, "Familjens namn", "Familjen Lind", r(10, 16.7, 80, 7.6), 3, { font: NAME_FONT, weight: 500, sizePt: pt(0.069), ink: "ink", palette: "sand" }),
    text(ids.siblings, "Barnen (ett per rad: namn och år)", "Alva 2019\nNils 2022\nOtto 2026", r(10, 90, 80, 4), 4, {
      font: NAME_FONT,
      sizePt: pt(0.03),
      ink: "ink",
      palette: "sand",
      inputOnly: true,
    }),
  ],
};

const dinoStyle: StyleDef = {
  key: "urtiden",
  name: "Urtiden",
  palette: "neutral",
  layers: () => [
    scene({ design: "dino", palette: "neutral", pattern: "dots", animal: "dinosaurie", placeholder: "Dante" }),
    ...nameAndDate("neutral", { name: "Dante", nameRect: r(8, 77.5, 84, 10.5), namePt: pt(0.107) }),
    text(ids.line, "Egen rad", "Rawr betyder jag älskar dig", DATE_PORTRAIT(), 4, {
      font: DETAIL_FONT,
      weight: 600,
      sizePt: pt(0.0226),
      ink: "soft",
      palette: "neutral",
      spacing: 0.22,
      upper: true,
    }),
  ],
};

const nameAnimalsStyle: StyleDef = {
  key: "namnet-med-djur",
  name: "Namnet med djur",
  palette: "salvia",
  layers: () => [
    scene({ design: "nameAnimals", palette: "salvia", pattern: "flowers", animal: "nalle", placeholder: "Elsa" }),
    ...nameAndDate("salvia", { name: "Elsa Lind", nameRect: r(8, 79.5, 84, 8), namePt: pt(0.073), date: "Född 3 maj 2027", dateRect: DATE_PORTRAIT() }),
  ],
};

const traitsStyle: StyleDef = {
  key: "namnet-med-egenskaper",
  name: "Namnet med egenskaper",
  palette: "dimbla",
  layers: () => [
    scene({ design: "traits", palette: "dimbla", pattern: "solid", animal: "rav", placeholder: "Nils", listTextLayerId: ids.traits }),
    text(ids.name, "Namn", "Nils", r(10, 5, 80, 4), 3, { font: NAME_FONT, weight: 600, sizePt: pt(0.05), ink: "ink", palette: "dimbla", inputOnly: true }),
    text(ids.traits, "Egna egenskaper (valfritt, en per rad)", "", r(10, 10, 80, 4), 4, {
      font: NAME_FONT,
      sizePt: pt(0.03),
      ink: "ink",
      palette: "dimbla",
      inputOnly: true,
    }),
    text(ids.date, "Datum", "Född 12 april 2026", DATE_PORTRAIT(), 5, {
      font: DETAIL_FONT,
      weight: 600,
      sizePt: pt(0.0226),
      ink: "soft",
      palette: "dimbla",
      spacing: 0.22,
      upper: true,
    }),
  ],
};

const abcFriendsStyle: StyleDef = {
  key: "abc-med-vanner",
  name: "ABC med vänner",
  palette: "rosa",
  prefer: "landscape",
  layers: (o) => {
    const scn = scene({ design: "abcFriends", palette: "rosa", pattern: "dots", animal: "nalle", placeholder: "Maja" });
    return o === "landscape"
      ? [scn, ...nameAndDate("rosa", { name: "Maja", nameRect: r(10, 74.5, 80, 11), namePt: pt(0.1), date: "Född 9 september 2026", dateRect: r(15, 87.6, 70, 3.6), datePt: pt(0.0222) })]
      : [scn, ...nameAndDate("rosa", { name: "Maja", nameRect: r(8, 76, 84, 10), namePt: pt(0.1), date: "Född 9 september 2026", dateRect: DATE_PORTRAIT(87.6) })];
  },
};

const abcSeaStyle: StyleDef = {
  key: "alfabetet-runt-havet",
  name: "Alfabetet runt havet",
  palette: "salvia",
  prefer: "portrait",
  layers: (o) => {
    const scn = scene({ design: "abcSea", palette: "salvia", pattern: "solid", animal: "val", placeholder: "Tyra" });
    return o === "landscape"
      ? [scn, ...nameAndDate("salvia", { name: "Tyra", nameRect: r(32, 51, 36, 9), namePt: pt(0.07), date: "Född 20 mars 2027", dateRect: r(20, 88.2, 60, 3.6), datePt: pt(0.0222) })]
      : [scn, ...nameAndDate("salvia", { name: "Tyra", nameRect: r(26, 48.5, 48, 9), namePt: pt(0.093), date: "Född 20 mars 2027", dateRect: DATE_PORTRAIT(77.2) })];
  },
};

// ------------------------------------------------------------ gemensamt

function layout(o: O, s: StyleDef): OrientationLayout {
  return {
    aspect: o === "portrait" ? "3:4" : "4:3",
    background: { color: KIDS_PALETTES[s.palette].bg },
    layers: s.layers(o),
  };
}

const block = (s: StyleDef) => ({ portrait: layout("portrait", s), landscape: layout("landscape", s) });

function apply(base: Template, styles: StyleDef[], prefix: string, orientations: O[], orientation: O): Template {
  const [standard, ...rest] = styles;
  return {
    ...base,
    orientations,
    defaultOrientation: orientation,
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: rest.map((s) => ({
      id: `${prefix}-${s.key}`,
      name: s.name,
      ...(s.prefer ? { preferredOrientation: s.prefer } : {}),
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}

export const LETTER_POSTER_STYLES: StyleDef[] = [meadow, sunrise, rainbowStyle, balloonsStyle, siblingsStyle, dinoStyle];
export const NAME_BOARD_STYLES: StyleDef[] = [nameAnimalsStyle, traitsStyle, siblingsStyle];
export const ABC_STYLES: StyleDef[] = [abcFriendsStyle, abcSeaStyle];

/** Bokstavsposter med djur: barnets bokstav med en djurvän (stående). */
export function applyLetterPosterSeed(base: Template): Template {
  return apply(base, LETTER_POSTER_STYLES, "kids-letter", ["portrait"], "portrait");
}

/** Namntavla med djur: hela namnet, egenskaper per bokstav eller syskon. */
export function applyNameBoardSeed(base: Template): Template {
  return apply(base, NAME_BOARD_STYLES, "kids-name", ["portrait"], "portrait");
}

/** ABC-tavla med namn: alfabetet med namnets bokstäver markerade. */
export function applyAbcSeed(base: Template): Template {
  return apply(base, ABC_STYLES, "kids-abc", ["portrait", "landscape"], "landscape");
}
