// Startmallar för anatomispåret ("Skapa mall" → Startmall). Sex produkter
// med designförslagen 1–20 som Akram godkände 18–22 dec 2026:
//   Anatomisk plansch   Äkta färger, Skolplansch, Anatomibok, Ritning,
//                       Medaljong, Tandkarta och Samling
//   Röntgentavla        Handen, Familjens händer, Hej lilla du och Liggande med text
//   Iristavla           Ett öga, Två blickar och Familjens ögon
//   Hjärtslag           Hjärtslag och Första hjärtslaget
//   Egna ord            Mammas hjärta och Pappas hjärna
//   Examenstavla        Examen, Spikbladet och Doktorshatten
//   Disputationstavla   Spikbladet, Doktorshatten och Examen (samma stilar, annan ordning)
//
// Anatomilagret (src/lib/anatomy/render-anatomy.ts) ritar motiven, etiketterna,
// händerna, ögonen och EKG-kurvan. Kunden väljer i panelen "Anatomi"; textlager
// med anatomyText fylls från motivet ([[latin]], [[view]] …). Rubriker, namn och
// egna rader skriver kunden i textpanelen. Fälten har samma lager-id i alla
// stilar när de betyder samma sak. Översättningar: src/i18n/template-strings.
import {
  anatomyDefaultsSchema,
  backdropDefaultsSchema,
  defaultLocks,
  type AnatomyDefaults,
  type BackdropDefaults,
  type OrientationLayout,
  type ShapeDefaults,
  type Template,
  type TemplateLayer,
} from "@/lib/template-schema";

export const ANATOMY_LAYER_IDS = {
  paper: "an-paper",
  frame: "an-frame",
  frame2: "an-frame2",
  box: "an-box",
  /** Motivet, händerna, ögonen eller kurvan. */
  anatomy: "an-anatomy",
  tab: "an-tab",
  heading: "an-heading",
  sub: "an-sub",
  name: "an-name",
  line: "an-line",
  line2: "an-line2",
  top: "an-top",
  left: "an-left",
  right: "an-right",
} as const;

const ids = ANATOMY_LAYER_IDS;
type O = "portrait" | "landscape";
type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
const r = (xPct: number, yPct: number, wPct: number, hPct: number): Rect => ({ xPct, yPct, wPct, hPct });

const SANS = "Montserrat";
const GARAMOND = "Cormorant Garamond";
const MONO = "JetBrains Mono";
const CAVEAT = "Caveat";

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
  /** Fylls från anatomilagret; kunden ändrar inte texten. */
  auto?: boolean;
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
      align: "center",
      valign: "middle",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.upper ? { uppercase: true } : {}),
      ...(spans ? { spans } : {}),
      ...(o.auto ? { anatomyText: true } : {}),
      fitWidth: true,
    },
  } as TemplateLayer;
}

