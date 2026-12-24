// Multi-layer snapshot renderer. Loops template layers in zIndex order and
// composites them onto a single 2D canvas at the requested print resolution.
//
// Each layer type has its own draw step:
//   - map     → spin up a headless Mapbox GL instance, await idle, drawImage
//   - text    → ctx.fillText with the layer's font/colour/align/sizePct
//   - image   → load + drawImage with shape clipping
//   - line    → strokeRect / strokeLine
//   - margin  → strokeRect inset
//
// Map layers are rendered SEQUENTIALLY (one Mapbox instance at a time) to
// avoid GPU context exhaustion on weaker devices. The customer's live values
// (mapCenter/mapZoom/mapStyleId/etc.) override the LIVE layer's defaults; all
// other map layers stay locked to their template defaults.
import mapboxgl from "mapbox-gl";
import { drawAcrylicStud, STUD_DIAMETER_CM, STUD_INSET_CM } from "./acrylic-stud";
import { textureForHex, preloadTexture } from "./frame-textures";
import { FRAME_FRONT_CM, FRAME_LIP_CM, HANGER_SLAT_CM, HANGER_SLAT_ABOVE_CM, hangerOverhangCm } from "./gelato-geometry";
import { drawShapeOnCanvas, type ClipShape } from "./shape-clip";
import { getMapboxToken, styleUrl } from "./mapbox";
import type { Template, TemplateLayer, TextSpan } from "./template-schema";
import { getActiveLayoutBlock, applyContentVariant } from "./template-schema";
import type { LayerValue, MapIcon } from "@/stores/editorStore";
import { getActiveMarginInsetsPct, expandRectForRemovedMargin, layerFillsWrap } from "./layer-utils";
import { isAiPhotoOriginal } from "./ai-photo-original";
import {
  buildEffectiveTextWithSpans,
  cssFontFor,
  decorationDefaults,
  displayText,
  mmToPx,
  resolveFontPx,
  resolveLineHeight,
  resolveLetterSpacingEm,
  resolveSpans,
  applyChosenFont,
  type LinkedPlace,
} from "./text-typography";
import { designTextFor, layoutTextLayer, safeRectFor, segmentsToLines, withinMargin } from "./text-fit";
import { iconSvgString } from "./map-icon-catalog";
import { canvasSpacing } from "./canvas-letter-spacing";
import { renderStarmap } from "./starmap-render";
import { applyFlowLayout } from "./flow-layout";
import { mapPrintView, mapReferencePxPerCm, withDevicePixelRatio, type MapPrintView, type PxRect } from "./map-print-view";
import { applyRouteToMap, isRouteLayerId, overlayAvoidPct, paddedBounds, routeFitPaddingPx, type RouteRenderOptions, routeMapStyleId, usableBounds, waitForRouteRendered } from "./race/route-map";
import { elevationSeries } from "./race/geo";
import { raceFieldText, raceStatItems } from "./race/derive";
import { drawElevationProfile } from "./race/render-elevation";
import { drawRaceStats, ensureRaceStatsFonts } from "./race/render-stats";
import { drawElements, elementsSourceText, ensureElementsFonts } from "./elements/render-elements";
import { elementLangFor } from "./elements/spell";
import { applyKidsChoices, drawKids, ensureKidsFonts, kidsLangOf, kidsSourceTexts } from "./kids/render-kids";
import { applyMoleculeChoices } from "./molecules/apply";
import { moleculeLangFor } from "./molecules/names";
import { drawMoleculeLayer, ensureMoleculeFonts } from "./molecules/render-molecule";
import { applySpeciesChoices } from "./nature/apply";
import { drawSpeciesLayer, ensureSpeciesFonts } from "./nature/render-species";
import { drawFlowersLayer, ensureFlowersFonts } from "./nature/render-flowers";
import { drawCatchLayer, ensureCatchFonts } from "./nature/render-catch";
import { drawBirdsLayer, ensureBirdsFonts } from "./nature/render-birds";
import { drawAnatomyLayer, ensureAnatomyFonts } from "./anatomy/render-anatomy";
import { drawPlaceLayer, ensurePlaceFonts } from "./places/render-place";
import { speciesLangFor } from "./nature/species";
import { drawBackdrop } from "./elements/render-backdrop";
import { drawSplits } from "./race/render-splits";
import type { Bounds, RaceRenderInput, RaceRoute } from "./race/types";
import { drawWaveform } from "./song/render-waveform";
import { drawLyrics, ensureLyricsFont } from "./song/render-lyrics";
import { generateWaveSamples } from "./song/waveform";
import type { SongRenderInput } from "./song/types";
import { birthSkyFor, composeBirthLayers, drawBirthFront, layoutBirth, sampleBirthInput } from "./birth/layout";
import type { BirthRenderInput } from "./birth/types";
import { placeBirthLayout } from "./birth/placement";

/** Samma luft runt banan som editorns första anpassning (MapLayerInstance). */
const ROUTE_FIT_FRAC = 0.06;

export interface TemplateSnapshotInput {
  template: Template;
  orientation: "portrait" | "landscape";
  size: string; // "30x40"
  /** "poster" | "canvas" — determines whether the canvasLayout (if any) is
   *  used instead of defaultLayout. */
  productType?: string | null;
  /** Active named-layout id ("Stil"). Defaults to the implicit Standard. */
  layoutId?: string | null;

  /** Aktiv innehållsvariant (t.ex. vald drink) — löser bild/accentfärg ur
   *  template.contentVariants vid rendering. */
  contentVariantId?: string | null;

  /** Lopptavla: bana, kundens fält och reglage. Utelämnad ⇒ inga loppdata. */
  race?: RaceRenderInput | null;

  /** Låttavla: vald låt (vågens frö) och låttexten. Utelämnad ⇒ exempelvåg. */
  song?: SongRenderInput | null;
  /** Text i låttextlagret när kunden inte har någon (förhandsbilder). */
  songPlaceholderLyrics?: string;

  /** Födelsetavla: barnen (utseende och längd). Utelämnad ⇒ exempelbarnet. */
  birth?: BirthRenderInput | null;

  // Per-layer values keyed by layer id. When provided, these override the
  // legacy live* fields. Falls back to layer.defaults when missing.
  layerValues?: Record<string, LayerValue>;
  /** Butikens språk (grundämnesnamn, datum). Utelämnat ⇒ svenska. */
  locale?: string;

  /** Customer-driven rect overrides (size slider / drag) keyed by layer id. */
  layerTransforms?: Record<string, { xPct?: number; yPct?: number; wPct?: number; hPct?: number }>;

  // Legacy live customer state — overrides defaults on the FIRST map/text
  // layer when `layerValues` is not supplied.
  liveMapCenter: [number, number];
  liveMapZoom: number;
  liveMapStyleId: string;
  liveMapShape: "rect" | "circle" | "heart" | "star";
  liveShowLabels: boolean;
  liveText: string;
  liveTextFont: string;
  liveTextVisible: boolean;
  livePosterBgColor: string;

  // Output sizing
  wrapCm?: number;
  bleedCm?: number;
  /** Koordinatytans wrap per sida (cm) för fullArea-canvaslayouter — dvs.
   *  DJUPET som editorytan visar. Default = wrapCm (bakåtkompatibelt). */
  coordWrapCm?: number;
  hires?: boolean;
  maxPxOverride?: number;

  // Optional frame / canvas-wrap overlay (drawn ON TOP of layers — preview/cart only).
  frameColor?: string;
  frameWidthCm?: number;
  /** Posterhängare (trälist topp+botten + snöre). Endast preview/cart. */
  hangerColor?: string;
  canvasWrap?: boolean;
  /** Akryl-skruvar i hörnen (preview/cart only — aldrig i tryckfil). */
  acrylicCorners?: boolean;

  /** Legacy single-photo overlay applied to every `photo` layer. Used as a
   *  fallback when `photoOverlays` does not have an entry for a given layer. */
  photoOverlayUrl?: string;
  /** Per-photo-layer overlay URLs (customer upload or AI result), keyed by
   *  layer id. Lets multi-photo templates render different images per
   *  behållare. */
  photoOverlays?: Record<string, string>;

  /** Per-aiPhoto-layer face-swap result URLs. Falls back to the layer's
   *  admin-set referenceImageUrl when no result is present. */
  aiPhotoResults?: Record<string, string>;
  /** Per-aiPhoto-layer customer selection of which admin reference image
   *  is active. Used to look up the admin-set focal point so the printed
   *  swap result is cropped the same way as the editor preview. */
  aiPhotoSelectedRefUrl?: Record<string, string>;
  /** Originalfoto: fullupplöst kundfoto per aiPhoto-lager. När resultatet är
   *  samma URL ritas fotot som ett vanligt foto (lagrets beskärning, kundens
   *  panorering och zoom) i stället för som AI-resultat. */
  aiPhotoOriginalUrls?: Record<string, string>;

  /** Customer toggle: when false, the white margin layer is omitted and all
   *  other layers are expanded proportionally to fill the freed area. */
  whiteMarginEnabled?: boolean;

  /** Lager-id:n (photo-typ) vars visade innehåll är ett AI-stylat kundresultat
   *  — endast dessa vattenmärks (Akrams beslut 2026-07-25). */
  aiStyledLayerIds?: string[];
  /** Diagonalt upprepat "Arthena"-vattenmärke på varje BILDLAGER (photo /
   *  aiPhoto / image — inte kartor, text eller bakgrund). Endast kundvända
   *  previews (kundvagnsbild, mockups, 3D). ALDRIG tryckfil — hires-vägen
   *  nollar flaggan i renderHiresTemplateSnapshotSafe och ritsteget
   *  dubbelgardar med `!input.hires`. */
  watermark?: boolean;
}

export interface TemplateSnapshotResult {
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  sizeBytes: number;
}

