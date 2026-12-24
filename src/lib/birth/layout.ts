// Födelsetavlan: barnen placeras i skala 1:1 på tavlan.
//
// Figurlagrets ruta i mallen bestämmer var barnen får vara: hälarna står på
// rutans underkant, barnen centreras i rutans bredd och hjässan får inte gå
// över rutans överkant. Figurens höjd är alltid barnets längd i centimeter,
// oavsett format, eftersom den räknas om mot framsidans riktiga mått.
//
// Figurerna ritas över hela framsidan (inte bara rutan) så att mössor och
// hår får sticka upp i marginalen ovanför rutan. Editorn och tryckfilen
// använder samma canvasritning (drawBirthFront).
//
// Har formatet mer plats än barnen behöver (litet barn på stort format)
// flyttar composeBirthLayers ihop barnen och texten och centrerar dem som en
// grupp. Passformen (ryms barnen, största längd) räknas alltid på mallens
// ocentrerade rutor.
//
// Liggande (figurlagret har `lying`, liggande format): ett eller två barn
// ritas liggande med huvudet åt vänster och hälarna i linje till höger. Det
// räknas som på en stående tavla som är vriden ett kvarts varv: u = H − y går
// tvärs barnen och v = x från hjässa till häl. Barnens längd centreras i
// rutans bredd och barnen centreras i rutans höjd. Tre eller fyra barn står
// bredvid varandra även i liggande format.
import { fmt } from "./geometry";
import { drawFigureCanvas, figureDrawing, figureSvg, type FigureDrawing, type FigureOptions, type FigureStyle } from "./figure";
import { birthSky, birthSkySvg, drawBirthSky, type EllipseCm, type RectCm, type Sky } from "./sky";
import type { WashKey } from "./line-art";
import { BIRTH_LYING_MAX_CHILDREN, DEFAULT_LOOK, PLACEHOLDER_LENGTH_CM, type BirthLook, type BirthRenderInput } from "./types";

