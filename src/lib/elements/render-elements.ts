// Grundämneslagret (periodiska systemet) ritat på canvas. Samma funktion i
// editorns förhandsvisning och i tryckfilen, så de alltid ser likadana ut.
// Layouten är ren geometri (testbar utan canvas), ritningen ligger sist.
import type { ElementsDefaults, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import type { ElementCategory } from "./data";
import {
  ELEMENTS,
  elementName,
  elementsInSpelling,
  formatWeight,
  resolveElement,
  spellWithElements,
  type ElementData,
  type ElementLang,
} from "./spell";

type Rect = { x: number; y: number; w: number; h: number };
type ElementsLayer = Extract<TemplateLayer, { type: "elements" }>;

export interface ElementsDrawInput {
  /** Källtextlagrets effektiva text (kundens namn, rader eller datum). */
  text: string;
  /** Språk för grundämnesnamn och datum när lagret står på "auto". */
  lang: ElementLang;
  /** Tavlans kortsida i mm, för detaljnivån. Utelämnad ⇒ 300 (30x40). */
  physShortMm?: number;
  /** Dagens datum för ålder i familjeläget (testbart). */
  today?: Date;
}

export type Tile =
  | { kind: "element"; el: ElementData; highlight: boolean }
  /** Bokstav utan grundämne, ritad som egen ruta i samma stil. */
  | { kind: "letter"; letter: string }
  /** Eget grundämne: en person i familje- eller parläget. */
  | { kind: "custom"; symbol: string; number: string; name: string; caption: string }
  | { kind: "placeholder"; label: string; category: ElementCategory }
  | { kind: "sign"; sign: "+" | "♥" };

export interface PlacedTile {
  tile: Tile;
  x: number;
  y: number;
  /** Rutans sida i px. */
  s: number;
}

// ---------------------------------------------------------------- källtext

/** Texten lagret ska visa: kundens värde i källagret, annars källagrets
 *  standardtext, annars lagrets platshållare. */
export function elementsSourceText(
  layer: ElementsLayer,
  layers: readonly TemplateLayer[],
  values?: Record<string, LayerValue>,
): string {
  const id = layer.defaults.sourceTextLayerId;
  if (id) {
    const v = values?.[id];
    // Även när kunden döljer textraden ska rutorna följa namnet.
    if (v && v.kind === "text") return v.text;
    const src = layers.find((l) => l.id === id);
    if (src && src.type === "text") return src.defaults.text ?? "";
  }
  return layer.defaults.placeholder ?? "";
}

// ---------------------------------------------------------------- tolkning

const MONTHS: Record<string, number> = {};
[
  ["jan", "januari", "january", "januar", "tammikuu", "janvier"],
  ["feb", "februari", "february", "februar", "helmikuu", "février", "fevrier"],
  ["mar", "mars", "march", "marts", "märz", "maaliskuu"],
  ["apr", "april", "huhtikuu", "avril"],
  ["maj", "may", "mai", "toukokuu"],
  ["jun", "juni", "june", "kesäkuu", "juin"],
  ["jul", "juli", "july", "heinäkuu", "juillet"],
  ["aug", "augusti", "august", "elokuu", "août", "aout"],
  ["sep", "september", "syyskuu", "septembre"],
  ["okt", "oct", "oktober", "october", "lokakuu", "octobre"],
  ["nov", "november", "marraskuu", "novembre"],
  ["dec", "december", "dezember", "joulukuu", "décembre", "decembre"],
].forEach((names, i) => names.forEach((n) => (MONTHS[n] = i + 1)));

function monthFromWord(word: string): number | null {
  const w = word.toLowerCase().replace(/\.$/, "");
  if (MONTHS[w]) return MONTHS[w];
  for (const [name, m] of Object.entries(MONTHS)) if (name.length >= 4 && w.startsWith(name)) return m;
  return null;
}

/** Tal i en text som grundämnen: 1–118 direkt, årtal i två delar
 *  (2027 ⇒ 20, 27), månadsnamn som sitt nummer. 0 och för stora tal hoppas över. */
export function elementsFromNumbers(text: string): ElementData[] {
  const out: ElementData[] = [];
  const parts = text.normalize("NFC").match(/\d+|\p{L}+/gu) ?? [];
  const push = (n: number) => {
    const el = n >= 1 && n <= 118 ? ELEMENTS[n - 1] : undefined;
    if (el) out.push(el);
  };
  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const n = Number(part);
      if (n >= 1 && n <= 118 && part.length <= 3) push(n);
      else if (part.length === 4) {
        push(Number(part.slice(0, 2)));
        push(Number(part.slice(2)));
      }
    } else {
      const m = monthFromWord(part);
      if (m) push(m);
    }
  }
  return out;
}

