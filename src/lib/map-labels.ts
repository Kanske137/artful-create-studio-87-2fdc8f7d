import type mapboxgl from "mapbox-gl";
import { isRouteLayerId } from "@/lib/race/route-map";

/** Visar eller döljer områdesnamnen. Sätts så snart stilen är läst, innan kartan är
 *  färdigritad: annars syns namnen en stund efter varje stilbyte och försvinner sedan. */
export function applyLabelVisibility(map: Pick<mapboxgl.Map, "getStyle" | "setLayoutProperty">, show: boolean) {
  try {
    for (const layer of map.getStyle()?.layers ?? []) {
      if (isRouteLayerId(layer.id)) continue;
      if (layer.type === "symbol" || layer.id.startsWith("label-")) {
        map.setLayoutProperty(layer.id, "visibility", show ? "visible" : "none");
      }
    }
  } catch {
    // Stilen laddas just nu. "style.load" sätter namnen när den är läst.
  }
}
