import { describe, expect, it } from "vitest";
import { templateSchema, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings } from "@/lib/template-i18n";
import { applyChemLoveSeed, applyPeriodicSeed } from "./seed-template";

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

describe.each([
  ["Periodiska systemet", applyPeriodicSeed],
  ["Vi har kemi", applyChemLoveSeed],
])("%s", (_name, apply) => {
  const t = templateSchema.parse(apply(base()));

  it("är en giltig mall", () => {
    expect(() => templateSchema.parse(t)).not.toThrow();
  });

  it("håller allt synligt inom 8 % säkerhetsmarginal", () => {
    for (const block of allLayouts(t)) {
      for (const o of ["portrait", "landscape"] as const) {
        for (const l of block[o].layers) {
          if (l.type === "text" && l.defaults.inputOnly) continue;
          // Papper och rutnät går ut i kanten med flit; dekor som skärs är ofarlig.
          if (l.type === "backdrop" && l.defaults.kind !== "frame") continue;
          expect(l.xPct, `${l.id} ${o}`).toBeGreaterThanOrEqual(8);
          expect(l.yPct, `${l.id} ${o}`).toBeGreaterThanOrEqual(8);
          expect(l.xPct + l.wPct, `${l.id} ${o}`).toBeLessThanOrEqual(92.0001);
          expect(l.yPct + l.hPct, `${l.id} ${o}`).toBeLessThanOrEqual(92.0001);
        }
      }
    }
  });

  it("delar bara lager-id mellan stilar när fältet betyder samma sak", () => {
    // Kundens ändrade text följer med vid stilbyte via samma id: en lista med
    // ett namn per rad får aldrig landa i en synlig rubrik eller namnrad.
    const kind = new Map<string, string>();
    for (const l of allLayouts(t).flatMap((b) => [...b.portrait.layers, ...b.landscape.layers])) {
      if (l.type !== "text") continue;
      const k = l.defaults.inputOnly ? "lista" : "synlig";
      expect(kind.get(l.id) ?? k, l.id).toBe(k);
      kind.set(l.id, k);
    }
  });

  it("kopplar varje grundämneslager till ett textfält i samma stil", () => {
    for (const block of allLayouts(t)) {
      for (const o of ["portrait", "landscape"] as const) {
        const layers = block[o].layers;
        for (const l of layers.filter((x): x is Extract<TemplateLayer, { type: "elements" }> => x.type === "elements")) {
          const src = layers.find((x) => x.id === l.defaults.sourceTextLayerId);
          expect(src?.type, `${l.id} ${o}`).toBe("text");
        }
      }
    }
  });

  it("har översättning för alla texter kunden ser", () => {
    for (const lang of ["en", "da", "fi", "de", "fr"] as const) {
      const missing = collectTranslatableStrings(t)
        .map((x) => x.source)
        .filter((x) => TEMPLATE_STRINGS[lang][x] === undefined && !SAME_IN_ALL_LANGUAGES.has(x));
      expect(missing, lang).toEqual([]);
    }
  });
});
