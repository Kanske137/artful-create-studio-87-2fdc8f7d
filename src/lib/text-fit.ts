// Textlagrens layout — samma beräkning i editorns förhandsvisning
// (TextLayerView) och i tryckfilen (template-snapshot).
//
// Regel (14 dec 2026): texten får ALDRIG hamna utanför tryckytan. Förut bröts
// en lång text till fler rader än rutan rymde, och raderna under (eller över)
// rutan hamnade utanför tavlan, t.ex. underrubriken på Foto till konst i
// liggande format. Nu gäller:
//  - Texten bryts inom rutans bredd och krymps tills alla rader ryms.
//  - Höjden texten får ta är rutans höjd, men minst så hög som mallens egen
//    text (så att mallarna ser ut som de är ritade), och aldrig utanför den
//    säkra ytan: framsidan minus en marginal mot kanten.
//  - Ligger rutan delvis utanför den säkra ytan, krymps den till det som ryms.

import { wrapPieceLines } from "./text-wrap";
import {
  cssFontFor,
  fitWidthScale,
  resolveFontPx,
  substituteTokensWithSpans,
  type MeasurePiece,
  type ResolvedSpan,
} from "./text-typography";
import type { TextDefaults, TextSpan } from "./template-schema";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** En textbit med egen stil. `px` är storleken vid skala 1. */
export interface FitPiece extends MeasurePiece {
  color: string;
  underline: boolean;
}

export type Measure = (text: string, cssFont: string) => number;

/** Avstånd från tryckytans kant som text alltid håller (mm på den färdiga
 *  tavlan). Täcker skärtolerans och canvas-vikningen. */
export const TEXT_SAFE_MARGIN_MM = 5;
/** Andel av rutans bredd som en rad får uppta när texten bryts (hela
 *  rutan, som tryckfilen alltid har brutit). */
export const TEXT_WRAP_RATIO = 1;
/** Lägsta skala när en text krymps för att rymmas (nås i praktiken aldrig). */
export const FIT_BOX_MIN_SCALE = 0.05;
/** Elastiska sidlinjer behåller minst så här stor del av rutans bredd var. */
const MIN_RULE_SHARE = 0.06;

export interface TextBlock {
  scale: number;
  /** Bitar per rad, med `px` multiplicerad med skalan. */
  lines: FitPiece[][];
  /** Bredaste raden inklusive teckenspärrning. */
  width: number;
  /** Blockets höjd (summan av radhöjderna). */
  height: number;
}

/** Radhöjd för en rad: containerns storlek ger en minsta höjd (som i CSS). */
function lineBoxHeight(line: FitPiece[], fontPx: number, lineHeight: number): number {
  const maxPx = line.length ? Math.max(fontPx, ...line.map((p) => p.px)) : fontPx;
  return maxPx * lineHeight;
}

/** Bryt och mät ett textblock vid en viss skala. */
export function measureTextBlock(
  lines: FitPiece[][],
  basePx: number,
  letterSpacingEm: number,
  lineHeight: number,
  maxWidth: number,
  scale: number,
  measure: Measure,
): TextBlock {
  const letterPx = letterSpacingEm * basePx * scale;
  const pieceWidth = (p: FitPiece, s: string) => measure(s, cssFontFor(p)) + letterPx * [...s].length;
  const scaled = lines.map((line) => line.map((p) => ({ ...p, px: p.px * scale })));
  const wrapped = maxWidth > 0 && Number.isFinite(maxWidth) ? wrapPieceLines(scaled, pieceWidth, maxWidth) : scaled;
  let height = 0;
  let width = 0;
  for (const line of wrapped) {
    height += lineBoxHeight(line, basePx * scale, lineHeight);
    width = Math.max(width, line.reduce((w, p) => w + pieceWidth(p, p.text), 0));
  }
  return { scale, lines: wrapped, width, height };
}