function pickHiresMaxPx(): number {
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
  // Taket styr de stora formaten (72 px/cm upp till 40×50 på dator, 30×40 på
  // mobil). 70×100 cm får 48 px/cm vid 4800 px långsida. Högre tak ger skarpare
  // storformat (särskilt kartlinjer). renderHiresTemplateSnapshotSafe gör om vid
  // 70 % om GPU:n inte klarar canvasen, så taket är riskfritt.
  if (isMobile) return 3200;
  if (dpr >= 2) return 5600;
  return 4800;
}

function parseSize(size: string, orientation: "portrait" | "landscape") {
  const m = size.match(/(\d+)\s*x\s*(\d+)/i);
  if (!m) return { wCm: 30, hCm: 40 };
  const a = parseInt(m[1], 10);
  const b = parseInt(m[2], 10);
  const wCm = orientation === "portrait" ? Math.min(a, b) : Math.max(a, b);
  const hCm = orientation === "portrait" ? Math.max(a, b) : Math.min(a, b);
  return { wCm, hCm };
}

function createOffscreen(w: number, h: number): HTMLDivElement {
  const el = document.createElement("div");
  el.style.position = "fixed";
  el.style.left = "-99999px";
  el.style.top = "0";
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;
  el.style.pointerEvents = "none";
  el.setAttribute("aria-hidden", "true");
  document.body.appendChild(el);
  return el;
}

/** Apply shape clip via the shared shape-clip util (matches editor exactly). */
function clipForShape(
  ctx: CanvasRenderingContext2D,
  shape: string,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  drawShapeOnCanvas(ctx, shape as ClipShape, x, y, w, h);
}

/** Render a single map layer onto the output canvas at the given pixel rect. */
async function drawMapLayer(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  opts: {
    center: [number, number];
    zoom: number;
    styleId: string;
    showLabels: boolean;
    shape: string;
    /** Ruttkarta: anpassa kartan till exakt detta utsnitt i stället för center/zoom. */
    bounds?: Bounds | null;
    /** Ruttkarta: banan som ska ritas i kartan. */
    route?: { route: RaceRoute; opts: RouteRenderOptions } | null;
    /** Vanliga kartor: rita samma område som i editorn (se map-print-view). */
    view?: { front: PxRect; viewWidthPx?: number | null; referencePxPerCssPx: number } | null;
    /** Punkter (lng, lat) att projicera till utdata-px, t.ex. kundens ikoner. */
    points?: Array<[number, number]>;
  },
): Promise<Array<{ x: number; y: number }>> {
  const isRouteMap = !!(opts.bounds || opts.route);
  // Ruttkartor anpassar sig själva till utsnittet (bounds) — de ritas som förut.
  const pv =
    !isRouteMap && opts.view
      ? mapPrintView({
          rect,
          front: opts.view.front,
          zoom: opts.zoom,
          viewWidthPx: opts.view.viewWidthPx,
          referencePxPerCssPx: opts.view.referencePxPerCssPx,
        })
      : null;
  if (pv) {
    // Fast värde (även 1) så att resultatet inte beror på kundens skärm.
    return withDevicePixelRatio(pv.devicePixelRatio, () => drawMapLayerInner(ctx, rect, opts, pv));
  }
  return drawMapLayerInner(ctx, rect, opts, pv);
}

async function drawMapLayerInner(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  opts: Parameters<typeof drawMapLayer>[2],
  pv: MapPrintView | null,
): Promise<Array<{ x: number; y: number }>> {
  const cssW = pv ? pv.cssW : rect.w;
  const cssH = pv ? pv.cssH : rect.h;
  const container = createOffscreen(cssW, cssH);
  const mapDiv = document.createElement("div");
  mapDiv.style.width = `${cssW}px`;
  mapDiv.style.height = `${cssH}px`;
  container.appendChild(mapDiv);

  let map: mapboxgl.Map | null = null;
  try {
    // Ruttkarta: exakt samma geografiska utsnitt som kunden såg, oavsett
    // pixelstorlek (center/zoom skulle visa ett större område i högupplöst tryck).
    const fit = opts.bounds
      ? { bounds: opts.bounds, fitBoundsOptions: { padding: 0 } }
      : opts.route
        ? {
            bounds: paddedBounds(opts.route.route.bbox, ROUTE_FIT_FRAC),
            fitBoundsOptions: {
              padding: routeFitPaddingPx(opts.route.opts.style, rect.w, rect.h, opts.route.opts.avoidPct),
            },
          }
        : { center: opts.center, zoom: pv ? pv.zoom : opts.zoom };
    map = new mapboxgl.Map({
      container: mapDiv,
      style: styleUrl(opts.styleId),
      ...fit,
      interactive: false,
      attributionControl: false,
      preserveDrawingBuffer: true,
      fadeDuration: 0,
    });

    if (pv && (pv.frontCenterOffsetCss.x !== 0 || pv.frontCenterOffsetCss.y !== 0)) {
      // Utfall bara på ena sidan: kundens mittpunkt ska hamna i lagrets egen
      // mitt, inte i den förlängda ytans mitt.
      const p = map.project(opts.center);
      map.jumpTo({
        center: map.unproject([p.x - pv.frontCenterOffsetCss.x, p.y - pv.frontCenterOffsetCss.y]),
      });
    }

    await new Promise<void>((resolve, reject) => {
      const t = window.setTimeout(() => reject(new Error("Map render timeout")), 30000);
      map!.once("error", (e) => {
        window.clearTimeout(t);
        reject(new Error(`Mapbox error: ${(e as any)?.error?.message ?? "unknown"}`));
      });
      map!.on("idle", () => {
        window.clearTimeout(t);
        resolve();
      });
    });

    if (opts.route) {
      // Ruttlagren läggs efter att stilen laddats; nästa idle-väntan nedan
      // ser till att de hunnit ritas innan canvasen läses av.
      applyRouteToMap(map, opts.route.route, opts.route.opts);
    }

    try {
      const style = map.getStyle();
      if (style?.layers) {
        for (const sl of style.layers) {
          if (isRouteLayerId(sl.id)) continue;
          if (sl.type === "symbol" || sl.id.startsWith("label-")) {
            map.setLayoutProperty(sl.id, "visibility", opts.showLabels ? "visible" : "none");
          }
        }
      }
      // Wait an extra idle cycle for tiles to redraw after toggling labels.
      await new Promise<void>((resolve) => {
        const t = window.setTimeout(() => resolve(), 1500);
        map!.once("idle", () => {
          window.clearTimeout(t);
          resolve();
        });
      });
    } catch (e) {
      console.warn("[template-snapshot] label toggle failed", e);
    }

    if (opts.route) {
      // Rutten måste synas i canvasen innan den läses av: väntetiden ovan
      // kan gå ut innan geojson-lagret ritats, och då blev tryckfilen utan
      // rutt. Kastar efter en stund så att flödet försöker igen eller avbryts.
      await waitForRouteRendered(map);
    }

    const mapCanvas = map.getCanvas();
    ctx.save();
    clipForShape(ctx, opts.shape, rect.x, rect.y, rect.w, rect.h);
    ctx.drawImage(mapCanvas, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
    // Samma projektion som kartan just ritades med (CSS-px → utdata-px).
    const sx = rect.w / cssW;
    const sy = rect.h / cssH;
    return (opts.points ?? []).map(([lng, lat]) => {
      const p = map!.project([lng, lat]);
      return { x: rect.x + p.x * sx, y: rect.y + p.y * sy };
    });
  } finally {
    try {
      map?.remove();
    } catch {
      /* noop */
    }
    if (container.parentNode) container.parentNode.removeChild(container);
  }
}

/** Rasterise an SVG string into an HTMLImageElement at the requested size. */
function loadSvgAsImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  });
}

/** Draw customer-placed icons on top of a map layer, clipped to its shape. */
async function drawMapIcons(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  shape: string,
  icons: MapIcon[],
  /** Utdata-px för ikonerna med lng/lat, i samma ordning (från kartan som ritades). */
  projected: Array<{ x: number; y: number }>,
): Promise<void> {
  if (!icons || icons.length === 0) return;
  // Koppla varje geo-ikon till sin projicerade punkt (samma ordning som anroparen).
  const geoPos = new Map<MapIcon, { x: number; y: number }>();
  let pi = 0;
  for (const ic of icons) {
    if (typeof ic.lng === "number" && typeof ic.lat === "number") {
      const p = projected[pi++];
      if (p) geoPos.set(ic, p);
    }
  }
  // Same proportion as editor preview — 6% of the layer's short side.
  const sizePx = Math.max(8, Math.min(rect.w, rect.h) * 0.06);
  ctx.save();
  clipForShape(ctx, shape, rect.x, rect.y, rect.w, rect.h);
  for (const ic of icons) {
    const svg = iconSvgString(ic.iconId, "#111");
    if (!svg) continue;
    try {
      const img = await loadSvgAsImage(svg);
      let cx: number;
      let cy: number;
      if (typeof ic.lng === "number" && typeof ic.lat === "number") {
        const p = geoPos.get(ic);
        if (!p) continue;
        cx = p.x;
        cy = p.y;
      } else if (typeof ic.xPct === "number" && typeof ic.yPct === "number") {
        cx = rect.x + (ic.xPct / 100) * rect.w;
        cy = rect.y + (ic.yPct / 100) * rect.h;
      } else {
        continue;
      }
      ctx.drawImage(img, cx - sizePx / 2, cy - sizePx / 2, sizePx, sizePx);
    } catch (e) {
      console.warn("[template-snapshot] icon draw failed", ic.iconId, e);
    }
  }
  ctx.restore();
}

/** Kundens text för ett textlager i tryckfilen. Finns ett lagervärde gäller
 *  BARA dess overrideText (null = automatisk text från kartan). Den gamla
 *  live-texten används endast för mallar utan lagervärden: annars blev mallens
 *  råtext ("[[city]] … [[coords]]") kundens text i trycket när kunden inte
 *  rört kartan (2 dec 2026). */
