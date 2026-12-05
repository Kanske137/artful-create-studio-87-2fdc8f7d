// Födelsetavlan: kundens textplacering (under eller över barnen, vänster,
// mitten eller höger). Fasta val i stället för fri dragning, så att texten
// aldrig hamnar på barnet oavsett längd.
//
// Ren funktion på stilens lager och flödesgrupper: "över" speglar figurlagret
// och textblocket lodrätt kring tavlans mittlinje, så rutan för barnen blir
// lika stor (samma maxlängd) och textblocket får samma marginal som i
// "under". Justeringen sätts på namn/uppgifter/skalraden. Används överallt
// där tavlan ritas: editorn (editorStore.templateLayers), tryckfilen
// (template-snapshot) och stilbilderna (TemplateThumbnail).
import type { FlowGroup, TemplateLayer } from "@/lib/template-schema";
import type { BirthPlacement } from "./types";

type TextLayer = Extract<TemplateLayer, { type: "text" }>;

const isBirthText = (l: TemplateLayer): l is TextLayer => l.type === "text" && !!l.defaults.birthField;
const mirrorY = <T extends { yPct: number; hPct: number }>(x: T): T => ({ ...x, yPct: 100 - x.yPct - x.hPct });

export function placeBirthLayout(
  layers: TemplateLayer[],
  flow: FlowGroup[] | undefined,
  p: BirthPlacement | null | undefined,
): { layers: TemplateLayer[]; flow: FlowGroup[] | undefined } {
  if (!p) return { layers, flow };
  const baby = layers.find((l) => l.type === "baby");
  const textIds = new Set(layers.filter(isBirthText).map((l) => l.id));
  if (!baby || textIds.size === 0) return { layers, flow };

  const groups = (flow ?? []).filter((g) => g.items.some((it) => textIds.has(it.layerId)));
  // Var står texten i mallen? Flödesgruppen om den finns, annars textlagren.
  const textCenter = groups.length
    ? groups[0]!.yPct + groups[0]!.hPct / 2
    : (() => {
        const ts = layers.filter((l) => textIds.has(l.id));
        return ts.reduce((s, l) => s + l.yPct + l.hPct / 2, 0) / ts.length;
      })();
  const textAbove = textCenter < baby.yPct + baby.hPct / 2;
  const mirror = textAbove !== (p.v === "over");

  const nextLayers = layers.map((l) => {
    let out = l;
    if (mirror && (l.id === baby.id || textIds.has(l.id))) out = mirrorY(out);
    if (isBirthText(out) && out.defaults.align !== p.h) {
      out = { ...out, defaults: { ...out.defaults, align: p.h } } as TemplateLayer;
    }
    return out;
  });
  const nextFlow = mirror && flow ? flow.map((g) => (groups.includes(g) ? mirrorY(g) : g)) : flow;
  return { layers: nextLayers, flow: nextFlow };
}
