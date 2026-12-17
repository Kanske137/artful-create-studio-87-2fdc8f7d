// Kundeditorns vy för artlagret (faktaplanschen). Ritas av SAMMA funktion som
// tryckfilen (src/lib/nature/render-species.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawSpeciesLayer, ensureSpeciesFonts, pxPerMmFor } from "@/lib/nature/render-species";
import type { SpeciesLang } from "@/lib/nature/species";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "species" }>;
  lang: SpeciesLang;
  /** Framsidans kortsida i CSS-px (samma som textlagren får). */
  canvasShortPx: number;
  /** Tavlans kortsida i mm (verklig storlek och linjalen). */
  physShortMm?: number;
}

export function SpeciesLayerView({ layer, lang, canvasShortPx, physShortMm }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h, scale) => {
      await ensureSpeciesFonts(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      // Utan framsidans storlek (t.ex. en miniatyr) räknas allt mot lagrets egen kortsida.
      const shortPx = canvasShortPx > 0 ? canvasShortPx * scale : Math.min(w, h);
      drawSpeciesLayer(ctx, { x: 0, y: 0, w, h }, layer.defaults, {
        lang,
        shortPx,
        pxPerMm: pxPerMmFor(shortPx, physShortMm),
      });
    },
    [layer, lang, canvasShortPx, physShortMm],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
