// Bakgrundsdekor (papper, rutpapper, ram, atombanor). Ritas av SAMMA
// funktion som tryckfilen (src/lib/elements/render-backdrop.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawBackdrop } from "@/lib/elements/render-backdrop";
import { frontRectOf, useLayerCanvas, type LayerFront } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "backdrop" }>;
  /** Framsidans kortsida i CSS-px. */
  canvasShortPx: number;
  /** Tavlans kortsida i mm (rutstorlek, kornstorlek). */
  physShortMm?: number;
  /** Framsidan när rutan är förlängd ut i canvasens kant. */
  front?: LayerFront;
}

export function BackdropLayerView({ layer, canvasShortPx, physShortMm, front }: Props) {
  const ref = useLayerCanvas(
    (ctx, w, h, scale) => {
      ctx.clearRect(0, 0, w, h);
      drawBackdrop(ctx, { x: 0, y: 0, w, h }, layer.defaults, canvasShortPx * scale, physShortMm ?? 300, undefined, frontRectOf(front, w, h));
    },
    [layer, canvasShortPx, physShortMm, front?.x, front?.y, front?.w, front?.h],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
