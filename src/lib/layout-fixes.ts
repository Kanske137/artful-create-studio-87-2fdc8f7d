// Rätningar i publicerade mallar: foton som inte låg i linje med varandra, texter som
// krockade med en linje eller ett foto, centrerade texter som stod vid sidan av mitten
// och vit text på ljus bakgrund. Mallarna ligger i databasen. En rätning gäller bara så länge layouten har
// exakt de gamla måtten; ändras den i admin gäller måtten där.
import type { OrientationLayout, Template, TemplateLayer } from "@/lib/template-schema";

/** x, y, bredd och höjd i procent av tavlan. */
type Box = [number, number, number, number];
type Fix = Record<string, { from: Box; to?: Box }>;

const FIXES: Fix[] = [
  // Fotokollage, Hjälte + tre: det stora fotot var smalare än raden under.
  { hero: { from: [8, 8, 84, 50], to: [6, 6, 88, 52] }, photo2: { from: [6, 60, 28, 28] }, photo4: { from: [66, 60, 28, 28] } },
  {
    hero: { from: [5, 5, 60, 78], to: [6, 6, 60, 78] },
    photo2: { from: [68, 6, 26, 24], to: [68, 6, 26, 24.67] },
    photo3: { from: [68, 34, 26, 24], to: [68, 32.67, 26, 24.67] },
    photo4: { from: [68, 62, 26, 22], to: [68, 59.33, 26, 24.67] },
  },
  // Fotokollage, Trippel: första fotot smalare, det sista lägre.
  {
    photo1: { from: [8, 14, 84, 27], to: [6, 13, 88, 26] },
    photo2: { from: [6, 42, 88, 27], to: [6, 40.5, 88, 26] },
    photo3: { from: [6, 71, 88, 21], to: [6, 68, 88, 26] },
  },
  {
    photo1: { from: [5, 5, 28, 78], to: [6, 6, 28, 78] },
    photo2: { from: [36, 6, 28, 78] },
    photo3: { from: [66, 6, 28, 78] },
  },
  // Familjefototavla, Magazine: linjen gick genom överrubriken.
  { eyebrow: { from: [8, 8, 84, 3] }, line1: { from: [6, 10, 88, 0.3], to: [6, 11.9, 88, 0.3] }, photo: { from: [8, 14, 84, 64] } },
  // Födelsetavla, Centrerad: överrubriken låg över fotots kant.
  { eyebrow: { from: [8, 8, 84, 3], to: [8, 5.6, 84, 3] }, baby: { from: [22, 10, 56, 70] }, name: { from: [5, 82, 90, 8] } },
  // Husdjursporträtt, Minimalistisk på canvas: namnet låg över fotots kant.
  { portrait: { from: [22, 8, 56, 80] }, name: { from: [8, 86, 84, 4], to: [8, 90, 84, 4] } },
];

/** Helbildernas texter: centrerade i en ruta som började på 10 % och var 85 % bred,
 *  alltså 2,5 % till höger om mitten. */
const centerText = (l: TemplateLayer): TemplateLayer =>
  l.type === "text" && l.defaults.align === "center" && l.xPct === 10 && l.wPct === 85 ? { ...l, xPct: 7.5 } : l;

/** Bakgrunder där stilens vita text inte gick att läsa, och färgen som gör det. */
const INK_ON: Record<string, string> = {
  "#C8D4C0": "#33443A", // Husposter, Modern: ljusgrön
  "#C9A86A": "#3A2A12", // Prinsesstavla, Gyllene: guld
};

/** Texter och linjer direkt på bakgrunden. Text på ett foto sköts av readable-ink. */
function inkOnGround(o: OrientationLayout): (l: TemplateLayer) => TemplateLayer {
  const ink = INK_ON[o.background?.color?.toUpperCase() ?? ""];
  if (!ink) return (l) => l;
  const photos = o.layers.filter((l) => l.type === "photo" || l.type === "aiPhoto");
  return (l) => {
    if ((l.type !== "text" && l.type !== "line") || l.defaults.color?.toUpperCase() !== "#FFFFFF") return l;
    const [x, y] = [l.xPct + l.wPct / 2, l.yPct + l.hPct / 2];
    if (photos.some((p) => x > p.xPct && x < p.xPct + p.wPct && y > p.yPct && y < p.yPct + p.hPct)) return l;
    return { ...l, defaults: { ...l.defaults, color: ink } } as TemplateLayer;
  };
}

function fixLayout(from: OrientationLayout): OrientationLayout {
  if (!from?.layers) return from;
  const ink = inkOnGround(from);
  const layers = from.layers.map((l) => ink(centerText(l)));
  const o = layers.some((l, i) => l !== from.layers[i]) ? { ...from, layers } : from;
  const box = (id: string): Box | null => {
    const l = o.layers.find((x) => x.id === id);
    return l ? [l.xPct, l.yPct, l.wPct, l.hPct] : null;
  };
  const same = (a: Box | null, b: Box) => !!a && a.every((v, i) => Math.abs(v - b[i]) < 0.005);
  const fix = FIXES.find((f) => Object.entries(f).every(([id, { from }]) => same(box(id), from)));
  if (!fix) return o;
  return {
    ...o,
    layers: o.layers.map((l) => {
      const to = fix[l.id]?.to;
      return to ? { ...l, xPct: to[0], yPct: to[1], wPct: to[2], hPct: to[3] } : l;
    }),
  };
}

/** Mallen med raka layouter. Samma objekt tillbaka när inget behövde rätas. */
export function fixLayouts(t: Template): Template {
  let changed = false;
  const fix = <B extends { portrait: OrientationLayout; landscape: OrientationLayout }>(b: B): B => {
    const portrait = fixLayout(b.portrait);
    const landscape = fixLayout(b.landscape);
    if (portrait === b.portrait && landscape === b.landscape) return b;
    changed = true;
    return { ...b, portrait, landscape };
  };
  const out: Template = {
    ...t,
    defaultLayout: fix(t.defaultLayout),
    ...(t.canvasLayout ? { canvasLayout: fix(t.canvasLayout) } : {}),
    extraLayouts: (t.extraLayouts ?? []).map((x) => ({ ...x, defaultLayout: fix(x.defaultLayout), ...(x.canvasLayout ? { canvasLayout: fix(x.canvasLayout) } : {}) })),
  };
  return changed ? out : t;
}