export interface RectPct {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

export interface BirthPlacement {
  /** Figurens mittlinje från framsidans vänsterkant (cm). */
  cxCm: number;
  /** Hjässan från framsidans överkant (cm). */
  crownCm: number;
  lengthCm: number;
  fig: FigureDrawing;
}

export interface BirthLayout {
  /** Liggande: placeringarna är i det vridna systemet (u, v), se ovan. */
  placements: BirthPlacement[];
  /** Index för barn vars hjässa (eller mössa) inte ryms ovanför hälarna. */
  tooLong: number[];
  /** Barnen ryms inte bredvid (liggande: ovanför) varandra i rutan. */
  tooWide: boolean;
  /** Längsta barnet som ryms i rutan (cm, nedåt till halv cm). */
  maxLengthCm: number;
  /** Hälarnas linje från framsidans överkant (cm); liggande från vänsterkanten. */
  heelCm: number;
  /** Barnen ritas liggande med huvudet åt vänster. */
  lying: boolean;
}

const GAP_CM = 1;
/** Tvillingar får nudda och överlappa lite (som på skissen med två inlindade). */
const MIN_GAP_CM = -1;
const TOLERANCE_CM = 0.05;
/** Mössor och tofsar får inte nå närmare framsidans kant än så här: en ram
 *  täcker 3,5 mm av papperet, och lite luft till det. */
const EDGE_CM = 0.8;
/** Står texten över barnen: luft mellan sista textraden och hjässan… */
const TEXT_TO_CROWN_CM = 1;
/** …och mellan textraden och en mössa eller tofs. */
const TEXT_TO_HAT_CM = 0.3;
/** Centrerad grupp: andel av den lediga höjden som hamnar ovanför. Lite
 *  mindre än hälften (optisk mitt), så att gruppen inte ser ut att sjunka. */
const OPTICAL_TOP = 0.45;
/** Mindre ledig höjd än så här (cm) lämnas som den är. */
const MIN_SLACK_CM = 0.1;
/** Hand i hand: handflatornas mittpunkter så här långt isär, i andelar av
 *  handens radie, så att händerna ligger över varandra. */
const HAND_OVERLAP = 0.55;
/** Handflatans radie i figurens enheter (som openHand i figure.ts). */
const PALM_R_UNITS = 31;
/** Liggande: luft mellan barnen och figurrutans kant när gruppen centreras (% av höjden). */
const LYING_PAD_PCT = 1.4;

export interface BirthLayoutOptions {
  /** Siluett: figurens färg. Linjestilarna: linjens färg. */
  solid?: string;
  /** Akvarell: stilens färg, tills kunden väljer en egen. */
  wash?: WashKey;
  /** Luft under hälarna inne i rutan (% av framsidans höjd). */
  footGapPct?: number;
  /** Hjässan får inte gå högre än så här (cm från överkanten). Standard: rutans överkant. */
  crownTopCm?: number;
  /** Mössor och hår får inte nå högre än så här (cm). Standard: 8 mm från kanten. */
  headroomTopCm?: number;
  /** Liggande: ett eller två barn ritas liggande med huvudet åt vänster. */
  lying?: boolean;
  /** Små bilder: enklare akvarell. */
  coarse?: boolean;
}

/** Kundens val omsatt till ritverktygets parametrar. */
export function lookToFigure(look: BirthLook): FigureOptions {
  const swaddled = look.pose === "inlindad";
  const sign = look.gaze === "right" ? 1 : look.gaze === "left" ? -1 : 0;
  const common: FigureOptions = {
    outfit: swaddled ? "lindad" : look.outfit,
    skin: look.skin,
    hair: look.hair,
    hairCol: look.hairColor,
    eyes: look.eyes,
    pacifier: look.detail === "napp",
    pacifierCol: look.detailColor,
    hat: look.detail === "mossa" ? "pom" : look.detail === "bjornmossa" ? "bear" : null,
    hatCol: look.detailColor,
    bow: look.detail === "rosett",
    bowCol: look.detailColor,
    cloth: look.cloth,
    pattern: look.pattern === "ingen" ? null : look.pattern,
    patternCol: look.patternColor === "auto" ? null : look.patternColor,
    // Linjestilarna ritar barnet från sidan: vänt åt vänster eller höger.
    // Rakt fram finns inte där och blir åt vänster (Hand i hand: mot syskonet).
    dir: look.gaze === "right" || (look.gaze === "center" && look.pose === "handihand") ? "right" : "left",
    ...(look.ink ? { ink: look.ink } : {}),
    ...(look.wash ? { wash: look.wash } : {}),
  };
  if (look.pose === "stracker" || look.pose === "handihand") {
    // Posen sträcker en arm åt betraktarens höger och huvudet följer armen.
    // "Vänster" speglar hela figuren; "Rakt fram" behåller armen men vänder
    // nästan inte huvudet.
    const stretch = look.pose === "stracker";
    const center = look.gaze === "center";
    return {
      ...common,
      pose: look.pose,
      facing: look.gaze === "left" ? "left" : "right",
      turn: center ? 0.15 : stretch ? 0.85 : 0.7,
      tilt: center ? 2 : stretch ? 9 : 6,
    };
  }
  return {
    ...common,
    pose: look.pose === "gosar" ? "gosar" : "sover",
    turn: sign * (swaddled ? 0.8 : 0.7),
    tilt: sign * (swaddled ? 9 : 7),
  };
}

/** Två barn som håller varandra i handen: båda i posen Hand i hand, det
 *  vänstra vänt åt höger och det högra åt vänster. */
export function isHandInHand(input: BirthRenderInput): boolean {
  const [a, b] = input.children;
  return (
    input.children.length === 2 &&
    a!.look.pose === "handihand" &&
    b!.look.pose === "handihand" &&
    a!.look.gaze !== "left" &&
    b!.look.gaze === "left"
  );
}

/** Exempelbarnet som visas där det inte finns några kunduppgifter (admin, tumnaglar). */
export function sampleBirthInput(): BirthRenderInput {
  return { children: [{ look: DEFAULT_LOOK, lengthCm: PLACEHOLDER_LENGTH_CM }] };
}

/** Framsidans mått i cm för ett format ("50x70") och en orientering. */
export function frontSizeCm(size: string | null | undefined, orientation: "portrait" | "landscape"): { wCm: number; hCm: number } {
  const m = (size ?? "").match(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)/i);
  if (!m) return orientation === "portrait" ? { wCm: 50, hCm: 70 } : { wCm: 70, hCm: 50 };
  const a = parseFloat(m[1]!.replace(",", "."));
  const b = parseFloat(m[2]!.replace(",", "."));
  return orientation === "portrait"
    ? { wCm: Math.min(a, b), hCm: Math.max(a, b) }
    : { wCm: Math.max(a, b), hCm: Math.min(a, b) };
}

