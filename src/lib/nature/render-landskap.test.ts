// Tavla med landskapsblomma: startmallen, landskapen, översättningarna,
// platshållarna och att namnen i blomlagret aldrig hamnar utanför lagrets ruta.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { templateSchema, type FlowerPerson, type FlowersDefaults, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { applyLandskapSeed, LANDSKAP_LAYER_IDS, LANDSKAP_STYLES } from "./seed-landskap";
import { applySpeciesChoices } from "./apply";
import { drawFlowersLayer, flowersTextFor } from "./render-flowers";
import { LANDSKAP, landskapById } from "./landskap";
import { SPECIES_LANGS } from "./species";
import { SPECIES as DRAWINGS, drawFlower, makeStyle, V } from "./draw/flowers";
import { recorder } from "./recorder.testutil";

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
const TOKEN = /\[\[[a-z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");
const P = (name: string, region: string): FlowerPerson => ({ name, month: 1, region });

beforeAll(() => {
  // Ingen riktig duk i testmiljön: akvarellens korn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("Landskapsblomma (startmall)", () => {
  const t = templateSchema.parse(applyLandskapSeed(base()));

  it("är en giltig stående mall med de sex godkända stilarna", () => {
    expect(t.orientations).toEqual(["portrait"]);
    expect([t.defaultLayoutName, ...t.extraLayouts.map((l) => l.name)]).toEqual([
      "Landskapsblomman",
      "Skolplansch",
      "Två landskap",
      "Linjeteckning",
      "Hembygden",
      "Våra rötter",
    ]);
  });

  it("har ett låst blomlager med landskap i varje stil", () => {
    for (const block of allLayouts(t)) {
      const fl = block.portrait.layers.filter((l): l is FlowersLayer => l.type === "flowers");
      expect(fl).toHaveLength(1);
      expect(fl[0]!.id).toBe(LANDSKAP_LAYER_IDS.flowers);
      expect(fl[0]!.defaults.source).toBe("region");
      expect(fl[0]!.locks.content).toBe(true);
      for (const p of fl[0]!.defaults.people) expect(LANDSKAP.some((l) => l.id === p.region)).toBe(true);
    }
  });

  it("håller text och blommor inom säkerhetsmarginalen", () => {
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

  it("låser texterna som fylls från landskapen och låter kunden skriva egna rader", () => {
    for (const block of allLayouts(t)) {
      const texts = block.portrait.layers.filter((l): l is TextLayer => l.type === "text");
      for (const l of texts) {
        if (/\[\[[a-z]+\]\]/.test(l.defaults.text)) {
          expect(l.defaults.flowersText, l.id).toBe(true);
          expect(l.locks.content, l.id).toBe(true);
        }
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
});

describe("landskapen", () => {
  it("har alla 25 landskap med ritad blomma och namn på alla språk", () => {
    expect(LANDSKAP).toHaveLength(25);
    expect(new Set(LANDSKAP.map((l) => l.id)).size).toBe(25);
    for (const l of LANDSKAP) {
      expect(DRAWINGS[l.flower], l.flower).toBeTypeOf("function");
      expect(l.latin).toMatch(/^[A-Z][a-z]+ [a-z-]+$/);
      for (const lang of SPECIES_LANGS) {
        expect(l.flowerNames[lang], `${l.id} ${lang}`).toBeTruthy();
        expect(l.animal[lang], `${l.id} ${lang}`).toBeTruthy();
        expect(l.bird[lang], `${l.id} ${lang}`).toBeTruthy();
      }
    }
    expect(landskapById("okänt").id).toBe("narke");
    expect(landskapById(undefined).id).toBe("narke");
  });

  it("ritar varje landskapsblomma i färg, linjeteckning och vintage", () => {
    for (const l of LANDSKAP) {
      for (const mode of ["color", "line", "vintage"] as const) {
        const { ctx } = recorder();
        expect(() => drawFlower(ctx, l.flower, { base: V(300, 700), head: V(305, 250), size: 60, seed: 3 }, makeStyle(mode))).not.toThrow();
      }
    }
  });
});

describe("kundens landskap", () => {
  const t = templateSchema.parse(applyLandskapSeed(base()));
  const layout = (name: string) => allLayouts(t)[LANDSKAP_STYLES.findIndex((s) => s.name === name)]!.portrait.layers;
  const textOf = (layers: TemplateLayer[], id: string) => {
    const l = layers.find((x) => x.id === id);
    return l && l.type === "text" ? l.defaults.text : undefined;
  };
  const choice = (people: FlowerPerson[]) => ({ [LANDSKAP_LAYER_IDS.flowers]: { kind: "flowers" as const, people } });

  it("fyller landskap, blomma, latin, djur och fågel på kundens språk", () => {
    const skane = [P("", "skane")];
    expect(flowersTextFor("[[region]]", skane, "sv", "region")).toBe("Skåne");
    expect(flowersTextFor("[[flower]]  ·  [[latin]]", skane, "de", "region")).toBe("Wiesen-Margerite  ·  Leucanthemum vulgare");
    expect(flowersTextFor("[[animal]] / [[bird]]", skane, "en", "region")).toBe("Red deer / Red kite");
    expect(flowersTextFor("[[regions]]", [P("Anna", "skane"), P("Erik", "dalarna")], "sv", "region")).toBe("Skåne  ·  Dalarna");
    // Födelseblommornas platshållare påverkas inte.
    expect(flowersTextFor("[[flower]]", [{ name: "", month: 6 }], "sv")).toBe("Ros");
  });

  it("byter texterna när kunden väljer ett annat landskap", () => {
    const sk = layout("Skolplansch");
    const before = applySpeciesChoices(sk, undefined, "sv");
    expect(textOf(before, LANDSKAP_LAYER_IDS.kicker)).toBe("Upplands landskapsblomma");
    const after = applySpeciesChoices(sk, choice([P("", "gotland")]), "sv");
    expect(textOf(after, LANDSKAP_LAYER_IDS.kicker)).toBe("Gotlands landskapsblomma");
    expect(textOf(after, LANDSKAP_LAYER_IDS.title)).toBe("Tab. I — Murgröna");
    expect(textOf(after, LANDSKAP_LAYER_IDS.facts)).toBe("Landskapsdjur: Igelkott  ·  Landskapsfågel: Halsbandsflugsnappare");
    const two = applySpeciesChoices(layout("Två landskap"), choice([P("Maja", "lappland"), P("Leo", "oland")]), "sv");
    expect(textOf(two, LANDSKAP_LAYER_IDS.namesand)).toBe("Maja och Leo");
    expect(textOf(two, LANDSKAP_LAYER_IDS.regions)).toBe("Lappland  ·  Öland");
  });
});

describe("blomlagrets namn och landskap", () => {
  const FRONTS = [
    { w: 600, h: 800 },
    { w: 3543, h: 4724 },
    { w: 1535, h: 2126 },
  ];
  const LONG = ["Maximiliana", "Charlotte-Amalie", "Vilhelmina", "Bo"];
  const LONG_LAND = ["vastergotland", "sodermanland", "angermanland", "ostergotland"];
  const seedLayers = LANDSKAP_STYLES.flatMap((s) => s.layers.filter((l): l is FlowersLayer => l.type === "flowers").map((l) => ({ style: s.name, layer: l })));

  it("hamnar inom lagrets ruta för alla stilar, språk, antal och storlekar", () => {
    let checked = 0;
    for (const { style, layer } of seedLayers) {
      for (const f of FRONTS) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        for (let n = 1; n <= layer.defaults.maxPeople; n++) {
          const people = LONG.slice(0, n).map((name, i) => P(name, LONG_LAND[i]!));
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
    expect(checked).toBeGreaterThan(500);
  }, 120_000);
});
