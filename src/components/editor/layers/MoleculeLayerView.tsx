// Kundeditorns vy för molekyllagret. Ritas av SAMMA funktion som tryckfilen
// (src/lib/molecules/render-molecule.ts).
import type { TemplateLayer } from "@/lib/template-schema";
import { drawMoleculeLayer, ensureMoleculeFonts } from "@/lib/molecules/render-molecule";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "molecule" }>;
}

export function MoleculeLayerView({ layer }: Props) {
  const ref = useLayerCanvas(
    async (ctx, w, h) => {
      await ensureMoleculeFonts(layer.defaults);
      ctx.clearRect(0, 0, w, h);
      drawMoleculeLayer(ctx, { x: 0, y: 0, w, h }, layer.defaults);
    },
    [layer],
  );
  return <canvas ref={ref} className="w-full h-full block" aria-hidden="true" />;
}