function anatomy(rect: Rect, z: number, d: Partial<AnatomyDefaults>): TemplateLayer {
  return {
    id: ids.anatomy,
    name: "Anatomi",
    type: "anatomy",
    ...rect,
    rotation: 0,
    zIndex: z,
    // Kunden väljer i panelen, inte genom att flytta bilden.
    locks: defaultLocks({ content: true, visibility: true }),
    defaults: anatomyDefaultsSchema.parse(d),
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
  layers: (o: O) => TemplateLayer[];
}

const INK = "#2E2620";
const SOFT = "#6A5A4A";

// ============================================================ Anatomisk plansch

const PLATE_MOTIFS: AnatomyDefaults["motifs"] = ["heart", "brain", "lungs", "hand", "teeth"];

// 4. Äkta färger — motivet i färg med namnen på kundens språk.
const aktaFarger: StyleDef = {
  key: "akta-farger",
  name: "Äkta färger",
  bg: "#F5F0E6",
  layers: () => [
    paper("#6B5233", 0.4),
    text(ids.heading, "Rubrik", "[[latin]]", r(6, 5.5, 88, 7.4), 3, { font: GARAMOND, sizePx: 84, color: INK, italic: true, auto: true }),
    text(ids.sub, "Underrubrik", "[[view]]", r(10, 13.2, 80, 2.4), 4, { font: SANS, sizePx: 14, color: SOFT, spacing: 0.3, upper: true, auto: true }),
    anatomy(r(4, 17, 92, 66), 2, { kind: "plate", motif: "heart", motifs: PLATE_MOTIFS, look: "color", labels: "local", paper: "#F5F0E6", ink: INK, soft: SOFT, labelPt: pt(19) }),
    text(ids.name, "Namn", "Anna Lindgren", r(10, 84.6, 80, 5), 5, { font: GARAMOND, sizePx: 44, color: INK, italic: true }),
    text(ids.line, "Egen rad", "Sjuksköterska  ·  Örebro 2027", r(10, 90.8, 80, 2.4), 6, { font: SANS, sizePx: 13, color: SOFT, spacing: 0.3, upper: true }),
  ],
};

// 16. Skolplansch — loberna i färg med latinska namn, inom en dubbel ram.
const skolplansch: StyleDef = {
  key: "skolplansch",
  name: "Skolplansch",
  bg: "#F2EAD9",
  layers: () => [
    paper("#6B5233", 0.45),
    shape(ids.frame, "Ram", r(4.4, 3.3, 91.2, 93.4), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#4A3B2C" }),
    shape(ids.frame2, "Ram", r(5.3, 4, 89.4, 92), 1, { kind: "frame-rect", strokeMm: 0.25, color: "#6E5E4C" }),
    text(ids.tab, "Tavlans nummer", "Tab. VII", r(30, 6.6, 40, 2), 3, { font: GARAMOND, sizePx: 16, color: "#5A4A3A", spacing: 0.4, upper: true, bold: true }),
    text(ids.heading, "Rubrik", "[[latin]]", r(10, 9.4, 80, 6.2), 3, { font: GARAMOND, sizePx: 66, color: INK, italic: true, auto: true }),
    text(ids.sub, "Underrubrik", "[[latinview]]", r(10, 15.6, 80, 2.6), 4, { font: GARAMOND, sizePx: 21, color: "#5A4A3A", italic: true, auto: true }),
    anatomy(r(8, 20, 84, 61), 2, { kind: "plate", motif: "brain", motifs: PLATE_MOTIFS, look: "color", lobes: true, labels: "latin", paper: "#F2EAD9", ink: INK, soft: SOFT, labelPt: pt(18) }),
    text(ids.name, "Namn", "Sara Lindgren", r(12, 84.2, 76, 4.6), 5, { font: GARAMOND, sizePx: 40, color: INK, italic: true }),
    text(ids.line, "Egen rad", "Specialist i neurologi  ·  Örebro 2027", r(12, 89.6, 76, 2.2), 6, { font: SANS, sizePx: 12, color: SOFT, spacing: 0.3, upper: true }),
  ],
};

// 3. Anatomibok — kopparstick med latinska namn och Ex libris.
const anatomibok: StyleDef = {
  key: "anatomibok",
  name: "Anatomibok",
  bg: "#F3EBDC",
  layers: () => [
    paper("#6B5233", 0.5),
    text(ids.tab, "Tavlans nummer", "Tab. IV", r(30, 5, 40, 2.2), 3, { font: GARAMOND, sizePx: 17, color: "#5A4A3A", spacing: 0.4, upper: true, bold: true }),
    text(ids.heading, "Rubrik", "[[latin]]", r(10, 7.6, 80, 6.2), 3, { font: GARAMOND, sizePx: 64, color: INK, italic: true, auto: true }),
    text(ids.sub, "Underrubrik", "[[latinview]]", r(10, 13.6, 80, 2.6), 4, { font: GARAMOND, sizePx: 22, color: "#5A4A3A", italic: true, auto: true }),
    anatomy(r(5, 18, 90, 67), 2, { kind: "plate", motif: "hand", motifs: ["hand", "heart", "brain", "lungs", "teeth"], look: "vintage", labels: "latin", paper: "#F8F1E2", ink: INK, soft: SOFT, labelPt: pt(20) }),
    text(ids.name, "Namn", "Ex libris  Sara Lindgren", r(10, 87.4, 80, 3.8), 5, { font: GARAMOND, sizePx: 30, color: INK, italic: true }),
    text(ids.line, "Egen rad", "Läkarexamen  ·  Örebro 2027", r(10, 91.6, 80, 2.2), 6, { font: GARAMOND, sizePx: 17, color: "#5A4A3A", spacing: 0.3, upper: true, bold: true }),
  ],
};

// 5. Ritning — vitt på blått med ritningshuvud.
const BLUE = "#1E4A73";
const WHITE = "#F0F6FA";
const ritning: StyleDef = {
  key: "ritning",
  name: "Ritning",
  bg: BLUE,
  layers: () => [
    backdrop({ kind: "grid", color: "#FFFFFF", opacity: 0.1, spacingMm: 10 }),
    shape(ids.frame, "Ram", r(3.8, 2.8, 92.4, 94.4), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#DDE8F1" }),
    shape(ids.frame2, "Ram", r(4.7, 3.5, 90.6, 93), 1, { kind: "frame-rect", strokeMm: 0.25, color: "#C9D9E6" }),
    anatomy(r(8, 6.5, 84, 63), 2, { kind: "plate", motif: "lungs", motifs: PLATE_MOTIFS, look: "blueprint", labels: "none", labelChoice: false, paper: BLUE, ink: WHITE, soft: "#C9D9E6" }),
    shape(ids.box, "Ritningshuvud", r(52, 73, 40, 19), 1, { kind: "frame-rect", strokeMm: 0.35, color: "#DDE8F1" }),
    text(ids.heading, "Rubrik", "[[latin]]", r(54, 74.4, 36, 3), 3, { font: MONO, sizePx: 22, color: WHITE, spacing: 0.12, upper: true, bold: true, auto: true }),
    text(ids.sub, "Underrubrik", "[[latinview]]", r(54, 77.8, 36, 2.6), 4, { font: GARAMOND, sizePx: 19, color: WHITE, italic: true, auto: true }),
    text(ids.name, "Namn", "Erik Lindgren", r(54, 81.8, 36, 2.6), 5, { font: MONO, sizePx: 15, color: WHITE, upper: true, bold: true }),
    text(ids.line, "Egen rad", "Specialist i lungmedicin", r(54, 84.8, 36, 2.2), 6, { font: MONO, sizePx: 12, color: "#C9D9E6" }),
    text(ids.line2, "Ort och år", "Örebro 2027  ·  Blad 1/1", r(54, 88.2, 36, 2.2), 7, { font: MONO, sizePx: 13, color: WHITE, upper: true }),
  ],
};

// 19. Medaljong — motivet i en cirkel med text längs kanten.
const medaljong: StyleDef = {
  key: "medaljong",
  name: "Medaljong",
  bg: "#F4EEE3",
  layers: () => [
    paper("#6B5233", 0.32),
    anatomy(r(10, 11, 80, 60), 2, {
      kind: "plate",
      medallion: true,
      motif: "heart",
      motifs: ["heart", "brain", "lungs"],
      look: "color",
      lobes: true,
      labels: "none",
      labelChoice: false,
      ringTop: "[[latin]]  ·  Anna Lindgren  ·  MMXXVII",
      ringBottom: "Örebro",
      paper: "#F4EEE3",
      ink: INK,
      labelPt: pt(16),
    }),
    text(ids.heading, "Rubrik", "Med hjärtat på rätt ställe", r(8, 75.5, 84, 5), 3, { font: GARAMOND, sizePx: 44, color: INK, italic: true }),
    text(ids.line, "Egen rad", "Anna Lindgren  ·  Sjuksköterska sedan 2027", r(10, 82, 80, 2.2), 6, { font: SANS, sizePx: 12, color: SOFT, spacing: 0.3, upper: true }),
  ],
};

// 17. Tandkarta — de permanenta tänderna med FDI-nummer och namnet mellan käkarna.
const NAVY = "#22344F";
const tandkarta: StyleDef = {
  key: "tandkarta",
  name: "Tandkarta",
  bg: "#F5F1EA",
  layers: () => [
    paper("#5E6A78", 0.22),
    text(ids.heading, "Rubrik", "[[latinview]]", r(10, 5.5, 80, 5), 3, { font: GARAMOND, sizePx: 44, color: NAVY, italic: true, auto: true }),
    anatomy(r(14, 12, 72, 81), 2, { kind: "plate", motif: "teeth", motifs: ["teeth"], look: "line", labels: "latin", labelChoice: false, paper: "#F5F1EA", ink: NAVY, soft: "#5E6A78", labelPt: pt(17) }),
    text(ids.name, "Namn", "Sara Lindgren", r(27, 47.4, 46, 5), 4, { font: GARAMOND, sizePx: 46, color: NAVY, italic: true }),
    text(ids.line, "Egen rad", "Leg. tandläkare  ·  2027", r(27, 53.2, 46, 2.2), 5, { font: SANS, sizePx: 12, color: "#4C5E78", spacing: 0.3, upper: true }),
    text(ids.left, "Vänster kant", "Dexter", r(4.5, 51.2, 10, 1.8), 6, { font: SANS, sizePx: 11, color: "#7A8696", spacing: 0.3, upper: true, bold: true }),
    text(ids.right, "Höger kant", "Sinister", r(85.5, 51.2, 10, 1.8), 6, { font: SANS, sizePx: 11, color: "#7A8696", spacing: 0.3, upper: true, bold: true }),
  ],
};

// 18. Samling — sex motiv i rutnät.
const samling: StyleDef = {
  key: "samling",
  name: "Samling",
  bg: "#F1E8D6",
  layers: () => [
    paper("#6B5233", 0.5),
    shape(ids.frame, "Ram", r(4, 3, 92, 94), 1, { kind: "frame-rect", strokeMm: 0.6, color: "#4A3B2C" }),
    text(ids.heading, "Rubrik", "Collectio anatomica", r(10, 5.5, 80, 6.2), 3, { font: GARAMOND, sizePx: 58, color: INK, italic: true }),
    text(ids.sub, "Underrubrik", "Ur Sara Lindgrens samling  ·  2027", r(10, 12, 80, 2.2), 4, { font: SANS, sizePx: 12, color: SOFT, spacing: 0.3, upper: true }),
    anatomy(r(8, 16, 84, 77), 2, { kind: "collection", labelChoice: false, labels: "none", paper: "#F1E8D6", ink: INK, soft: SOFT, labelPt: pt(19) }),
  ],
};

export const PLATE_STYLES: StyleDef[] = [aktaFarger, skolplansch, anatomibok, ritning, medaljong, tandkarta, samling];

// ============================================================ Röntgentavla

const FILM = "#0A0D0F";
const FILM_TEXT = "#EEF3F5";
const FILM_SOFT = "#B4C6CE";
const filmGrain = () => paper("#9FB6C2", 0.3);

// 1. Handen — en hand med text i hörnen som på en röntgenbild.
const handen: StyleDef = {
  key: "handen",
  name: "Handen",
  bg: FILM,
  layers: (o) =>
    o === "portrait"
      ? [
          filmGrain(),
          anatomy(r(6, 6, 88, 76), 2, { kind: "xray", arrangement: "one", people: [{ name: "Elsa Lindgren", age: 7, female: true }], paper: FILM, ink: FILM_TEXT, soft: FILM_SOFT, monoPt: pt(15) }),
          text(ids.name, "Namn", "Elsa", r(10, 84, 80, 6), 3, { font: GARAMOND, sizePx: 72, color: FILM_TEXT, italic: true }),
          text(ids.line, "Egen rad", "Sju år och tre månader", r(10, 90.6, 80, 2.4), 4, { font: SANS, sizePx: 13, color: FILM_SOFT, spacing: 0.3, upper: true }),
        ]
      : [
          filmGrain(),
          anatomy(r(5, 6, 52, 88), 2, { kind: "xray", arrangement: "one", people: [{ name: "Elsa Lindgren", age: 7, female: true }], paper: FILM, ink: FILM_TEXT, soft: FILM_SOFT, monoPt: pt(15) }),
          text(ids.name, "Namn", "Elsa", r(60, 40, 34, 10), 3, { font: GARAMOND, sizePx: 72, color: FILM_TEXT, italic: true }),
          text(ids.line, "Egen rad", "Sju år och tre månader", r(60, 52, 34, 3), 4, { font: SANS, sizePx: 13, color: FILM_SOFT, spacing: 0.3, upper: true }),
        ],
};

// 2. Familjens händer — en hand per person med rätt benålder.
const FAMILY = [
  { name: "Erik", age: 38 },
  { name: "Sara", age: 36, female: true },
  { name: "Elsa", age: 9, female: true },
  { name: "Noah", age: 4 },
];
const familjensHander: StyleDef = {
  key: "familjens-hander",
  name: "Familjens händer",
  bg: FILM,
  layers: (o) => {
    const a = (rect: Rect) => anatomy(rect, 2, { kind: "xray", arrangement: "row", people: FAMILY, maxPeople: 6, paper: FILM, ink: FILM_TEXT, soft: FILM_SOFT, nameFont: GARAMOND, namePt: pt(30), monoPt: pt(12) });
    return o === "portrait"
      ? [
          filmGrain(),
          text(ids.heading, "Rubrik", "Familjens händer", r(8, 5.5, 84, 6.4), 3, { font: GARAMOND, sizePx: 64, color: FILM_TEXT, italic: true }),
          a(r(5, 14, 90, 70)),
          text(ids.line, "Egen rad", "Familjen Lindgren  ·  Örebro 2027", r(10, 88.5, 80, 2.4), 4, { font: SANS, sizePx: 13, color: FILM_SOFT, spacing: 0.3, upper: true }),
        ]
      : [
          filmGrain(),
          text(ids.heading, "Rubrik", "Familjens händer", r(10, 6, 80, 8.6), 3, { font: GARAMOND, sizePx: 64, color: FILM_TEXT, italic: true }),
          a(r(5, 17, 90, 68)),
          text(ids.line, "Egen rad", "Familjen Lindgren  ·  Örebro 2027", r(10, 88.4, 80, 3.2), 4, { font: SANS, sizePx: 13, color: FILM_SOFT, spacing: 0.3, upper: true }),
        ];
  },
};

// 14. Hej, lilla du — förälderns och den nyföddas händer mot varandra.
const hejLillaDu: StyleDef = {
  key: "hej-lilla-du",
  name: "Hej, lilla du",
  bg: FILM,
  prefer: "landscape",
  layers: (o) => {
    const a = (rect: Rect) => anatomy(rect, 2, { kind: "xray", arrangement: "reach", people: [{ name: "Erik", age: 34 }, { name: "Elsa", age: 0.04, female: true }], paper: FILM, ink: FILM_TEXT, soft: FILM_SOFT });
    return o === "landscape"
      ? [
          filmGrain(),
          a(r(4, 6, 92, 66)),
          text(ids.heading, "Rubrik", "Hej, lilla du", r(10, 75, 80, 8.6), 3, { font: GARAMOND, sizePx: 70, color: FILM_TEXT, italic: true }),
          text(ids.line, "Egen rad", "Pappa Erik 34 år  ·  Elsa 2 veckor  ·  oktober 2026", r(10, 86.6, 80, 3), 4, { font: SANS, sizePx: 13, color: FILM_SOFT, spacing: 0.3, upper: true }),
        ]
      : [
          filmGrain(),
          a(r(4, 22, 92, 42)),
          text(ids.heading, "Rubrik", "Hej, lilla du", r(10, 70, 80, 6.4), 3, { font: GARAMOND, sizePx: 70, color: FILM_TEXT, italic: true }),
          text(ids.line, "Egen rad", "Pappa Erik 34 år  ·  Elsa 2 veckor  ·  oktober 2026", r(8, 78, 84, 2.4), 4, { font: SANS, sizePx: 12, color: FILM_SOFT, spacing: 0.25, upper: true }),
        ];
  },
};

// 20. Liggande med text — handen på film till vänster, texten på ljust papper.
const liggande: StyleDef = {
  key: "liggande-med-text",
  name: "Liggande med text",
  bg: "#F4EFE6",
  prefer: "landscape",
  layers: (o) => {
    const a = (rect: Rect) =>
      anatomy(rect, 2, { kind: "xray", arrangement: "one", xrayText: false, filmFill: true, leftHand: true, people: [{ name: "Elsa", age: 7, female: true }], paper: FILM, ink: FILM_TEXT, soft: FILM_SOFT, monoPt: pt(14) });
    return o === "landscape"
      ? [
          a(r(0, 0, 50, 100)),
          text(ids.name, "Namn", "Elsa", r(54, 30, 42, 14), 3, { font: GARAMOND, sizePx: 110, color: INK, italic: true }),
          text(ids.sub, "Underrubrik", "7 år", r(54, 46, 42, 3), 4, { font: SANS, sizePx: 16, color: SOFT, spacing: 0.36, upper: true }),
          text(ids.line, "Egen rad", "Hand PA  ·  vänster", r(54, 53, 42, 2.6), 5, { font: MONO, sizePx: 14, color: "#5A6A72", upper: true }),
          text(ids.line2, "Ort och år", "Örebro  ·  2027", r(54, 86, 42, 3.4), 6, { font: GARAMOND, sizePx: 24, color: "#5A4A3A", italic: true }),
        ]
      : [
          a(r(0, 0, 100, 62)),
          text(ids.name, "Namn", "Elsa", r(10, 66.5, 80, 9.6), 3, { font: GARAMOND, sizePx: 110, color: INK, italic: true }),
          text(ids.sub, "Underrubrik", "7 år", r(10, 77, 80, 2.6), 4, { font: SANS, sizePx: 16, color: SOFT, spacing: 0.36, upper: true }),
          text(ids.line, "Egen rad", "Hand PA  ·  vänster", r(10, 81.4, 80, 2.2), 5, { font: MONO, sizePx: 14, color: "#5A6A72", upper: true }),
          text(ids.line2, "Ort och år", "Örebro  ·  2027", r(10, 88.6, 80, 3), 6, { font: GARAMOND, sizePx: 24, color: "#5A4A3A", italic: true }),
        ];
  },
};

export const XRAY_STYLES: StyleDef[] = [handen, familjensHander, hejLillaDu, liggande];

// ============================================================ Iristavla

const BLACK = "#060606";
const EYE_TEXT = "#F1ECE4";
const EYE_SOFT = "#C9BEB0";

// Ett öga — ett stort öga med namnet under.
const ettOga: StyleDef = {
  key: "ett-oga",
  name: "Ett öga",
  bg: BLACK,
  layers: () => [
    anatomy(r(8, 12, 84, 63), 2, { kind: "iris", arrangement: "one", people: [{ name: "Elsa", eye: "blue" }], look: "color", ink: EYE_TEXT, soft: EYE_SOFT }),
    text(ids.name, "Namn", "Elsa", r(10, 79, 80, 7), 3, { font: GARAMOND, sizePx: 80, color: EYE_TEXT, italic: true }),
    text(ids.line, "Egen rad", "Blå ögon  ·  2027", r(10, 87.6, 80, 2.4), 4, { font: SANS, sizePx: 13, color: EYE_SOFT, spacing: 0.34, upper: true }),
  ],
};

// 11. Två blickar — parets ögon som flyter ihop.
const tvaBlickar: StyleDef = {
  key: "tva-blickar",
  name: "Två blickar",
  bg: "#050505",
  layers: () => [
    text(ids.top, "Rad överst", "Två blickar, en riktning", r(10, 13.5, 80, 3.4), 3, { font: GARAMOND, sizePx: 28, color: EYE_SOFT, italic: true }),
    anatomy(r(4, 21, 92, 47), 2, { kind: "iris", arrangement: "duo", people: [{ name: "Anna", eye: "blue" }, { name: "Erik", eye: "green" }], look: "color", ink: EYE_TEXT, soft: EYE_SOFT }),
    text(ids.name, "Namn", "Anna & Erik", r(8, 71, 84, 7.4), 4, { font: GARAMOND, sizePx: 86, color: EYE_TEXT, italic: true }),
    text(ids.line, "Egen rad", "Gifta 14 juni 2027", r(10, 80.2, 80, 2.4), 5, { font: SANS, sizePx: 14, color: EYE_SOFT, spacing: 0.34, upper: true }),
  ],
};

// 10. Familjens ögon — upp till sex ögon med namn och ögonfärg.
const familjensOgon: StyleDef = {
  key: "familjens-ogon",
  name: "Familjens ögon",
  bg: BLACK,
  layers: () => [
    text(ids.heading, "Rubrik", "Familjens ögon", r(8, 5.5, 84, 7), 3, { font: GARAMOND, sizePx: 78, color: EYE_TEXT, italic: true }),
    text(ids.sub, "Underrubrik", "Fyra blickar, en familj", r(10, 13.6, 80, 2.2), 4, { font: SANS, sizePx: 13, color: EYE_SOFT, spacing: 0.34, upper: true }),
    anatomy(r(6, 18.5, 88, 67), 2, {
      kind: "iris",
      arrangement: "grid",
      maxPeople: 6,
      people: [
        { name: "Erik", eye: "blue" },
        { name: "Sara", eye: "brown" },
        { name: "Elsa", eye: "green" },
        { name: "Noah", eye: "hazel" },
      ],
      look: "color",
      ink: EYE_TEXT,
      soft: EYE_SOFT,
      namePt: pt(34),
      monoPt: pt(11),
      monoFont: SANS,
    }),
    text(ids.line, "Egen rad", "Hemma i Örebro  ·  2027", r(10, 88.6, 80, 3), 5, { font: GARAMOND, sizePx: 24, color: EYE_SOFT, italic: true }),
  ],
};

export const IRIS_STYLES: StyleDef[] = [ettOga, tvaBlickar, familjensOgon];

// ============================================================ Hjärtslag

// 13. Hjärtslag — en röd EKG-linje som blir ett hjärta.
const hjartslag: StyleDef = {
  key: "hjartslag",
  name: "Hjärtslag",
  bg: "#F7F0E8",
  layers: () => [
    paper("#6B5233", 0.28),
    text(ids.top, "Rad överst", "Våra hjärtan slår i samma takt", r(8, 25.5, 84, 4), 3, { font: GARAMOND, sizePx: 32, color: "#5A4A3A", italic: true }),
    anatomy(r(4, 33, 92, 22), 2, { kind: "ecg", ecg: "line", bpm: 64, heartAt: 0.66, accent: "#B0302A" }),
    text(ids.name, "Namn", "Anna & Erik", r(8, 63, 84, 8.6), 4, { font: GARAMOND, sizePx: 92, color: INK, italic: true }),
    text(ids.line, "Egen rad", "14 juni 2027", r(10, 73.2, 80, 2.4), 5, { font: SANS, sizePx: 15, color: "#8A4A40", spacing: 0.36, upper: true }),
  ],
};

// 12. Första hjärtslaget — EKG-remsa med bebisens puls.
const forstaHjartslaget: StyleDef = {
  key: "forsta-hjartslaget",
  name: "Första hjärtslaget",
  bg: "#F7F2EA",
  layers: () => [
    paper("#6B5233", 0.3),
    text(ids.name, "Namn", "Elsa", r(10, 11, 80, 11), 3, { font: GARAMOND, sizePx: 120, color: INK, italic: true }),
    text(ids.sub, "Underrubrik", "Ditt första hjärtslag", r(10, 24.2, 80, 2.4), 4, { font: SANS, sizePx: 15, color: "#7A5A4A", spacing: 0.34, upper: true }),
    anatomy(r(6, 32, 88, 25), 2, { kind: "ecg", ecg: "strip", bpm: 158, ink: "#1E1A18", accent: "#8A4A40", monoPt: pt(13) }),
    text(ids.line2, "Vecka och datum", "Vecka 12  ·  3 mars 2026", r(10, 58.6, 80, 2.2), 5, { font: MONO, sizePx: 13, color: "#8A4A40", upper: true }),
    text(ids.top, "Hälsning", "Välkommen till världen, född 14 september 2026", r(8, 74.5, 84, 4), 6, { font: GARAMOND, sizePx: 30, color: "#4A3A30", italic: true }),
    text(ids.line, "Egen rad", "Mamma Sara och pappa Erik", r(10, 84, 80, 2.2), 7, { font: SANS, sizePx: 12, color: "#7A5A4A", spacing: 0.3, upper: true }),
  ],
};

export const HEARTBEAT_STYLES: StyleDef[] = [hjartslag, forstaHjartslaget];

// ============================================================ Egna ord

const OWN = { labelFont: CAVEAT, labelWeight: 500, labelItalic: false, labels: "own" as const, labelChoice: false, motifs: ["brain", "heart"] as AnatomyDefaults["motifs"] };

// 15. Pappas hjärna — hjärnan med egna etiketter.
const pappasHjarna: StyleDef = {
  key: "pappas-hjarna",
  name: "Pappas hjärna",
  bg: "#F6F0E6",
  layers: () => [
    paper("#6B5233", 0.3),
    text(ids.heading, "Rubrik", "Pappas hjärna", r(8, 5.5, 84, 7.6), 3, { font: GARAMOND, sizePx: 82, color: INK, italic: true }),
    text(ids.sub, "Underrubrik", "Ett tvärsnitt av allt han tänker på", r(8, 15, 84, 2.4), 4, { font: SANS, sizePx: 13, color: "#7A5A4A", spacing: 0.3, upper: true }),
    anatomy(r(4, 21, 92, 64), 2, { kind: "plate", motif: "brain", look: "color", paper: "#F6F0E6", ink: INK, soft: "#5A3A2A", labelPt: pt(30), ...OWN }),
    text(ids.line, "Egen rad", "Med kärlek från Elsa och Noah  ·  Fars dag 2027", r(8, 89.5, 84, 3), 5, { font: GARAMOND, sizePx: 25, color: "#5A4A3A", italic: true }),
  ],
};

// 8. Mammas hjärta — hjärtat med egna etiketter.
const mammasHjarta: StyleDef = {
  key: "mammas-hjarta",
  name: "Mammas hjärta",
  bg: "#F7F0E8",
  layers: () => [
    paper("#6B5233", 0.35),
    text(ids.heading, "Rubrik", "Mammas hjärta", r(8, 5.5, 84, 7.4), 3, { font: GARAMOND, sizePx: 76, color: "#3B2A1E", italic: true }),
    text(ids.sub, "Underrubrik", "Med plats för oss alla", r(8, 14.6, 84, 2.4), 4, { font: SANS, sizePx: 14, color: "#7A6452", spacing: 0.3, upper: true }),
    anatomy(r(4, 20, 92, 66), 2, { kind: "plate", motif: "heart", look: "vintage", paper: "#F7F0E8", ink: "#3B2A1E", soft: "#5A3A2A", labelPt: pt(30), ...OWN }),
    text(ids.line, "Egen rad", "Elsa och Noah  ·  Mors dag 2027", r(8, 89.5, 84, 3), 5, { font: GARAMOND, sizePx: 26, color: "#5A4A3A", italic: true }),
  ],
};

export const OWN_WORDS_STYLES: StyleDef[] = [mammasHjarta, pappasHjarna];

// ============================================================ Examen och disputation

const GOLD = "#C9A44E";

// 6. Examen — guldkrans kring ett motiv.
const examen: StyleDef = {
  key: "examen",
  name: "Examen",
  bg: "#F6F1E7",
  layers: () => [
    paper("#6B5233", 0.35),
    anatomy(r(14, 7, 72, 54), 2, { kind: "wreath", motif: "heart", motifs: ["heart", "brain", "lungs", "hand", "teeth", "iris"], allowNoMotif: true, accent: GOLD, ink: "#6E5420", paper: "#F6F1E7", people: [{ eye: "blue" }] }),
    text(ids.name, "Namn", "Sara Lindgren", r(6, 62.5, 88, 7.6), 3, { font: GARAMOND, sizePx: 82, color: INK, italic: true }),
    text(ids.sub, "Examen", "Läkarexamen", r(10, 71.2, 80, 2.8), 4, { font: SANS, sizePx: 18, color: "#7A5A1E", spacing: 0.42, upper: true }),
    text(ids.line, "Egen rad", "Örebro  ·  juni 2027", r(10, 74.8, 80, 3), 5, { font: GARAMOND, sizePx: 24, color: "#5A4A3A", italic: true }),
    text(ids.line2, "Motto", "Salus aegroti suprema lex", r(10, 86.2, 80, 3), 6, { font: GARAMOND, sizePx: 22, color: "#5A4A3A", italic: true }),
  ],
};

// 7. Spikbladet — avhandlingens spikblad uppspikat.
const spikbladet: StyleDef = {
  key: "spikbladet",
  name: "Spikbladet",
  bg: "#E9E1D3",
  layers: () => {
    const sheet = (id: string, name: string, value: string, y: number, h: number, z: number, o: TextOpts) => text(id, name, value, r(23, y, 54, h), z, o);
    const quiet = "#4A4038";
    return [
      paper("#5E4B37", 0.55),
      anatomy(r(18, 7, 64, 66), 2, { kind: "thesis", accent: GOLD }),
      sheet("an-t1", "Avhandling", "Akademisk avhandling", 14.5, 2, 3, { font: SANS, sizePx: 13, color: "#5A4E44", spacing: 0.36, upper: true, bold: true }),
      sheet("an-t2", "Examen", "som för avläggande av medicine doktorsexamen", 17.6, 2.4, 4, { font: GARAMOND, sizePx: 19, color: quiet, italic: true }),
      sheet("an-t3", "Försvaras", "kommer att offentligen försvaras", 20, 2.4, 5, { font: GARAMOND, sizePx: 19, color: quiet, italic: true }),
      sheet("an-t4", "Titel", "Om hjärtats rytm", 25, 4.8, 6, { font: GARAMOND, sizePx: 46, color: "#24201C", bold: true }),
      sheet("an-t5", "Titel, rad 2", "och sömnens betydelse", 29.6, 4.8, 7, { font: GARAMOND, sizePx: 46, color: "#24201C", bold: true }),
      sheet("an-t6", "Undertitel", "Kliniska studier i en svensk kohort", 34.8, 2.6, 8, { font: GARAMOND, sizePx: 21, color: quiet, italic: true }),
      sheet("an-t7", "av", "av", 39.6, 2, 9, { font: GARAMOND, sizePx: 18, color: "#5A4E44", italic: true }),
      sheet("an-t8", "Namn på bladet", "Erik Lindgren", 42.2, 2.8, 10, { font: SANS, sizePx: 22, color: "#24201C", spacing: 0.22, upper: true, bold: true }),
      sheet("an-t9", "Tid", "Fredagen den 11 juni 2027, kl. 13.00", 48, 2.4, 11, { font: GARAMOND, sizePx: 20, color: "#3A332D" }),
      sheet("an-t10", "Plats", "Hörsal C1, Örebro", 50.6, 2.4, 12, { font: GARAMOND, sizePx: 20, color: "#3A332D" }),
      sheet("an-t11", "Opponent", "Opponent: Professor Anna Berg", 54.4, 2.2, 13, { font: GARAMOND, sizePx: 18, color: quiet, italic: true }),
      sheet("an-t12", "Handledare", "Huvudhandledare: Docent Lars Ek", 56.8, 2.2, 14, { font: GARAMOND, sizePx: 18, color: quiet, italic: true }),
      text(ids.name, "Namn", "Erik Lindgren, med. dr", r(8, 80.4, 84, 4.6), 15, { font: GARAMOND, sizePx: 46, color: "#24201C", italic: true }),
      text(ids.line, "Egen rad", "Spikad 21 maj  ·  Disputerade 11 juni 2027", r(8, 86.4, 84, 2.2), 16, { font: SANS, sizePx: 13, color: "#5A4E44", spacing: 0.28, upper: true }),
    ];
  },
};

// 9. Doktorshatten — hatt och krans i guld på svart.
const doktorshatten: StyleDef = {
  key: "doktorshatten",
  name: "Doktorshatten",
  bg: "#141519",
  layers: () => [
    paper(GOLD, 0.25),
    anatomy(r(10, 6, 80, 53), 2, { kind: "hat", accent: GOLD }),
    text(ids.top, "Titel före namnet", "Dr. med.", r(10, 61.5, 80, 3.4), 3, { font: GARAMOND, sizePx: 30, color: "#E6D6AA", italic: true }),
    text(ids.name, "Namn", "Erik Lindgren", r(6, 66, 88, 7.6), 4, { font: GARAMOND, sizePx: 80, color: "#D4B062", italic: true }),
    text(ids.sub, "Examen", "Medicine doktor  ·  Örebro universitet", r(10, 75.2, 80, 2.4), 5, { font: SANS, sizePx: 14, color: "#C9B98F", spacing: 0.3, upper: true }),
    text(ids.line, "Egen rad", "Promoverad 1 oktober 2027", r(10, 79.4, 80, 3.2), 6, { font: GARAMOND, sizePx: 26, color: "#E6D6AA", italic: true }),
  ],
};

export const ACADEMIC_STYLES: StyleDef[] = [examen, spikbladet, doktorshatten];

// ============================================================ gemensamt

function layout(o: O, s: StyleDef): OrientationLayout {
  return {
    aspect: o === "portrait" ? "3:4" : "4:3",
    background: { color: s.bg },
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

/** Anatomisk plansch: ett motiv med etiketter i sju stilar. */
export const applyAnatomyPlateSeed = (base: Template) => apply(base, PLATE_STYLES, "an-plansch", ["portrait"], "portrait");
/** Röntgentavla: händerna som röntgenbilder, stående och liggande. */
export const applyXraySeed = (base: Template) => apply(base, XRAY_STYLES, "an-rontgen", ["portrait", "landscape"], "portrait");
/** Iristavla: ett öga, två blickar eller familjens ögon. */
export const applyIrisSeed = (base: Template) => apply(base, IRIS_STYLES, "an-iris", ["portrait"], "portrait");
/** Hjärtslag: EKG-linjen med hjärta eller bebisens första hjärtslag. */
export const applyHeartbeatSeed = (base: Template) => apply(base, HEARTBEAT_STYLES, "an-hjartslag", ["portrait"], "portrait");
/** Egna ord: hjärnan eller hjärtat med egna etiketter. */
export const applyOwnWordsSeed = (base: Template) => apply(base, OWN_WORDS_STYLES, "an-egna-ord", ["portrait"], "portrait");
/** Examenstavla: kransen först, sedan spikbladet och doktorshatten. */
export const applyAcademicSeed = (base: Template) => apply(base, ACADEMIC_STYLES, "an-examen", ["portrait"], "portrait");
/** Disputationstavla: samma tre stilar med spikbladet och doktorshatten först. */
export const DISPUTATION_STYLES: StyleDef[] = [spikbladet, doktorshatten, examen];
export const applyDisputationSeed = (base: Template) => apply(base, DISPUTATION_STYLES, "an-disputation", ["portrait"], "portrait");

export const ANATOMY_SEEDS = {
  anatomyPlate: { label: "Anatomisk plansch", hint: "Hjärtat, hjärnan, lungorna, handen eller tänderna med namn, sju stilar", apply: applyAnatomyPlateSeed, styles: PLATE_STYLES },
  xray: { label: "Röntgentavla", hint: "Händerna som röntgenbilder med rätt benålder, fyra stilar", apply: applyXraySeed, styles: XRAY_STYLES },
  iris: { label: "Iristavla", hint: "Ett öga, två blickar eller familjens ögon, tre stilar", apply: applyIrisSeed, styles: IRIS_STYLES },
  heartbeat: { label: "Hjärtslag", hint: "EKG-linje med hjärta eller bebisens första hjärtslag, två stilar", apply: applyHeartbeatSeed, styles: HEARTBEAT_STYLES },
  ownWords: { label: "Mammas hjärta och pappas hjärna", hint: "Hjärtat eller hjärnan med egna ord, två stilar", apply: applyOwnWordsSeed, styles: OWN_WORDS_STYLES },
  academic: { label: "Examenstavla", hint: "Lagerkransen med motiv, spikbladet och doktorshatten, tre stilar", apply: applyAcademicSeed, styles: ACADEMIC_STYLES },
  disputation: { label: "Disputationstavla", hint: "Spikbladet, doktorshatten och lagerkransen, tre stilar", apply: applyDisputationSeed, styles: DISPUTATION_STYLES },
} as const;
export type AnatomySeedKey = keyof typeof ANATOMY_SEEDS;