export function textOverrideFor(
  tv: { overrideText: string | null } | null | undefined,
  isLive: boolean,
  liveText: string | null | undefined,
): string | null {
  if (tv) return tv.overrideText;
  return isLive ? liveText ?? null : null;
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  layer: Extract<TemplateLayer, { type: "text" }>,
  liveText: string,
  liveFont: string,
  canvasShortPx: number,
  liveFontSizePt: number | null = null,
  liveSpans?: TextSpan[],
  safe: PxRect | null = null,
): void {
  const d = layer.defaults;
  // Caller resolverar effektiv text via buildEffectiveTextWithSpans, så
  // overrideText === "" (medvetet tomt) MÅSTE respekteras. Använd INTE
  // `liveText || d.text` här — det skulle falla tillbaka på placeholder.
  const text = displayText(d, liveText);
  if (!text.trim()) return;
  // multiply-blend: underliggande tyg/skuggor lyser igenom (tröjnummer) —
  // speglar TextLayerView:s mix-blend-mode. Återställs i slutet av funktionen.
  const prevComposite = ctx.globalCompositeOperation;
  if (d.blendMode === "multiply") ctx.globalCompositeOperation = "multiply";
  const hasBg = !!d.backgroundColor && d.backgroundColor !== "transparent";
  if (hasBg) {
    ctx.save();
    ctx.fillStyle = d.backgroundColor!;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }

  // Basstorlek: kundoverride vinner, annars pt (A4-referens) via samma
  // helper som editorn — sedan legacy %-av-höjd.
  const unscaledPx =
    typeof liveFontSizePt === "number" && liveFontSizePt > 0
      ? resolveFontPx({ fontSizePt: liveFontSizePt }, canvasShortPx)
      : resolveFontPx(d, canvasShortPx, rect.h);
  const font = liveFont || d.font;
  const toLines = (t: string, spans: TextSpan[] | undefined) =>
    segmentsToLines(applyChosenFont(resolveSpans(t, spans), liveFont, d.font), unscaledPx, canvasShortPx, font, d.color);
  const design = designTextFor(d);
  const dec = decorationDefaults(d.decoration);

  ctx.save();
  // Mätningen görs utan teckenspärrning; layouten lägger till den själv.
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "0px";
  const measure = (str: string, cssFont: string) => {
    ctx.font = cssFont;
    return ctx.measureText(str).width;
  };
  // Samma layout som editorn (TextLayerView): texten bryts och krymps tills
  // den ryms i rutan och aldrig hamnar utanför den säkra ytan.
  const layout = layoutTextLayer({
    lines: toLines(text, liveSpans ?? d.spans),
    designLines: toLines(displayText(d, design.text), design.spans),
    basePx: unscaledPx,
    letterSpacingEm: resolveLetterSpacingEm(d),
    lineHeight: resolveLineHeight(d),
    fitWidth: !!d.fitWidth,
    align: d.align === "left" ? "left" : d.align === "right" ? "right" : "center",
    valign: d.valign === "top" ? "top" : d.valign === "bottom" ? "bottom" : "middle",
    box: rect,
    safe,
    decoration: dec
      ? {
          kind: dec.kind === "box" ? "box" : "side-rules",
          padPx: mmToPx(dec.paddingMm ?? 2, canvasShortPx),
          thickPx: Math.max(1, mmToPx(dec.thicknessMm, canvasShortPx)),
          ruleLenPx: dec.ruleLengthMm ? mmToPx(dec.ruleLengthMm, canvasShortPx) : null,
        }
      : null,
    measure,
  });

  // ---- Dekoration (ram / sidlinjer) runt texten ----
  if (dec && layout.frame) {
    const thick = Math.max(1, mmToPx(dec.thicknessMm, canvasShortPx));
    ctx.save();
    ctx.strokeStyle = dec.color;
    ctx.lineWidth = thick;
    ctx.strokeRect(layout.frame.x + thick / 2, layout.frame.y + thick / 2, layout.frame.w - thick, layout.frame.h - thick);
    ctx.restore();
  }
  if (dec && layout.rules.length) {
    ctx.save();
    ctx.fillStyle = dec.color;
    for (const r of layout.rules) ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.restore();
  }

  // ---- Raderna ----
  // Native canvas letter-spacing, or by hand where the canvas lacks it
  // (iOS 18.3 and older), so the print matches the editor's CSS spacing.
  const spacing = canvasSpacing(ctx, layout.letterPx);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  for (const line of layout.lines) {
    const midY = line.y + line.height / 2;
    let x = line.x;
    for (const p of line.pieces) {
      ctx.font = cssFontFor(p);
      ctx.fillStyle = p.color;
      spacing.fill(p.text, x, midY);
      const w = spacing.width(p.text);
      if (p.underline) {
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, p.px * 0.05);
        ctx.beginPath();
        ctx.moveTo(x, midY + p.px * 0.42);
        ctx.lineTo(x + w, midY + p.px * 0.42);
        ctx.stroke();
        ctx.restore();
      }
      x += w;
    }
  }
  ctx.restore();
  ctx.globalCompositeOperation = prevComposite;
}

/**
 * Rita ett lager klippt till sin ruta. Editorn ritar lopp- och låtlagren i en
 * egen kanvas lika stor som rutan, så tryckfilen klipper likadant — inget som
 * syns utanför rutan i tryck men inte i editorn.
 */
function drawClipped(ctx: CanvasRenderingContext2D, rect: PxRect, draw: () => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.w, rect.h);
  ctx.clip();
  try {
    draw();
  } finally {
    ctx.restore();
  }
}

/** Se till att textlagrets typsnitt (inkl. fet/kursiv från spans) är laddat
 *  innan det ritas i canvas — annars kan tryckfilen få reservtypsnitt. */
async function ensureTextFonts(font: string, spans: TextSpan[] | undefined): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const variants = new Set<string>(["400 normal"]);
  for (const s of spans ?? []) variants.add(`${s.bold ? 700 : 400} ${s.italic ? "italic" : "normal"}`);
  const families = new Set<string>([font, ...(spans ?? []).map((s) => s.font).filter((f): f is string => !!f)]);
  const loads: Promise<unknown>[] = [];
  for (const fam of families) {
    for (const v of variants) {
      const [weight, style] = v.split(" ");
      loads.push(document.fonts.load(`${style === "italic" ? "italic " : ""}${weight} 20px "${fam}"`).catch(() => undefined));
    }
  }
  await Promise.all(loads);
}

async function drawImageLayer(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  layer: Extract<TemplateLayer, { type: "image" }>,
): Promise<void> {
  const url = layer.defaults.url;
  if (!url) return;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Image layer load failed"));
    i.src = url;
  });
  ctx.save();
  clipForShape(ctx, layer.defaults.shape, rect.x, rect.y, rect.w, rect.h);
  if (layer.defaults.fit === "contain") {
    const ar = img.width / img.height;
    const rar = rect.w / rect.h;
    let dw = rect.w;
    let dh = rect.h;
    if (ar > rar) {
      dh = rect.w / ar;
    } else {
      dw = rect.h * ar;
    }
    const dx = rect.x + (rect.w - dw) / 2;
    const dy = rect.y + (rect.h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    // cover
    const ar = img.width / img.height;
    const rar = rect.w / rect.h;
    let sw = img.width;
    let sh = img.height;
    if (ar > rar) {
      sw = img.height * rar;
    } else {
      sh = img.width / rar;
    }
    const sx = (img.width - sw) / 2;
    const sy = (img.height - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, rect.x, rect.y, rect.w, rect.h);
  }
  ctx.restore();
}

async function drawPhotoLayer(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  url: string,
  shape: "rect" | "circle" | "heart" | "star",
  fit: "cover" | "contain",
  offsetX: number,
  offsetY: number,
  zoom: number = 1,
): Promise<void> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Photo layer load failed"));
    i.src = url;
  });
  ctx.save();
  clipForShape(ctx, shape, rect.x, rect.y, rect.w, rect.h);
  if (fit === "contain") {
    const ar = img.width / img.height;
    const rar = rect.w / rect.h;
    let dw = rect.w;
    let dh = rect.h;
    if (ar > rar) dh = rect.w / ar;
    else dw = rect.h * ar;
    ctx.drawImage(img, rect.x + (rect.w - dw) / 2, rect.y + (rect.h - dh) / 2, dw, dh);
  } else {
    // Cover + zoom: scale = cover-fit * zoom. sw/sh become smaller as we zoom in.
    const safeZoom = Math.max(1, zoom || 1);
    const scale = Math.max(rect.w / img.width, rect.h / img.height) * safeZoom;
    const sw = rect.w / scale;
    const sh = rect.h / scale;
    const overflowXPx = img.width - sw; // source pixels of horizontal overflow
    const overflowYPx = img.height - sh;
    const maxOffsetXPct = (overflowXPx / sw) * 50; // matches editor clamp
    const maxOffsetYPct = (overflowYPx / sh) * 50;
    const clampedX = Math.max(-maxOffsetXPct, Math.min(maxOffsetXPct, offsetX));
    const clampedY = Math.max(-maxOffsetYPct, Math.min(maxOffsetYPct, offsetY));
    // Editor: positive offsetX shifts the image to the right → source crop
    // moves left → subtract from sx.
    const srcOffsetX = (clampedX / 100) * sw;
    const srcOffsetY = (clampedY / 100) * sh;
    const sx = overflowXPx / 2 - srcOffsetX;
    const sy = overflowYPx / 2 - srcOffsetY;
    ctx.drawImage(img, sx, sy, sw, sh, rect.x, rect.y, rect.w, rect.h);
  }
  ctx.restore();
}

