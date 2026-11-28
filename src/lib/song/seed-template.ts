// Färdig startmall för låttavlorna ("Skapa mall" → Startmall: Låttavla).
//
// EN mall bär båda produkterna: Vår låt (ljudvågsstilar) och Låttext-tavla
// (låttextstilar, läses via SONG_TEMPLATE_ALIASES). Läget avgörs av stilen:
// en stil med lyrics-lager är låttext, en med waveform-lager är ljudvåg.
//
// Alla stilar delar lager-id, så kundens låt, namn, datum och egen rad följer
// med vid byte av stil och läge. Allt hålls inom 8 % säkerhetsmarginal.
// Texterna skrivs på svenska; översättningar ligger i
// src/i18n/template-strings (en/da/fi).
import {
  defaultLocks,
  type LyricsDefaults,
  type OrientationLayout,
  type Template,
  type TemplateLayer,
  type WaveformDefaults,
} from "@/lib/template-schema";

export const SONG_LAYER_IDS = {
  wave: "song-wave",
  lyrics: "song-lyrics",
  title: "song-title",
  artist: "song-artist",
  names: "song-names",
  date: "song-date",
  custom: "song-custom",
} as const;

type Rect = { xPct: number; yPct: number; wPct: number; hPct: number };
type O = "portrait" | "landscape";

interface Palette {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
}

const BOLD = [{ start: 0, end: 200, bold: true }];
const ids = SONG_LAYER_IDS;

interface TextOpts {
  sizePt: number;
  color: string;
  font: string;
  align?: "left" | "center" | "right";
  spacing?: number;
  bold?: boolean;
  lineHeight?: number;
}

/** Titel/artist: fylls från låtpanelen (inte textpanelen). */
function songText(id: string, name: string, field: "title" | "artist", text: string, rect: Rect, z: number, o: TextOpts): TemplateLayer {
  return {
    id,
    name,
    type: "text",
    ...rect,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: true }),
    defaults: {
      text,
      font: o.font,
      fontSizePt: o.sizePt,
      align: o.align ?? "center",
      valign: "middle",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.lineHeight ? { lineHeight: o.lineHeight } : {}),
      ...(o.bold ? { spans: BOLD } : {}),
      // Låttitlar kan vara långa: krymp till en rad i stället för att radbryta.
      fitWidth: true,
      songField: field,
    },
  };
}

/** Kundens egna rader (namn, datum, egen rad) — skrivs i textpanelen och kan döljas. */
function ownText(id: string, name: string, text: string, rect: Rect, z: number, o: TextOpts & { hidden?: boolean }): TemplateLayer {
  return {
    id,
    name,
    type: "text",
    ...rect,
    rotation: 0,
    zIndex: z,
    locks: defaultLocks({ content: false, visibility: false }),
    ...(o.hidden ? { hiddenByDefault: true } : {}),
    defaults: {
      text,
      font: o.font,
      fontSizePt: o.sizePt,
      align: o.align ?? "center",
      valign: "middle",
      color: o.color,
      letterSpacingEm: o.spacing ?? 0,
      ...(o.bold ? { spans: BOLD } : {}),
      fitWidth: true,
    },
  };
}

function waveLayer(rect: Rect, d: Partial<WaveformDefaults> & Pick<WaveformDefaults, "style" | "color">): TemplateLayer {
  return {
    id: ids.wave,
    name: "Ljudvåg",
    type: "waveform",
    ...rect,
    rotation: 0,
    zIndex: 5,
    locks: defaultLocks({ content: true }),
    defaults: {
      bars: 96,
      gapRatio: 0.45,
      minHeightPct: 0.06,
      roundCaps: true,
      innerRadiusPct: 0.42,
      progress: 0.38,
      showControls: true,
      ...d,
    } as WaveformDefaults,
  };
}

function lyricsLayer(rect: Rect, d: Partial<LyricsDefaults> & Pick<LyricsDefaults, "style" | "color">): TemplateLayer {
  return {
    id: ids.lyrics,
    name: "Låttext",
    type: "lyrics",
    ...rect,
    rotation: 0,
    zIndex: 5,
    locks: defaultLocks({ content: true }),
    defaults: {
      font: "Montserrat",
      maxSizePt: 14,
      minSizePt: 3.2,
      lineHeight: 1.25,
      letterSpacingEm: 0,
      uppercase: false,
      innerRadiusPct: 0.32,
      ...d,
    } as LyricsDefaults,
  };
}

