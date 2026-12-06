// Födelsetavlan: kundens textplacering (under eller över barnen, vänster,
// mitten eller höger). Fasta val i stället för fri dragning, så att texten
// aldrig hamnar på barnet oavsett längd.
//
// Ren funktion på stilens lager och flödesgrupper:
// - Ligger figuren och texten i samma flödesgrupp (startmallen) byter "över"
//   bara ordning: textraderna först, sedan figurrutan som växer. Marginalerna
//   och barnens plats blir desamma.
// - Annars speglas figuren och textblocket lodrätt kring tavlans mittlinje.
// Justeringen sätts på alla textrader, och med tre eller fyra barn krymps
// uppgiftsraderna så att de ryms (fitBirthDetails). Används överallt där tavlan ritas:
// editorn (editorStore.templateLayers), tryckfilen (template-snapshot) och
// stilbilderna (TemplateThumbnail).
import type { FlowGroup, TemplateLayer } from "@/lib/template-schema";
import type { BirthPlacement } from "./types";

type TextLayer = Extract<TemplateLayer, { type: "text" }>;

const isBirthText = (l: TemplateLayer): l is TextLayer => l.type === "text" && !!l.defaults.birthField;
const mirrorY = <T extends { yPct: number; hPct: number }>(x: T): T => ({ ...x, yPct: 100 - x.yPct - x.hPct });

/** Antal uppgiftsrader: ett barn och tvillingar har tre, fler barn en rad
 *  per barn plus raden med datum och ort. */
export function birthDetailLines(childCount: number): number {
  return childCount <= 2 ? 3 : childCount + 1;
}

/** Uppgiftsrutan är gjord för tre rader. Med tre eller fyra barn krymps
 *  radavståndet och storleken så att alla rader ryms i samma höjd (och
 *  barnen behåller sin plats). */
export function fitBirthDetails(layers: TemplateLayer[], childCount: number): TemplateLayer[] {
  const lines = birthDetailLines(childCount);
  if (lines <= 3) return layers;
  return layers.map((l) => {
    if (!isBirthText(l) || l.defaults.birthField !== "details" || !l.defaults.fontSizePt) return l;
    const lh0 = l.defaults.lineHeight ?? 1.2;
    const lh = Math.min(lh0, 1.3);
    const k = Math.min(1, (3 * lh0) / (lines * lh)) * 0.99;
    return { ...l, defaults: { ...l.defaults, lineHeight: lh, fontSizePt: l.defaults.fontSizePt * k } } as TemplateLayer;
  });
}

export function placeBirthLayout(
  rawLayers: TemplateLayer[],
  flow: FlowGroup[] | undefined,
  p: BirthPlacement | null | undefined,
  childCount = 1,
): { layers: TemplateLayer[]; flow: FlowGroup[] | undefined } {
  const layers = fitBirthDetails(rawLayers, childCount);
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
