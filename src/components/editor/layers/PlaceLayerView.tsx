// Kundeditorns vy för platslagret. Ritas av SAMMA funktion som tryckfilen
// (src/lib/places/render-place.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawPlaceLayer, ensurePlaceFonts } from "@/lib/places/render-place";
import type { SpeciesLang } from "@/lib/nature/species";
import { frontRectOf, useLayerCanvas, type LayerFront } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "place" }>;
  lang: SpeciesLang;
  /** Framsidans kortsida i CSS-px (samma som textlagren får). */
  canvasShortPx: number;
  /** Framsidan när rutan är förlängd ut i canvasens kant: scenen fyller hela rutan. */
  front?: LayerFront;
}

export function PlaceLayerView({ layer, lang, canvasShortPx, front }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h, scale) => {
      await ensurePlaceFonts(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      // Utan framsidans storlek (t.ex. en miniatyr) räknas allt mot lagrets egen kortsida.
      const shortPx = canvasShortPx > 0 ? canvasShortPx * scale : Math.min(w, h);
      drawPlaceLayer(ctx, frontRectOf(front, w, h), layer.defaults, { lang, shortPx }, { x: 0, y: 0, w, h });
    },
    [layer, lang, canvasShortPx, front?.x, front?.y, front?.w, front?.h],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