/** Textblocket under (eller bredvid) motivet: titel, artist, namn, datum, egen rad. */
interface TextBlock {
  title: Rect;
  artist: Rect;
  names: Rect;
  date: Rect;
  custom: Rect;
  align: "left" | "center";
  titleFont: string;
  titlePt: number;
  titleBold?: boolean;
  namesFont: string;
  namesPt: number;
}

function texts(p: Palette, b: TextBlock): TemplateLayer[] {
  return [
    songText(ids.title, "Låttitel", "title", "Vår låt", b.title, 10, {
      font: b.titleFont, sizePt: b.titlePt, color: p.ink, align: b.align, bold: b.titleBold, lineHeight: 1.05,
    }),
    songText(ids.artist, "Artist", "artist", "Artist", b.artist, 11, {
      font: "Montserrat", sizePt: 10, color: p.muted, align: b.align, spacing: 0.22,
    }),
    ownText(ids.names, "Namn", "Anna & Erik", b.names, 12, {
      font: b.namesFont, sizePt: b.namesPt, color: p.ink, align: b.align,
    }),
    ownText(ids.date, "Datum", "12 juni 2021", b.date, 13, {
      font: "Montserrat", sizePt: 8, color: p.muted, align: b.align, spacing: 0.2,
    }),
    ownText(ids.custom, "Egen rad", "Vår första dans", b.custom, 14, {
      font: "Montserrat", sizePt: 8, color: p.muted, align: b.align, spacing: 0.2, hidden: true,
    }),
  ];
}

// Textblock under ett motiv (stående) — `top` är titelns överkant (högst 68,
// annars krockar artisten med namnraden).
function stackBelow(top: number, align: "left" | "center" = "center", x = 8, w = 84): Omit<TextBlock, "titleFont" | "titlePt" | "namesFont" | "namesPt"> {
  return {
    title: { xPct: x, yPct: top, wPct: w, hPct: 7 },
    artist: { xPct: x, yPct: top + 7.4, wPct: w, hPct: 3 },
    names: { xPct: x, yPct: 78.6, wPct: w, hPct: 5.5 },
    date: { xPct: x, yPct: 84.6, wPct: w, hPct: 2.8 },
    custom: { xPct: x, yPct: 87.8, wPct: w, hPct: 2.8 },
    align,
  };
}

// Textkolumn till höger om ett kvadratiskt motiv (liggande).
function columnRight(x = 64, w = 28): Omit<TextBlock, "titleFont" | "titlePt" | "namesFont" | "namesPt"> {
  return {
    title: { xPct: x, yPct: 30, wPct: w, hPct: 14 },
    artist: { xPct: x, yPct: 45, wPct: w, hPct: 4 },
    names: { xPct: x, yPct: 58, wPct: w, hPct: 7 },
    date: { xPct: x, yPct: 66, wPct: w, hPct: 3.6 },
    custom: { xPct: x, yPct: 70, wPct: w, hPct: 3.6 },
    align: "left",
  };
}

// Textblock under ett brett motiv (liggande).
function stackBelowWide(top: number): Omit<TextBlock, "titleFont" | "titlePt" | "namesFont" | "namesPt"> {
  return {
    title: { xPct: 8, yPct: top, wPct: 84, hPct: 9 },
    artist: { xPct: 8, yPct: top + 9.6, wPct: 84, hPct: 4 },
    names: { xPct: 8, yPct: 76, wPct: 84, hPct: 7 },
    date: { xPct: 8, yPct: 84, wPct: 84, hPct: 3.6 },
    custom: { xPct: 8, yPct: 88, wPct: 84, hPct: 3.6 },
    align: "center",
  };
}

interface StyleDef {
  key: string;
  name: string;
  palette: Palette;
  motif: (o: O, p: Palette) => TemplateLayer;
  block: (o: O) => TextBlock;
}

