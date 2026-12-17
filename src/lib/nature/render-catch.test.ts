// Fångsttavla: startmallen, fiskarna, översättningarna, platshållarna och att
// fiskar, linjal och texter i fångstlagret aldrig hamnar utanför lagrets ruta.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { templateSchema, type CatchDefaults, type CatchEntry, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate, TRANSLATION_LOCALES } from "@/lib/template-i18n";
import { applyCatchSeed, CATCH_LAYER_IDS, CATCH_STYLES } from "./seed-catch";
import { applySpeciesChoices, catchFieldsUsed } from "./apply";
import { CATCH_FISH, catchFish, catchTextFor, catchTitle, formatDate, formatWeight } from "./catch";
import { drawCatchLayer, rulerCm } from "./render-catch";
import { FIGURE_BOX } from "./bbox";
import { FISH, drawFish } from "./draw/fish";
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
type CatchLayer = Extract<TemplateLayer, { type: "catch" }>;
const TOKEN = /\[\[[a-z]+\]\]/g;
const tokens = (s: string) => (s.match(TOKEN) ?? []).sort().join(",");

beforeAll(() => {
  // Ingen riktig duk i testmiljön: akvarellens korn hoppas över.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

describe("Fångsttavla (startmall)", () => {
  const t = templateSchema.parse(applyCatchSeed(base()));

  it("är en giltig stående mall med de fem godkända stilarna", () => {
    expect(t.orientations).toEqual(["portrait"]);
    expect([t.defaultLayoutName, ...t.extraLayouts.map((l) => l.name)]).toEqual([
      "Fångsten",
      "Måttbandet",
      "Skolplansch",
      "Säsongens fångster",
      "Linjeteckning",
    ]);
  });

  it("har låsta fångstlager med kända fiskar i varje stil", () => {
    for (const block of allLayouts(t)) {
      const cl = block.portrait.layers.filter((l): l is CatchLayer => l.type === "catch");
      expect(cl.length).toBeGreaterThan(0);
      expect(cl.some((l) => l.id === CATCH_LAYER_IDS.fish)).toBe(true);
      for (const l of cl) {
        expect(l.locks.content, l.id).toBe(true);
        for (const c of l.defaults.catches) expect(CATCH_FISH.some((f) => f.id === c.species), c.species).toBe(true);
      }
    }
  });

  it("håller text och fiskar inom säkerhetsmarginalen", () => {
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

  it("låser texterna som fylls från fångsten och låter kunden skriva egna rader", () => {
    for (const block of allLayouts(t)) {
      const texts = block.portrait.layers.filter((l): l is TextLayer => l.type === "text");
      for (const l of texts) {
        if (/\[\[[a-z]+\]\]/.test(l.defaults.text)) {
          expect(l.defaults.catchText, l.id).toBe(true);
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
          if (l.type !== "text" || !l.defaults.catchText) continue;
          const tl = after.find((x): x is TextLayer => x.id === l.id && x.type === "text")!;
          expect(tokens(tl.defaults.text), `${lang} ${l.id}`).toBe(tokens(l.defaults.text));
        }
      });
    }
  });

  it("visar bara de fält i kundpanelen som stilen använder", () => {
    const fields = (name: string) => [...catchFieldsUsed(allLayouts(t)[CATCH_STYLES.findIndex((s) => s.name === name)]!.portrait.layers)].sort();
    expect(fields("Fångsten")).toEqual(["angler", "date", "length", "place", "weight"]);
    expect(fields("Måttbandet")).toEqual(["date", "length", "place", "weight"]);
    expect(fields("Skolplansch")).toEqual(["angler", "date", "length", "place", "weight"]);
    expect(fields("Säsongens fångster")).toEqual(["angler", "date", "length", "place", "weight"]);
    expect(fields("Linjeteckning")).toEqual(["date", "length", "place"]);
  });
});

describe("fiskarna", () => {
  it("har tretton fiskar med ritning, yta och namn på alla språk", () => {
    expect(CATCH_FISH).toHaveLength(13);
    expect(new Set(CATCH_FISH.map((f) => f.id)).size).toBe(13);
    for (const f of CATCH_FISH) {
      expect(FISH[f.id as keyof typeof FISH], f.id).toBeDefined();
      expect(FIGURE_BOX[f.id], f.id).toBeDefined();
      expect(f.latin).toMatch(/^[A-Z][a-z]+ [a-z]+$/);
      for (const lang of SPECIES_LANGS) expect(f.names[lang], `${f.id} ${lang}`).toBeTruthy();
    }
    expect(catchFish("okänd").id).toBe("gadda");
  });

  it("ritar varje fisk i färg, linjeteckning och vintage", () => {
    for (const f of CATCH_FISH) {
      for (const mode of ["color", "line", "vintage"] as const) {
        const { ctx } = recorder();
        expect(() => drawFish(ctx, { id: f.id, x: 50, y: 300, L: 600, st: makeStyle(mode), seed: 3 })).not.toThrow();
      }
    }
  });
});

describe("kundens fångst", () => {
  const t = templateSchema.parse(applyCatchSeed(base()));
  const layout = (name: string) => allLayouts(t)[CATCH_STYLES.findIndex((s) => s.name === name)]!.portrait.layers;
  const textOf = (layers: TemplateLayer[], id: string) => {
    const l = layers.find((x) => x.id === id);
    return l && l.type === "text" ? l.defaults.text : undefined;
  };
  const choice = (catches: CatchEntry[], angler: string) => ({ [CATCH_LAYER_IDS.fish]: { kind: "catch" as const, catches, angler } });

  it("skriver rubriken med namnet i genitiv på alla språk", () => {
    expect(catchTitle("Erik", "gadda", "sv")).toBe("Eriks gädda");
    expect(catchTitle("Lars", "gadda", "sv")).toBe("Lars gädda");
    expect(catchTitle("Morfar", "abborre", "sv")).toBe("Morfars abborre");
    expect(catchTitle("Lars", "gadda", "da")).toBe("Lars' gedde");
    expect(catchTitle("Erik", "lax", "en")).toBe("Erik's Atlantic salmon");
    expect(catchTitle("Erik", "gadda", "fi")).toBe("Erikin hauki");
    expect(catchTitle("Anna", "abborre", "fi")).toBe("Annan ahven");
    expect(catchTitle("Erik", "gadda", "de")).toBe("Eriks Hecht");
    expect(catchTitle("Max", "gadda", "de")).toBe("Max' Hecht");
    expect(catchTitle("Erik", "gadda", "fr")).toBe("Le brochet d'Erik");
    expect(catchTitle("Noah", "abborre", "fr")).toBe("La perche de Noah");
    expect(catchTitle("Lucas", "roding", "fr")).toBe("L'omble chevalier de Lucas");
    expect(catchTitle("  ", "karp", "sv")).toBe("Karp");
  });

  it("fyller mått och datum på kundens språk och tar bort tomma delar", () => {
    const c: CatchEntry[] = [{ species: "abborre", weight: 1.6, length: 46, date: "2027-08-03", place: "Hjälmaren" }];
    expect(catchTextFor("[[weight]]  ·  [[place]]  ·  [[date]]", c, "", "sv")).toBe("1,6 kg  ·  Hjälmaren  ·  3 augusti 2027");
    expect(catchTextFor("[[weight]]  ·  [[place]]  ·  [[date]]", c, "", "en")).toBe("1.6 kg  ·  Hjälmaren  ·  3 August 2027");
    expect(catchTextFor("[[date]]", c, "", "fi")).toBe("3. elokuuta 2027");
    expect(catchTextFor("[[date]]", c, "", "de")).toBe("3. August 2027");
    const bare: CatchEntry[] = [{ species: "oring", place: "Abisko" }];
    expect(catchTextFor("[[weight]]  ·  [[place]]  ·  [[date]]", bare, "", "sv")).toBe("Abisko");
    expect(catchTextFor("[[fish]], [[length]]", bare, "", "sv")).toBe("Öring");
    expect(catchTextFor("[[place]]  ·  [[date]]", [{ species: "oring" }], "", "sv")).toBe("");
    expect(formatWeight(11.4, "fr")).toBe("11,4 kg");
    expect(formatDate("2027-13-40", "sv")).toBe("");
  });

  it("byter texter och fiskar när kunden ändrar fångsten", () => {
    const f = layout("Fångsten");
    const before = applySpeciesChoices(f, undefined, "sv");
    expect(textOf(before, CATCH_LAYER_IDS.title)).toBe("Eriks gädda");
    expect(textOf(before, CATCH_LAYER_IDS.species)).toBe("Gädda  ·  Esox lucius");
    const after = applySpeciesChoices(f, choice([{ species: "karp", weight: 14.2, length: 82, date: "2027-06-01", place: "Bolmen" }], "Morfar"), "de");
    expect(textOf(after, CATCH_LAYER_IDS.title)).toBe("Morfars Karpfen");
    expect(textOf(after, CATCH_LAYER_IDS.sub)).toBe("Bolmen");
    const stats = after.find((l): l is CatchLayer => l.id === CATCH_LAYER_IDS.stats && l.type === "catch")!;
    expect(stats.defaults.catches[0]!.species).toBe("karp");
    const m = applySpeciesChoices(layout("Måttbandet"), choice([{ species: "gos", length: 71 }], ""), "sv");
    expect(textOf(m, CATCH_LAYER_IDS.length)).toBe("71 cm");
    expect(textOf(m, CATCH_LAYER_IDS.facts)).toBe("");
  });

  it("räcker linjalen till närmaste tiotal ovanför längden", () => {
    expect(rulerCm(46)).toBe(50);
    expect(rulerCm(108)).toBe(120);
    expect(rulerCm(9)).toBe(10);
    expect(rulerCm(30)).toBe(40);
  });
});

describe("fångstlagret", () => {
  const FRONTS = [
    { w: 600, h: 800 },
    { w: 3543, h: 4724 },
    { w: 1535, h: 2126 },
  ];
  const LONG: CatchEntry[] = [
    { species: "mal", weight: 87.25, length: 248.5, date: "2027-09-30", place: "Ebro-deltat vid Riba-roja d'Ebre" },
    { species: "karp", weight: 24.6, length: 96, date: "2027-12-24", place: "Étang de la Horre, Champagne" },
    { species: "makrill", weight: 0.8, length: 41, date: "2027-07-01", place: "Smögen" },
    { species: "harr", weight: 1.9, length: 52, date: "2027-08-15", place: "Tornionjoki, Kukkolankoski" },
  ];
  const seedLayers = CATCH_STYLES.flatMap((s) => s.layers.filter((l): l is CatchLayer => l.type === "catch").map((l) => ({ style: s.name, layer: l })));

  it("hamnar inom lagrets ruta för alla stilar, språk, antal och storlekar", () => {
    let checked = 0;
    for (const { style, layer } of seedLayers) {
      for (const f of FRONTS) {
        const rect = { x: (layer.xPct / 100) * f.w, y: (layer.yPct / 100) * f.h, w: (layer.wPct / 100) * f.w, h: (layer.hPct / 100) * f.h };
        const shortPx = Math.min(f.w, f.h);
        for (let n = 1; n <= layer.defaults.maxCatches; n++) {
          for (const first of ["mal", "karp", "makrill", "gadda"]) {
            const catches = [{ ...LONG[0]!, species: first }, ...LONG.slice(1)].slice(0, n);
            const d: CatchDefaults = { ...layer.defaults, catches, angler: "Charlotte-Amalie Vilhelmina" };
            for (const lang of SPECIES_LANGS) {
              const { ctx, hits, points } = recorder();
              drawCatchLayer(ctx, rect, d, { lang, shortPx });
              const tol = Math.max(0.5, rect.w * 0.004);
              for (const h of hits) {
                const msg = `${style} ${f.w}px n=${n} ${lang} "${h.text}"`;
                expect(h.x0, msg).toBeGreaterThanOrEqual(rect.x - 0.5);
                expect(h.x1, msg).toBeLessThanOrEqual(rect.x + rect.w + 0.5);
                expect(h.y0, msg).toBeGreaterThanOrEqual(rect.y - 0.5);
                expect(h.y1, msg).toBeLessThanOrEqual(rect.y + rect.h + 0.5);
                checked++;
              }
              for (const [x, y] of points) {
                const msg = `${style} ${f.w}px n=${n} ${lang} ${first} (${x.toFixed(1)}, ${y.toFixed(1)})`;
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
    expect(checked).toBeGreaterThan(500);
  }, 300_000);
});
