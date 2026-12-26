// Exemplen i lagrens egna uppgifter: landskapet och fiskevattnet. Mallarna som
// redan är publicerade har kvar sina första exempel i databasen, flera från
// trakten kring Örebro. De byts när mallen läses in, så att exemplen kommer från
// hela landet. Orterna i texterna byts på samma sätt i template-i18n.ts
// (example-towns.json).
import type { OrientationLayout, Template, TemplateLayer } from "@/lib/template-schema";

const WATERS: Record<string, string> = { Hjälmaren: "Mälaren", Ånnaboda: "Siljan" };

function swapLayer(l: TemplateLayer): TemplateLayer {
  if (l.type === "flowers" && l.defaults.source === "region") {
    const people = l.defaults.people;
    // Bara mallens eget exempel (utan namn, eller Elsa i "Våra rötter").
    if (!people.some((p) => p.region === "narke" && ["", "Elsa"].includes(p.name))) return l;
    const to = people.length > 1 ? "dalarna" : "smaland";
    return { ...l, defaults: { ...l.defaults, people: people.map((p) => (p.region === "narke" && ["", "Elsa"].includes(p.name) ? { ...p, region: to } : p)) } };
  }
  if (l.type === "catch" && l.defaults.catches.some((c) => c.place && WATERS[c.place])) {
    return { ...l, defaults: { ...l.defaults, catches: l.defaults.catches.map((c) => (c.place && WATERS[c.place] ? { ...c, place: WATERS[c.place] } : c)) } };
  }
  return l;
}

export function swapExamples(t: Template): Template {
  let changed = false;
  const fixLayout = (o: OrientationLayout): OrientationLayout => {
    if (!o) return o;
    const layers = o.layers.map(swapLayer);
    if (layers.every((l, i) => l === o.layers[i])) return o;
    changed = true;
    return { ...o, layers };
  };
  const fix = <B extends { portrait: OrientationLayout; landscape: OrientationLayout }>(b: B): B => ({ ...b, portrait: fixLayout(b.portrait), landscape: fixLayout(b.landscape) });
  const out: Template = {
    ...t,
    defaultLayout: fix(t.defaultLayout),
    ...(t.canvasLayout ? { canvasLayout: fix(t.canvasLayout) } : {}),
    extraLayouts: (t.extraLayouts ?? []).map((x) => ({ ...x, defaultLayout: fix(x.defaultLayout), ...(x.canvasLayout ? { canvasLayout: fix(x.canvasLayout) } : {}) })),
  };
  return changed ? out : t;
}
