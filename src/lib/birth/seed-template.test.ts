// Födelsetavlans startmall: giltig mall, barnpanelerna påslagna, samma lager
// i alla stilar, 1:1-rutan rymmer normala längder, raden "Ritad i skala 1:1"
// är dold som standard och allt kunden ser är översatt.
import { describe, expect, it } from "vitest";
import { templateSchema, type Template } from "@/lib/template-schema";
import { collectTranslatableStrings, localizeTemplate } from "@/lib/template-i18n";
import { SAME_IN_ALL_LANGUAGES, TEMPLATE_STRINGS } from "@/i18n/template-strings";
import { applyBirthSeed, BIRTH_LAYER_IDS, BIRTH_SIZES, BIRTH_STYLE_KEYS } from "./seed-template";
import { layoutBirth, sampleBirthInput } from "./layout";

const base: Template = {
  version: 1,
  publishedAt: null,
  productOptions: {
    poster: { enabled: true, allowedSizes: ["13x18", "21x30", "30x40", "40x50", "50x70", "70x100"], allowedFrames: ["Ingen"] },
  },
  orientations: ["portrait", "landscape"],
  defaultLayout: {
    portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] },
    landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] },
  },
  sizeOverrides: {},
  extraLayouts: [],
  contentVariants: [],
};

const tpl = templateSchema.parse(applyBirthSeed(base));
const blocks = (t: Template) => [
  { name: t.defaultLayoutName!, block: t.defaultLayout },
  ...t.extraLayouts.map((x) => ({ name: x.name, block: x.defaultLayout })),
];

describe("födelsetavlans startmall", () => {
  it("är en giltig, stående mall med barnpanelerna påslagna och formaten där barn ryms", () => {
    expect(tpl.productOptions.birthOptions?.enabled).toBe(true);
    expect(tpl.orientations).toEqual(["portrait"]);
    expect(tpl.productOptions.poster?.allowedSizes).toEqual([...BIRTH_SIZES]);
    expect(blocks(tpl)).toHaveLength(BIRTH_STYLE_KEYS.length);
  });

  it("delar lager-id mellan alla stilar och har både Mjuk och Linje", () => {
    const styles = new Set<string>();
    for (const b of blocks(tpl)) {
      const layers = b.block.portrait.layers;
      expect(layers.map((l) => l.id).sort(), b.name).toEqual(Object.values(BIRTH_LAYER_IDS).sort());
      const fig = layers.find((l) => l.type === "baby");
      if (fig?.type === "baby") styles.add(fig.defaults.style);
    }
    expect([...styles].sort()).toEqual(["linje", "mjuk"]);
  });

  it("texterna styrs från barnpanelen; skalraden är dold men går att slå på", () => {
    for (const b of blocks(tpl)) {
      for (const l of b.block.portrait.layers) {
        if (l.type !== "text") continue;
        expect(l.defaults.birthField, l.id).toBeDefined();
        expect(l.locks.content).toBe(true);
        if (l.id === BIRTH_LAYER_IDS.scale) {
          expect(l.hiddenByDefault).toBe(true);
          expect(l.locks.visibility).toBe(false);
          expect(l.defaults.birthField).toBe("scale");
        } else {
          expect(l.hiddenByDefault).toBeFalsy();
        }
      }
    }
  });

  it("figurrutan rymmer barn upp till 57 cm och texterna ligger under hälarna", () => {
    for (const b of blocks(tpl)) {
      const layers = b.block.portrait.layers;
      const fig = layers.find((l) => l.type === "baby")!;
      const layout = layoutBirth(sampleBirthInput(), fig, 50, 70, "mjuk", "#FFFFFF");
      expect(layout.maxLengthCm, b.name).toBeGreaterThanOrEqual(57);
      const heelPct = fig.yPct + fig.hPct;
      for (const id of [BIRTH_LAYER_IDS.names, BIRTH_LAYER_IDS.details, BIRTH_LAYER_IDS.scale]) {
        const t = layers.find((l) => l.id === id)!;
        expect(t.yPct, `${b.name} ${id}`).toBeGreaterThan(heelPct);
        expect(t.yPct + t.hPct, `${b.name} ${id}`).toBeLessThanOrEqual(98);
      }
    }
  });

  it.each(["en", "da", "fi", "de"] as const)("allt kunden ser finns på %s", (lang) => {
    const dict = TEMPLATE_STRINGS[lang]!;
    const missing = collectTranslatableStrings(tpl)
      .map((s) => s.source)
      .filter((s) => dict[s] === undefined && !SAME_IN_ALL_LANGUAGES.has(s));
    expect(missing).toEqual([]);
    const local = localizeTemplate(tpl, lang, TEMPLATE_STRINGS);
    expect(local.extraLayouts.map((x) => x.name)).not.toEqual(tpl.extraLayouts.map((x) => x.name));
  });
});
