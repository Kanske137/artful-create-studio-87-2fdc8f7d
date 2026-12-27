// Exemplen i lagrens egna uppgifter: landskapet, fiskevattnet, exempelbilden och
// några exempeltexter. Mallarna som redan är publicerade har kvar sina första
// exempel i databasen, flera från trakten kring Örebro. De byts när mallen läses
// in, så att exemplen kommer från hela landet och passar ihop med bilden. Orterna
// i texterna byts på samma sätt i template-i18n.ts (example-towns.json).
import type { OrientationLayout, Template, TemplateLayer } from "@/lib/template-schema";
import { remapSpans } from "@/lib/template-i18n";

const WATERS: Record<string, string> = { Hjälmaren: "Mälaren", Ånnaboda: "Siljan" };

/** Husbilden som husposterns första layout visar. */
export const HOUSE_EXAMPLE = "https://artful-create-studio-87.lovable.app/demo/husposter-hus.jpg";

/** demo-rb-hus.png visar en man, inte ett hus. Jubileumsposterns foto (Maria & Lars,
 *  25 år) visar två kvinnor; paret i solnedgången är samma som på fototavlan. */
function swapPicture(url: string | undefined): string | undefined {
  if (!url) return url;
  if (url.endsWith("/ai-references/demo-rb-hus.png")) return HOUSE_EXAMPLE;
  return url.replace(/\/ai-references\/demo-jubileum\.jpg$/, "/ai-references/demo-personlig.jpg");
}

/** Exempeltexter. Filmtiteln tog två rader och krockade med namnet ovanför.
 *  Renässansporträttet öppnar med en kvinna men hette Lorenzo: Andrea och Nobilis
 *  passar både kvinnan och männen bland motiven. */
const TEXTS = new Map([
  ["PROTOKOLL MIDNATT", "MIDNATTSKODEN"],
  ["LORENZO", "ANDREA"],
  ["Lorenzo", "Andrea"],
  ["Il Nobile", "Nobilis"],
  ["Nobile", "Nobilis"],
  ["DEN ÄDLE", "AV ÄDEL ÄTT"],
]);

function swapLayer(l: TemplateLayer): TemplateLayer {
  if (l.type === "text") {
    const text = TEXTS.get(l.defaults.text ?? "");
    return text ? { ...l, defaults: { ...l.defaults, text, spans: remapSpans(l.defaults.spans, l.defaults.text ?? "", text) } } : l;
  }
  if (l.type === "aiPhoto") {
    const demoResultUrl = swapPicture(l.defaults.demoResultUrl);
    return demoResultUrl === l.defaults.demoResultUrl ? l : { ...l, defaults: { ...l.defaults, demoResultUrl } };
  }
  if (l.type === "photo") {
    const placeholderUrl = swapPicture(l.defaults.placeholderUrl);
    return placeholderUrl === l.defaults.placeholderUrl ? l : { ...l, defaults: { ...l.defaults, placeholderUrl } };
  }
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