function drawLineLayer(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  layer: Extract<TemplateLayer, { type: "line" }>,
  _pxPerMm: number,
  frontShortPx: number,
): void {
  const d = layer.defaults;
  // Same formula as editor + customer preview (LINE_THICKNESS_MM_TO_SHORT_SIDE_PCT
  // = 0.5 → thickness = thicknessMm * 0.5% of front short side). Renders the
  // line FLUSH against one edge of its bounding rect so corners meet pixel-
  // perfectly when extendLineToMeetCorners has run in the admin.
  const thick = Math.max(1, (d.thicknessMm * 0.5 / 100) * frontShortPx);
  ctx.save();
  ctx.fillStyle = d.color;
  if (d.orientation === "horizontal") {
    ctx.fillRect(rect.x, rect.y, rect.w, thick);
  } else {
    ctx.fillRect(rect.x, rect.y, thick, rect.h);
  }
  ctx.restore();
}

function drawMarginLayer(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  layer: Extract<TemplateLayer, { type: "margin" }>,
  _pxPerMm: number,
  canvasShortPx: number,
): void {
  const d = layer.defaults;
  // thicknessPct is % of the canvas SHORT side → symmetric on all 4 sides.
  const thick = Math.max(1, Math.round((d.thicknessPct / 100) * canvasShortPx));
  ctx.save();
  ctx.fillStyle = d.color;
  // Top
  ctx.fillRect(rect.x, rect.y, rect.w, thick);
  // Bottom
  ctx.fillRect(rect.x, rect.y + rect.h - thick, rect.w, thick);
  // Left
  ctx.fillRect(rect.x, rect.y, thick, rect.h);
  // Right
  ctx.fillRect(rect.x + rect.w - thick, rect.y, thick, rect.h);
  ctx.restore();
}

function drawShapeLayer(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  layer: Extract<TemplateLayer, { type: "shape" }>,
  frontShortPx: number,
): void {
  const d = layer.defaults;
  // Same mm-to-px formula as line/Shape view.
  const sw = Math.max(1, (d.strokeMm * 0.5 / 100) * frontShortPx);
  ctx.save();
  ctx.strokeStyle = d.color;
  ctx.fillStyle = d.color;
  ctx.lineWidth = sw;
  ctx.lineCap = "square";
  ctx.lineJoin = "miter";

  if (d.kind === "line-horizontal") {
    ctx.fillRect(rect.x, rect.y, rect.w, sw);
  } else if (d.kind === "line-vertical") {
    ctx.fillRect(rect.x, rect.y, sw, rect.h);
  } else if (d.kind === "frame-rect") {
    ctx.strokeRect(rect.x + sw / 2, rect.y + sw / 2, rect.w - sw, rect.h - sw);
  } else if (d.kind === "frame-oval") {
    ctx.beginPath();
    ctx.ellipse(
      rect.x + rect.w / 2, rect.y + rect.h / 2,
      Math.max(0, (rect.w - sw) / 2), Math.max(0, (rect.h - sw) / 2),
      0, 0, Math.PI * 2,
    );
    ctx.stroke();
  } else if (d.kind === "frame-rounded") {
    const r = ((d.cornerRadiusPct ?? 5) / 100) * Math.min(rect.w, rect.h);
    const x = rect.x + sw / 2;
    const y = rect.y + sw / 2;
    const w = rect.w - sw;
    const h = rect.h - sw;
    ctx.beginPath();
    if (typeof (ctx as unknown as { roundRect?: unknown }).roundRect === "function") {
      (ctx as unknown as { roundRect: (x: number, y: number, w: number, h: number, r: number) => void })
        .roundRect(x, y, w, h, r);
    } else {
      // Manual fallback
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
    }
    ctx.stroke();
  } else if (d.kind === "frame-double") {
    const gap = Math.max(1, ((d.gapMm ?? 4) * 0.5 / 100) * frontShortPx);
    ctx.strokeRect(rect.x + sw / 2, rect.y + sw / 2, rect.w - sw, rect.h - sw);
    const inset = sw + gap + sw / 2;
    const innerW = Math.max(0, rect.w - inset * 2);
    const innerH = Math.max(0, rect.h - inset * 2);
    if (innerW > 0 && innerH > 0) ctx.strokeRect(rect.x + inset, rect.y + inset, innerW, innerH);
  } else if (d.kind === "frame-corners") {
    const len = Math.min(rect.w, rect.h) * 0.15;
    const o = sw / 2;
    const x1 = rect.x + o, y1 = rect.y + o;
    const x2 = rect.x + rect.w - o, y2 = rect.y + rect.h - o;
    ctx.beginPath();
    // TL
    ctx.moveTo(x1, y1); ctx.lineTo(x1 + len, y1);
    ctx.moveTo(x1, y1); ctx.lineTo(x1, y1 + len);
    // TR
    ctx.moveTo(x2, y1); ctx.lineTo(x2 - len, y1);
    ctx.moveTo(x2, y1); ctx.lineTo(x2, y1 + len);
    // BL
    ctx.moveTo(x1, y2); ctx.lineTo(x1 + len, y2);
    ctx.moveTo(x1, y2); ctx.lineTo(x1, y2 - len);
    // BR
    ctx.moveTo(x2, y2); ctx.lineTo(x2 - len, y2);
    ctx.moveTo(x2, y2); ctx.lineTo(x2, y2 - len);
    ctx.stroke();
  }
  ctx.restore();
}

/** Diagonalt kaklat "Arthena"-vattenmärke över ETT bildlagers rect, klippt
 *  till lagrets form. Anropas direkt efter att lagrets bild ritats så att
 *  senare lager (marginal, text, ram) hamnar ovanpå — exakt som i editorn
 *  där overlayen ligger inuti lagrets wrapper. Vit fyllning + mörk kantlinje
 *  syns på både ljusa och mörka motiv; storlek/täthet skalar med lagrets
 *  kortsida så previews och mockuper får samma visuella täthet. */