export interface CustomPerson {
  name: string;
  symbol: string;
  date: { y: number; m?: number; d?: number } | null;
  /** Ett ensamt tal efter namnet, t.ex. "Lisa 30". */
  number: number | null;
}

/** En rad per person: namn och gärna födelsedatum ("Akram 1990-05-12",
 *  "Lisa, 10/12/1996", "Saga 2019") eller ett tal ("Lisa 30"). */
export function parseCustomLines(text: string): CustomPerson[] {
  const people: CustomPerson[] = [];
  for (const raw of text.normalize("NFC").split(/\r?\n|;/)) {
    const line = raw.trim();
    if (!line) continue;
    let date: CustomPerson["date"] = null;
    let number: number | null = null;
    let rest = line;
    const iso = rest.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    const dmy = rest.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
    const year = rest.match(/\b(\d{4})\b/);
    const num = rest.match(/\b(\d{1,3})\b/);
    if (iso) {
      date = { y: +iso[1], m: +iso[2], d: +iso[3] };
      rest = rest.replace(iso[0], " ");
    } else if (dmy) {
      date = { y: +dmy[3], m: +dmy[2], d: +dmy[1] };
      rest = rest.replace(dmy[0], " ");
    } else if (year) {
      date = { y: +year[1] };
      rest = rest.replace(year[0], " ");
    } else if (num) {
      number = +num[1];
      rest = rest.replace(num[0], " ");
    }
    const name = rest.replace(/[,()]/g, " ").replace(/\s+/g, " ").trim();
    if (!name) continue;
    const letters = Array.from(name).filter((c) => /\p{L}/u.test(c));
    const symbol =
      (letters[0] ?? "").toLocaleUpperCase() + (letters[1] ? letters[1].toLocaleLowerCase() : "");
    people.push({ name, symbol, date, number });
  }
  return people;
}

function ageOn(date: { y: number; m?: number; d?: number }, today: Date): number {
  let age = today.getFullYear() - date.y;
  if (date.m && date.d) {
    const before =
      today.getMonth() + 1 < date.m || (today.getMonth() + 1 === date.m && today.getDate() < date.d);
    if (before) age -= 1;
  }
  return Math.max(0, age);
}

function formatPersonDate(date: CustomPerson["date"], lang: ElementLang): string {
  if (!date) return "";
  if (!date.m || !date.d) return String(date.y);
  try {
    return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(
      new Date(Date.UTC(date.y, date.m - 1, date.d, 12)),
    );
  } catch {
    return `${date.d}.${date.m}.${date.y}`;
  }
}

// ---------------------------------------------------------------- layout

const F_GAP = 0.35; // luft mellan huvudtabellen och lantanoid-/aktinoidraderna, i rutor

/** Hela systemet: 18 kolumner, 7 rader plus två f-rader. */
export function layoutTable(rect: Rect, d: ElementsDefaults, highlight: ReadonlySet<number>): PlacedTile[] {
  const p = Math.min(rect.w / 18, rect.h / (9 + F_GAP));
  const s = p * (1 - d.gapPct / 100);
  const off = (p - s) / 2;
  const x0 = rect.x + (rect.w - 18 * p) / 2;
  const y0 = rect.y + (rect.h - (9 + F_GAP) * p) / 2;
  const at = (row: number, col: number) => ({
    x: x0 + (col - 1) * p + off,
    y: y0 + (row <= 7 ? row - 1 : row - 9 + 7 + F_GAP) * p + off,
  });
  const out: PlacedTile[] = ELEMENTS.map((el) => ({
    tile: { kind: "element", el, highlight: highlight.has(el.z) },
    ...at(el.row, el.col),
    s,
  }));
  if (d.showPlaceholders) {
    out.push({ tile: { kind: "placeholder", label: "57–71", category: "lanthanide" }, ...at(6, 3), s });
    out.push({ tile: { kind: "placeholder", label: "89–103", category: "actinide" }, ...at(7, 3), s });
  }
  return out;
}

