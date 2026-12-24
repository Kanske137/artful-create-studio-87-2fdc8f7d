// Kundeditorns vy för födelsetavlans figurlager: barnen i skala 1:1.
// Ritas över hela framsidan av SAMMA funktion som tryckfilen
// (drawBirthFront), så mössor och hår får sticka upp ovanför lagrets ruta.
import { useMemo } from "react";
import type { TemplateLayer } from "@/lib/template-schema";
import { drawBirthFront, layoutBirth, type BirthSkyInput } from "@/lib/birth/layout";
import type { BirthRenderInput } from "@/lib/birth/types";
import { useLayerCanvas } from "./useLayerCanvas";

interface Props {
  layer: Extract<TemplateLayer, { type: "baby" }>;
  birth: BirthRenderInput;
  frontWcm: number;
  frontHcm: number;
  bg: string;
  /** Natthimmel: stjärnornas färg och textraderna de ska hålla sig borta från. */
  sky?: BirthSkyInput | null;
  /** Små bilder (stilväljaren): enklare akvarell som ritas snabbare. */
  coarse?: boolean;
}

export function BabyLayerView({ layer, birth, frontWcm, frontHcm, bg, sky = null, coarse = false }: Props) {
  const layout = useMemo(
    () =>
      layoutBirth(birth, layer, frontWcm, frontHcm, layer.defaults.style, bg, {
        solid: layer.defaults.solidColor,
        wash: layer.defaults.wash,
        footGapPct: layer.defaults.footGapPct,
        lying: layer.defaults.lying,
        coarse,
      }),
    [birth, layer, frontWcm, frontHcm, bg, coarse],
  );
  // Himlen jämförs på innehåll: anroparen bygger ett nytt objekt varje rendering.
  const skyKey = sky ? JSON.stringify(sky) : "";
  const ref = useLayerCanvas(
    (ctx, w, h) => {
      drawBirthFront(ctx, layout, frontWcm, frontHcm, { x: 0, y: 0, w, h }, sky);
    },
    [layout, frontWcm, frontHcm, skyKey],
  );
  return <canvas ref={ref} className="absolute inset-0 w-full h-full" data-testid="baby-layer" aria-hidden="true" />;
}

/** Samma vy inuti lagrets egen ruta (adminens lagerduk): duken sträcks ut
 *  till hela framsidan bakom rutan så att placeringen blir densamma. */
export function BabyLayerInBox(props: Props) {
  const { layer } = props;
  const w = Math.max(layer.wPct, 0.01);
  const h = Math.max(layer.hPct, 0.01);
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left: `${(-layer.xPct / w) * 100}%`,
        top: `${(-layer.yPct / h) * 100}%`,
        width: `${(100 / w) * 100}%`,
        height: `${(100 / h) * 100}%`,
      }}
    >
      <BabyLayerView {...props} />
    </div>
  );
}
