// Kundeditorns vy för grundämneslagret (periodiska systemet). Ritas av SAMMA
// funktion som tryckfilen (src/lib/elements/render-elements.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawElements, ensureElementsFonts } from "@/lib/elements/render-elements";
import type { ElementLang } from "@/lib/elements/spell";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "elements" }>;
  /** Källtextlagrets text (namn, rader eller datum). */
  text: string;
  lang: ElementLang;
  /** Framsidans kortsida i CSS-px (samma som textlagren får). */
  canvasShortPx: number;
  /** Tavlans kortsida i mm, för detaljnivån. */
  physShortMm?: number;
}

export function ElementsLayerView({ layer, text, lang, canvasShortPx, physShortMm }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h, scale) => {
      await ensureElementsFonts(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      drawElements(ctx, { x: 0, y: 0, w, h }, layer.defaults, { text, lang, physShortMm }, canvasShortPx * scale);
    },
    [layer, text, lang, canvasShortPx, physShortMm],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
