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
import { fmt } from "./geometry";
import { drawFigureCanvas, figureDrawing, figureSvg, type FigureDrawing, type FigureOptions, type FigureStyle } from "./figure";
import { DEFAULT_LOOK, PLACEHOLDER_LENGTH_CM, type BirthLook, type BirthRenderInput } from "./types";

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
  placements: BirthPlacement[];
  /** Index för barn vars hjässa (eller mössa) inte ryms ovanför hälarna. */
  tooLong: number[];
  /** Barnen ryms inte bredvid varandra i rutans bredd. */
  tooWide: boolean;
  /** Längsta barnet som ryms i rutan (cm, nedåt till halv cm). */
  maxLengthCm: number;
  /** Hälarnas linje från framsidans överkant (cm). */
  heelCm: number;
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

export interface BirthLayoutOptions {
  /** Siluett: figurens färg. */
  solid?: string;
  /** Luft under hälarna inne i rutan (% av framsidans höjd). */
  footGapPct?: number;
  /** Hjässan får inte gå högre än så här (cm från överkanten). Standard: rutans överkant. */
  crownTopCm?: number;
  /** Mössor och hår får inte nå högre än så här (cm). Standard: 8 mm från kanten. */
  headroomTopCm?: number;
}

/** Kundens val omsatt till ritverktygets parametrar. */
export function lookToFigure(look: BirthLook): FigureOptions {
  const swaddled = look.pose === "inlindad";
  const sign = look.gaze === "right" ? 1 : look.gaze === "left" ? -1 : 0;
  return {
    pose: look.pose === "gosar" ? "gosar" : "sover",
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
    turn: sign * (swaddled ? 0.8 : 0.7),
    tilt: sign * (swaddled ? 9 : 7),
  };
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

/** Barnens placering för mallens första figurlager (null om mallen saknar ett).
 *  Står texten ovanför barnen får mössor och hår inte gå upp i texten. */
export function birthLayoutForLayers(
  layers: readonly BabyLayerLike[],
  input: BirthRenderInput,
  size: string | null | undefined,
  orientation: "portrait" | "landscape",
  bg: string,
): BirthLayout | null {
  const layer = layers.find((l) => l.type === "baby");
  if (!layer) return null;
  const { wCm, hCm } = frontSizeCm(size, orientation);
  const d = layer.defaults as { style?: FigureStyle; solidColor?: string; footGapPct?: number };
  const above = layers.filter(
    (l) =>
      l.type === "text" &&
      !!(l.defaults as { birthField?: string }).birthField &&
      l.yPct + l.hPct / 2 < layer.yPct + layer.hPct / 2,
  );
  const textBottomCm = Math.max(0, ...above.map((l) => ((l.yPct + l.hPct) / 100) * hCm));
  return layoutBirth(input, layer, wCm, hCm, d.style ?? "mjuk", bg, {
    solid: d.solidColor,
    footGapPct: d.footGapPct,
    ...(above.length
      ? {
          crownTopCm: Math.max((layer.yPct / 100) * hCm, textBottomCm + TEXT_TO_CROWN_CM),
          headroomTopCm: textBottomCm + TEXT_TO_HAT_CM,
        }
      : {}),
  });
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
  const { solid, footGapPct = 0, headroomTopCm = EDGE_CM } = opts;
  const bx = (box.xPct / 100) * frontWcm;
  const by = (box.yPct / 100) * frontHcm;
  const bw = (box.wPct / 100) * frontWcm;
  const bh = (box.hPct / 100) * frontHcm;
  // Hälarna står på rutans underkant, eller lite ovanför när rutan har luft under fötterna.
  const heel = by + bh - (footGapPct / 100) * frontHcm;
  const crownTop = Math.max(by, opts.crownTopCm ?? by);

  const items = input.children.map((c) => {
    const fig = figureDrawing({ ...lookToFigure(c.look), ...(solid ? { solid } : {}) }, style, bg);
    const L = c.lengthCm;
    return {
      fig,
      L,
      left: (-fig.minx / 1000) * L,
      right: (fig.maxx / 1000) * L,
      headroom: (fig.headroom / 1000) * L,
    };
  });

  const tooLong: number[] = [];
  items.forEach((it, i) => {
    const crown = heel - it.L;
    if (crown < crownTop - TOLERANCE_CM || crown - it.headroom < headroomTopCm - TOLERANCE_CM) tooLong.push(i);
  });

  let tooWide = false;
  const centers: number[] = [];
  if (items.length === 1) {
    const it = items[0]!;
    const cx = bx + bw / 2;
    centers.push(cx);
    tooWide = cx - it.left < bx - TOLERANCE_CM || cx + it.right > bx + bw + TOLERANCE_CM;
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

  return {
    placements: items.map((it, i) => ({ cxCm: centers[i]!, crownCm: heel - it.L, lengthCm: it.L, fig: it.fig })),
    tooLong,
    tooWide,
    maxLengthCm: Math.floor((heel - crownTop) * 2) / 2,
    heelCm: heel,
  };
}

/** Hela framsidan som SVG i mm (används i tester och för tumnaglar). */
export function birthFrontSvg(layout: BirthLayout, frontWcm: number, frontHcm: number, uid = "b"): string {
  const safe = uid.replace(/[^A-Za-z0-9_-]/g, "") || "b";
  let defs = "";
  const groups = layout.placements
    .map((p, i) => {
      const svg = figureSvg(p.fig, `${safe}${i}`);
      defs += svg.defs;
      return `<g transform="translate(${fmt(p.cxCm * 10)} ${fmt(p.crownCm * 10)}) scale(${((p.lengthCm * 10) / 1000).toFixed(5)})">${svg.group}</g>`;
    })
    .join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(frontWcm * 10)} ${fmt(frontHcm * 10)}" preserveAspectRatio="none" width="100%" height="100%">` +
    `${defs ? `<defs>${defs}</defs>` : ""}${groups}</svg>`
  );
}

/** Ritar barnen i en 2D-canvas där `frontPx` är framsidans ruta i pixlar.
 *  Samma funktion i editorn och i tryckfilen, så 1:1 håller i trycket. */
export function drawBirthFront(
  ctx: CanvasRenderingContext2D,
  layout: BirthLayout,
  frontWcm: number,
  frontHcm: number,
  frontPx: { x: number; y: number; w: number; h: number },
): void {
  const pxPerCmX = frontPx.w / frontWcm;
  const pxPerCmY = frontPx.h / frontHcm;
  for (const p of layout.placements) {
    const unitsToPx = (p.lengthCm / 1000) * pxPerCmY;
    ctx.save();
    ctx.translate(frontPx.x + p.cxCm * pxPerCmX, frontPx.y + p.crownCm * pxPerCmY);
    ctx.scale((p.lengthCm / 1000) * pxPerCmX, unitsToPx);
    drawFigureCanvas(ctx, p.fig, unitsToPx);
    ctx.restore();
  }
}
