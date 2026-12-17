// Kundeditorns vy för fångsttavlans fångstlager. Ritas av SAMMA funktion som
// tryckfilen (src/lib/nature/render-catch.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawCatchLayer, ensureCatchFonts } from "@/lib/nature/render-catch";
import type { SpeciesLang } from "@/lib/nature/species";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "catch" }>;
  lang: SpeciesLang;
  /** Framsidans kortsida i CSS-px (samma som textlagren får). */
  canvasShortPx: number;
}

export function CatchLayerView({ layer, lang, canvasShortPx }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h, scale) => {
      await ensureCatchFonts(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      // Utan framsidans storlek (t.ex. en miniatyr) räknas allt mot lagrets egen kortsida.
      const shortPx = canvasShortPx > 0 ? canvasShortPx * scale : Math.min(w, h);
      drawCatchLayer(ctx, { x: 0, y: 0, w, h }, layer.defaults, { lang, shortPx });
    },
    [layer, lang, canvasShortPx],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