type BabyLayerLike = RectPct & { type: string; defaults: unknown };

const isBirthTextLike = (l: BabyLayerLike): boolean =>
  l.type === "text" && !!(l.defaults as { birthField?: string }).birthField;

/** Var hjässan och mössorna får vara när texten står ovanför barnen. */
function textAboveLimits(
  layers: readonly BabyLayerLike[],
  layer: BabyLayerLike,
  frontHcm: number,
): { crownTopCm: number; headroomTopCm: number } | null {
  const above = layers.filter((l) => isBirthTextLike(l) && l.yPct + l.hPct / 2 < layer.yPct + layer.hPct / 2);
  if (above.length === 0) return null;
  const textBottomCm = Math.max(0, ...above.map((l) => ((l.yPct + l.hPct) / 100) * frontHcm));
  return {
    crownTopCm: Math.max((layer.yPct / 100) * frontHcm, textBottomCm + TEXT_TO_CROWN_CM),
    headroomTopCm: textBottomCm + TEXT_TO_HAT_CM,
  };
}

/** Barnens placering för mallens första figurlager (null om mallen saknar ett).
 *  Står texten ovanför barnen får mössor och hår inte gå upp i texten. */
export function birthLayoutForLayers(
  layers: readonly BabyLayerLike[],
  input: BirthRenderInput,
  size: string | null | undefined,
  orientation: "portrait" | "landscape",
  bg: string,
): BirthLayout | null {
  const { wCm, hCm } = frontSizeCm(size, orientation);
  return birthLayoutForFront(layers, input, wCm, hCm, bg);
}

/** Som birthLayoutForLayers, men med framsidans mått i cm. */
export function birthLayoutForFront(
  layers: readonly BabyLayerLike[],
  input: BirthRenderInput,
  frontWcm: number,
  frontHcm: number,
  bg: string,
): BirthLayout | null {
  const layer = layers.find((l) => l.type === "baby");
  if (!layer) return null;
  const d = layer.defaults as BabyDefaultsLike;
  const lying = !!d.lying;
  return layoutBirth(input, layer, frontWcm, frontHcm, d.style ?? "mjuk", bg, {
    solid: d.solidColor,
    wash: d.wash,
    footGapPct: d.footGapPct,
    lying,
    // Liggande barn har huvudet åt sidan: texten ovanför begränsar inte hjässan.
    ...(lying && isLying(input, true) ? {} : textAboveLimits(layers, layer, frontHcm) ?? {}),
  });
}

type BabyDefaultsLike = {
  style?: FigureStyle;
  solidColor?: string;
  wash?: WashKey;
  footGapPct?: number;
  lying?: boolean;
  stars?: { color: string };
};

/** Ritas barnen liggande? (Liggande lager och högst två barn.) */
export function isLying(input: BirthRenderInput, lyingLayer: boolean): boolean {
  return lyingLayer && input.children.length > 0 && input.children.length <= BIRTH_LYING_MAX_CHILDREN;
}

