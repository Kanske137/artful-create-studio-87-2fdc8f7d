import { describe, expect, it } from "vitest";
import { templateSchema, type Template, type TemplateLayer } from "@/lib/template-schema";
import { TEMPLATE_STRINGS, SAME_IN_ALL_LANGUAGES } from "@/i18n/template-strings";
import { collectTranslatableStrings, localizeTemplate } from "@/lib/template-i18n";
import { applyAbcSeed, applyLetterPosterSeed, applyNameBoardSeed, KIDS_LAYER_IDS } from "./seed-template";
import { applyKidsChoices, kidsSourceTexts } from "./render-kids";
import { KIDS_PALETTES } from "./colors";
import { DESIGN_CHOICES, letterPatterns, ringSpots } from "./designs";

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
type KidsLayer = Extract<TemplateLayer, { type: "kids" }>;

describe.each([
  ["Bokstavsposter med djur", applyLetterPosterSeed, 6, ["portrait"]],
  ["Namntavla med djur", applyNameBoardSeed, 3, ["portrait"]],
  ["ABC-tavla med namn", applyAbcSeed, 2, ["portrait", "landscape"]],
] as const)("%s", (_name, apply, styles, orientations) => {
  const t = templateSchema.parse(apply(base()));

  it("är en giltig mall med rätt stilar och orienteringar", () => {
    expect(allLayouts(t)).toHaveLength(styles);
    expect(t.orientations).toEqual(orientations);
  });

  it("har ett barnlager i varje stil, kopplat till fält i samma stil", () => {
    for (const block of allLayouts(t)) {
      for (const o of ["portrait", "landscape"] as const) {
        const layers = block[o].layers;
        const kids = layers.filter((l): l is KidsLayer => l.type === "kids");
        expect(kids, o).toHaveLength(1);
        const d = kids[0]!.defaults;
        for (const id of [d.sourceTextLayerId, d.listTextLayerId].filter(Boolean)) {
          expect(layers.find((l) => l.id === id)?.type, `${id} ${o}`).toBe("text");
        }
      }
    }
  });

  it("håller all text inom 8 % säkerhetsmarginal", () => {
    for (const block of allLayouts(t)) {
      for (const o of ["portrait", "landscape"] as const) {
        for (const l of block[o].layers) {
          if (l.type !== "text" || l.defaults.inputOnly) continue;
          expect(l.xPct, `${l.id} ${o}`).toBeGreaterThanOrEqual(8);
          expect(l.yPct, `${l.id} ${o}`).toBeGreaterThanOrEqual(8);
          expect(l.xPct + l.wPct, `${l.id} ${o}`).toBeLessThanOrEqual(92.0001);
          expect(l.yPct + l.hPct, `${l.id} ${o}`).toBeLessThanOrEqual(92.0001);
        }
      }
    }
  });

  it("delar lager-id mellan stilar bara när fältet betyder samma sak", () => {
    const meaning = new Map<string, string>();
    for (const l of allLayouts(t).flatMap((b) => [...b.portrait.layers, ...b.landscape.layers])) {
      if (l.type !== "text") continue;
      expect(meaning.get(l.id) ?? l.name, l.id).toBe(l.name);
      meaning.set(l.id, l.name);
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

  it("översätter stilnamn och texter till danska", () => {
    const da = localizeTemplate(t, "da", TEMPLATE_STRINGS);
    expect(da.defaultLayoutName).not.toBe(t.defaultLayoutName);
  });
});

describe("kundens val", () => {
  const t = templateSchema.parse(applyLetterPosterSeed(base()));
  const layers = t.defaultLayout.portrait.layers;

  it("byter palett, mönster och djur och låter textfärgen följa", () => {
    const out = applyKidsChoices(layers, { [KIDS_LAYER_IDS.scene]: { kind: "kids", palette: "rosa", animal: "lejon" } });
    const kids = out.find((l): l is KidsLayer => l.type === "kids")!;
    expect(kids.defaults.palette).toBe("rosa");
    expect(kids.defaults.animal).toBe("lejon");
    expect(kids.defaults.pattern).toBe("flowers");
    const name = out.find((l) => l.id === KIDS_LAYER_IDS.name);
    expect(name?.type === "text" && name.defaults.color).toBe(KIDS_PALETTES.rosa.ink);
  });

  it("lämnar mallen orörd utan val", () => {
    expect(applyKidsChoices(layers, {})).toBe(layers);
  });

  it("läser namnet från kundens text, annars mallens", () => {
    const kids = layers.find((l): l is KidsLayer => l.type === "kids")!;
    expect(kidsSourceTexts(kids, layers).name).toBe("Elsa");
    const v = { [KIDS_LAYER_IDS.name]: { kind: "text" as const, text: "Åke", overrideText: "Åke", font: "Fredoka", fontSizePt: null, visible: true } };
    expect(kidsSourceTexts(kids, layers, v).name).toBe("Åke");
  });

  it("låter ett valt mönster gälla alla bokstäver, och blandat vara mallens utseende", () => {
    const abc = templateSchema.parse(applyAbcSeed(base())).defaultLayout.landscape.layers;
    const pick = (v: Record<string, unknown>) =>
      applyKidsChoices(abc, { [KIDS_LAYER_IDS.scene]: { kind: "kids", ...v } }).find((l): l is KidsLayer => l.type === "kids")!.defaults;
    for (const pattern of ["solid", "stripes", "dots", "flowers", "watercolor"] as const) {
      const d = pick({ pattern });
      expect(d.onePattern).toBe(true);
      expect(letterPatterns(d)).toEqual([pattern]);
    }
    const mixed = pick({ pattern: "mixed" });
    expect(mixed.pattern).toBe("dots");
    expect(letterPatterns(mixed)).toEqual(["dots", "watercolor", "flowers", "stripes"]);
    expect(letterPatterns({ pattern: "dots" })).toEqual(letterPatterns(mixed));
    // Bara mönstret är valt: bokstävernas färger är kvar som i mallen.
    expect(pick({ pattern: "dots" }).palette).toBe("rosa");
  });

  it("låter en vald färg gälla alla syskon, och blandade färger vara mallens", () => {
    const sib = templateSchema.parse(applyNameBoardSeed(base())).extraLayouts.find((l) => l.name === "Syskon")!.defaultLayout.portrait.layers;
    const pick = (v: Record<string, unknown>) =>
      applyKidsChoices(sib, { [KIDS_LAYER_IDS.scene]: { kind: "kids", ...v } }).find((l): l is KidsLayer => l.type === "kids")!.defaults;
    expect(pick({ palette: "dimbla" })).toMatchObject({ palette: "dimbla", onePalette: true });
    expect(pick({ palette: "mixed" })).toMatchObject({ palette: "sand", onePalette: false });
  });

  it("har mönsterval i alla ABC- och namnmotiv", () => {
    for (const d of ["abcFriends", "abcSea", "nameAnimals", "siblings"] as const) expect(DESIGN_CHOICES[d].pattern, d).toBe(true);
  });
});

describe("alfabetet runt havet", () => {
  it("ger bokstäverna jämn luft även när breda och stora bokstäver står intill varandra", () => {
    // L och M är namnets bokstäver (1,3 gånger större), W är bred.
    const sizes = Array.from({ length: 29 }, (_, i) => (i === 11 || i === 12 ? { w: 1.5, h: 1.3 } : i === 22 ? { w: 1.4, h: 1 } : { w: 0.9, h: 1 }));
    const R = 400;
    const spots = ringSpots(sizes, R, 92);
    for (let i = 0; i < sizes.length; i++) {
      const j = (i + 1) % sizes.length;
      const [a, b] = [spots[i]!, spots[j]!];
      const dx = Math.abs(Math.cos(a.a) - Math.cos(b.a)) * R;
      const dy = Math.abs(Math.sin(a.a) - Math.sin(b.a)) * R;
      const clearX = dx - ((sizes[i]!.w + sizes[j]!.w) / 2) * a.k;
      const clearY = dy - ((sizes[i]!.h + sizes[j]!.h) / 2) * a.k;
      // Rutorna går fria i minst en riktning.
      expect(Math.max(clearX, clearY), `${i}`).toBeGreaterThan(-0.12 * a.k);
    }
  });
});
