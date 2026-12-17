// Kundeditorns vy för fågelplanschens fågellager. Ritas av SAMMA funktion som
// tryckfilen (src/lib/nature/render-birds.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawBirdsLayer, ensureBirdsFonts } from "@/lib/nature/render-birds";
import type { SpeciesLang } from "@/lib/nature/species";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "birds" }>;
  lang: SpeciesLang;
  /** Framsidans kortsida i CSS-px (samma som textlagren får). */
  canvasShortPx: number;
}

export function BirdsLayerView({ layer, lang, canvasShortPx }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h, scale) => {
      await ensureBirdsFonts(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      // Utan framsidans storlek (t.ex. en miniatyr) räknas allt mot lagrets egen kortsida.
      const shortPx = canvasShortPx > 0 ? canvasShortPx * scale : Math.min(w, h);
      drawBirdsLayer(ctx, { x: 0, y: 0, w, h }, layer.defaults, { lang, shortPx });
    },
    [layer, lang, canvasShortPx],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