/** Centrerar barnen och texten som en grupp när formatet har mer plats än
 *  barnen behöver, till exempel ett 56 cm långt barn på 70×100 eller ett
 *  litet barn på 50×70. Figurrutan krymper till det barnen behöver (med
 *  mössor och hår inräknade), textraderna följer med och den lediga höjden
 *  fördelas ovanför och under gruppen. Avstånden mellan text och barn blir
 *  desamma som när barnen fyller formatet, och 1:1 påverkas inte.
 *
 *  Görs bara när barnen ryms och all text står ovanför eller under
 *  figurrutan; annars returneras lagren som de är. Dolda lager rörs inte. */
export function composeBirthLayers<L extends BabyLayerLike & { id: string }>(
  layers: readonly L[],
  input: BirthRenderInput,
  frontWcm: number,
  frontHcm: number,
  bg: string,
  isHidden: (id: string) => boolean = () => false,
): L[] {
  const visible = layers.filter((l) => !isHidden(l.id));
  const fig = visible.find((l) => l.type === "baby");
  if (!fig) return [...layers];
  const top = fig.yPct;
  const bottom = fig.yPct + fig.hPct;
  const texts = visible.filter(isBirthTextLike);
  const above = texts.filter((t) => t.yPct + t.hPct <= top + 0.01);
  const below = texts.filter((t) => t.yPct >= bottom - 0.01);
  if (above.length + below.length !== texts.length) return [...layers];

  const layout = birthLayoutForFront(visible, input, frontWcm, frontHcm, bg);
  if (!layout || layout.placements.length === 0 || layout.tooLong.length > 0 || layout.tooWide) return [...layers];

  const shift = (surplus: number): L[] => {
    const down = surplus * OPTICAL_TOP;
    const up = surplus - down;
    const aboveIds = new Set(above.map((t) => t.id));
    const belowIds = new Set(below.map((t) => t.id));
    return layers.map((l) => {
      if (l.id === fig.id) return { ...l, yPct: l.yPct + down, hPct: l.hPct - surplus };
      if (aboveIds.has(l.id)) return { ...l, yPct: l.yPct + down };
      if (belowIds.has(l.id)) return { ...l, yPct: l.yPct - up };
      return l;
    });
  };

  if (layout.lying) {
    // Liggande: barnen tar höjden av sina bredder och står mitt i rutans höjd.
    // Krymp rutan lika mycket upptill och nertill (barnen centreras igen i
    // den nya rutan), så att det blir samma luft mot texten som mot kanten.
    const H = frontHcm;
    const uMin = Math.min(...layout.placements.map((p) => p.cxCm + (p.fig.minx / 1000) * p.lengthCm));
    const uMax = Math.max(...layout.placements.map((p) => p.cxCm + (p.fig.maxx / 1000) * p.lengthCm));
    const boxTop = (top / 100) * H;
    const boxBottom = (bottom / 100) * H;
    const pad = (LYING_PAD_PCT / 100) * H;
    const room = Math.min(H - uMax - boxTop - pad, boxBottom - (H - uMin) - pad);
    if (!(2 * room > MIN_SLACK_CM)) return [...layers];
    return shift(((2 * room) / H) * 100);
  }

  // Hur mycket högre barnen kunde stå innan de når sin gräns: rutans
  // överkant (mössan inräknad), eller texten när den står ovanför.
  const boxTopCm = (top / 100) * frontHcm;
  const limits = textAboveLimits(visible, fig, frontHcm);
  const crownLimit = limits?.crownTopCm ?? boxTopCm;
  const hatLimit = limits?.headroomTopCm ?? boxTopCm;
  const slackCm = Math.min(
    ...layout.placements.map((p) => {
      const headroom = (p.fig.headroom / 1000) * p.lengthCm;
      return Math.min(p.crownCm - crownLimit, p.crownCm - headroom - hatLimit);
    }),
  );
  if (!(slackCm > MIN_SLACK_CM)) return [...layers];
  return shift((slackCm / frontHcm) * 100);
}