/** Största skala (högst `startScale`) där blocket ryms i maxWidth × maxHeight. */
export function fitTextBlock(
  lines: FitPiece[][],
  basePx: number,
  letterSpacingEm: number,
  lineHeight: number,
  maxWidth: number,
  maxHeight: number,
  startScale: number,
  measure: Measure,
): TextBlock {
  const start = startScale > 0 ? startScale : 1;
  const at = (s: number) => measureTextBlock(lines, basePx, letterSpacingEm, lineHeight, maxWidth, s, measure);
  const fits = (b: TextBlock) => b.height <= maxHeight + 1e-6 && !(maxWidth > 0 && b.width > maxWidth + 1e-6);
  const first = at(start);
  if (fits(first)) return first;
  let lo = FIT_BOX_MIN_SCALE;
  let best = at(lo);
  if (!fits(best)) return best;
  let hi = start;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const b = at(mid);
    if (fits(b)) {
      lo = mid;
      best = b;
    } else {
      hi = mid;
    }
  }
  return best;
}

export interface DecorationPx {
  kind: "box" | "side-rules";
  padPx: number;
  thickPx: number;
  /** Fast linjelängd (side-rules) eller null för linjer som fyller ut. */
  ruleLenPx: number | null;
}

export interface TextLayoutInput {
  /** Texten som visas, i rader av stilbitar (px vid skala 1). */
  lines: FitPiece[][];
  /** Mallens egen text i samma lager: bestämmer hur hög texten får bli. */
  designLines: FitPiece[][];
  /** Containerns teckenstorlek vid skala 1. */
  basePx: number;
  letterSpacingEm: number;
  lineHeight: number;
  fitWidth: boolean;
  align: "left" | "center" | "right";
  valign: "top" | "middle" | "bottom";
  /** Lagrets ruta. */
  box: Rect;
  /** Säker yta (framsidan minus marginal) i samma koordinater, eller null. */
  safe: Rect | null;
  decoration: DecorationPx | null;
  measure: Measure;
}

