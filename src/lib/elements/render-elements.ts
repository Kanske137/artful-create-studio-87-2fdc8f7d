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
  | { kind: "sign"; sign: "+" | "♥" }
  /** Atommodell (Bohr) för ett grundämne; utan grundämne ritas bokstaven i kärnan. */
  | { kind: "atom"; el: ElementData | null; letter: string }
  /** En person som atom i molekylläget. */
  | { kind: "person"; symbol: string; name: string; caption: string; electrons: number };

export interface Bond {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 1 = enkel, 2 = dubbel bindning. */
  order: 1 | 2;
}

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
  // Klassisk och vintage färgar rutorna per kategori; tone och outline i accentfärg.
  const accentAll = d.theme === "tone" || d.theme === "outline";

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

  if (d.mode === "atoms") {
    const spelledA = spellWithElements(text, { choice: d.choice });
    // Varje atom är en egen grupp, så att de kan fördelas på flera rader och bli stora.
    const groupsA: Tile[][] = [];
    for (const t of spelledA.tokens) {
      if (t.kind === "element") groupsA.push([{ kind: "atom", el: t.element, letter: t.text }]);
      else if (t.kind === "letter" && d.unmatched !== "skip") groupsA.push([{ kind: "atom", el: null, letter: t.text }]);
    }
    return layoutRows(rect, groupsA, { ...d, gapPct: Math.max(d.gapPct, 4) }, 0.08);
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

// ---------------------------------------------------------------- molekyl

export interface MoleculeLayout {
  atoms: PlacedTile[];
  bonds: Bond[];
  /** Hjärtat mellan två personer (parläget). */
  heart: { x: number; y: number; s: number } | null;
  /** Parläget: banor som överlappar i stället för bindningsstreck. */
  pair: boolean;
}

/**
 * En person per rad som atomer. Två personer: överlappande banor med ett
 * hjärta. Fler: de två första överst med dubbelbindning, övriga på raden
 * under, bundna till mitten av föräldrarnas bindning.
 */
export function layoutMolecule(rect: Rect, d: ElementsDefaults, input: ElementsDrawInput): MoleculeLayout {
  const lang = d.nameLang === "auto" ? input.lang : d.nameLang;
  const today = input.today ?? new Date();
  const people = parseCustomLines(input.text ?? "").slice(0, 8);
  const toTile = (p: CustomPerson): Tile => ({
    kind: "person",
    symbol: p.symbol,
    name: p.name,
    caption: p.date ? formatPersonDate(p.date, lang) : p.number !== null ? String(p.number) : "",
    electrons: Math.max(1, Math.min(12, Array.from(p.name).filter((c) => /\p{L}/u.test(c)).length)),
  });
  void today;
  const empty: MoleculeLayout = { atoms: [], bonds: [], heart: null, pair: false };
  if (!people.length) return empty;

  if (people.length === 1) {
    const s = Math.min(rect.w, rect.h);
    return { ...empty, atoms: [{ tile: toTile(people[0]), x: rect.x + (rect.w - s) / 2, y: rect.y + (rect.h - s) / 2, s }] };
  }

  if (people.length === 2) {
    // Två atomer vars yttre banor överlappar; cellen = atom + etikett under.
    const s = Math.min(rect.h, rect.w / 1.62);
    const gap = s * 0.62;
    const cx = rect.x + rect.w / 2;
    const y = rect.y + (rect.h - s) / 2;
    return {
      atoms: [
        { tile: toTile(people[0]), x: cx - gap / 2 - s / 2, y, s },
        { tile: toTile(people[1]), x: cx + gap / 2 - s / 2, y, s },
      ],
      bonds: [],
      heart: { x: cx, y: y + s * 0.42, s: s * 0.16 },
      pair: true,
    };
  }

  const parents = people.slice(0, 2);
  const kids = people.slice(2);
  // Cellstorlek så att både föräldrarad och barnrad får plats.
  const cols = Math.max(2, kids.length);
  const sRow = Math.min(rect.w / (cols * 1.15), rect.h / 2.35);
  // Fyra barn eller fler: bindningarna går från en stam under föräldrarnas
  // namn, så att de aldrig korsar namnen. Solfjäder när rutan är hög (större
  // atomer), annars en rad som sänkts så att strecken går fria från atomerna.
  if (kids.length >= 4) {
    const fan = fanGeometry(rect, kids.length);
    const row = stemRowGeometry(rect, kids.length);
    const ks = kids.map(toTile);
    const ps = parents.map(toTile);
    return fan.s > row.s * 1.04 ? layoutFan(rect, fan, ps, ks) : layoutStemRow(rect, row, ps, ks);
  }
  const s = sRow;
  const rowGap = s * 0.35;
  const top = rect.y + (rect.h - (2 * s + rowGap)) / 2;
  const cx = rect.x + rect.w / 2;
  const parentGap = s * 1.25;
  const pTiles: PlacedTile[] = [
    { tile: toTile(parents[0]), x: cx - parentGap / 2 - s / 2, y: top, s },
    { tile: toTile(parents[1]), x: cx + parentGap / 2 - s / 2, y: top, s },
  ];
  const kidY = top + s + rowGap;
  const kidPitch = Math.min(s * 1.15, rect.w / Math.max(1, kids.length));
  const kidX0 = cx - (kids.length * kidPitch) / 2 + (kidPitch - s) / 2;
  const kTiles: PlacedTile[] = kids.map((k, i) => ({ tile: toTile(k), x: kidX0 + i * kidPitch, y: kidY, s }));

  // Kärnornas mittpunkter (atomen ritas i cellens övre del).
  const core = (t: PlacedTile) => ({ x: t.x + t.s / 2, y: t.y + t.s * 0.42 });
  const r = (t: PlacedTile) => t.s * 0.2;
  const a = core(pTiles[0]);
  const b = core(pTiles[1]);
  const bonds: Bond[] = [{ x1: a.x + r(pTiles[0]), y1: a.y, x2: b.x - r(pTiles[1]), y2: b.y, order: 2 }];
  const jx = (a.x + b.x) / 2;
  const jy = a.y + s * 0.02;
  for (const k of kTiles) {
    const c = core(k);
    const dx = c.x - jx;
    const dy = c.y - jy;
    const len = Math.hypot(dx, dy) || 1;
    bonds.push({ x1: jx, y1: jy + s * 0.06, x2: c.x - (dx / len) * r(k), y2: c.y - (dy / len) * r(k), order: 1 });
  }
  return { atoms: [...pTiles, ...kTiles], bonds, heart: null, pair: false };
}

/** Solfjäderns mått: halva vinkeln, radien i atomstorlekar och atomstorleken. */
function fanGeometry(rect: Rect, n: number): { half: number; k: number; s: number } {
  const half = (Math.min(62, 45 + 5 * (n - 3)) * Math.PI) / 180;
  const step = (2 * half) / (n - 1);
  const k = Math.max(1.3, 1.15 / step);
  // Höjd: föräldracellen ovanför fogen (0,42), stammen (0,7), radien och
  // barncellens nedre del (0,58). Bredd: ytterbarnen plus en cell.
  const s = Math.min(rect.h / (0.42 + STEM + k + 0.58), rect.w / (2 * k * Math.sin(half) + 1), rect.w / 2.4);
  return { half, k, s };
}

const KID_PITCH = 1.15;
const STEM = 0.72; // stammens längd under kärnorna, förbi föräldrarnas namn

/** Barnraden under stammen: hur långt ner raden ska ligga (i atomstorlekar)
 *  för att strecket till ytterbarnet ska gå fritt från grannen, och storleken. */
function stemRowGeometry(rect: Rect, n: number): { v: number; s: number } {
  const xo = ((n - 1) / 2) * KID_PITCH;
  const xi = xo - KID_PITCH;
  const v = Math.max(0.95, 0.5 / (1 - xi / xo));
  const s = Math.min(rect.w / (n * KID_PITCH), rect.w / 2.4, rect.h / (0.42 + STEM + v + 0.58));
  return { v, s };
}

function parentTiles(cx: number, jy: number, s: number, parents: Tile[]): PlacedTile[] {
  const parentGap = s * 1.25;
  return [
    { tile: parents[0], x: cx - parentGap / 2 - s / 2, y: jy - 0.42 * s, s },
    { tile: parents[1], x: cx + parentGap / 2 - s / 2, y: jy - 0.42 * s, s },
  ];
}

/** Dubbelbindning mellan föräldrarna, stammen och ett streck till varje barn. */
function stemBonds(pTiles: PlacedTile[], kTiles: PlacedTile[], cx: number, jy: number, stemY: number, s: number): Bond[] {
  const r = s * 0.2;
  const bonds: Bond[] = [
    { x1: pTiles[0].x + s / 2 + r, y1: jy, x2: pTiles[1].x + s / 2 - r, y2: jy, order: 2 },
    { x1: cx, y1: jy + s * 0.06, x2: cx, y2: stemY, order: 1 },
  ];
  for (const t of kTiles) {
    const kx = t.x + s / 2;
    const ky = t.y + 0.42 * s;
    const dx = kx - cx;
    const dy = ky - stemY;
    const len = Math.hypot(dx, dy) || 1;
    bonds.push({ x1: cx, y1: stemY, x2: kx - (dx / len) * r, y2: ky - (dy / len) * r, order: 1 });
  }
  return bonds;
}

function layoutStemRow(rect: Rect, g: { v: number; s: number }, parents: Tile[], kids: Tile[]): MoleculeLayout {
  const { s, v } = g;
  const height = (0.42 + STEM + v + 0.58) * s;
  const cx = rect.x + rect.w / 2;
  const jy = rect.y + (rect.h - height) / 2 + 0.42 * s;
  const stemY = jy + STEM * s;
  const n = kids.length;
  const pTiles = parentTiles(cx, jy, s, parents);
  const kTiles: PlacedTile[] = kids.map((tile, i) => ({
    tile,
    x: cx + (i - (n - 1) / 2) * KID_PITCH * s - s / 2,
    y: stemY + v * s - 0.42 * s,
    s,
  }));
  return { atoms: [...pTiles, ...kTiles], bonds: stemBonds(pTiles, kTiles, cx, jy, stemY, s), heart: null, pair: false };
}

function layoutFan(
  rect: Rect,
  g: { half: number; k: number; s: number },
  parents: Tile[],
  kids: Tile[],
): MoleculeLayout {
  const { s, k, half } = g;
  const height = (0.42 + STEM + k + 0.58) * s;
  const cx = rect.x + rect.w / 2;
  const jy = rect.y + (rect.h - height) / 2 + 0.42 * s; // kärnornas höjd i föräldraraden
  const pTiles = parentTiles(cx, jy, s, parents);
  const stemY = jy + STEM * s;
  const R = k * s;
  const n = kids.length;
  const kTiles: PlacedTile[] = kids.map((tile, i) => {
    const a = -half + (2 * half * i) / (n - 1);
    const x = cx + Math.sin(a) * R;
    const y = stemY + Math.cos(a) * R;
    return { tile, x: x - s / 2, y: y - 0.42 * s, s };
  });
  return { atoms: [...pTiles, ...kTiles], bonds: stemBonds(pTiles, kTiles, cx, jy, stemY, s), heart: null, pair: false };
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

// Antika skolplanschfärger: ockra, rost, petrol, oliv, skiffer, plommon.
const VINTAGE_FILL: Record<ElementCategory, string> = {
  alkali: "#D9A38C",
  alkaline: "#DDBB86",
  transition: "#E6D3A6",
  post: "#B9C29A",
  metalloid: "#A9C3B6",
  nonmetal: "#A8BCCB",
  halogen: "#BBB0C9",
  noble: "#CFA9B5",
  lanthanide: "#D8BBAA",
  actinide: "#C9B99F",
  unknown: "#D6CDBE",
};

const FOILS: Record<ElementsDefaults["foil"], { stops: string[]; ink: string; edge: string }> = {
  gold: { stops: ["#8E6A1F", "#C99A3A", "#F6E7A8", "#D4AC52", "#9C7424"], ink: "#3B2A0C", edge: "#7A5B19" },
  silver: { stops: ["#6F757B", "#A9AFB5", "#EEF1F4", "#B7BCC2", "#7D838A"], ink: "#262A2F", edge: "#5E646A" },
  copper: { stops: ["#7A4024", "#B46A43", "#F1C3A0", "#C77B4F", "#8A4B2A"], ink: "#3A1C0E", edge: "#6A3519" },
  rose: { stops: ["#8F5E5E", "#C48E8B", "#F6DCD8", "#D4A3A0", "#9E6B6B"], ink: "#3D2424", edge: "#7E4F4F" },
};

function withAlpha(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

type Paint = string | CanvasGradient;

interface TileStyle {
  fill: Paint | null;
  stroke: string | null;
  ink: string;
  dashed: boolean;
  /** Boktryck: en tunn linje innanför kanten. */
  innerRule: string | null;
}

function foilGradient(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, metal: ElementsDefaults["foil"]): CanvasGradient {
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  const stops = FOILS[metal].stops;
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  return g;
}

/** Roll: accent (markerat/eget/ensamt), vanligt grundämne, bokstav, platshållare. */
function styleFor(ctx: CanvasRenderingContext2D, placed: PlacedTile, d: ElementsDefaults): TileStyle {
  const { tile, x, y, s } = placed;
  const ink = d.inkColor;
  const press = d.tileStyle === "letterpress";
  const accentRole =
    tile.kind === "custom" || tile.kind === "person" || (tile.kind === "element" && tile.highlight);
  if (tile.kind === "sign") return { fill: null, stroke: null, ink: d.accentColor, dashed: false, innerRule: null };
  if (tile.kind === "placeholder") {
    return {
      fill:
        d.theme === "classic"
          ? withAlpha(CATEGORY_FILL[tile.category], 0.6)
          : d.theme === "vintage"
            ? withAlpha(VINTAGE_FILL[tile.category], 0.6)
            : null,
      stroke: withAlpha(ink, 0.3),
      ink: withAlpha(ink, 0.75),
      dashed: true,
      innerRule: null,
    };
  }
  if (tile.kind === "letter") {
    const lc = d.letterColor ?? d.accentColor;
    return {
      fill: withAlpha(lc, 0.14),
      stroke: withAlpha(lc, 0.45),
      ink: lc,
      dashed: false,
      innerRule: press ? withAlpha(lc, 0.45) : null,
    };
  }
  if (accentRole) {
    if (d.tileStyle === "foil") {
      const f = FOILS[d.foil];
      return { fill: foilGradient(ctx, x, y, s, d.foil), stroke: f.edge, ink: f.ink, dashed: false, innerRule: withAlpha(f.edge, 0.55) };
    }
    return {
      fill: d.accentColor,
      stroke: press ? withAlpha(d.accentInkColor, 0.85) : null,
      ink: d.accentInkColor,
      dashed: false,
      innerRule: press ? withAlpha(d.accentInkColor, 0.5) : null,
    };
  }
  const el = tile.kind === "element" ? tile.el : null;
  const fill =
    d.theme === "classic" && el
      ? CATEGORY_FILL[el.category]
      : d.theme === "vintage" && el
        ? VINTAGE_FILL[el.category]
        : d.theme === "tone"
          ? d.mutedColor ?? withAlpha(ink, 0.08)
          : null;
  return {
    fill,
    stroke: fill && !press ? null : withAlpha(ink, press ? 0.85 : 0.55),
    ink,
    dashed: false,
    innerRule: press ? withAlpha(ink, 0.45) : null,
  };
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

function drawTileFrame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, d: ElementsDefaults, st: TileStyle): void {
  const radius = (d.radiusPct / 100) * s;
  roundRectPath(ctx, x, y, s, s, radius);
  if (st.fill) {
    ctx.fillStyle = st.fill;
    ctx.fill();
  }
  if (st.stroke) {
    ctx.save();
    ctx.lineWidth = Math.max(1, s * (d.tileStyle === "letterpress" ? 0.022 : 0.018));
    ctx.strokeStyle = st.stroke;
    if (st.dashed) ctx.setLineDash([s * 0.06, s * 0.05]);
    ctx.stroke();
    ctx.restore();
  }
  if (st.innerRule) {
    const inset = s * 0.065;
    roundRectPath(ctx, x + inset, y + inset, s - 2 * inset, s - 2 * inset, Math.max(0, radius - inset));
    ctx.save();
    ctx.lineWidth = Math.max(0.6, s * 0.008);
    ctx.strokeStyle = st.innerRule;
    ctx.stroke();
    ctx.restore();
  }
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  placed: PlacedTile,
  d: ElementsDefaults,
  lang: ElementLang,
  detail: 0 | 1 | 2,
): void {
  const { tile, x, y, s } = placed;
  if (tile.kind === "atom" || tile.kind === "person") {
    drawAtom(ctx, placed, d, lang);
    return;
  }
  const st = styleFor(ctx, placed, d);
  const cx = x + s / 2;
  const fam = d.font;
  const lab = d.labelFont ?? d.font;
  const symW = d.symbolWeight;

  if (tile.kind !== "sign") drawTileFrame(ctx, x, y, s, d, st);

  ctx.fillStyle = st.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  if (tile.kind === "sign") {
    ctx.font = font(700, s * 0.56, fam);
    ctx.fillText(tile.sign, cx, y + s * 0.7);
    return;
  }
  if (tile.kind === "placeholder") {
    fitText(ctx, tile.label, cx, y + s * 0.58, s * 0.2, s * 0.08, s * 0.86, 500, lab);
    return;
  }
  if (tile.kind === "letter") {
    ctx.font = font(symW, s * (detail === 2 ? 0.4 : 0.46), fam);
    ctx.fillText(tile.letter.toLocaleUpperCase(lang), cx, y + s * (detail === 2 ? 0.62 : 0.68));
    return;
  }

  const symbol = tile.kind === "element" ? tile.el.symbol : tile.symbol;
  const number = tile.kind === "element" ? String(tile.el.z) : tile.number;
  const name = tile.kind === "element" ? elementName(tile.el, lang) : tile.name;
  const caption = tile.kind === "element" ? formatWeight(tile.el, lang) : tile.caption;
  const shells = tile.kind === "element" && d.showShells && detail === 2 ? tile.el.shells : null;
  const symCx = shells ? x + s * 0.46 : cx;

  if (detail === 0) {
    fitText(ctx, symbol, cx, y + s * 0.68, s * 0.48, s * 0.2, s * 0.9, symW, fam);
    return;
  }
  if (detail === 1) {
    ctx.textAlign = "left";
    ctx.font = font(500, s * 0.2, lab);
    ctx.fillText(number, x + s * 0.1, y + s * 0.27);
    ctx.textAlign = "center";
    fitText(ctx, symbol, cx, y + s * 0.78, s * 0.42, s * 0.2, s * 0.88, symW, fam);
    return;
  }
  ctx.textAlign = "left";
  ctx.font = font(500, s * 0.13, lab);
  ctx.fillText(number, x + s * 0.1, y + s * 0.21);
  ctx.textAlign = "center";
  fitText(ctx, symbol, symCx, y + s * 0.58, s * 0.36, s * 0.16, s * (shells ? 0.7 : 0.88), symW, fam);
  fitText(ctx, name, cx, y + s * 0.76, s * 0.11, s * 0.06, s * 0.84, 400, lab);
  if (caption) fitText(ctx, caption, cx, y + s * 0.9, s * 0.095, s * 0.06, s * 0.84, 400, lab);
  if (shells) {
    ctx.textAlign = "right";
    const step = Math.min(s * 0.085, (s * 0.46) / shells.length);
    ctx.font = font(400, step * 0.95, lab);
    shells.forEach((n, i) => ctx.fillText(String(n), x + s * 0.92, y + s * 0.2 + step * (i + 1)));
  }
}

/** Atommodell: kärna med symbol och elektroner på cirkulära banor. Cellen är
 *  kvadratisk; atomen ligger i övre delen och namnet under. */
function drawAtom(ctx: CanvasRenderingContext2D, placed: PlacedTile, d: ElementsDefaults, lang: ElementLang): void {
  const { tile, x, y, s } = placed;
  if (tile.kind !== "atom" && tile.kind !== "person") return;
  const fam = d.font;
  const lab = d.labelFont ?? d.font;
  const line = d.lineColor ?? d.inkColor;
  const cx = x + s / 2;
  const cy = y + s * 0.42;
  const rMax = s * 0.38;
  const r0 = s * (tile.kind === "person" ? 0.13 : 0.1);
  const shells =
    tile.kind === "atom"
      ? tile.el
        ? tile.el.shells
        : [1]
      : tile.electrons > 2
        ? [2, tile.electrons - 2]
        : [tile.electrons];
  const n = shells.length;
  const step = (rMax - r0 * 1.45) / Math.max(1, n);
  const dot = Math.max(1, s * 0.011);

  ctx.save();
  shells.forEach((count, i) => {
    const r = r0 * 1.45 + step * (i + 1);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(0.6, s * 0.0045);
    ctx.strokeStyle = withAlpha(line, tile.kind === "atom" && !tile.el ? 0.35 : 0.75);
    if (tile.kind === "atom" && !tile.el) ctx.setLineDash([s * 0.02, s * 0.02]);
    ctx.stroke();
    ctx.setLineDash([]);
    const offset = -Math.PI / 2 + i * 0.55;
    ctx.fillStyle = d.accentColor;
    for (let k = 0; k < count; k++) {
      const a = offset + (k / count) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, dot, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Kärnan
  ctx.beginPath();
  ctx.arc(cx, cy, r0, 0, Math.PI * 2);
  if (d.tileStyle === "foil") ctx.fillStyle = foilGradient(ctx, cx - r0, cy - r0, r0 * 2, d.foil);
  else ctx.fillStyle = tile.kind === "atom" && !tile.el ? withAlpha(d.letterColor ?? d.accentColor, 0.14) : d.accentColor;
  ctx.fill();
  const coreInk =
    d.tileStyle === "foil"
      ? FOILS[d.foil].ink
      : tile.kind === "atom" && !tile.el
        ? d.letterColor ?? d.accentColor
        : d.accentInkColor;
  ctx.fillStyle = coreInk;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const symbol = tile.kind === "atom" ? (tile.el ? tile.el.symbol : tile.letter.toLocaleUpperCase(lang)) : tile.symbol;
  fitText(ctx, symbol, cx, cy + r0 * 0.36, r0 * 1.05, r0 * 0.5, r0 * 1.6, d.symbolWeight, fam);

  // Etiketter under atomen
  ctx.fillStyle = d.inkColor;
  if (tile.kind === "atom") {
    const label = tile.el ? elementName(tile.el, lang) : tile.letter.toLocaleUpperCase(lang);
    fitText(ctx, label, cx, y + s * 0.9, s * 0.085, s * 0.05, s * 0.92, 500, lab);
    if (tile.el) {
      ctx.fillStyle = withAlpha(d.inkColor, 0.7);
      fitText(ctx, tile.el.shells.join(" · "), cx, y + s * 0.985, s * 0.06, s * 0.04, s * 0.92, 400, lab);
    }
  } else {
    fitText(ctx, tile.name, cx, y + s * 0.9, s * 0.1, s * 0.05, s * 0.95, 500, lab);
    if (tile.caption) {
      ctx.fillStyle = withAlpha(d.inkColor, 0.7);
      fitText(ctx, tile.caption, cx, y + s * 0.99, s * 0.065, s * 0.04, s * 0.95, 400, lab);
    }
  }
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const w = size;
  const h = size * 0.9;
  ctx.save();
  ctx.translate(cx, cy - h * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, h * 0.3);
  ctx.bezierCurveTo(0, 0, -w * 0.5, 0, -w * 0.5, h * 0.3);
  ctx.bezierCurveTo(-w * 0.5, h * 0.6, 0, h * 0.78, 0, h);
  ctx.bezierCurveTo(0, h * 0.78, w * 0.5, h * 0.6, w * 0.5, h * 0.3);
  ctx.bezierCurveTo(w * 0.5, 0, 0, 0, 0, h * 0.3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawBonds(ctx: CanvasRenderingContext2D, bonds: Bond[], s: number, d: ElementsDefaults): void {
  const line = d.lineColor ?? d.inkColor;
  ctx.save();
  ctx.strokeStyle = withAlpha(line, 0.8);
  ctx.lineWidth = Math.max(0.8, s * 0.008);
  ctx.lineCap = "round";
  for (const b of bonds) {
    if (b.order === 1) {
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      continue;
    }
    const len = Math.hypot(b.x2 - b.x1, b.y2 - b.y1) || 1;
    const nx = (-(b.y2 - b.y1) / len) * s * 0.022;
    const ny = ((b.x2 - b.x1) / len) * s * 0.022;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(b.x1 + nx * sign, b.y1 + ny * sign);
      ctx.lineTo(b.x2 + nx * sign, b.y2 + ny * sign);
      ctx.stroke();
    }
  }
  ctx.restore();
}

const PROTONS: Record<ElementLang, string> = {
  sv: "protoner",
  en: "protons",
  da: "protoner",
  fi: "protonia",
  de: "Protonen",
  fr: "protons",
};

/** Textraden i caption-läget, härledd ur namnet. Tom när inget grundämne hittas. */
export function captionText(text: string, style: ElementsDefaults["captionStyle"], lang: ElementLang, choice = 0): string {
  const spelled = spellWithElements(text, { choice });
  const els = spelled.tokens.filter((t): t is Extract<typeof t, { kind: "element" }> => t.kind === "element");
  if (!els.length) return "";
  if (style === "names") return els.map((t) => elementName(t.element, lang)).join(" · ");
  if (style === "symbols") return els.map((t) => t.element.symbol).join(" · ");
  if (style === "protons") {
    const sum = els.reduce((a, t) => a + t.element.z, 0);
    return `${els.map((t) => t.element.z).join(" + ")} = ${sum} ${PROTONS[lang]}`;
  }
  const parts = spelled.tokens
    .filter((t) => t.kind !== "space")
    .map((t) => (t.kind === "element" ? t.element.symbol : t.kind === "letter" ? t.text.toLocaleUpperCase(lang) : ""));
  return `${parts.join(" + ")} → ${text.trim()}`;
}

function drawCaption(ctx: CanvasRenderingContext2D, rect: Rect, d: ElementsDefaults, input: ElementsDrawInput): void {
  const lang = d.nameLang === "auto" ? input.lang : d.nameLang;
  const line = captionText(input.text ?? "", d.captionStyle, lang, d.choice);
  if (!line) return;
  const lab = d.labelFont ?? d.font;
  let px = rect.h * 0.62;
  const spacing = () => px * d.letterSpacingEm;
  const width = () => {
    ctx.font = font(400, px, lab);
    return ctx.measureText(line).width + spacing() * Math.max(0, Array.from(line).length - 1);
  };
  while (px > 3 && width() > rect.w) px *= 0.94;
  ctx.fillStyle = d.inkColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = font(400, px, lab);
  let x = rect.x + (rect.w - width()) / 2;
  const y = rect.y + rect.h / 2;
  for (const ch of Array.from(line)) {
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + spacing();
  }
}

/** Ladda typsnitten i de vikter lagret använder innan ritning. */
export async function ensureElementsFonts(d: ElementsDefaults): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const families = Array.from(new Set([d.font, d.labelFont].filter(Boolean) as string[]));
  try {
    await Promise.all(
      families.flatMap((f) => [400, 500, d.symbolWeight].map((w) => document.fonts.load(font(w, 24, f)))),
    );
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
  ctx.save();
  if (d.mode === "caption") {
    drawCaption(ctx, rect, d, input);
    ctx.restore();
    return;
  }
  if (d.mode === "molecule") {
    const m = layoutMolecule(rect, d, input);
    const s = m.atoms[0]?.s ?? 0;
    if (!m.pair) drawBonds(ctx, m.bonds, s, d);
    for (const a of m.atoms) drawAtom(ctx, a, d, lang);
    if (m.heart) drawHeart(ctx, m.heart.x, m.heart.y, m.heart.s, d.accentColor);
    ctx.restore();
    return;
  }
  const placed = layoutElements(rect, d, input);
  const phys = input.physShortMm ?? 300;
  for (const p of placed) {
    const detail = d.mode === "single" ? 2 : detailFor(p.s, canvasShortPx, phys, d);
    drawTile(ctx, p, d, lang, detail);
  }
  ctx.restore();
}