export function layoutBirth(
  input: BirthRenderInput,
  box: RectPct,
  frontWcm: number,
  frontHcm: number,
  style: FigureStyle,
  bg: string,
  opts: BirthLayoutOptions = {},
): BirthLayout {
  if (isLying(input, !!opts.lying)) {
    // Vrid ett kvarts varv: rutan i det stående systemet (u, v) där u = H − y
    // och v = x. Framsidans bredd blir H och höjden W.
    const vbox: RectPct = { xPct: 100 - box.yPct - box.hPct, yPct: box.xPct, wPct: box.hPct, hPct: box.wPct };
    const core = layoutCore(input, vbox, frontHcm, frontWcm, style, bg, {
      solid: opts.solid,
      wash: opts.wash,
      coarse: opts.coarse,
      headroomTopCm: opts.headroomTopCm ?? EDGE_CM,
      centerLength: true,
    });
    return { ...core, lying: true };
  }
  return { ...layoutCore(input, box, frontWcm, frontHcm, style, bg, opts), lying: false };
}

function layoutCore(
  input: BirthRenderInput,
  box: RectPct,
  frontWcm: number,
  frontHcm: number,
  style: FigureStyle,
  bg: string,
  opts: BirthLayoutOptions & { centerLength?: boolean },
): Omit<BirthLayout, "lying"> {
  const { solid, wash, footGapPct = 0, headroomTopCm = EDGE_CM } = opts;
  const bx = (box.xPct / 100) * frontWcm;
  const by = (box.yPct / 100) * frontHcm;
  const bw = (box.wPct / 100) * frontWcm;
  const bh = (box.hPct / 100) * frontHcm;
  const crownTop = Math.max(by, opts.crownTopCm ?? by);

  const items = input.children.map((c) => {
    const fig = figureDrawing({ ...lookToFigure(c.look), ...(solid ? { solid } : {}), ...(wash ? { ownWash: wash } : {}) }, style, bg, opts.coarse);
    const L = c.lengthCm;
    return {
      fig,
      L,
      left: (-fig.minx / 1000) * L,
      right: (fig.maxx / 1000) * L,
      headroom: (fig.headroom / 1000) * L,
    };
  });

  // Hälarna står på rutans underkant, eller lite ovanför när rutan har luft
  // under fötterna. Liggande centreras gruppens längd (mössor inräknade) i
  // rutan, men aldrig så att hälarna hamnar utanför den.
  const boxEnd = by + bh;
  let heel = boxEnd - (footGapPct / 100) * frontHcm;
  if (opts.centerLength && items.length > 0) {
    const groupLen = Math.max(...items.map((it) => it.L + it.headroom));
    heel = Math.min(boxEnd, by + bh / 2 + groupLen / 2);
  }

  const tooLong: number[] = [];
  items.forEach((it, i) => {
    const crown = heel - it.L;
    if (crown < crownTop - TOLERANCE_CM || crown - it.headroom < headroomTopCm - TOLERANCE_CM) tooLong.push(i);
  });

  let tooWide = false;
  const centers: number[] = [];
  if (items.length === 1) {
    // Kroppen mitt i rutan; en utsträckt arm (Sträcker) som skulle gå utanför
    // flyttar barnet precis så mycket att armen ryms.
    const it = items[0]!;
    let cx = bx + bw / 2;
    if (it.left + it.right <= bw) cx = Math.min(Math.max(cx, bx + it.left), bx + bw - it.right);
    centers.push(cx);
    tooWide = cx - it.left < bx - TOLERANCE_CM || cx + it.right > bx + bw + TOLERANCE_CM;
  } else if (items.length === 2 && isHandInHand(input) && items[0]!.fig.reach && items[1]!.fig.reach) {
    // Hand i hand: det högra barnet flyttas så att handflatorna ligger över
    // varandra (det högra barnets hand ritas ovanpå).
    const [a, b] = items as [(typeof items)[0], (typeof items)[0]];
    const handA = (a.fig.reach![0] / 1000) * a.L;
    const handB = (b.fig.reach![0] / 1000) * b.L; // negativ: vänd åt vänster
    const palm = ((PALM_R_UNITS / 1000) * (a.L + b.L)) / 2;
    const offset = handA + HAND_OVERLAP * palm - handB; // cxB − cxA
    const total = a.left + offset + b.right;
    tooWide = total > bw + TOLERANCE_CM;
    const cxA = bx + (bw - total) / 2 + a.left;
    centers.push(cxA, cxA + offset);
  } else if (items.length > 1) {
    const widths = items.reduce((s, it) => s + it.left + it.right, 0);
    const slots = items.length - 1;
    let gap = GAP_CM;
    if (widths + gap * slots > bw) gap = Math.max(MIN_GAP_CM, (bw - widths) / slots);
    const total = widths + gap * slots;
    tooWide = total > bw + TOLERANCE_CM;
    let x = bx + (bw - total) / 2;
    for (const it of items) {
      centers.push(x + it.left);
      x += it.left + it.right + gap;
    }
  }

  const crowns = items.map((it) => heel - it.L);
  if (items.length === 2 && isHandInHand(input) && items[0]!.fig.reach && items[1]!.fig.reach) {
    // Hand i hand: händerna i samma höjd. Det kortare barnet flyttas upp så
    // att handflatorna möts (hjässan hamnar ändå under det längre barnets).
    const handY = (i: number) => crowns[i]! + (items[i]!.fig.reach![1] / 1000) * items[i]!.L;
    const s = items[0]!.L < items[1]!.L ? 0 : 1;
    crowns[s] = crowns[s]! - (handY(s) - handY(1 - s));
  }

  return {
    placements: items.map((it, i) => ({ cxCm: centers[i]!, crownCm: crowns[i]!, lengthCm: it.L, fig: it.fig })),
    tooLong,
    tooWide,
    maxLengthCm: Math.floor(((opts.centerLength ? boxEnd : heel) - crownTop) * 2) / 2,
    heelCm: heel,
  };
}