export interface LaidOutLine {
  pieces: FitPiece[];
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextLayout {
  scale: number;
  /** Containerns teckenstorlek (basePx × skala). */
  fontPx: number;
  /** Teckenspärrning i px (samma för alla bitar, som CSS). */
  letterPx: number;
  lines: LaidOutLine[];
  /** Ytan texten (och dekorationen) fick använda. */
  region: Rect;
  /** Textens omslutande rektangel. */
  block: Rect;
  /** Ram (box): rektangeln linjen ritas längs, centrerad på kanten. */
  frame: Rect | null;
  /** Sidlinjer (side-rules): fyllda rektanglar. */
  rules: Rect[];
}

/** Lagrets ruta begränsad till den säkra ytan i sidled. */
function clampSpan(start: number, size: number, safeStart: number, safeSize: number): [number, number] {
  let a = Math.max(start, safeStart);
  let b = Math.min(start + size, safeStart + safeSize);
  if (b - a < 1) {
    // Rutan ligger utanför den säkra ytan: flytta in den.
    const s = Math.min(size, safeSize);
    a = Math.min(Math.max(start, safeStart), safeStart + safeSize - s);
    b = a + s;
  }
  return [a, b];
}

/** Lodrätt område: minst rutan, minst mallens egen text, inom den säkra ytan. */
function verticalSpan(
  box: Rect,
  needed: number,
  valign: TextLayoutInput["valign"],
  safe: Rect | null,
): [number, number] {
  const h = Math.max(box.h, needed);
  let a: number;
  let b: number;
  if (valign === "top") {
    a = box.y;
    b = box.y + h;
  } else if (valign === "bottom") {
    b = box.y + box.h;
    a = b - h;
  } else {
    const c = box.y + box.h / 2;
    a = c - h / 2;
    b = c + h / 2;
  }
  if (!safe) return [a, b];
  const sa = safe.y;
  const sb = safe.y + safe.h;
  if (a < sa || b > sb) {
    // Det utökade området får inte gå utanför den säkra ytan. Rutan själv
    // klipps också mot ytan.
    const [ca, cb] = clampSpan(box.y, box.h, sa, safe.h);
    a = Math.max(a, sa);
    b = Math.min(b, sb);
    if (b - a < cb - ca) {
      a = ca;
      b = cb;
    }
  }
  return [a, b];
}

/** Hela textlagrets layout: skala, rader och position. */
export function layoutTextLayer(input: TextLayoutInput): TextLayout {
  const { basePx, letterSpacingEm, lineHeight, measure, decoration: dec } = input;

  // Vågrätt: rutan, inom den säkra ytan.
  const [x0, x1] = input.safe
    ? clampSpan(input.box.x, input.box.w, input.safe.x, input.safe.w)
    : [input.box.x, input.box.x + input.box.w];
  const regionW = x1 - x0;

  // Dekorationens plats runt texten.
  const vInset = dec?.kind === "box" ? dec.padPx + dec.thickPx : 0;
  const hInset =
    dec?.kind === "box"
      ? dec.padPx + dec.thickPx
      : dec?.kind === "side-rules"
        ? dec.padPx + (dec.ruleLenPx ?? regionW * MIN_RULE_SHARE)
        : 0;
  const innerW = Math.max(1, regionW - 2 * hInset);
  const wrapW = innerW * TEXT_WRAP_RATIO;

  // Mallens egen text: hur hög den blir i rutans bredd.
  const designStart = input.fitWidth
    ? fitWidthScale(input.designLines, basePx, letterSpacingEm, innerW, measure)
    : 1;
  const design = measureTextBlock(input.designLines, basePx, letterSpacingEm, lineHeight, wrapW, designStart, measure);

  // Lodrätt: rutan, utökad till mallens text, inom den säkra ytan.
  const [y0, y1] = verticalSpan(input.box, design.height + 2 * vInset, input.valign, input.safe);
  const region: Rect = { x: x0, y: y0, w: regionW, h: y1 - y0 };
  const innerH = Math.max(1, region.h - 2 * vInset);

  // Kundens text: krymps tills den ryms.
  const start = input.fitWidth ? fitWidthScale(input.lines, basePx, letterSpacingEm, innerW, measure) : 1;
  const fit = fitTextBlock(input.lines, basePx, letterSpacingEm, lineHeight, wrapW, innerH, start, measure);

  const fontPx = basePx * fit.scale;
  const letterPx = letterSpacingEm * fontPx;
  const widthOf = (line: FitPiece[]) =>
    line.reduce((w, p) => w + measure(p.text, cssFontFor(p)) + letterPx * [...p.text].length, 0);

  // Placering i området.
  const innerX = region.x + hInset;
  const blockTop =
    input.valign === "top"
      ? region.y + vInset
      : input.valign === "bottom"
        ? region.y + region.h - vInset - fit.height
        : region.y + (region.h - fit.height) / 2;
  const lines: LaidOutLine[] = [];
  let y = blockTop;
  for (const pieces of fit.lines) {
    const width = widthOf(pieces);
    const height = lineBoxHeight(pieces, fontPx, lineHeight);
    const x =
      input.align === "left"
        ? innerX
        : input.align === "right"
          ? innerX + innerW - width
          : innerX + (innerW - width) / 2;
    lines.push({ pieces, x, y, width, height });
    y += height;
  }
  const widest = Math.max(0, ...lines.map((l) => l.width));
  const blockLeft = lines.length ? Math.min(...lines.map((l) => l.x)) : innerX;
  const block: Rect = { x: blockLeft, y: blockTop, w: widest, h: fit.height };

  let frame: Rect | null = null;
  const rules: Rect[] = [];
  if (dec?.kind === "box") {
    frame = {
      x: block.x - dec.padPx - dec.thickPx / 2,
      y: block.y - dec.padPx - dec.thickPx / 2,
      w: block.w + 2 * dec.padPx + dec.thickPx,
      h: block.h + 2 * dec.padPx + dec.thickPx,
    };
  } else if (dec?.kind === "side-rules") {
    const yMid = block.y + block.h / 2 - dec.thickPx / 2;
    const textLeft = block.x;
    const textRight = block.x + block.w;
    if (dec.ruleLenPx) {
      rules.push({ x: textLeft - dec.padPx - dec.ruleLenPx, y: yMid, w: dec.ruleLenPx, h: dec.thickPx });
      rules.push({ x: textRight + dec.padPx, y: yMid, w: dec.ruleLenPx, h: dec.thickPx });
    } else {
      const leftEnd = textLeft - dec.padPx;
      const rightStart = textRight + dec.padPx;
      if (leftEnd > region.x) rules.push({ x: region.x, y: yMid, w: leftEnd - region.x, h: dec.thickPx });
      if (region.x + region.w > rightStart) {
        rules.push({ x: rightStart, y: yMid, w: region.x + region.w - rightStart, h: dec.thickPx });
      }
    }
  }

  return { scale: fit.scale, fontPx, letterPx, lines, region, block, frame, rules };
}

/** Stilsegment (resolveSpans) som rader av textbitar vid skala 1. */
export function segmentsToLines(
  segments: ResolvedSpan[],
  basePx: number,
  canvasShortPx: number,
  defaultFont: string,
  defaultColor: string,
): FitPiece[][] {
  const lines: FitPiece[][] = [[]];
  for (const s of segments) {
    const px = s.fontSizePt ? resolveFontPx({ fontSizePt: s.fontSizePt }, canvasShortPx) : basePx;
    s.text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part.length > 0) {
        lines[lines.length - 1].push({
          text: part,
          px,
          font: s.font || defaultFont,
          bold: !!s.bold,
          italic: !!s.italic,
          color: s.color || defaultColor,
          underline: !!s.underline,
        });
      }
    });
  }
  return lines;
}