const ROMANTIC = { titleFont: "Playfair Display", titlePt: 30, namesFont: "Great Vibes", namesPt: 26 };
const MODERN = { titleFont: "Montserrat", titlePt: 26, titleBold: true, namesFont: "Montserrat", namesPt: 13 };

// ---------- ljudvågsstilar (Vår låt) ----------
const WAVE_STYLES: StyleDef[] = [
  {
    key: "spegel",
    name: "Spegelvåg",
    palette: { bg: "#F4F1EA", ink: "#1E1E1E", muted: "#6F6A62", accent: "#1E1E1E" },
    motif: (o, p) =>
      waveLayer(o === "portrait" ? { xPct: 8, yPct: 24, wPct: 84, hPct: 24 } : { xPct: 8, yPct: 16, wPct: 84, hPct: 30 }, {
        style: "mirror", color: p.accent, bars: 110,
      }),
    block: (o) => ({ ...(o === "portrait" ? stackBelow(55) : stackBelowWide(52)), ...ROMANTIC }),
  },
  {
    key: "hjarta",
    name: "Hjärtvåg",
    palette: { bg: "#F3E3E0", ink: "#4A2B2F", muted: "#8A6A6D", accent: "#B4535E" },
    motif: (o, p) =>
      waveLayer(o === "portrait" ? { xPct: 17, yPct: 9, wPct: 66, hPct: 49.5 } : { xPct: 8, yPct: 14, wPct: 54, hPct: 72 }, {
        style: "heart", color: p.accent, bars: 72,
      }),
    block: (o) => ({ ...(o === "portrait" ? stackBelow(62) : columnRight()), ...ROMANTIC }),
  },
  {
    key: "cirkel",
    name: "Cirkelvåg",
    palette: { bg: "#16213E", ink: "#FFFFFF", muted: "#A9B4CF", accent: "#E9D9B6" },
    motif: (o, p) =>
      waveLayer(o === "portrait" ? { xPct: 14, yPct: 8, wPct: 72, hPct: 54 } : { xPct: 8, yPct: 14, wPct: 54, hPct: 72 }, {
        style: "circle", color: p.accent, bars: 160, innerRadiusPct: 0.46, gapRatio: 0.5,
      }),
    block: (o) => ({ ...(o === "portrait" ? stackBelow(66) : columnRight(66, 26)), ...MODERN }),
  },
  {
    key: "spelare",
    name: "Spelare",
    palette: { bg: "#F4F1EA", ink: "#141414", muted: "#6B6B6B", accent: "#141414" },
    motif: (o, p) =>
      waveLayer(o === "portrait" ? { xPct: 10, yPct: 48, wPct: 80, hPct: 20 } : { xPct: 12, yPct: 40, wPct: 76, hPct: 28 }, {
        style: "player", color: p.accent, trackColor: "#C9C3B8", bars: 64, progress: 0.38, showControls: true,
        font: "Montserrat", labelSizePt: 7,
      }),
    block: (o) =>
      o === "portrait"
        ? {
            title: { xPct: 10, yPct: 34, wPct: 80, hPct: 7 },
            artist: { xPct: 10, yPct: 41.4, wPct: 80, hPct: 3 },
            names: { xPct: 10, yPct: 78.6, wPct: 80, hPct: 5.5 },
            date: { xPct: 10, yPct: 84.6, wPct: 80, hPct: 2.8 },
            custom: { xPct: 10, yPct: 87.8, wPct: 80, hPct: 2.8 },
            align: "left",
            ...MODERN,
          }
        : {
            title: { xPct: 12, yPct: 18, wPct: 76, hPct: 10 },
            artist: { xPct: 12, yPct: 29, wPct: 76, hPct: 4.4 },
            names: { xPct: 12, yPct: 76, wPct: 76, hPct: 7 },
            date: { xPct: 12, yPct: 84, wPct: 76, hPct: 3.6 },
            custom: { xPct: 12, yPct: 88, wPct: 76, hPct: 3.6 },
            align: "left",
            ...MODERN,
          },
  },
  {
    key: "staplar",
    name: "Staplar",
    palette: { bg: "#0E0E0E", ink: "#F5EBD7", muted: "#B9A98A", accent: "#E3C58F" },
    motif: (o, p) =>
      waveLayer(o === "portrait" ? { xPct: 8, yPct: 30, wPct: 84, hPct: 18 } : { xPct: 8, yPct: 20, wPct: 84, hPct: 26 }, {
        style: "bars", color: p.accent, bars: 84, gapRatio: 0.5, roundCaps: false,
      }),
    block: (o) => ({ ...(o === "portrait" ? stackBelow(55) : stackBelowWide(52)), ...MODERN }),
  },
];