/** Barnens ytterkant på framsidan (cm) som ellipser, för himlens stjärnor. */
export function birthBabyEllipses(layout: BirthLayout, frontHcm: number): EllipseCm[] {
  return layout.placements.map((p) => {
    const L = p.lengthCm;
    const u0 = p.cxCm + (p.fig.minx / 1000) * L;
    const u1 = p.cxCm + (p.fig.maxx / 1000) * L;
    const v0 = p.crownCm - (p.fig.headroom / 1000) * L;
    const v1 = p.crownCm + L;
    // Stående: u = x, v = y. Liggande: x = v, y = H − u.
    const [x0, x1, y0, y1] = layout.lying ? [v0, v1, frontHcm - u1, frontHcm - u0] : [u0, u1, v0, v1];
    // Ellipsen genom rutans hörn skulle bli för stor: barnet fyller ungefär
    // en ellips inskriven i rutan.
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 };
  });
}

/** Natthimmel: stjärnornas färg och de rutor (i % av framsidan) som ska hållas fria. */
export interface BirthSkyInput {
  color: string;
  /** Textrader (i % av framsidan) som stjärnorna ska hålla sig borta från. */
  avoid: readonly RectPct[];
}

/** Rutorna för födelsetavlans textrader, för himlen (synliga lager). */
export function birthSkyAvoid(layers: readonly BabyLayerLike[]): RectPct[] {
  return layers.filter(isBirthTextLike).map(({ xPct, yPct, wPct, hPct }) => ({ xPct, yPct, wPct, hPct }));
}

/** Natthimlen för figurlagret, eller null när stilen inte har stjärnor. */
export function birthSkyFor(
  layer: { defaults: unknown },
  layers: readonly BabyLayerLike[],
): BirthSkyInput | null {
  const stars = (layer.defaults as BabyDefaultsLike).stars;
  return stars ? { color: stars.color, avoid: birthSkyAvoid(layers) } : null;
}

