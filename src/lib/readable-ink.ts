// Text ovanpå ett foto. Mallens textfärg, oftast vit, är vald för en mörk bild. På en
// ljus bild (en vit hund, en akvarell på vitt papper) gick namnet inte att läsa, varken
// i editorn eller på trycket. Då ritas texterna mörka i stället. Är bilden både ljus och
// mörk bakom texten (brudklänning och kostym) tonas fotots nederkant ned, som på
// bilposterns helbild. Text mitt på en sådan bild får en mjuk skugga.
//
// Valet görs en gång, i editorns förhandsvisning (useReadableInks), och följer med till
// mockuper, kundvagnsbild och tryckfil. Kunden får det hon ser.
import type { TemplateLayer } from "./template-schema";

export type Halo = "dark" | "light";
export interface Inks {
  /** Ny textfärg per textlager. */
  color?: Record<string, string>;
  /** Mjuk skugga per textlager. */
  halo?: Record<string, Halo>;
  /** Fotolager som tonas ned i nederkanten. */
  tone?: string[];
}

export const DARK_INK = "#221E1A";
export const LIGHT_INK = "#FFFFFF";

/** Skuggan runt texten: färg, och utbredning i andel av textstorleken. */
export const HALO_COLOR: Record<Halo, string> = { dark: "rgba(0, 0, 0, 0.6)", light: "rgba(255, 255, 255, 0.75)" };
export const HALO_EM = 0.45;

/** Toningen över fotots nedre halva: läge och täckning. Som css i förhandsvisningen
 *  (under exempelmärket) och som bildlager i mockuper och tryck. */
const TONE = [
  [0, 0],
  [0.5, 0.36],
  [1, 0.7],
];
export const TONE_CSS = `linear-gradient(to bottom, ${TONE.map(([at, a]) => `rgba(0, 0, 0, ${a}) ${at * 100}%`).join(", ")})`;
const TONE_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200' preserveAspectRatio='none'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'>${TONE.map(([at, a]) => `<stop offset='${at}' stop-color='#000' stop-opacity='${a}'/>`).join("")}</linearGradient></defs><rect width='300' height='200' fill='url(#g)'/></svg>`,
)}`;

/** Kontrasten som en punkt bakom texten minst behöver för att texten ska synas. */
const READABLE = 2.4;
/** Så stor del av ytan bakom texten får vara svårläst innan något ändras. */
const TOLERATED = 0.12;

const linear = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Relativ luminans, 0–1, för en färg med värden 0–255. */
export const luminance = (r: number, g: number, b: number) => 0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);

function hexLuminance(hex: string): number {
  const n = Number.parseInt(hex.replace("#", "").slice(0, 6), 16);
  return Number.isNaN(n) ? 0 : luminance(n >> 16, (n >> 8) & 255, n & 255);
}

const isLight = (hex: string) => hexLuminance(hex) > 0.2;
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

function hardToRead(hex: string, under: number[]): boolean {
  const l = hexLuminance(hex);
  return under.filter((v) => contrast(l, v) < READABLE).length > TOLERATED * under.length;
}

export interface TextOnPhoto {
  id: string;
  color: string;
  /** Luminansen i punkter bakom texten. */
  under: number[];
  /** Ligger texten i fotots nedre del, där toningen verkar? */
  low: boolean;
}

/** Färger, toning och skuggor för texterna på ett foto. Tomt när mallens färger syns. */
export function planInks(photo: string, all: TextOnPhoto[]): Inks {
  const texts = all.filter((t) => t.under.length);
  if (!texts.some((t) => hardToRead(t.color, t.under))) return {};
  // Alla texter på samma foto får samma färg.
  if (!texts.some((t) => hardToRead(DARK_INK, t.under))) return { color: Object.fromEntries(texts.map((t) => [t.id, DARK_INK])) };
  const color = Object.fromEntries(texts.filter((t) => !isLight(t.color)).map((t) => [t.id, LIGHT_INK]));
  const weak = texts.filter((t) => hardToRead(color[t.id] ?? t.color, t.under));
  const high = weak.filter((t) => !t.low);
  return {
    ...(Object.keys(color).length ? { color } : {}),
    ...(weak.length > high.length ? { tone: [photo] } : {}),
    ...(high.length ? { halo: Object.fromEntries(high.map((t) => [t.id, "dark" as const])) } : {}),
  };
}

export const hasInks = (inks: Inks | null | undefined): inks is Inks => !!inks && !!(inks.color || inks.halo || inks.tone);

/** Lagren med valda färger, skuggor och toning. Samma lista tillbaka när inget ska ändras. */
export function applyInks(layers: TemplateLayer[], inks: Inks | null | undefined): TemplateLayer[] {
  if (!hasInks(inks)) return layers;
  return layers.flatMap((l): TemplateLayer[] => {
    if (l.type === "text" && (inks.color?.[l.id] || inks.halo?.[l.id])) {
      return [{ ...l, defaults: { ...l.defaults, color: inks.color?.[l.id] ?? l.defaults.color, halo: inks.halo?.[l.id] } }];
    }
    if ((l.type === "photo" || l.type === "aiPhoto") && inks.tone?.includes(l.id)) {
      return [
        l,
        {
          id: `${l.id}-toning`,
          name: "Toning",
          type: "image",
          xPct: l.xPct,
          yPct: l.yPct + l.hPct / 2,
          wPct: l.wPct,
          hPct: l.hPct / 2,
          rotation: l.rotation,
          zIndex: l.zIndex,
          locks: { ...l.locks, content: true, position: true, move: true, size: true, visibility: true },
          defaults: { url: TONE_URL, shape: "rect", fit: "cover" },
        } as TemplateLayer,
      ];
    }
    return [l];
  });
}

/** Texten ligger direkt på fotot. Har mallen lagt en toning emellan är den redan läsbar. */
export function liesOnPhoto(layers: TemplateLayer[], textId: string, photoId: string): boolean {
  const from = layers.findIndex((l) => l.id === photoId);
  const to = layers.findIndex((l) => l.id === textId);
  if (from < 0 || to < from) return false;
  return !layers.slice(from + 1, to).some((l) => l.type === "image" || l.type === "backdrop" || l.type === "photo" || l.type === "aiPhoto");
}
