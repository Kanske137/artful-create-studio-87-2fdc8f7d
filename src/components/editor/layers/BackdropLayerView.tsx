// Bakgrundsdekor (papper, rutpapper, ram, atombanor). Ritas av SAMMA
// funktion som tryckfilen (src/lib/elements/render-backdrop.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawBackdrop } from "@/lib/elements/render-backdrop";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "backdrop" }>;
  /** Framsidans kortsida i CSS-px. */
  canvasShortPx: number;
  /** Tavlans kortsida i mm (rutstorlek, kornstorlek). */
  physShortMm?: number;
}

export function BackdropLayerView({ layer, canvasShortPx, physShortMm }: Props) {
  const ref = useLayerCanvas(
    (ctx, w, h, scale) => {
      ctx.clearRect(0, 0, w, h);
      drawBackdrop(ctx, { x: 0, y: 0, w, h }, layer.defaults, canvasShortPx * scale, physShortMm ?? 300);
    },
    [layer, canvasShortPx, physShortMm],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
