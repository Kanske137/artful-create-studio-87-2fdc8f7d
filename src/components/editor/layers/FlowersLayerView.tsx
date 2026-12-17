// Kundeditorns vy för födelseblommornas blomlager. Ritas av SAMMA funktion som
// tryckfilen (src/lib/nature/render-flowers.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawFlowersLayer, ensureFlowersFonts } from "@/lib/nature/render-flowers";
import type { SpeciesLang } from "@/lib/nature/species";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "flowers" }>;
  lang: SpeciesLang;
  /** Framsidans kortsida i CSS-px (samma som textlagren får). */
  canvasShortPx: number;
}

export function FlowersLayerView({ layer, lang, canvasShortPx }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h, scale) => {
      await ensureFlowersFonts(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      // Utan framsidans storlek (t.ex. en miniatyr) räknas allt mot lagrets egen kortsida.
      const shortPx = canvasShortPx > 0 ? canvasShortPx * scale : Math.min(w, h);
      drawFlowersLayer(ctx, { x: 0, y: 0, w, h }, layer.defaults, { lang, shortPx });
    },
    [layer, lang, canvasShortPx],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
