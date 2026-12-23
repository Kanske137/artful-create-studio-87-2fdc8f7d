// Kundeditorns vy för barnlagret (bokstäver, djur och detaljer). Ritas av
// SAMMA funktion som tryckfilen (src/lib/kids/render-kids.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawKids, ensureKidsFonts } from "@/lib/kids/render-kids";
import type { KidsLang } from "@/lib/kids/alphabet";
import { frontRectOf, useLayerCanvas, type LayerFront } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "kids" }>;
  /** Namnfältets text. */
  name: string;
  /** Andra fältet (syskon, egenskaper eller hälsning). */
  list: string;
  lang: KidsLang;
  /** Tavlans kortsida i mm. */
  physShortMm?: number;
  /** Framsidan när rutan är förlängd ut i canvasens kant: bakgrund och kullar fyller hela rutan. */
  front?: LayerFront;
}

export function KidsLayerView({ layer, name, list, lang, physShortMm, front }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h) => {
      await ensureKidsFonts();
      ctx.clearRect(0, 0, w, h);
      drawKids(ctx, frontRectOf(front, w, h), layer.defaults, { name, list, lang, physShortMm }, { x: 0, y: 0, w, h });
    },
    [layer, name, list, lang, physShortMm, front?.x, front?.y, front?.w, front?.h],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
