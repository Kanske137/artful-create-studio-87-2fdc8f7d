// Födelsetavlan: kundens textplacering (under eller över barnen, vänster,
// mitten eller höger). Fasta val i stället för fri dragning, så att texten
// aldrig hamnar på barnet oavsett längd.
//
// Ren funktion på stilens lager och flödesgrupper:
// - Ligger figuren och texten i samma flödesgrupp (startmallen) byter "över"
//   bara ordning: textraderna först, sedan figurrutan som växer. Marginalerna
//   och barnens plats blir desamma.
// - Annars speglas figuren och textblocket lodrätt kring tavlans mittlinje.
// Justeringen sätts på alla textrader. Används överallt där tavlan ritas:
// editorn (editorStore.templateLayers), tryckfilen (template-snapshot) och
// stilbilderna (TemplateThumbnail).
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

  const aligned = layers.map((l) =>
    isBirthText(l) && l.defaults.align !== p.h ? ({ ...l, defaults: { ...l.defaults, align: p.h } } as TemplateLayer) : l,
  );

  // Figuren och texten i samma flöde: byt ordning på raderna.
  const shared = (flow ?? []).find(
    (g) => g.items.some((it) => it.layerId === baby.id) && g.items.some((it) => textIds.has(it.layerId)),
  );
  if (shared) {
    const babyItem = shared.items.find((it) => it.layerId === baby.id)!;
    const rest = shared.items.filter((it) => it.layerId !== baby.id);
    const items = p.v === "over" ? [...rest, babyItem] : [babyItem, ...rest];
    return { layers: aligned, flow: flow!.map((g) => (g === shared ? { ...g, items } : g)) };
  }

  // Annars: spegla figuren och textblocket när texten står på fel sida.
  const groups = (flow ?? []).filter((g) => g.items.some((it) => textIds.has(it.layerId)));
  const textCenter = groups.length
    ? groups[0]!.yPct + groups[0]!.hPct / 2
    : (() => {
        const ts = layers.filter((l) => textIds.has(l.id));
        return ts.reduce((s, l) => s + l.yPct + l.hPct / 2, 0) / ts.length;
      })();
  const textAbove = textCenter < baby.yPct + baby.hPct / 2;
  if (textAbove === (p.v === "over")) return { layers: aligned, flow };
  return {
    layers: aligned.map((l) => (l.id === baby.id || textIds.has(l.id) ? mirrorY(l) : l)),
    flow: flow?.map((g) => (groups.includes(g) ? mirrorY(g) : g)),
  };
}
