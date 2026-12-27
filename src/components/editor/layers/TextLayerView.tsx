// Renders a text layer in the customer/admin editor preview.
// Uses pt-based font sizing (A4 reference), supports rich-text spans,
// linked-token placeholders, multiline (\n), and decoration ("box" /
// "side-rules" — fitted to the text, not the layer rect).
//
// The layout (line breaks, size, position) comes from layoutTextLayer in
// src/lib/text-fit.ts — the SAME function the print file uses — so the preview
// shows exactly what gets printed: text is wrapped and shrunk until it fits its
// box and never leaves the safe print area (rule from 14 Dec 2026).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TemplateLayer } from "@/lib/template-schema";
import type { TextSpan } from "@/lib/template-schema";
import {
  resolveFontPx,
  resolveLineHeight,
  resolveLetterSpacingEm,
  resolveSpans,
  applyChosenFont,
  decorationDefaults,
  mmToPx,
  displayText,
} from "@/lib/text-typography";
import { designTextFor, layoutTextLayer, segmentsToLines, type Rect } from "@/lib/text-fit";
import { HALO_COLOR, HALO_EM } from "@/lib/readable-ink";

let measureCtx: CanvasRenderingContext2D | null = null;
function measureText(text: string, cssFont: string): number {
  if (typeof document === "undefined") return 0;
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
  if (!measureCtx) return 0;
  measureCtx.font = cssFont;
  return measureCtx.measureText(text).width;
}

/** Räknar upp när webbtypsnitt har laddats, så att mätningen görs om med
 *  rätt typsnitt. */
function useFontsVersion(): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (typeof document === "undefined" || !document.fonts) return;
    let alive = true;
    const bump = () => {
      if (alive) setV((x) => x + 1);
    };
    document.fonts.ready.then(bump).catch(() => undefined);
    document.fonts.addEventListener?.("loadingdone", bump);
    return () => {
      alive = false;
      document.fonts.removeEventListener?.("loadingdone", bump);
    };
  }, []);
  return v;
}

/** Lagrets storlek i px, när föräldern inte skickar den. */
function useBoxSize(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [enabled]);
  return { ref, size };
}

type TextLayer = Extract<TemplateLayer, { type: "text" }>;

interface Props {
  layer: TextLayer;
  /** Effective text after linked-token substitution. */
  effectiveText: string;
  /** Customer-overridable font (falls back to layer default). */
  effectiveFont: string;
  /** Optional spans remapped from template tokens to the rendered text. */
  effectiveSpans?: TextSpan[];
  /** Canvas SHORT side in px — used to size pt and mm against A4. */
  canvasShortPx: number;
  /** Layer height in px — fallback only for legacy fontSizePct templates. */
  layerHeightPx: number;
  /** Customer-overridden font size in pt (Skapa själv). Wins over defaults. */
  effectiveFontSizePt?: number;
  /** The layer box in px (width/height). Measured from the DOM when omitted. */
  boxPx?: { w: number; h: number };
  /** Safe print area in px, relative to the layer box's top-left corner.
   *  Text never extends outside it. Omitted ⇒ only the box limits the text. */
  safePx?: Rect | null;
}

