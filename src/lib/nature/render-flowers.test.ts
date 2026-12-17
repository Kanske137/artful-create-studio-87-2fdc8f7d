// Födelseblommor: startmallen, översättningarna, platshållarna och att namnen
// i blomlagret aldrig hamnar utanför lagrets ruta (alla stilar, språk, antal
// personer och storlekar). Duken är en atrapp som mäter text med en enkel
// teckenbredd och följer translate/rotate/scale.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { templateSchema, type FlowerPerson, type FlowersDefaults, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { applyFlowersSeed, FLOWERS_LAYER_IDS, FLOWERS_STYLES } from "./seed-flowers";
import { applySpeciesChoices, flowersPeople } from "./apply";
import { drawFlowersLayer, flowersTextFor, shownPeople } from "./render-flowers";
import { BIRTH_FLOWERS, birthFlower } from "./birth-flowers";
import { SPECIES_LANGS } from "./species";
import { SPECIES as DRAWINGS } from "./draw/flowers";

type M = [number, number, number, number, number, number];
const mul = (a: M, b: M): M => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

interface Hit {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Atrappduk: ritar inget, men räknar ut var varje text hamnar. */
function recorder() {
  const hits: Hit[] = [];
  let m: M = [1, 0, 0, 1, 0, 0];
  const stack: Array<{ m: M; font: string; align: string; baseline: string }> = [];
  const state = { font: "10px sans-serif", textAlign: "start", textBaseline: "alphabetic" };
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(state.font)?.[1] ?? 10);
  const width = (t: string) => [...t].length * px() * 0.56;
  const noop = () => undefined;
  const grad = { addColorStop: noop };
  const target: Record<string, unknown> = {
    save: () => stack.push({ m, font: state.font, align: state.textAlign, baseline: state.textBaseline }),
    restore: () => {
      const s = stack.pop();
      if (s) {
        m = s.m;
        state.font = s.font;
        state.textAlign = s.align;
        state.textBaseline = s.baseline;
      }
    },
    translate: (x: number, y: number) => (m = mul(m, [1, 0, 0, 1, x, y])),
    rotate: (a: number) => (m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0])),
    scale: (x: number, y: number) => (m = mul(m, [x, 0, 0, y, 0, 0])),
    measureText: (t: string) => ({ width: width(t) }),
    fillText: (t: string, x: number, y: number) => {
      const w = width(t);
      const a = state.textAlign;
      const lx = a === "center" ? x - w / 2 : a === "right" || a === "end" ? x - w : x;
      const p = px();
      const [top, bottom] = state.textBaseline === "middle" ? [y - p * 0.5, y + p * 0.5] : state.textBaseline === "top" ? [y, y + p * 1.15] : [y - p * 0.9, y + p * 0.25];
      const pts = [
        [lx, top],
        [lx + w, top],
        [lx, bottom],
        [lx + w, bottom],
      ].map(([u, v]) => [m[0] * u! + m[2] * v! + m[4], m[1] * u! + m[3] * v! + m[5]]);
      hits.push({
        text: t,
        x0: Math.min(...pts.map((q) => q[0]!)),
        x1: Math.max(...pts.map((q) => q[0]!)),
        y0: Math.min(...pts.map((q) => q[1]!)),
        y1: Math.max(...pts.map((q) => q[1]!)),
      });
    },
    createLinearGradient: () => grad,
    createRadialGradient: () => grad,
    createPattern: () => null,
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  };
  const ctx = new Proxy(target, {
    get: (t, k: string) => (k in t ? t[k] : k in state ? state[k as keyof typeof state] : noop),
    set: (t, k: string, v) => {
      if (k in state) state[k as keyof typeof state] = v;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, hits };
}

const base = (): Template => ({
  version: 1,
  publishedAt: null,
  productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } },
  orientations: ["portrait", "landscape"],
  defaultLayout: {
    portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] },
    landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] },
  },
  sizeOverrides: {},
  extraLayouts: [],
  contentVariants: [],
});

