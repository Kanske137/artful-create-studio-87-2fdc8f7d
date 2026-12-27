// Vad kunden ska börja med på en mall utan foto (startknappen på tavlan).
import type { LayerValue } from "@/stores/editorStore";
import type { TemplateLayer } from "@/lib/template-schema";

export type StartKind = "map" | "starmap" | "race";

type Center = readonly [number, number];
const moved = (a: Center, b: readonly unknown[]) => Math.abs(a[0] - Number(b[0])) > 1e-6 || Math.abs(a[1] - Number(b[1])) > 1e-6;

/** Står det en rubrik överst på tavlan? Då sätts knappen under den, så att namnen syns. */
export const titleAtTop = (layers: TemplateLayer[]): boolean => layers.some((l) => l.type === "text" && l.yPct < 14);

/** Vad kunden ska börja med, eller null när mallen har foto, saknar karta eller
 *  kunden redan har valt. */
export function startKindFor(
  layers: TemplateLayer[],
  values: Record<string, LayerValue>,
  race: { enabled: boolean; chosen: boolean },
): StartKind | null {
  if (race.enabled) return race.chosen ? null : "race";
  if (layers.some((l) => l.type === "photo" || l.type === "aiPhoto")) return null;
  const star = layers.find((l) => l.type === "starmap");
  if (star?.type === "starmap") {
    const v = values[star.id];
    const d = star.defaults;
    const own = v?.kind === "starmap" && (v.dateISO !== d.dateISO || v.timeHHMM !== (d.timeHHMM ?? "22:00") || moved(v.center, d.center));
    return own ? null : "starmap";
  }
  const maps = layers.filter((l): l is Extract<TemplateLayer, { type: "map" }> => l.type === "map" && !l.defaults.routeStyle && !l.locks.position);
  if (!maps.length) return null;
  const own = maps.some((m) => {
    const v = values[m.id];
    return v?.kind === "map" && (moved(v.center, m.defaults.center) || (v.placeName ?? "") !== (m.defaults.placeName ?? ""));
  });
  return own ? null : "map";
}