export function TextLayerView({
  layer,
  effectiveText,
  effectiveFont,
  effectiveSpans,
  canvasShortPx,
  layerHeightPx,
  effectiveFontSizePt,
  boxPx,
  safePx,
}: Props) {
  const d = layer.defaults;
  const measured = useBoxSize(!boxPx);
  const fontsVersion = useFontsVersion();
  const boxW = boxPx?.w ?? measured.size.w;
  const boxH = boxPx?.h ?? measured.size.h;
  const unscaledPx =
    typeof effectiveFontSizePt === "number" && effectiveFontSizePt > 0
      ? resolveFontPx({ fontSizePt: effectiveFontSizePt }, canvasShortPx)
      : resolveFontPx(d, canvasShortPx, layerHeightPx);
  const dec = decorationDefaults(d.decoration);
  const font = effectiveFont || d.font;

  // Versaler ändrar bara visningen (samma som tryckfilen).
  const shownText = displayText(d, effectiveText);
  const layout = useMemo(
    () => {
      if (!(boxW > 0 && boxH > 0)) return null;
      const toLines = (t: string, spans: TextSpan[] | undefined) =>
        segmentsToLines(applyChosenFont(resolveSpans(t, spans), effectiveFont, d.font), unscaledPx, canvasShortPx, font, d.color);
      const design = designTextFor(d);
      return layoutTextLayer({
        lines: toLines(shownText, effectiveSpans ?? d.spans),
        designLines: toLines(displayText(d, design.text), design.spans),
        basePx: unscaledPx,
        letterSpacingEm: resolveLetterSpacingEm(d),
        lineHeight: resolveLineHeight(d),
        fitWidth: !!d.fitWidth,
        align: d.align === "left" ? "left" : d.align === "right" ? "right" : "center",
        valign: d.valign === "top" ? "top" : d.valign === "bottom" ? "bottom" : "middle",
        box: { x: 0, y: 0, w: boxW, h: boxH },
        safe: safePx ?? null,
        decoration: dec
          ? {
              kind: dec.kind === "box" ? "box" : "side-rules",
              padPx: mmToPx(dec.paddingMm ?? 2, canvasShortPx),
              thickPx: Math.max(1, mmToPx(dec.thicknessMm, canvasShortPx)),
              ruleLenPx: dec.ruleLengthMm ? mmToPx(dec.ruleLengthMm, canvasShortPx) : null,
            }
          : null,
        measure: measureText,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      boxW,
      boxH,
      shownText,
      effectiveSpans,
      effectiveFont,
      unscaledPx,
      canvasShortPx,
      fontsVersion,
      d,
      safePx?.x,
      safePx?.y,
      safePx?.w,
      safePx?.h,
    ],
  );

  return (
    <div
      ref={measured.ref}
      className="absolute inset-0"
      style={{
        pointerEvents: "none",
        background: d.backgroundColor || "transparent",
        // multiply låter underliggande tyg/skuggor lysa igenom (tröjnummer).
        mixBlendMode: d.blendMode === "multiply" ? "multiply" : undefined,
      }}
    >
      {layout && dec && layout.frame && (
        <div
          style={{
            position: "absolute",
            left: layout.frame.x,
            top: layout.frame.y,
            width: layout.frame.w,
            height: layout.frame.h,
            border: `${Math.max(1, mmToPx(dec.thicknessMm, canvasShortPx))}px solid ${dec.color}`,
            boxSizing: "border-box",
          }}
        />
      )}
      {layout &&
        dec &&
        layout.rules.map((r, i) => (
          <div
            key={`rule-${i}`}
            style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, background: dec.color }}
          />
        ))}
      {layout &&
        layout.lines.map((line, i) => (
          <div
            key={i}
            data-text-line=""
            style={{
              position: "absolute",
              left: line.x,
              top: line.y,
              height: line.height,
              lineHeight: `${line.height}px`,
              whiteSpace: "pre",
              fontFamily: `"${font}", Inter, sans-serif`,
              fontSize: `${layout.fontPx}px`,
              letterSpacing: `${layout.letterPx}px`,
              color: d.color,
              textShadow: d.halo ? `0 0 ${HALO_EM}em ${HALO_COLOR[d.halo]}` : undefined,
            }}
          >
            {line.pieces.length === 0
              ? "​"
              : line.pieces.map((p, j) => (
                  <span
                    key={j}
                    style={{
                      fontFamily: `"${p.font}", Inter, sans-serif`,
                      fontSize: `${p.px}px`,
                      color: p.color,
                      fontWeight: p.bold ? 700 : 400,
                      fontStyle: p.italic ? "italic" : "normal",
                      textDecoration: p.underline ? "underline" : undefined,
                    }}
                  >
                    {p.text}
                  </span>
                ))}
          </div>
        ))}
    </div>
  );
}