function skyFor(layout: BirthLayout, sky: BirthSkyInput, frontWcm: number, frontHcm: number): Sky {
  const text: RectCm[] = sky.avoid.map((r) => ({
    x: (r.xPct / 100) * frontWcm,
    y: (r.yPct / 100) * frontHcm,
    w: (r.wPct / 100) * frontWcm,
    h: (r.hPct / 100) * frontHcm,
  }));
  return birthSky(frontWcm, frontHcm, text, birthBabyEllipses(layout, frontHcm));
}

/** Hela framsidan som SVG i mm (används i tester och för tumnaglar). */
export function birthFrontSvg(
  layout: BirthLayout,
  frontWcm: number,
  frontHcm: number,
  uid = "b",
  sky: BirthSkyInput | null = null,
): string {
  const safe = uid.replace(/[^A-Za-z0-9_-]/g, "") || "b";
  let defs = "";
  const groups = layout.placements
    .map((p, i) => {
      const svg = figureSvg(p.fig, `${safe}${i}`);
      defs += svg.defs;
      return `<g transform="translate(${fmt(p.cxCm * 10)} ${fmt(p.crownCm * 10)}) scale(${((p.lengthCm * 10) / 1000).toFixed(5)})">${svg.group}</g>`;
    })
    .join("");
  // Liggande: (u, v) → (x, y) = (v, H − u), dvs. vrid −90° kring nedre vänstra hörnet.
  const babies = layout.lying ? `<g transform="translate(0 ${fmt(frontHcm * 10)}) rotate(-90)">${groups}</g>` : groups;
  const stars = sky ? birthSkySvg(skyFor(layout, sky, frontWcm, frontHcm), sky.color) : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(frontWcm * 10)} ${fmt(frontHcm * 10)}" preserveAspectRatio="none" width="100%" height="100%">` +
    `${defs ? `<defs>${defs}</defs>` : ""}${stars}${babies}</svg>`
  );
}

/** Ritar barnen (och natthimlen) i en 2D-canvas där `frontPx` är framsidans
 *  ruta i pixlar. Samma funktion i editorn och i tryckfilen, så 1:1 håller i
 *  trycket. */
export function drawBirthFront(
  ctx: CanvasRenderingContext2D,
  layout: BirthLayout,
  frontWcm: number,
  frontHcm: number,
  frontPx: { x: number; y: number; w: number; h: number },
  sky: BirthSkyInput | null = null,
): void {
  const pxPerCmX = frontPx.w / frontWcm;
  const pxPerCmY = frontPx.h / frontHcm;
  if (sky) drawBirthSky(ctx, skyFor(layout, sky, frontWcm, frontHcm), sky.color, frontWcm, frontHcm, frontPx);
  if (layout.lying) {
    // (u, v) i cm → pixlar: x = v·kx, y = (H − u)·ky.
    ctx.save();
    ctx.translate(frontPx.x, frontPx.y + frontHcm * pxPerCmY);
    ctx.transform(0, -pxPerCmY, pxPerCmX, 0, 0, 0);
    for (const p of layout.placements) {
      const k = p.lengthCm / 1000;
      ctx.save();
      ctx.translate(p.cxCm, p.crownCm);
      ctx.scale(k, k);
      drawFigureCanvas(ctx, p.fig, k * pxPerCmX);
      ctx.restore();
    }
    ctx.restore();
    return;
  }
  for (const p of layout.placements) {
    const unitsToPx = (p.lengthCm / 1000) * pxPerCmY;
    ctx.save();
    ctx.translate(frontPx.x + p.cxCm * pxPerCmX, frontPx.y + p.crownCm * pxPerCmY);
    ctx.scale((p.lengthCm / 1000) * pxPerCmX, unitsToPx);
    drawFigureCanvas(ctx, p.fig, unitsToPx);
    ctx.restore();
  }
}
