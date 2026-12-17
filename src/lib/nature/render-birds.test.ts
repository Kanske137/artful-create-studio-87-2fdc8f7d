// Fågelplansch: startmallen, fåglarna, översättningarna, platshållarna och att
// fåglar, kvistar och texter i fågellagret aldrig hamnar utanför lagrets ruta.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { templateSchema, type BirdEntry, type BirdsDefaults, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { applyBirdsSeed, BIRDS_LAYER_IDS, BIRDS_STYLES } from "./seed-birds";
import { applySpeciesChoices, birdsState } from "./apply";
import { GARDEN_BIRDS, birdsTextFor, gardenBird } from "./garden-birds";
import { drawBirdsLayer, shownBirds } from "./render-birds";
import { FIGURE_BOX } from "./bbox";
import { BIRDS, drawBird } from "./draw/birds";
import { makeStyle } from "./draw/flowers";
import { SPECIES_LANGS } from "./species";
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
type BirdsLayer = Extract<TemplateLayer, { type: "birds" }>;
const TOKEN = /\[\[[a-z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");

beforeAll(() => {
  // Ingen riktig duk i testmiljön: akvarellens korn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("Fågelplansch (startmall)", () => {
  const t = templateSchema.parse(applyBirdsSeed(base()));

  it("är en giltig stående mall med de tre godkända stilarna", () => {
    expect(t.orientations).toEqual(["portrait"]);
    expect([t.defaultLayoutName, ...t.extraLayouts.map((l) => l.name)]).toEqual(["Fåglarna vid vårt hus", "Familjen på grenen", "Skolplansch"]);
  });

  it("har ett låst fågellager med kända fåglar i varje stil", () => {
    for (const block of allLayouts(t)) {
      const bl = block.portrait.layers.filter((l): l is BirdsLayer => l.type === "birds");
      expect(bl.map((l) => l.id)).toEqual([BIRDS_LAYER_IDS.birds]);
      for (const l of bl) {
        expect(l.locks.content, l.id).toBe(true);
        expect(l.defaults.maxBirds).toBe(6);
        for (const b of l.defaults.birds) expect(GARDEN_BIRDS.some((g) => g.id === b.species), b.species).toBe(true);
      }
    }
  });

  it("håller text och fåglar inom säkerhetsmarginalen", () => {
    for (const block of allLayouts(t)) {
      for (const l of block.portrait.layers) {
        if (l.type === "backdrop" || l.type === "shape") continue;
        expect(l.xPct, l.id).toBeGreaterThanOrEqual(4);
        expect(l.yPct, l.id).toBeGreaterThanOrEqual(5);
        expect(l.xPct + l.wPct, l.id).toBeLessThanOrEqual(96);
        expect(l.yPct + l.hPct, l.id).toBeLessThanOrEqual(94);
      }
    }
  });

  it("låser texterna som fylls från fåglarna och låter kunden skriva egna rader", () => {
    for (const block of allLayouts(t)) {
      const texts = block.portrait.layers.filter((l): l is TextLayer => l.type === "text");
      for (const l of texts) {
        if (TOKEN.test(l.defaults.text)) {
          expect(l.defaults.birdsText, l.id).toBe(true);
          expect(l.locks.content, l.id).toBe(true);
        }
        TOKEN.lastIndex = 0;
      }
      expect(texts.filter((l) => !l.locks.content).length).toBeGreaterThanOrEqual(2);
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
          if (l.type !== "text" || !l.defaults.birdsText) continue;
          const tl = after.find((x): x is TextLayer => x.id === l.id && x.type === "text")!;
          expect(tokens(tl.defaults.text), `${lang} ${l.id}`).toBe(tokens(l.defaults.text));
        }
      });
    }
  });

  it("frågar efter namn och storlek bara på grenen", () => {
    const named = allLayouts(t).map((b) => birdsState(b.portrait.layers, undefined)!.named);
    expect(named).toEqual([false, true, false]);
  });
});

describe("fåglarna", () => {
  it("har tjugo fåglar med ritning, yta och namn på alla språk", () => {
    expect(GARDEN_BIRDS).toHaveLength(20);
    expect(new Set(GARDEN_BIRDS.map((b) => b.id)).size).toBe(20);
    for (const b of GARDEN_BIRDS) {
      expect(BIRDS[b.id as keyof typeof BIRDS], b.id).toBeDefined();
      expect(FIGURE_BOX[b.id], b.id).toBeDefined();
      expect(b.latin).toMatch(/^[A-Z][a-z]+ [a-z]+$/);
      expect(BIRDS[b.id as keyof typeof BIRDS].latin, b.id).toBe(b.latin);
      for (const lang of SPECIES_LANGS) expect(b.names[lang], `${b.id} ${lang}`).toBeTruthy();
    }
    expect(gardenBird("okänd").id).toBe("talgoxe");
  });

  it("ritar varje fågel i färg, linjeteckning och vintage", () => {
    for (const b of GARDEN_BIRDS) {
      for (const mode of ["color", "line", "vintage"] as const) {
        const { ctx } = recorder();
        expect(() => drawBird(ctx, { id: b.id, x: 300, y: 400, size: 200, st: makeStyle(mode), seed: 11 })).not.toThrow();
      }
    }
  });
});