/**
 * Rader av grupper (ord, personer, datumdelar). En grupp bryts aldrig. Väljer
 * det antal rader (1…maxRows) som ger störst rutor och centrerar allt.
 */
export function layoutRows(rect: Rect, groups: Tile[][], d: Pick<ElementsDefaults, "gapPct" | "maxRows">, groupGap: number): PlacedTile[] {
  const list = groups.filter((g) => g.length > 0);
  if (!list.length) return [];
  const lineGap = 0.25;
  const unitsOf = (line: Tile[][]) =>
    line.reduce((a, g) => a + g.length, 0) + groupGap * Math.max(0, line.length - 1);

  let best: { lines: Tile[][][]; p: number } | null = null;
  const maxRows = Math.max(1, Math.min(d.maxRows, list.length));
  for (let rows = 1; rows <= maxRows; rows++) {
    const lines = splitBalanced(list, rows, unitsOf);
    const widest = Math.max(...lines.map(unitsOf));
    const p = Math.min(rect.w / widest, rect.h / (lines.length + lineGap * (lines.length - 1)));
    if (!best || p > best.p * 1.0001) best = { lines, p };
  }
  const { lines, p } = best!;
  const s = p * (1 - d.gapPct / 100);
  const off = (p - s) / 2;
  const blockH = lines.length * p + lineGap * p * (lines.length - 1);
  let y = rect.y + (rect.h - blockH) / 2;
  const out: PlacedTile[] = [];
  for (const line of lines) {
    let x = rect.x + (rect.w - unitsOf(line) * p) / 2;
    line.forEach((group, gi) => {
      if (gi > 0) x += groupGap * p;
      for (const tile of group) {
        out.push({ tile, x: x + off, y: y + off, s });
        x += p;
      }
    });
    y += p * (1 + lineGap);
  }
  return out;
}

/** Dela grupper i `rows` rader i ordning så att den bredaste raden blir så smal som möjligt. */
function splitBalanced(groups: Tile[][], rows: number, unitsOf: (line: Tile[][]) => number): Tile[][][] {
  const n = groups.length;
  if (rows <= 1 || n <= 1) return [groups];
  let best: { lines: Tile[][][]; w: number } | null = null;
  const cuts: number[] = [];
  const walk = (start: number, left: number) => {
    if (left === 1) {
      const lines: Tile[][][] = [];
      let prev = 0;
      for (const c of [...cuts, n]) {
        lines.push(groups.slice(prev, c));
        prev = c;
      }
      const w = Math.max(...lines.map(unitsOf));
      if (!best || w < best.w) best = { lines, w };
      return;
    }
    for (let c = start + 1; c <= n - left + 1; c++) {
      cuts.push(c);
      walk(c, left - 1);
      cuts.pop();
    }
  };
  walk(0, Math.min(rows, n));
  return best!.lines;
}

/** Rutorna lagret ska rita, placerade i rutan. */
export function layoutElements(rect: Rect, d: ElementsDefaults, input: ElementsDrawInput): PlacedTile[] {
  const lang = d.nameLang === "auto" ? input.lang : d.nameLang;
  const text = input.text ?? "";
  const accentAll = d.theme !== "classic";

  if (d.mode === "table") {
    const spelled = spellWithElements(text, { choice: d.choice });
    return layoutTable(rect, d, elementsInSpelling(spelled));
  }

  if (d.mode === "single") {
    const el = resolveElement(text) ?? (d.placeholder ? resolveElement(d.placeholder) : null);
    if (!el) return [];
    const s = Math.min(rect.w, rect.h);
    return [{ tile: { kind: "element", el, highlight: true }, x: rect.x + (rect.w - s) / 2, y: rect.y + (rect.h - s) / 2, s }];
  }

  if (d.mode === "numbers") {
    const tiles: Tile[][] = elementsFromNumbers(text).map((el) => [{ kind: "element", el, highlight: accentAll }]);
    return layoutRows(rect, tiles, d, 0);
  }

  if (d.mode === "custom") {
    const today = input.today ?? new Date();
    const people = parseCustomLines(text);
    const groups: Tile[][] = [];
    people.forEach((person, i) => {
      if (i > 0 && d.separator !== "none") groups.push([{ kind: "sign", sign: d.separator === "heart" ? "♥" : "+" }]);
      const n =
        d.customNumber === "order"
          ? i + 1
          : person.date
            ? d.customNumber === "age"
              ? ageOn(person.date, today)
              : d.customNumber === "day"
                ? person.date.d ?? i + 1
                : person.date.y
            : person.number ?? i + 1;
      groups.push([
        { kind: "custom", symbol: person.symbol, number: String(n), name: person.name, caption: formatPersonDate(person.date, lang) },
      ]);
    });
    return layoutRows(rect, groups, d, 0);
  }

  // spell
  const spelled = spellWithElements(text, { choice: d.choice });
  const groups: Tile[][] = [[]];
  for (const t of spelled.tokens) {
    if (t.kind === "space") groups.push([]);
    else if (t.kind === "element") groups[groups.length - 1].push({ kind: "element", el: t.element, highlight: accentAll });
    else if (d.unmatched !== "skip") groups[groups.length - 1].push({ kind: "letter", letter: t.text });
  }
  return layoutRows(rect, groups, d, 0.5);
}