const allLayouts = (t: Template) => [t.defaultLayout, ...t.extraLayouts.map((l) => l.defaultLayout)];
type TextLayer = Extract<TemplateLayer, { type: "text" }>;
type FlowersLayer = Extract<TemplateLayer, { type: "flowers" }>;
const TOKEN = /\[\[[a-zA-Z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");
const P = (name: string, month: number): FlowerPerson => ({ name, month });

beforeAll(() => {
  // Ingen riktig duk i testmiljön: akvarellens korn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("Födelseblommor (startmall)", () => {
  const t = templateSchema.parse(applyFlowersSeed(base()));

  it("är en giltig stående mall med de åtta godkända stilarna", () => {
    expect(allLayouts(t)).toHaveLength(8);
    expect(t.orientations).toEqual(["portrait"]);
    expect([t.defaultLayoutName, ...t.extraLayouts.map((l) => l.name)]).toEqual([
      "Buketten",
      "Rad med namn",
      "Kransen",
      "En blomma",
      "Vasen",
      "Herbarium",
      "Linjeteckning",
      "Pressade blommor",
    ]);
  });

  it("har ett låst blomlager med samma id i varje stil", () => {
    for (const block of allLayouts(t)) {
      const fl = block.portrait.layers.filter((l): l is FlowersLayer => l.type === "flowers");
      expect(fl).toHaveLength(1);
      expect(fl[0]!.id).toBe(FLOWERS_LAYER_IDS.flowers);
      expect(fl[0]!.locks.content).toBe(true);
    }
  });

  it("håller text och blommor inom 6 % säkerhetsmarginal", () => {
    for (const block of allLayouts(t)) {
      for (const l of block.portrait.layers) {
        if (l.type === "backdrop" || l.type === "shape") continue;
        expect(l.xPct, l.id).toBeGreaterThanOrEqual(6);
        expect(l.yPct, l.id).toBeGreaterThanOrEqual(5);
        expect(l.xPct + l.wPct, l.id).toBeLessThanOrEqual(94);
        expect(l.yPct + l.hPct, l.id).toBeLessThanOrEqual(94);
      }
    }
  });

  it("låser texterna som fylls från listan och låter kunden skriva egna rader", () => {
    for (const block of allLayouts(t)) {
      const texts = block.portrait.layers.filter((l): l is TextLayer => l.type === "text");
      for (const l of texts) {
        if (TOKEN.test(l.defaults.text)) {
          expect(l.defaults.flowersText, l.id).toBe(true);
          expect(l.locks.content, l.id).toBe(true);
        }
        TOKEN.lastIndex = 0;
      }
      expect(texts.some((l) => !l.locks.content)).toBe(true);
    }
  });

  it("har översättning för alla texter kunden ser", () => {
    for (const lang of TRANSLATION_LOCALES) {
      const missing = collectTranslatableStrings(t)
        .map((x) => x.source)
        .filter((x) => TEMPLATE_STRINGS[lang]![x] === undefined && !SAME_IN_ALL_LANGUAGES.has(x));
      expect(missing, lang).toEqual([]);
    }
  });

  it("behåller platshållarna i alla språk", () => {
    for (const lang of TRANSLATION_LOCALES) {
      const loc = localizeTemplate(t, lang, TEMPLATE_STRINGS);
      allLayouts(t).forEach((block, i) => {
        const after = allLayouts(loc)[i]!.portrait.layers;
        for (const l of block.portrait.layers) {
          if (l.type !== "text" || !l.defaults.flowersText) continue;
          const tl = after.find((x): x is TextLayer => x.id === l.id && x.type === "text")!;
          expect(tokens(tl.defaults.text), `${lang} ${l.id}`).toBe(tokens(l.defaults.text));
        }
      });
    }
  });

  it("översätter stilnamnen", () => {
    expect(localizeTemplate(t, "en", TEMPLATE_STRINGS).defaultLayoutName).toBe("The bouquet");
    expect(localizeTemplate(t, "de", TEMPLATE_STRINGS).defaultLayoutName).toBe("Der Strauß");
  });
});

describe("kundens personer", () => {
  const t = templateSchema.parse(applyFlowersSeed(base()));
  const layout = (name: string) => allLayouts(t)[FLOWERS_STYLES.findIndex((s) => s.name === name)]!.portrait.layers;
  const textOf = (layers: TemplateLayer[], id: string) => {
    const l = layers.find((x) => x.id === id);
    return l && l.type === "text" ? l.defaults.text : undefined;
  };
  const choice = (people: FlowerPerson[]) => ({ [FLOWERS_LAYER_IDS.flowers]: { kind: "flowers" as const, people } });

  it("visar mallens exempel utan val", () => {
    const l = layout("Buketten");
    expect(textOf(applySpeciesChoices(l, undefined, "sv"), FLOWERS_LAYER_IDS.names)).toBe("Anna  ·  Erik  ·  Elsa  ·  Noah  ·  Alva");
  });

  it("fyller namn, månader och blomman på kundens språk", () => {
    const people = [P("Maja", 3), P("Leo", 12)];
    const k = layout("Kransen");
    const out = applySpeciesChoices(k, choice(people), "sv");
    expect(textOf(out, FLOWERS_LAYER_IDS.names)).toBe("Maja  ·  Leo");
    expect(textOf(out, FLOWERS_LAYER_IDS.months)).toBe("Mars, december");
    const fl = out.find((x): x is FlowersLayer => x.type === "flowers")!;
    expect(fl.defaults.people).toEqual(people);
    const one = layout("En blomma");
    const de = applySpeciesChoices(one, choice(people), "de");
    expect(textOf(de, FLOWERS_LAYER_IDS.person)).toBe("Maja");
    expect(textOf(de, FLOWERS_LAYER_IDS.born)).toBe("Född i März  ·  Osterglocke");
    const li = layout("Linjeteckning");
    expect(textOf(applySpeciesChoices(li, choice([P("Anna", 1), P("Bo", 2), P("Ci", 3)]), "en"), FLOWERS_LAYER_IDS.namesand)).toBe("Anna, Bo and Ci");
  });

  it("delar långa listor på två rader", () => {
    const many = ["Maximiliana", "Bo", "Charlotte", "Erik", "Alexandra", "Noah", "Vilhelmina", "Olle"].map((n, i) => P(n, i + 1));
    expect(flowersTextFor("[[names]]", many, "sv")).toBe("Maximiliana  ·  Bo  ·  Charlotte  ·  Erik\nAlexandra  ·  Noah  ·  Vilhelmina  ·  Olle");
    expect(flowersTextFor("[[namesand]]", many, "sv")).toBe("Maximiliana, Bo, Charlotte, Erik,\nAlexandra, Noah, Vilhelmina och Olle");
  });

  it("visar högst så många som stilen rymmer, men behåller listan", () => {
    const eight = Array.from({ length: 8 }, (_, i) => P(`P${i + 1}`, i + 1));
    const one = layout("En blomma");
    const out = applySpeciesChoices(one, choice(eight), "sv");
    expect(textOf(out, FLOWERS_LAYER_IDS.person)).toBe("P1");
    const fl = out.find((x): x is FlowersLayer => x.type === "flowers")!;
    expect(shownPeople(fl.defaults)).toHaveLength(1);
    expect(flowersPeople(out, choice(eight))).toHaveLength(8);
  });
});

describe("födelseblommorna", () => {
  it("har en ritad blomma och namn på alla språk för varje månad", () => {
    expect(BIRTH_FLOWERS.map((f) => f.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const f of BIRTH_FLOWERS) {
      expect(DRAWINGS[f.id], f.id).toBeTypeOf("function");
      for (const lang of SPECIES_LANGS) expect(f.names[lang], `${f.id} ${lang}`).toBeTruthy();
    }
    expect(birthFlower(0).month).toBe(1);
    expect(birthFlower(13).month).toBe(12);
  });
});

describe("blomlagrets namn", () => {
  const FRONTS = [
    { w: 600, h: 800 },
    { w: 3543, h: 4724 },
    { w: 1535, h: 2126 },
  ];
  const LONG = ["Maximiliana", "Bo", "Charlotte-Amalie", "Erik", "Alexandra", "Noah", "Vilhelmina", "Olle", "Ebba", "Sigge", "Ingrid", "Ture"];
  const seedLayers = FLOWERS_STYLES.flatMap((s) => s.layers.filter((l): l is FlowersLayer => l.type === "flowers").map((l) => ({ style: s.name, layer: l })));

  it("hamnar inom lagrets ruta för alla stilar, språk, antal och storlekar", () => {
    let checked = 0;
    for (const { style, layer } of seedLayers) {
      for (const f of FRONTS) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        for (let n = 1; n <= layer.defaults.maxPeople; n++) {
          const people = LONG.slice(0, n).map((name, i) => P(name, ((i * 5) % 12) + 1));
          const d: FlowersDefaults = { ...layer.defaults, people };
          for (const lang of SPECIES_LANGS) {
            const { ctx, hits } = recorder();
            drawFlowersLayer(ctx, rect, d, { lang, shortPx });
            for (const h of hits) {
              const tol = 0.5;
              const msg = `${style} ${f.w}px n=${n} ${lang} "${h.text}"`;
              expect(h.x0, msg).toBeGreaterThanOrEqual(rect.x - tol);
              expect(h.x1, msg).toBeLessThanOrEqual(rect.x + rect.w + tol);
              expect(h.y0, msg).toBeGreaterThanOrEqual(rect.y - tol);
              expect(h.y1, msg).toBeLessThanOrEqual(rect.y + rect.h + tol);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  }, 120_000);
});