/** Mallens egen text i lagret (platshållare ersatta som i en ny design). */
export function designTextFor(
  d: Pick<TextDefaults, "text" | "linkedMapLayerId" | "linkedTokens" | "linkedMapFields" | "spans">,
): { text: string; spans?: TextSpan[] } {
  return substituteTokensWithSpans(d, null);
}

/** Säker yta: framsidan minus TEXT_SAFE_MARGIN_MM mot varje kant. */
export function safeRectFor(front: Rect, pxPerMm: number): Rect {
  const m = Math.max(0, TEXT_SAFE_MARGIN_MM * pxPerMm);
  const mx = Math.min(m, front.w / 4);
  const my = Math.min(m, front.h / 4);
  return { x: front.x + mx, y: front.y + my, w: front.w - 2 * mx, h: front.h - 2 * my };
}

/** Luft mellan text och den vita marginalens innerkant (mm). */
export const MARGIN_TEXT_GAP_MM = 1.5;

/**
 * Säker yta när mallens vita marginal syns. Marginalen ritas alltid överst,
 * både i editorn och i tryckfilen, så text som hamnar under den döljs.
 * Ytan blir därför den vanliga säkra ytan begränsad till insidan av
 * marginalen, med lite luft mot dess innerkant.
 *  - marginBox: marginallagrets ruta (framsidan)
 *  - thickPx: marginalens tjocklek i px (thicknessPct av kortsidan)
 */
export function withinMargin(safe: Rect, marginBox: Rect, thickPx: number, pxPerMm: number): Rect {
  if (!(thickPx > 0)) return safe;
  const cap = Math.min(marginBox.w, marginBox.h) * 0.4;
  const inset = Math.min(cap, thickPx + MARGIN_TEXT_GAP_MM * Math.max(0, pxPerMm));
  const x0 = Math.max(safe.x, marginBox.x + inset);
  const y0 = Math.max(safe.y, marginBox.y + inset);
  const x1 = Math.min(safe.x + safe.w, marginBox.x + marginBox.w - inset);
  const y1 = Math.min(safe.y + safe.h, marginBox.y + marginBox.h - inset);
  if (x1 <= x0 || y1 <= y0) return safe;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
