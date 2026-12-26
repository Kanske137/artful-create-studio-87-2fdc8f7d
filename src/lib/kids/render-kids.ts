// Barnlagret (bokstavslagret): ritar ett av de tio barnmotiven i lagrets
// ruta. Samma funktion används i kundeditorns förhandsvisning, i adminens
// mallbyggare och i tryckfilen, så kunden får det hon ser.
//
// Texten hämtas från vanliga textlager: namnet (bokstäverna) och ett andra
// fält (syskonrader, egna egenskaper eller hälsningen längs regnbågen).
// Kundens val av djur, mönster och färg ligger i layerValues (kind "kids").
import type { KidsDefaults, TemplateLayer } from "@/lib/template-schema";
import type { LayerValue } from "@/stores/editorStore";
import type { Frame } from "./canvas";
import { KIDS_PALETTES, kidsInkColor } from "./colors";
import { DESIGNS, DETAIL_FONT, NAME_FONT } from "./designs";
import { kidsLangFor, type KidsLang } from "./alphabet";
import { KIDS_LETTER_FONT } from "./letters";
import { KIDS_MIXED } from "./ids";

export type { KidsDefaults };
export type KidsLayer = Extract<TemplateLayer, { type: "kids" }>;

type Rect = { x: number; y: number; w: number; h: number };

export interface KidsDrawInput {
  /** Namnfältets text. */
  name: string;
  /** Andra fältet: syskonrader, egna egenskaper eller hälsningen. */
  list: string;
  /** Alfabetets språk (butikens språk). */
  lang: KidsLang;
  /** Tavlans kortsida i mm (kornets storlek). */
  physShortMm?: number;
}

function textOf(id: string | undefined, layers: readonly TemplateLayer[], values?: Record<string, LayerValue>): string | null {
  if (!id) return null;
  const v = values?.[id];
  if (v && v.kind === "text") return v.text;
  const src = layers.find((l) => l.id === id);
  if (src && src.type === "text") return src.defaults.text ?? "";
  return null;
}

/** Namn och andra fältets text för lagret (kundens text, annars mallens). */
export function kidsSourceTexts(
  layer: KidsLayer,
  layers: readonly TemplateLayer[],
  values?: Record<string, LayerValue>,
): { name: string; list: string } {
  const d = layer.defaults;
  const name = textOf(d.sourceTextLayerId, layers, values) ?? d.placeholder ?? "";
  const list = textOf(d.listTextLayerId, layers, values) ?? "";
  return { name: name.trim() ? name : d.placeholder ?? "", list };
}

/** Alfabetets språk: mallens val, annars butikens språk. */
export function kidsLangOf(d: KidsDefaults, locale: string | null | undefined): KidsLang {
  return d.alphabetLang && d.alphabetLang !== "auto" ? d.alphabetLang : kidsLangFor(locale);
}

/** Kundens val (djur, mönster, färg) på barnlagret, och textfärger som
 *  följer vald palett (textlager med kidsInk). Utan val: mallen som den är. */
export function applyKidsChoices<L extends TemplateLayer>(layers: L[], values?: Record<string, LayerValue>): L[] {
  const kids = layers.find((l) => l.type === "kids") as KidsLayer | undefined;
  if (!kids) return layers;
  const v = values?.[kids.id];
  const choice = v && v.kind === "kids" && kids.defaults.customerChoices !== false ? v : null;
  if (!choice) return layers;
  // "Blandat" är mallens utseende; ett eget mönster eller en egen färg gäller
  // alla bokstäver i motiv med flera bokstäver.
  const palette = choice.palette && choice.palette !== KIDS_MIXED ? choice.palette : null;
  const pattern = choice.pattern && choice.pattern !== KIDS_MIXED ? choice.pattern : null;
  const d: KidsDefaults = {
    ...kids.defaults,
    ...(palette ? { palette, onePalette: true } : choice.palette ? { onePalette: false } : {}),
    ...(pattern ? { pattern, onePattern: true } : choice.pattern ? { onePattern: false } : {}),
    ...(choice.animal ? { animal: choice.animal } : {}),
  };
  const pal = KIDS_PALETTES[d.palette];
  return layers.map((l) => {
    if (l.id === kids.id) return { ...l, defaults: d } as L;
    if (palette && l.type === "text" && l.defaults.kidsInk) {
      return { ...l, defaults: { ...l.defaults, color: kidsInkColor(pal, l.defaults.kidsInk) } } as L;
    }
    return l;
  });
}

export async function ensureKidsFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load(`500 40px "${KIDS_LETTER_FONT}"`, "AÅÄÖ"),
      document.fonts.load(`600 40px "${KIDS_LETTER_FONT}"`, "AÅÄÖ"),
      document.fonts.load(`500 40px "${NAME_FONT}"`, "Aa"),
      document.fonts.load(`600 40px "${DETAIL_FONT}"`, "Aa"),
      document.fonts.load(`700 40px "${DETAIL_FONT}"`, "Aa"),
    ]);
  } catch {
    /* reservtypsnitt hellre än krasch */
  }
}

/**
 * Rita barnlagret i `rect` (tavlans framsida i lagrets ruta). `outer` är en
 * större yta (canvasens kant och utfall) som bakgrund och kullar fyller ut;
 * utelämnad ⇒ samma som rect.
 */
export function drawKids(ctx: CanvasRenderingContext2D, rect: Rect, d: KidsDefaults, input: KidsDrawInput, outer?: Rect): void {
  const o = outer ?? rect;
  if (rect.w < 2 || rect.h < 2) return;
  const shortPx = Math.min(rect.w, rect.h);
  const f: Frame = {
    W: rect.w,
    H: rect.h,
    ox: o.x - rect.x,
    oy: o.y - rect.y,
    OW: o.w,
    OH: o.h,
    pxPerMm: shortPx / Math.max(50, input.physShortMm ?? 300),
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(o.x, o.y, o.w, o.h);
  ctx.clip();
  ctx.translate(rect.x, rect.y);
  DESIGNS[d.design](ctx, {
    f,
    p: KIDS_PALETTES[d.palette],
    pattern: d.pattern,
    onePattern: d.onePattern === true,
    onePalette: d.onePalette === true,
    animal: d.animal,
    lang: input.lang,
    name: input.name,
    list: input.list,
  });
  ctx.restore();
}
