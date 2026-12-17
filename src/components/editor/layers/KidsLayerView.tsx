// Kundeditorns vy för barnlagret (bokstäver, djur och detaljer). Ritas av
// SAMMA funktion som tryckfilen (src/lib/kids/render-kids.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawKids, ensureKidsFonts } from "@/lib/kids/render-kids";
import type { KidsLang } from "@/lib/kids/alphabet";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "kids" }>;
  /** Namnfältets text. */
  name: string;
  /** Andra fältet (syskon, egenskaper eller hälsning). */
  list: string;
  lang: KidsLang;
  /** Tavlans kortsida i mm. */
  physShortMm?: number;
}

export function KidsLayerView({ layer, name, list, lang, physShortMm }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h) => {
      await ensureKidsFonts();
      ctx.clearRect(0, 0, w, h);
      drawKids(ctx, { x: 0, y: 0, w, h }, layer.defaults, { name, list, lang, physShortMm });
    },
    [layer, name, list, lang, physShortMm],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
