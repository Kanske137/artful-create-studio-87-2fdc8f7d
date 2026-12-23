// Personliga exempel som aldrig får tryckas orörda: textlager med exampleText
// ("Familjen Lindgren  ·  sedan 2014"), och platsernas egna fält (händelsen på
// tidslinjen och datumet i poststämpeln). Kunden skriver eget eller döljer
// raden; spärren pekar ut fälten (src/lib/order-block.ts).
import type { OrderBlockTarget } from "@/lib/order-block";
import type { TemplateLayer } from "@/lib/template-schema";
import { placeFields, type PlaceChoice } from "./apply";

type Values = Record<string, { kind: string } | undefined>;

/** Id på fältens rutor i panelen Plats (data-layer-id). */
export const placeFieldId = (layerId: string, field: "own" | "date") => `${layerId}:${field}`;

export function untouchedExamples(layers: TemplateLayer[], values: Values, portrait: boolean): OrderBlockTarget[] {
  const out: OrderBlockTarget[] = [];
  for (const l of layers) {
    if (l.type === "text" && l.defaults.exampleText && l.defaults.text.trim()) {
      const v = values[l.id] as { kind: string; visible?: boolean; overrideText?: string | null } | undefined;
      if (v?.kind === "text" && v.visible && v.overrideText === null) out.push({ layerId: l.id, label: (l.name ?? "").trim() || l.id, section: "text" });
    }
    if (l.type === "place") {
      const v = values[l.id] as { kind: string; choice?: PlaceChoice } | undefined;
      const choice = v?.kind === "place" ? (v.choice ?? {}) : {};
      const f = placeFields(l.defaults, portrait);
      if (f.own && choice.ownYear === undefined && choice.ownText === undefined) out.push({ layerId: placeFieldId(l.id, "own"), label: l.name, labelKey: "place.ownTitle", section: "plats" });
      if (f.date && choice.date === undefined) out.push({ layerId: placeFieldId(l.id, "date"), label: l.name, labelKey: "place.dateTitle", section: "plats" });
    }
  }
  return out;
}