// ---------- låttextstilar (Låttext-tavla) ----------
const LYRICS_STYLES: StyleDef[] = [
  {
    key: "vinyl",
    name: "Vinylskiva",
    palette: { bg: "#F4F1EA", ink: "#1E1E1E", muted: "#6F6A62", accent: "#1C1C1C" },
    motif: (o, p) =>
      lyricsLayer(o === "portrait" ? { xPct: 11.5, yPct: 7, wPct: 77, hPct: 57.75 } : { xPct: 8, yPct: 14, wPct: 54, hPct: 72 }, {
        // Texten spiralar runt en mörk etikett, som en vinylskiva. Hög
        // maxstorlek så att även korta texter fyller skivan.
        style: "spiral", color: p.ink, discColor: p.accent, holeColor: p.bg, innerRadiusPct: 0.3, maxSizePt: 20,
      }),
    block: (o) => ({ ...(o === "portrait" ? stackBelow(67) : columnRight(66, 26)), ...ROMANTIC }),
  },
  {
    key: "hjarta-text",
    name: "Hjärta av text",
    palette: { bg: "#F3E3E0", ink: "#4A2B2F", muted: "#8A6A6D", accent: "#4A2B2F" },
    motif: (o, p) =>
      lyricsLayer(o === "portrait" ? { xPct: 12.5, yPct: 7, wPct: 75, hPct: 56.25 } : { xPct: 8, yPct: 14, wPct: 54, hPct: 72 }, {
        style: "heart", color: p.accent, font: "Cormorant Garamond", maxSizePt: 18,
      }),
    block: (o) => ({ ...(o === "portrait" ? stackBelow(66) : columnRight(66, 26)), ...ROMANTIC }),
  },
  {
    key: "textblock",
    name: "Textblock",
    palette: { bg: "#16213E", ink: "#FFFFFF", muted: "#A9B4CF", accent: "#E9E4D8" },
    motif: (o, p) =>
      lyricsLayer(o === "portrait" ? { xPct: 12, yPct: 9, wPct: 76, hPct: 52 } : { xPct: 8, yPct: 10, wPct: 52, hPct: 80 }, {
        style: "block", color: p.accent, uppercase: true, letterSpacingEm: 0.04, maxSizePt: 16,
      }),
    block: (o) => ({ ...(o === "portrait" ? stackBelow(66) : columnRight(64, 28)), ...MODERN }),
  },
];

export const SONG_STYLE_KEYS = {
  wave: WAVE_STYLES.map((s) => s.key),
  lyrics: LYRICS_STYLES.map((s) => s.key),
};

function layout(o: O, s: StyleDef): OrientationLayout {
  return {
    aspect: o === "portrait" ? "3:4" : "4:3",
    background: { color: s.palette.bg },
    layers: [s.motif(o, s.palette), ...texts(s.palette, s.block(o))],
  };
}

const block = (s: StyleDef) => ({ portrait: layout("portrait", s), landscape: layout("landscape", s) });

/** Lägg låttavlornas stilar och inställningar på en mall med valda produkttyper.
 *  Första ljudvågsstilen är Standard; övriga ljudvågs- och låttextstilar blir extra stilar. */
export function applySongSeed(base: Template): Template {
  const [standard, ...restWave] = WAVE_STYLES;
  return {
    ...base,
    productOptions: {
      ...base.productOptions,
      songOptions: { enabled: true, colors: [] },
    },
    orientations: ["portrait", "landscape"],
    defaultOrientation: "portrait",
    defaultLayoutName: standard!.name,
    defaultLayout: block(standard!),
    extraLayouts: [...restWave, ...LYRICS_STYLES].map((s) => ({
      id: `song-${s.key}`,
      name: s.name,
      defaultLayout: block(s),
    })),
    contentVariants: [],
  };
}