describe("kundens fåglar", () => {
  const t = templateSchema.parse(applyBirdsSeed(base()));
  const layout = (name: string) => allLayouts(t)[BIRDS_STYLES.findIndex((s) => s.name === name)]!.portrait.layers;
  const textOf = (layers: TemplateLayer[], id: string) => {
    const l = layers.find((x) => x.id === id);
    return l && l.type === "text" ? l.defaults.text : undefined;
  };
  const choice = (birds: BirdEntry[]) => ({ [BIRDS_LAYER_IDS.birds]: { kind: "birds" as const, birds } });

  it("numrerar figurerna och skriver fåglarna i en mening", () => {
    const three: BirdEntry[] = [{ species: "talgoxe" }, { species: "steglits" }, { species: "stare" }];
    expect(birdsTextFor("Fig. [[figs]]", three, "sv")).toBe("Fig. 1–3");
    expect(birdsTextFor("Fig. [[figs]]", three.slice(0, 1), "sv")).toBe("Fig. 1");
    expect(birdsTextFor("[[birds]]", three, "sv")).toBe("talgoxe, steglits och stare");
    expect(birdsTextFor("[[birds]]", three, "de")).toBe("Kohlmeise, Stieglitz und Star");
    expect(birdsTextFor("[[birds]]", three, "fr")).toBe("mésange charbonnière, chardonneret élégant et étourneau sansonnet");
  });

  it("byter fåglar och figurnummer när kunden ändrar fåglarna", () => {
    const plate = layout("Skolplansch");
    expect(textOf(applySpeciesChoices(plate, undefined, "sv"), BIRDS_LAYER_IDS.fig)).toBe("Fig. 1–4");
    const six: BirdEntry[] = ["skata", "stjartmes", "tofsmes", "sidensvans", "gardsmyg", "kungsfagel"].map((species) => ({ species }));
    const after = applySpeciesChoices(plate, choice(six), "sv");
    expect(textOf(after, BIRDS_LAYER_IDS.fig)).toBe("Fig. 1–6");
    const bl = after.find((l): l is BirdsLayer => l.type === "birds")!;
    expect(shownBirds(bl.defaults).map((b) => b.species)).toEqual(six.map((b) => b.species));
    // Fler än stilen rymmer: de första visas.
    const eight = [...six, { species: "stare" }, { species: "pilfink" }];
    expect(shownBirds({ birds: eight, maxBirds: 6 })).toHaveLength(6);
    expect(textOf(applySpeciesChoices(plate, choice(eight), "sv"), BIRDS_LAYER_IDS.fig)).toBe("Fig. 1–6");
  });
});

describe("fågellagret", () => {
  const FRONTS = [
    { w: 600, h: 800 },
    { w: 3543, h: 4724 },
    { w: 1535, h: 2126 },
  ];
  // Långa stjärtar, tofsar, små fåglar och långa namn.
  const SETS: BirdEntry[][] = [
    [
      { species: "skata", name: "Charlotte-Amalie Vilhelmina" },
      { species: "stjartmes", name: "Maximiliana", small: true },
      { species: "tofsmes", name: "Jean-Baptiste" },
      { species: "sidensvans", name: "Anne-Charlotte", small: true },
      { species: "gardsmyg", name: "Noé", small: true },
      { species: "kungsfagel", name: "Inès-Marguerite", small: true },
    ],
    [
      { species: "notvacka", name: "Lars" },
      { species: "stare" },
      { species: "skata", small: true },
      { species: "koltrast", name: "Karin" },
      { species: "stjartmes" },
      { species: "gulsparv", name: "Olle" },
    ],
  ];
  const seedLayers = BIRDS_STYLES.flatMap((s) => s.layers.filter((l): l is BirdsLayer => l.type === "birds").map((l) => ({ style: s.name, layer: l })));

  it("hamnar inom lagrets ruta för alla stilar, språk, antal och storlekar", () => {
    let checked = 0;
    for (const { style, layer } of seedLayers) {
      for (const f of FRONTS) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        for (let n = 1; n <= layer.defaults.maxBirds; n++) {
          for (const [si, set] of SETS.entries()) {
            const d: BirdsDefaults = { ...layer.defaults, birds: set.slice(0, n) };
            for (const lang of SPECIES_LANGS) {
              const { ctx, hits, points } = recorder();
              drawBirdsLayer(ctx, rect, d, { lang, shortPx });
              const tol = Math.max(0.5, rect.w * 0.004);
              for (const h of hits) {
                const msg = `${style} ${f.w}px n=${n} set=${si} ${lang} "${h.text}"`;
                expect(h.x0, msg).toBeGreaterThanOrEqual(rect.x - 0.5);
                expect(h.x1, msg).toBeLessThanOrEqual(rect.x + rect.w + 0.5);
                expect(h.y0, msg).toBeGreaterThanOrEqual(rect.y - 0.5);
                expect(h.y1, msg).toBeLessThanOrEqual(rect.y + rect.h + 0.5);
                checked++;
              }
              for (const [x, y] of points) {
                const msg = `${style} ${f.w}px n=${n} set=${si} ${lang} (${x.toFixed(1)}, ${y.toFixed(1)})`;
                expect(x, msg).toBeGreaterThanOrEqual(rect.x - tol);
                expect(x, msg).toBeLessThanOrEqual(rect.x + rect.w + tol);
                expect(y, msg).toBeGreaterThanOrEqual(rect.y - tol);
                expect(y, msg).toBeLessThanOrEqual(rect.y + rect.h + tol);
              }
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  }, 300_000);
});