function drawLayerWatermark(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  shape: string,
): void {
  const base = Math.min(rect.w, rect.h);
  if (base < 24) return; // för litet för läsbar text
  const fontPx = Math.max(10, Math.round(base * 0.09));
  ctx.save();
  clipForShape(ctx, shape, rect.x, rect.y, rect.w, rect.h);
  ctx.font = `600 ${fontPx}px Inter, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate((-30 * Math.PI) / 180);
  const stepX = ctx.measureText("Arthena").width + fontPx * 2;
  const stepY = fontPx * 2.8;
  // Täck hela den roterade lagerytan — halva diagonalen räcker åt alla håll.
  const half = Math.hypot(rect.w, rect.h) / 2;
  ctx.lineWidth = Math.max(1, fontPx * 0.06);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.18)";
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  let row = 0;
  for (let y = -half; y <= half; y += stepY, row++) {
    const offset = row % 2 === 0 ? 0 : stepX / 2;
    for (let x = -half - stepX; x <= half + stepX; x += stepX) {
      ctx.strokeText("Arthena", x + offset, y);
      ctx.fillText("Arthena", x + offset, y);
    }
  }
  ctx.restore();
}

/**
 * Render the full template (all layers, in zIndex order) to a PNG/JPEG dataURL.
 * Map layers are rendered sequentially to avoid WebGL context exhaustion.
 */
export async function renderTemplateSnapshot(input: TemplateSnapshotInput): Promise<string> {
  const token = await getMapboxToken();
  if (!token) throw new Error("Mapbox token missing");
  mapboxgl.accessToken = token;

  const { wCm: frontWcm, hCm: frontHcm } = parseSize(input.size, input.orientation);
  const wrapCm = Math.max(0, input.wrapCm ?? 0);
  const bleedCm = Math.max(0, input.bleedCm ?? 0);
  const extraCm = wrapCm + bleedCm;
  const wCm = frontWcm + 2 * extraCm;
  const hCm = frontHcm + 2 * extraCm;

  // Tryckfil: 72 px/cm (cirka 183 dpi) sedan 7 dec 2026, förut 48. Taket i
  // pickHiresMaxPx begränsar de stora formaten: 50×70 får cirka 68 px/cm och
  // 70×100 som förut 48 px/cm på dator (4 800 px långsida).
  const PX_PER_CM = input.hires ? 72 : 24;
  const MAX_PX = input.maxPxOverride ?? (input.hires ? pickHiresMaxPx() : 1800);
  const longestPx = Math.max(wCm, hCm) * PX_PER_CM;
  const scale = longestPx > MAX_PX ? MAX_PX / longestPx : 1;
  const w = Math.round(wCm * PX_PER_CM * scale);
  const h = Math.round(hCm * PX_PER_CM * scale);
  const pxPerMm = (PX_PER_CM * scale) / 10;
  // Kundvagnsbildens kart-täthet — reserv för designer utan editorns rutbredd
  // (se map-print-view).
  const mapPxPerCssPx = (PX_PER_CM * scale) / mapReferencePxPerCm(wCm, hCm);

  // Front-zone rect (where layer % coords live). Canvas templates with the
  // legacy fullArea coord-space still anchor layers to the FULL surface;
  // post-migration canvas layouts are front-relative just like posters.
  const namedLayoutForCoord = (() => {
    // Resolve the active named layout to inspect its canvasLayout coordSpace.
    const all = (input.template.extraLayouts ?? []);
    const hit = input.layoutId && input.layoutId !== "default"
      ? all.find((l) => l.id === input.layoutId) : null;
    return hit ?? { canvasLayout: input.template.canvasLayout };
  })();
  const layersIncludeWrap =
    input.productType === "canvas" &&
    !!namedLayoutForCoord.canvasLayout &&
    namedLayoutForCoord.canvasLayout.coordSpace === "fullArea";
  // Koordinatytan (där lagrens % lever) kan vara mindre än tryckytan:
  // fullArea-layouter designades mot front + 2×DJUP (editorytan), medan
  // tryckfilen enligt Gelatos spec är front + 2×(wrap + bleed). Lager på
  // koordinatytans kant förlängs ut i restbandet av bleed-logiken nedan.
  const coordExtraCm = layersIncludeWrap
    ? Math.min(Math.max(0, input.coordWrapCm ?? wrapCm), extraCm)
    : 0;
  const offsetPx = Math.round((extraCm - coordExtraCm) * PX_PER_CM * scale);
  const frontPxX = offsetPx;
  const frontPxY = offsetPx;
  const frontPxW = w - 2 * offsetPx;
  const frontPxH = h - 2 * offsetPx;
  const wrapPxExtra = offsetPx;
  // Sann framsidezon (för margin-lagret, oavsett koordinatyta).
  const trueFrontPx = Math.round(extraCm * PX_PER_CM * scale);
  // Säker yta för text: den sanna framsidan minus marginal mot kanten.
  let safeTextRect = safeRectFor(
    { x: trueFrontPx, y: trueFrontPx, w: w - 2 * trueFrontPx, h: h - 2 * trueFrontPx },
    pxPerMm,
  );

  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("2D ctx unavailable");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Hänger-padding beräknas här för att matcha det som hängar-blocket nedan
  // använder. Resulterande padding tillämpas EFTER att motivet är ritat (se
  // efter hängar-blocket) genom att blitta hela `out` till en större canvas
  // och rita listerna + snöret i paddingytan. Påverkar bara cart-preview
  // för posters med vald hängare — ramvarianter och canvas/aluminium/akryl
  // är helt orörda.
  const hangerActive =
    !input.hires &&
    !!input.hangerColor &&
    (input.productType ?? "posters") === "posters" &&
    (wrapCm + bleedCm) === 0;

  // Background — full extended area (wrap inherits bg)
  ctx.fillStyle = input.livePosterBgColor || "#ffffff";
  ctx.fillRect(0, 0, w, h);

  // Sort layers by zIndex
  const layout = getActiveLayoutBlock(input.template, input.productType, input.layoutId)[input.orientation];
  // Flödesgrupper: lager som filtrerats bort (dolda) lämnar inget hål —
  // samma uträkning som editorns förhandsvisning.
  // Födelsetavla: kundens textplacering, samma som editorns templateLayers.
  const placed = input.template.productOptions.birthOptions?.enabled
    ? placeBirthLayout(layout.layers, layout.flow, input.birth?.placement, input.birth?.children.length ?? 1)
    : { layers: layout.layers, flow: layout.flow };
  const flowed = applyFlowLayout(placed.layers, placed.flow);
  // Födelsetavla: barnen och texten centreras som en grupp när formatet har
  // mer plats än barnen behöver — samma uträkning som editorns templateLayers.
  const flowedLayers = input.template.productOptions.birthOptions?.enabled
    ? composeBirthLayers(
        flowed,
        input.birth ?? sampleBirthInput(),
        frontWcm,
        frontHcm,
        input.livePosterBgColor || layout.background.color,
      )
    : flowed;
  const sortedByZ = [...flowedLayers].sort((a, b) => a.zIndex - b.zIndex);
  // Margin must always render visually on top of all other layers, regardless
  // of its zIndex. Reorder so margin layers are drawn last.
  const allLayers = [
    ...sortedByZ.filter((l) => l.type !== "margin"),
    ...sortedByZ.filter((l) => l.type === "margin"),
  ];
  const marginEnabled = input.whiteMarginEnabled !== false;
  const marginInsets = getActiveMarginInsetsPct(allLayers, frontWcm, frontHcm);
  const marginRemovedInsets = !marginEnabled ? marginInsets : null;
  // Innehållsvariant (vald drink etc.): bild-url + accentfärg appliceras på
  // lagrens defaults; varianttexterna kommer redan via layerValues.
  const activeVariant =
    (input.contentVariantId &&
      (input.template.contentVariants ?? []).find((v) => v.id === input.contentVariantId)) ||
    null;
  const layersBase = marginEnabled ? allLayers : allLayers.filter((l) => l.type !== "margin");
  // Barntavlor: kundens djur, mönster och färg (och textfärger som följer färgen).
  const layers = applySpeciesChoices(
    applyMoleculeChoices(
      applyKidsChoices(
        activeVariant ? layersBase.map((l) => applyContentVariant(l, activeVariant) as typeof l) : layersBase,
        input.layerValues,
      ),
      input.layerValues,
      moleculeLangFor(input.locale ?? "sv"),
    ),
    input.layerValues,
    speciesLangFor(input.locale ?? "sv"),
  );
  // Vit marginal ritas överst (se drawMarginLayer) – text får inte hamna under den.
  const visibleMargin = layers.find((l) => l.type === "margin") as
    | Extract<TemplateLayer, { type: "margin" }>
    | undefined;
  if (visibleMargin) {
    const marginBox = { x: trueFrontPx, y: trueFrontPx, w: w - 2 * trueFrontPx, h: h - 2 * trueFrontPx };
    const thick = Math.max(
      1,
      Math.round((visibleMargin.defaults.thicknessPct / 100) * Math.min(marginBox.w, marginBox.h)),
    );
    safeTextRect = withinMargin(safeTextRect, marginBox, thick, pxPerMm);
  }

  // First map / text layer — used when no `layerValues` is provided so legacy
  // callers (cart pipeline) still produce the same output.
  const liveMapId = layers.find((l) => l.type === "map")?.id ?? null;
  const liveTextId = layers.find((l) => l.type === "text")?.id ?? null;

  // Vattenmärke per BILDLAGER — endast preview. Tryckfiler är alltid hires →
  // dubbelgarden gör flaggan verkningslös där (utöver force-off i
  // renderHiresTemplateSnapshotSafe).
  const layerWatermark = !!input.watermark && !input.hires;

  for (const layer of layers) {
    const t = input.layerTransforms?.[layer.id];
    const baseRect = {
      xPct: t?.xPct ?? layer.xPct,
      yPct: t?.yPct ?? layer.yPct,
      wPct: t?.wPct ?? layer.wPct,
      hPct: t?.hPct ?? layer.hPct,
    };
    const eff = marginRemovedInsets && layer.type !== "margin"
      ? expandRectForRemovedMargin(baseRect, marginRemovedInsets)
      : baseRect;
    const rect = {
      x: frontPxX + (eff.xPct / 100) * frontPxW,
      y: frontPxY + (eff.yPct / 100) * frontPxH,
      w: (eff.wPct / 100) * frontPxW,
      h: (eff.hPct / 100) * frontPxH,
    };
    // Bleed/wrap extension: front-relative full-bleed layers (layerFillsWrap)
    // that touch a front edge get extended into the wrap+bleed band so canvas
    // edges never look empty regardless of size.
    const BLEED_EPS = 0.5;
    const bleedEligible = layerFillsWrap(layer);
    // Lagrets egen yta före utfallsförlängningen — motsvarar editorns ruta.
    const frontRect: PxRect = { ...rect };
    if (wrapPxExtra > 0 && bleedEligible) {
      if (eff.xPct <= BLEED_EPS) { rect.x -= wrapPxExtra; rect.w += wrapPxExtra; }
      if (eff.yPct <= BLEED_EPS) { rect.y -= wrapPxExtra; rect.h += wrapPxExtra; }
      if (eff.xPct + eff.wPct >= 100 - BLEED_EPS) { rect.w += wrapPxExtra; }
      if (eff.yPct + eff.hPct >= 100 - BLEED_EPS) { rect.h += wrapPxExtra; }
    }

    if (layer.type === "map") {
      const lv = input.layerValues?.[layer.id];
      const mv = lv && lv.kind === "map" ? lv : null;
      const isLive = layer.id === liveMapId;
      const center: [number, number] = mv
        ? mv.center
        : isLive
        ? input.liveMapCenter
        : [layer.defaults.center[0]!, layer.defaults.center[1]!];
      const zoom = mv ? mv.zoom : isLive ? input.liveMapZoom : layer.defaults.zoom;
      // Ruttkartor (lopptavlan) visar bara rutten — ingen karta under.
      const styleId = layer.defaults.routeStyle
        ? routeMapStyleId()
        : mv
        ? mv.styleId
        : isLive
        ? input.liveMapStyleId
        : layer.defaults.styleId;
      const showLabels = mv ? mv.showLabels : isLive ? input.liveShowLabels : layer.defaults.showLabels;
      const shape = mv ? mv.shape : isLive ? input.liveMapShape : layer.defaults.shape;
      const routeStyle = layer.defaults.routeStyle;
      const raceRoute = routeStyle ? input.race?.route ?? null : null;
      const routeRender =
        routeStyle && raceRoute && input.race
          ? {
              route: raceRoute,
              opts: {
                style: routeStyle,
                color: input.race.routeColor ?? routeStyle.color,
                showStartFinish: input.race.show.startFinish,
                showKmMarkers: input.race.show.kmMarkers,
                canvasShortPx: Math.min(frontPxW, frontPxH),
                avoidPct: overlayAvoidPct(layers, layer),
              },
            }
          : null;
      const icons = (mv?.icons ?? []) as MapIcon[];
      const iconPoints = icons
        .filter((ic) => typeof ic.lng === "number" && typeof ic.lat === "number")
        .map((ic) => [ic.lng!, ic.lat!] as [number, number]);
      const projected = await drawMapLayer(ctx, rect, {
        center,
        zoom,
        styleId,
        showLabels,
        shape,
        bounds: routeStyle ? usableBounds(mv?.viewBounds) : null,
        route: routeRender,
        view: { front: frontRect, viewWidthPx: mv?.viewWidthPx ?? null, referencePxPerCssPx: mapPxPerCssPx },
        points: iconPoints,
      });
      await drawMapIcons(ctx, rect, shape, icons, projected);
    } else if (layer.type === "text") {
      const lv = input.layerValues?.[layer.id];
      const tv = lv && lv.kind === "text" ? lv : null;
      const isLive = layer.id === liveTextId;
      const visible = tv ? tv.visible : isLive ? input.liveTextVisible : true;
      if (!visible) continue;
      if (layer.defaults.inputOnly) continue;
      // Spegellager: rita källagrets effektiva text i egen stil (bröstnummer).
      if (layer.defaults.mirrorTextLayerId) {
        const srcLv = input.layerValues?.[layer.defaults.mirrorTextLayerId];
        const srcLayer = layers.find((x) => x.id === layer.defaults.mirrorTextLayerId);
        const mirrored =
          srcLv && srcLv.kind === "text"
            ? srcLv.text
            : srcLayer && srcLayer.type === "text"
              ? srcLayer.defaults.text
              : "";
        drawTextLayer(ctx, rect, layer, mirrored, layer.defaults.font, Math.min(frontPxW, frontPxH), null, [], safeTextRect);
        continue;
      }
      const font = tv ? tv.font : isLive ? input.liveTextFont : layer.defaults.font;
      // Resolve effective text via the override-aware helper so customer
      // overrides win, but kartan vinner alltid (overrideText cleared by
      // applyPlaceInternal whenever the linked map updates).
      const mapId = layer.defaults.linkedMapLayerId;
      const mLv = mapId ? input.layerValues?.[mapId] : null;
      const place: LinkedPlace | null =
        mLv && mLv.kind === "map"
          ? { placeName: mLv.placeName, city: mLv.city ?? null, country: mLv.country ?? null, center: mLv.center }
          : mLv && mLv.kind === "starmap"
            ? {
                placeName: mLv.placeName,
                city: mLv.city ?? null,
                country: mLv.country ?? null,
                center: mLv.center,
                dateISO: mLv.dateISO,
              }
            : null;
      let overrideText = textOverrideFor(tv, isLive, input.liveText);
      if (layer.defaults.raceField) {
        // Lopptavla: samma värde som editorn visar (tomt ⇒ placeholder).
        const v = input.race ? raceFieldText(layer.defaults.raceField, input.race) : "";
        overrideText = v ? (layer.defaults.raceFieldUppercase ? v.toLocaleUpperCase("sv-SE") : v) : null;
      }
      const { text, spans } = buildEffectiveTextWithSpans(layer.defaults, place, overrideText);
      await ensureTextFonts(font, spans ?? layer.defaults.spans);
      drawTextLayer(ctx, rect, layer, text, font, Math.min(frontPxW, frontPxH), tv?.fontSizePt ?? null, spans, safeTextRect);
    } else if (layer.type === "image") {
      try {
        // Inget vattenmärke på statiska bildlager — mallgrafik utan AI.
        await drawImageLayer(ctx, rect, layer);
      } catch (e) {
        console.warn("[template-snapshot] image layer failed", e);
      }
    } else if (layer.type === "photo") {
      const url =
        input.photoOverlays?.[layer.id] ??
        input.photoOverlayUrl ??
        layer.defaults.placeholderUrl;
      if (url) {
        const lv = input.layerValues?.[layer.id];
        const pv = lv && lv.kind === "photo" ? lv : null;
        const shape = pv?.shape ?? layer.defaults.shape;
        const offsetX = pv?.offsetX ?? 0;
        const offsetY = pv?.offsetY ?? 0;
        const zoom = pv?.zoom ?? 1;
        try {
          await drawPhotoLayer(ctx, rect, url, shape, layer.defaults.fit, offsetX, offsetY, zoom);
          // Vattenmärke endast när lagret visar ett AI-stylat kundresultat.
          if (layerWatermark && input.aiStyledLayerIds?.includes(layer.id)) {
            drawLayerWatermark(ctx, rect, shape);
          }
        } catch (e) {
          console.warn("[template-snapshot] photo layer failed", e);
        }
      }
    } else if (layer.type === "aiPhoto") {
      const aiResultUrl = input.aiPhotoResults?.[layer.id] ?? null;
      const url = aiResultUrl ?? layer.defaults.referenceImageUrl;
      if (url) {
        const lv = input.layerValues?.[layer.id];
        const av = lv && lv.kind === "aiPhoto" ? lv : null;
        const shape = (av?.shape ?? layer.defaults.shape) as "rect" | "circle" | "heart" | "star";
        // Resolve admin focal for the active reference (face-swap result has
        // identical dimensions, so the focal applies cleanly). Falls back
        // to per-layer offset for placeholders / removeBg.
        const refList = layer.defaults.referenceImages ?? [];
        const activeRefUrl =
          input.aiPhotoSelectedRefUrl?.[layer.id] ?? layer.defaults.referenceImageUrl ?? null;
        const activeRef = activeRefUrl
          ? refList.find((r) => r.url === activeRefUrl) ?? null
          : null;
        // Originalfoto: kundens eget foto, ritat som ett vanligt foto.
        const isOriginal = isAiPhotoOriginal(layer.id, input.aiPhotoResults, input.aiPhotoOriginalUrls);
        const usingRefOrSwap = !isOriginal && !!(aiResultUrl || activeRefUrl);
        const offsetX = usingRefOrSwap ? activeRef?.focalX ?? 0 : av?.offsetX ?? 0;
        const offsetY = usingRefOrSwap ? activeRef?.focalY ?? 0 : av?.offsetY ?? 0;
        const zoom = av?.zoom ?? 1;
        // Only force `contain` for removeBackground results (Nano Banana 2
        // may not perfectly match target aspect; its white padding blends in).
        // For human face-swap (Replicate preserves reference dimensions) and
        // pet swap (prompt enforces same aspect as reference), use the
        // layer's default fit so the print fills the layer exactly like the
        // reference image — matches the editor preview, no empty edges.
        const aiSubjectKind = layer.defaults.subjectKind ?? "human";
        const fit = isOriginal
          ? "cover"
          : aiResultUrl && aiSubjectKind === "removeBackground"
            ? "contain"
            : layer.defaults.fit;
        // removeBackground only: composite the per-layer backdropColor BEHIND
        // the (potentially transparent) AI result so alpha pixels reveal the
        // exact configured hex — not the global poster bg. Respects the
        // layer's shape clip so e.g. circle layers don't paint outside.
        const backdropColor = (layer.defaults as { backdropColor?: string })
          .backdropColor;
        if (aiResultUrl && !isOriginal && aiSubjectKind === "removeBackground" && backdropColor) {
          ctx.save();
          clipForShape(ctx, shape, rect.x, rect.y, rect.w, rect.h);
          ctx.fillStyle = backdropColor;
          ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
          ctx.restore();
        }
        try {
          await drawPhotoLayer(ctx, rect, url, shape, fit, offsetX, offsetY, zoom);
          // Vattenmärke endast på kundens EGET AI-resultat — referens- och
          // demobilder märks med exempelpillen i editorn i stället.
          const demoUrl = (layer.defaults as { demoResultUrl?: string }).demoResultUrl ?? null;
          if (layerWatermark && aiResultUrl && !isOriginal && aiResultUrl !== demoUrl) {
            drawLayerWatermark(ctx, rect, shape);
          }
        } catch (e) {
          console.warn("[template-snapshot] aiPhoto layer failed", e);
        }
      }
    } else if (layer.type === "line") {
      drawLineLayer(ctx, rect, layer, pxPerMm, Math.min(frontPxW, frontPxH));
    } else if (layer.type === "shape") {
      drawShapeLayer(ctx, rect, layer, Math.min(frontPxW, frontPxH));
    } else if (layer.type === "starmap") {
      // Deterministisk — samma renderare som editorns StarmapLayerView, så
      // tryckfil = förhandsvisning utan att något behöver skickas in som bild.
      const lv = input.layerValues?.[layer.id];
      const sv = lv && lv.kind === "starmap" ? lv : null;
      renderStarmap(
        ctx,
        { x: rect.x, y: rect.y, w: rect.w, h: rect.h },
        {
          dateISO: sv?.dateISO ?? layer.defaults.dateISO,
          timeHHMM: sv?.timeHHMM ?? layer.defaults.timeHHMM,
          lat: (sv?.center ?? layer.defaults.center)[1],
          lon: (sv?.center ?? layer.defaults.center)[0],
        },
        {
          bgColor: layer.defaults.bgColor,
          starColor: layer.defaults.starColor,
          lineColor: layer.defaults.lineColor,
          gridColor: layer.defaults.gridColor,
          showConstellations: sv?.showConstellations ?? layer.defaults.showConstellations,
          showGrid: sv?.showGrid ?? layer.defaults.showGrid,
          magLimit: layer.defaults.magLimit,
          shape: layer.defaults.shape,
        },
      );
    } else if (layer.type === "elevation") {
      // Lopptavla: samma renderare som editorns RaceElevationView.
      const r = input.race?.route;
      if (r?.ele) {
        const routeMap = layers.find((x) => x.type === "map" && x.defaults.routeStyle);
        const baseColor =
          routeMap && routeMap.type === "map" ? routeMap.defaults.routeStyle!.color : "#FC4C02";
        drawClipped(ctx, rect, () => drawElevationProfile(
          ctx,
          rect,
          elevationSeries(r.coords, r.ele),
          layer.defaults,
          input.race?.routeColor ?? baseColor,
          Math.min(frontPxW, frontPxH),
        ));
      }
    } else if (layer.type === "splits") {
      const sp = input.race?.splits;
      if (sp && sp.length) {
        const routeMap = layers.find((x) => x.type === "map" && x.defaults.routeStyle);
        const baseColor =
          routeMap && routeMap.type === "map" ? routeMap.defaults.routeStyle!.color : "#FC4C02";
        try {
          await document.fonts?.load(`500 20px "${layer.defaults.font}"`);
        } catch {
          /* fallback-font */
        }
        drawClipped(ctx, rect, () =>
          drawSplits(ctx, rect, sp, layer.defaults, input.race?.routeColor ?? baseColor, Math.min(frontPxW, frontPxH)),
        );
      }
    } else if (layer.type === "baby") {
      // Födelsetavla: samma ritning som editorns BabyLayerView, över hela
      // framsidan i dess riktiga mått — figurens höjd = barnets längd i cm.
      const birthLayout = layoutBirth(
        input.birth ?? sampleBirthInput(),
        eff,
        frontWcm,
        frontHcm,
        layer.defaults.style,
        input.livePosterBgColor || layout.background.color,
        { solid: layer.defaults.solidColor, wash: layer.defaults.wash, footGapPct: layer.defaults.footGapPct, lying: layer.defaults.lying },
      );
      drawBirthFront(
        ctx,
        birthLayout,
        frontWcm,
        frontHcm,
        { x: frontPxX, y: frontPxY, w: frontPxW, h: frontPxH },
        birthSkyFor(layer, layers),
      );
    } else if (layer.type === "waveform") {
      // Låttavla: samma renderare som editorns WaveformView.
      const song = input.song;
      const samples = generateWaveSamples(
        song?.seedKey ?? "arthena||0",
        song?.durationSec ?? null,
        song?.synced ?? null,
      );
      if (layer.defaults.style === "player" && layer.defaults.font) {
        try {
          await document.fonts?.load(`500 20px "${layer.defaults.font}"`);
        } catch {
          /* fallback-font */
        }
      }
      drawClipped(ctx, rect, () =>
        drawWaveform(ctx, rect, samples, layer.defaults, Math.min(frontPxW, frontPxH), {
          durationSec: song?.durationSec ?? null,
        }),
      );
    } else if (layer.type === "lyrics") {
      const text = input.song?.lyricsText?.trim() ? input.song.lyricsText : input.songPlaceholderLyrics ?? "";
      if (text.trim() || layer.defaults.discColor || layer.defaults.holeColor) {
        await ensureLyricsFont(layer.defaults);
        drawClipped(ctx, rect, () => drawLyrics(ctx, rect, text, layer.defaults, Math.min(frontPxW, frontPxH)));
      }
    } else if (layer.type === "backdrop") {
      drawClipped(ctx, rect, () =>
        drawBackdrop(ctx, rect, layer.defaults, Math.min(frontPxW, frontPxH), Math.min(frontWcm, frontHcm) * 10, undefined, frontRect),
      );
    } else if (layer.type === "molecule") {
      // Molekyltavla: samma ritning som editorns MoleculeLayerView.
      await ensureMoleculeFonts(layer.defaults);
      drawClipped(ctx, rect, () => drawMoleculeLayer(ctx, rect, layer.defaults));
    } else if (layer.type === "species") {
      // Faktaplansch: samma ritning som editorns SpeciesLayerView.
      await ensureSpeciesFonts(layer.defaults);
      const shortPx = Math.min(frontPxW, frontPxH);
      drawClipped(ctx, rect, () =>
        drawSpeciesLayer(ctx, rect, layer.defaults, {
          lang: speciesLangFor(input.locale ?? "sv"),
          shortPx,
          pxPerMm: shortPx / (Math.min(frontWcm, frontHcm) * 10),
        }),
      );
    } else if (layer.type === "flowers") {
      // Födelseblommor: samma ritning som editorns FlowersLayerView.
      await ensureFlowersFonts(layer.defaults);
      const shortPx = Math.min(frontPxW, frontPxH);
      drawClipped(ctx, rect, () => drawFlowersLayer(ctx, rect, layer.defaults, { lang: speciesLangFor(input.locale ?? "sv"), shortPx }));
    } else if (layer.type === "catch") {
      // Fångsttavla: samma ritning som editorns CatchLayerView.
      await ensureCatchFonts(layer.defaults);
      const shortPx = Math.min(frontPxW, frontPxH);
      drawClipped(ctx, rect, () => drawCatchLayer(ctx, rect, layer.defaults, { lang: speciesLangFor(input.locale ?? "sv"), shortPx }));
    } else if (layer.type === "anatomy") {
      // Anatomi: samma ritning som editorns AnatomyLayerView.
      await ensureAnatomyFonts(layer.defaults);
      const shortPx = Math.min(frontPxW, frontPxH);
      drawClipped(ctx, rect, () => drawAnatomyLayer(ctx, rect, layer.defaults, { lang: speciesLangFor(input.locale ?? "sv"), shortPx }));
    } else if (layer.type === "place") {
      // Platser: samma ritning som editorns PlaceLayerView.
      await ensurePlaceFonts(layer.defaults);
      const shortPx = Math.min(frontPxW, frontPxH);
      drawClipped(ctx, rect, () => drawPlaceLayer(ctx, frontRect, layer.defaults, { lang: speciesLangFor(input.locale ?? "sv"), shortPx }, rect));
    } else if (layer.type === "birds") {
      // Fågelplansch: samma ritning som editorns BirdsLayerView.
      await ensureBirdsFonts(layer.defaults);
      const shortPx = Math.min(frontPxW, frontPxH);
      drawClipped(ctx, rect, () => drawBirdsLayer(ctx, rect, layer.defaults, { lang: speciesLangFor(input.locale ?? "sv"), shortPx }));
    } else if (layer.type === "kids") {
      // Barntavlor: samma ritning som editorns KidsLayerView.
      const src = kidsSourceTexts(layer, layers, input.layerValues);
      await ensureKidsFonts();
      drawClipped(ctx, rect, () =>
        drawKids(
          ctx,
          frontRect,
          layer.defaults,
          {
            name: src.name,
            list: src.list,
            lang: kidsLangOf(layer.defaults, input.locale ?? "sv"),
            physShortMm: Math.min(frontWcm, frontHcm) * 10,
          },
          rect,
        ),
      );
    } else if (layer.type === "elements") {
      // Periodiska systemet: samma ritning som editorns ElementsLayerView.
      const text = elementsSourceText(layer, layers, input.layerValues);
      await ensureElementsFonts(layer.defaults);
      drawClipped(ctx, rect, () =>
        drawElements(
          ctx,
          rect,
          layer.defaults,
          { text, lang: elementLangFor(input.locale ?? "sv"), physShortMm: Math.min(frontWcm, frontHcm) * 10 },
          Math.min(frontPxW, frontPxH),
        ),
      );
    } else if (layer.type === "raceStats") {
      if (input.race) {
        await ensureRaceStatsFonts(layer.defaults);
        const items = raceStatItems(layer.defaults.items, input.race);
        drawClipped(ctx, rect, () =>
          drawRaceStats(ctx, rect, items, layer.defaults, Math.min(frontPxW, frontPxH)),
        );
      }
    } else if (layer.type === "margin") {
      // Margin frames the FRONT zone only — never the wrap/bleed band. This
      // matches the editor's dashed "Synlig framsida" rectangle and keeps the
      // 3D canvas wrap symmetric (motif extends out into the wrap unchanged).
      const frontRect = {
        x: trueFrontPx,
        y: trueFrontPx,
        w: w - 2 * trueFrontPx,
        h: h - 2 * trueFrontPx,
      };
      const shortPx = Math.min(frontRect.w, frontRect.h);
      drawMarginLayer(ctx, frontRect, layer, pxPerMm, shortPx);
    }
  }

  // Frame overlay (preview/cart only — never on hires print). Gelato-geometri:
  // canvasen paddas med ramens utstick; falsens innerkant täcker ~3,5 mm av
  // trycket. Trätextur + geringar så cart-bilden matchar editorns FrameBorder.
  const hasFrame = !!input.frameColor && input.frameColor.trim() !== "";
  if (!input.hires && extraCm === 0 && hasFrame && (input.frameWidthCm ?? 0) > 0) {
    const frameWcm = input.frameWidthCm ?? FRAME_FRONT_CM;
    const fw = Math.max(2, Math.round(frameWcm * PX_PER_CM * scale));
    const lip = Math.max(1, Math.round((FRAME_LIP_CM / frameWcm) * fw));
    const outset = fw - lip;
    const texUrl = textureForHex(input.frameColor);
    let tex: HTMLImageElement | null = null;
    if (texUrl) {
      try { tex = await preloadTexture(texUrl); } catch { tex = null; }
    }
    const fW = w + 2 * outset;
    const fH = h + 2 * outset;
    const framed = document.createElement("canvas");
    framed.width = fW;
    framed.height = fH;
    const fx = framed.getContext("2d");
    if (!fx) throw new Error("2D ctx unavailable (frame pad)");
    fx.imageSmoothingEnabled = true;
    fx.fillStyle = "#ffffff";
    fx.fillRect(0, 0, fW, fH);
    // Motivet i FULL skala; ramen ritas ovanpå kanterna.
    fx.drawImage(out, outset, outset);
    const paintSide = (poly: Array<[number, number]>, rotate: boolean, sx: number, sy: number, sw: number, sh: number) => {
      fx.save();
      fx.beginPath();
      fx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) fx.lineTo(poly[i][0], poly[i][1]);
      fx.closePath();
      fx.clip();
      if (tex) {
        if (rotate) {
          fx.translate(sx + sw, sy);
          fx.rotate(Math.PI / 2);
          fx.drawImage(tex, 0, 0, sh, sw);
        } else {
          fx.drawImage(tex, sx, sy, sw, sh);
        }
      } else {
        fx.fillStyle = input.frameColor!;
        fx.fillRect(sx, sy, sw, sh);
      }
      fx.restore();
    };
    paintSide([[0, 0], [fW, 0], [fW - fw, fw], [fw, fw]], false, 0, 0, fW, fw);
    paintSide([[fw, fH - fw], [fW - fw, fH - fw], [fW, fH], [0, fH]], false, 0, fH - fw, fW, fw);
    paintSide([[0, 0], [fw, fw], [fw, fH - fw], [0, fH]], true, 0, 0, fw, fH);
    paintSide([[fW - fw, fw], [fW, 0], [fW, fH], [fW - fw, fH - fw]], true, fW - fw, 0, fw, fH);
    // 45°-ljusgradient över ramen för djup
    const fgrad = fx.createLinearGradient(0, 0, fW, fH);
    fgrad.addColorStop(0, "rgba(255,255,255,0.20)");
    fgrad.addColorStop(0.5, "rgba(0,0,0,0)");
    fgrad.addColorStop(1, "rgba(0,0,0,0.24)");
    fx.fillStyle = fgrad;
    fx.beginPath();
    fx.rect(0, 0, fW, fH);
    fx.rect(fW - fw, fw, -(fW - 2 * fw), fH - 2 * fw); // inre urklipp (synlig tryckyta)
    fx.fill("evenodd");
    // Mitre-sömmar + ytterkant + innerläpp (matchar mockup-composite)
    fx.strokeStyle = "rgba(0,0,0,0.16)";
    fx.lineWidth = 1;
    fx.beginPath();
    fx.moveTo(0, 0); fx.lineTo(fw, fw);
    fx.moveTo(fW, 0); fx.lineTo(fW - fw, fw);
    fx.moveTo(0, fH); fx.lineTo(fw, fH - fw);
    fx.moveTo(fW, fH); fx.lineTo(fW - fw, fH - fw);
    fx.stroke();
    fx.strokeStyle = "rgba(0,0,0,0.35)";
    fx.lineWidth = Math.max(1, fw * 0.05);
    fx.strokeRect(0.5, 0.5, fW - 1, fH - 1);
    const lipEdge = Math.max(1, fw * 0.14);
    fx.strokeStyle = "rgba(255,255,255,0.28)";
    fx.lineWidth = Math.max(1, lipEdge * 0.6);
    fx.strokeRect(fw - lipEdge * 0.7, fw - lipEdge * 0.7, fW - 2 * fw + lipEdge * 1.4, fH - 2 * fw + lipEdge * 1.4);
    fx.strokeStyle = "rgba(0,0,0,0.45)";
    fx.lineWidth = Math.max(1, fw * 0.08);
    fx.strokeRect(fw - 0.5, fw - 0.5, fW - 2 * fw + 1, fH - 2 * fw + 1);

    const framedUrl = framed.toDataURL("image/jpeg", 0.95);
    if (!framedUrl || framedUrl.length < 1000) {
      throw new Error("Empty template snapshot (frame)");
    }
    return framedUrl;
  } else if (!input.hires && input.canvasWrap && extraCm === 0) {
    const edge = Math.max(2, Math.round(0.25 * PX_PER_CM * scale));
    ctx.save();
    const grad = (x0: number, y0: number, x1: number, y1: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(0,0,0,0.22)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      return g;
    };
    ctx.fillStyle = grad(0, 0, 0, edge);
    ctx.fillRect(0, 0, w, edge);
    ctx.fillStyle = grad(0, h, 0, h - edge);
    ctx.fillRect(0, h - edge, w, edge);
    ctx.fillStyle = grad(0, 0, edge, 0);
    ctx.fillRect(0, 0, edge, h);
    ctx.fillStyle = grad(w, 0, w - edge, 0);
    ctx.fillRect(w - edge, 0, edge, h);
    ctx.restore();
  }

  // Akryl-distanser i hörnen (preview/cart only) — spunnen metall, Gelato-mått.
  if (!input.hires && input.acrylicCorners && extraCm === 0) {
    const insetX = STUD_INSET_CM * PX_PER_CM * scale;
    const insetY = STUD_INSET_CM * PX_PER_CM * scale;
    const r = (STUD_DIAMETER_CM / 2) * PX_PER_CM * scale;
    const centers: [number, number][] = [
      [insetX, insetY],
      [w - insetX, insetY],
      [insetX, h - insetY],
      [w - insetX, h - insetY],
    ];
    for (const [cx, cy] of centers) {
      drawAcrylicStud(ctx, cx, cy, r);
    }
  }

  // Posterhängare — trälist topp+botten + snöre (preview/cart only).
  // Listerna ritas OVANPÅ motivets översta och nedersta ~21 mm (matchar
  // Gelatos faktiska produkt: 21mm trälist monterad på posterns front).
  // Endast snöret ritas utanför, så vi padar bara uppåt för det.
  if (hangerActive && extraCm === 0) {
    const color = input.hangerColor!;
    const slatH = Math.max(4, Math.round(HANGER_SLAT_CM * PX_PER_CM * scale));
    // Listen sticker ~3 mm ovanför/nedanför pappret (Gelato-geometri).
    const slatAbove = Math.round((HANGER_SLAT_ABOVE_CM / HANGER_SLAT_CM) * slatH);
    // Fysiskt sidöverhäng enligt Gelatos listlängder (papper i cm ur canvasen).
    const paperWcm = w / (PX_PER_CM * scale);
    const slatOverhang = Math.round(hangerOverhangCm(paperWcm) * PX_PER_CM * scale);
    const cordRise = Math.max(slatH * 1.6, Math.round(1.4 * PX_PER_CM * scale));
    const padTop = Math.round(cordRise + slatAbove + slatH * 0.2);
    const padBottom = slatAbove;
    const padX = slatOverhang;

    const finalW = w + padX * 2;
    const finalH = h + padTop + padBottom;
    const final = document.createElement("canvas");
    final.width = finalW;
    final.height = finalH;
    const fctx = final.getContext("2d");
    if (!fctx) throw new Error("2D ctx unavailable (hanger pad)");
    fctx.imageSmoothingEnabled = true;
    fctx.imageSmoothingQuality = "high";
    // Padding-bakgrund — vit för att matcha JPEG-utgång och Shopifys cart.
    fctx.fillStyle = "#ffffff";
    fctx.fillRect(0, 0, finalW, finalH);
    // Blitta motivet (oförändrat) på sin nya position.
    fctx.drawImage(out, padX, padTop);

    // Hängar-koordinater i `final` — relativt motivets topp/botten.
    const motifX = padX;
    const motifY = padTop;
    const motifW = w;
    const motifH = h;

    const drawSlat = (yTop: number) => {
      fctx.save();
      fctx.shadowColor = "rgba(0,0,0,0.28)";
      fctx.shadowBlur = Math.max(2, slatH * 0.4);
      fctx.shadowOffsetY = Math.max(1, slatH * 0.15);
      fctx.fillStyle = color;
      fctx.fillRect(motifX - slatOverhang, yTop, motifW + 2 * slatOverhang, slatH);
      fctx.restore();
      const grad = fctx.createLinearGradient(0, yTop, 0, yTop + slatH);
      grad.addColorStop(0, "rgba(255,255,255,0.22)");
      grad.addColorStop(0.5, "rgba(255,255,255,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.28)");
      fctx.fillStyle = grad;
      fctx.fillRect(motifX - slatOverhang, yTop, motifW + 2 * slatOverhang, slatH);
      if (color.toLowerCase() === "#f5f5f2") {
        fctx.strokeStyle = "rgba(0,0,0,0.2)";
        fctx.lineWidth = 1;
        fctx.strokeRect(
          motifX - slatOverhang + 0.5,
          yTop + 0.5,
          motifW + 2 * slatOverhang - 1,
          slatH - 1,
        );
      }
    };
    // Listen börjar 3 mm ovanför papperskanten och täcker ~18 mm av trycket.
    const topSlatY = motifY - slatAbove;
    const botSlatY = motifY + motifH - (slatH - slatAbove);
    drawSlat(topSlatY);
    drawSlat(botSlatY);

    // Snöre — triangulär båge från topp-listens överkant (= motivets överkant)
    // upp till `cordRise`. Ritas i padding-zonen ovanför motivet.
    fctx.save();
    fctx.beginPath();
    const cordLeftX = motifX - slatOverhang + slatH * 0.5;
    const cordRightX = motifX + motifW + slatOverhang - slatH * 0.5;
    fctx.moveTo(cordLeftX, topSlatY);
    fctx.quadraticCurveTo(motifX + motifW / 2, topSlatY - cordRise, cordRightX, topSlatY);
    fctx.lineWidth = Math.max(1.5, slatH * 0.18);
    fctx.strokeStyle = "rgba(40,30,20,0.78)";
    fctx.lineCap = "round";
    fctx.stroke();
    fctx.restore();

    const dataUrl = final.toDataURL("image/jpeg", 0.95);
    if (!dataUrl || dataUrl.length < 1000) {
      throw new Error("Empty template snapshot (hanger)");
    }
    return dataUrl;
  }

  const dataUrl = out.toDataURL("image/jpeg", 0.95);
  if (!dataUrl || dataUrl.length < 1000) {
    throw new Error("Empty template snapshot");
  }
  return dataUrl;
}

/**
 * Hires snapshot with one retry at 70 % size if the first attempt fails
 * (typically WebGL context loss on weaker GPUs / very large posters).
 */
export async function renderHiresTemplateSnapshotSafe(
  input: TemplateSnapshotInput,
): Promise<TemplateSnapshotResult> {
  const t0 = performance.now();
  let lastErr: unknown = null;
  const initialMax = pickHiresMaxPx();
  const attempts = [initialMax, Math.round(initialMax * 0.7)];
  for (const maxPx of attempts) {
    try {
      const dataUrl = await renderTemplateSnapshot({
        ...input,
        hires: true,
        maxPxOverride: maxPx,
        // Never bake frame/wrap/acrylic-corners into print files.
        frameColor: undefined,
        hangerColor: undefined,
        frameWidthCm: undefined,
        canvasWrap: false,
        acrylicCorners: false,
        // Vattenmärket får ALDRIG följa med i tryckfilen — nolla oavsett caller.
        watermark: false,
      });
      const base64 = dataUrl.split(",")[1] ?? "";
      const sizeBytes = Math.round((base64.length * 3) / 4);
      const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.width, h: img.height });
        img.onerror = () => reject(new Error("dim probe failed"));
        img.src = dataUrl;
      });
      const ms = Math.round(performance.now() - t0);
      console.info(
        `[print-pipeline] template snapshot ok: ${dims.w}×${dims.h}px, ${(sizeBytes / 1024 / 1024).toFixed(2)}MB, ${ms}ms (maxPx=${maxPx})`,
      );
      return { dataUrl, widthPx: dims.w, heightPx: dims.h, sizeBytes };
    } catch (e) {
      console.warn(`[print-pipeline] template snapshot failed at maxPx=${maxPx}, retrying…`, e);
      lastErr = e;
    }
  }
  throw new Error(
    `Hi-res template snapshot failed: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`,
  );
}