// ---------------------------------------------------------------- ritning

const CATEGORY_FILL: Record<ElementCategory, string> = {
  alkali: "#F2BCAE",
  alkaline: "#F4D5A8",
  transition: "#EEE2B8",
  post: "#D2E2C1",
  metalloid: "#C2DED3",
  nonmetal: "#C1D7E8",
  halogen: "#CFCBE9",
  noble: "#E4C8DF",
  lanthanide: "#EED3CA",
  actinide: "#DED3C4",
  unknown: "#E4E4E4",
};

function withAlpha(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

interface TileStyle {
  fill: string | null;
  stroke: string | null;
  ink: string;
  dashed: boolean;
}

function styleFor(tile: Tile, d: ElementsDefaults): TileStyle {
  const ink = d.inkColor;
  switch (tile.kind) {
    case "sign":
      return { fill: null, stroke: null, ink: d.accentColor, dashed: false };
    case "placeholder":
      return {
        fill: d.theme === "classic" ? withAlpha(CATEGORY_FILL[tile.category], 0.6) : null,
        stroke: withAlpha(ink, 0.3),
        ink: withAlpha(ink, 0.75),
        dashed: true,
      };
    case "letter":
      // Bokstav utan grundämne: samma ruta i en ljus ton av accentfärgen, så
      // att den ser avsiktlig ut bredvid de riktiga grundämnena.
      return {
        fill: withAlpha(d.accentColor, 0.14),
        stroke: withAlpha(d.accentColor, 0.45),
        ink: d.accentColor,
        dashed: false,
      };
    case "custom":
      return { fill: d.accentColor, stroke: null, ink: d.accentInkColor, dashed: false };
    case "element":
      if (tile.highlight) return { fill: d.accentColor, stroke: null, ink: d.accentInkColor, dashed: false };
      if (d.theme === "classic") return { fill: CATEGORY_FILL[tile.el.category], stroke: null, ink, dashed: false };
      if (d.theme === "tone") return { fill: d.mutedColor ?? withAlpha(ink, 0.08), stroke: null, ink, dashed: false };
      return { fill: null, stroke: withAlpha(ink, 0.55), ink, dashed: false };
  }
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

const font = (weight: number, px: number, family: string) => `${weight} ${px}px "${family}", sans-serif`;

/** Skriv text centrerad och krympt så att den får plats i `maxW`. */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  basePx: number,
  minPx: number,
  maxW: number,
  weight: number,
  family: string,
): void {
  if (!text) return;
  let px = basePx;
  ctx.font = font(weight, px, family);
  while (px > minPx && ctx.measureText(text).width > maxW) {
    px = Math.max(minPx, px * 0.92);
    ctx.font = font(weight, px, family);
  }
  let out = text;
  while (out.length > 1 && ctx.measureText(out).width > maxW) out = out.slice(0, -2) + "…";
  ctx.fillText(out, cx, y);
}

/** Detaljnivå efter rutans storlek på den tryckta tavlan. */
function detailFor(s: number, canvasShortPx: number, physShortMm: number, d: ElementsDefaults): 0 | 1 | 2 {
  const mm = (s / Math.max(1, canvasShortPx)) * physShortMm;
  if (mm >= d.detailMinMm) return 2;
  if (mm >= d.detailMinMm * 0.55) return 1;
  return 0;
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  placed: PlacedTile,
  d: ElementsDefaults,
  lang: ElementLang,
  detail: 0 | 1 | 2,
): void {
  const { tile, x, y, s } = placed;
  const st = styleFor(tile, d);
  const cx = x + s / 2;
  const fam = d.font;

  if (tile.kind !== "sign") {
    roundRectPath(ctx, x, y, s, s, (d.radiusPct / 100) * s);
    if (st.fill) {
      ctx.fillStyle = st.fill;
      ctx.fill();
    }
    if (st.stroke) {
      ctx.save();
      ctx.lineWidth = Math.max(1, s * 0.018);
      ctx.strokeStyle = st.stroke;
      if (st.dashed) ctx.setLineDash([s * 0.06, s * 0.05]);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.fillStyle = st.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  if (tile.kind === "sign") {
    ctx.font = font(700, s * 0.56, fam);
    ctx.fillText(tile.sign, cx, y + s * 0.7);
    return;
  }
  if (tile.kind === "placeholder") {
    fitText(ctx, tile.label, cx, y + s * 0.58, s * 0.2, s * 0.08, s * 0.86, 500, fam);
    return;
  }
  if (tile.kind === "letter") {
    ctx.font = font(700, s * (detail === 2 ? 0.4 : 0.46), fam);
    ctx.fillText(tile.letter.toLocaleUpperCase(lang), cx, y + s * (detail === 2 ? 0.62 : 0.68));
    return;
  }

  const symbol = tile.kind === "element" ? tile.el.symbol : tile.symbol;
  const number = tile.kind === "element" ? String(tile.el.z) : tile.number;
  const name = tile.kind === "element" ? elementName(tile.el, lang) : tile.name;
  const caption = tile.kind === "element" ? formatWeight(tile.el, lang) : tile.caption;

  if (detail === 0) {
    fitText(ctx, symbol, cx, y + s * 0.68, s * 0.48, s * 0.2, s * 0.9, 700, fam);
    return;
  }
  if (detail === 1) {
    ctx.textAlign = "left";
    ctx.font = font(500, s * 0.2, fam);
    ctx.fillText(number, x + s * 0.1, y + s * 0.27);
    ctx.textAlign = "center";
    fitText(ctx, symbol, cx, y + s * 0.78, s * 0.42, s * 0.2, s * 0.88, 700, fam);
    return;
  }
  ctx.textAlign = "left";
  ctx.font = font(500, s * 0.13, fam);
  ctx.fillText(number, x + s * 0.09, y + s * 0.2);
  ctx.textAlign = "center";
  fitText(ctx, symbol, cx, y + s * 0.58, s * 0.36, s * 0.16, s * 0.88, 700, fam);
  fitText(ctx, name, cx, y + s * 0.76, s * 0.115, s * 0.06, s * 0.86, 400, fam);
  if (caption) fitText(ctx, caption, cx, y + s * 0.9, s * 0.1, s * 0.06, s * 0.86, 400, fam);
}

/** Ladda typsnittet i de vikter rutorna använder innan ritning. */
export async function ensureElementsFonts(d: ElementsDefaults): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([400, 500, 700].map((w) => document.fonts.load(font(w, 24, d.font))));
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}

/**
 * Rita grundämneslagret i `rect`. `canvasShortPx` är framsidans kortsida i
 * samma pixlar som `rect` (för detaljnivån tillsammans med physShortMm).
 */
export function drawElements(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  d: ElementsDefaults,
  input: ElementsDrawInput,
  canvasShortPx: number,
): void {
  const lang = d.nameLang === "auto" ? input.lang : d.nameLang;
  const placed = layoutElements(rect, d, input);
  if (!placed.length) return;
  const phys = input.physShortMm ?? 300;
  ctx.save();
  for (const p of placed) {
    const detail = d.mode === "single" ? 2 : detailFor(p.s, canvasShortPx, phys, d);
    drawTile(ctx, p, d, lang, detail);
  }
  ctx.restore();
}
