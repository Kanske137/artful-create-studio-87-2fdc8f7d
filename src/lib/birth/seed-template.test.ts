// Födelsetavlans startmall: giltig mall, barnpanelerna påslagna, samma lager
// i alla stilar, 1:1-rutan rymmer normala längder, raden "Ritad i skala 1:1"
// är dold som standard och allt kunden ser är översatt.
import { describe, expect, it } from "vitest";
import { templateSchema, type Template } from "@/lib/template-schema";
import { collectTranslatableStrings, localizeTemplate } from "@/lib/template-i18n";
import { SAME_IN_ALL_LANGUAGES, TEMPLATE_STRINGS } from "@/i18n/template-strings";
import { applyBirthSeed, BIRTH_LAYER_IDS, BIRTH_SIZES, BIRTH_STYLE_KEYS } from "./seed-template";
import { birthLayoutForLayers, sampleBirthInput } from "./layout";
import { applyFlowLayout } from "@/lib/flow-layout";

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

  it("texterna styrs från barnpanelen; egen rad och skalraden är dolda tills kunden vill ha dem", () => {
    for (const b of blocks(tpl)) {
      for (const l of b.block.portrait.layers) {
        if (l.type !== "text") continue;
        expect(l.defaults.birthField, l.id).toBeDefined();
        expect(l.locks.content).toBe(true);
        if (l.id === BIRTH_LAYER_IDS.scale) {
          expect(l.hiddenByDefault).toBe(true);
          expect(l.locks.visibility).toBe(false);
          expect(l.defaults.birthField).toBe("scale");
        } else if (l.id === BIRTH_LAYER_IDS.custom) {
          expect(l.hiddenByDefault).toBe(true);
          expect(l.defaults.birthField).toBe("custom");
        } else {
          expect(l.hiddenByDefault).toBeFalsy();
        }
      }
    }
  });

  it("barn upp till 57 cm ryms på 50×70, texten ligger under hälarna och marginalerna räcker för en ram", () => {
    for (const b of blocks(tpl)) {
      const { layers, flow } = b.block.portrait;
      const hidden = new Set<string>([BIRTH_LAYER_IDS.custom, BIRTH_LAYER_IDS.scale]);
      // Standard: egen rad och skalraden dolda ⇒ figurrutan växer.
      const flowed = applyFlowLayout(layers, flow, (id) => hidden.has(id)).filter((l) => !hidden.has(l.id));
      const layout = birthLayoutForLayers(flowed, sampleBirthInput(), "50x70", "portrait", "#FFFFFF")!;
      expect(layout.maxLengthCm, b.name).toBeGreaterThanOrEqual(57);
      // Alla rader synliga: fortfarande minst 54 cm.
      const all = applyFlowLayout(layers, flow);
      expect(birthLayoutForLayers(all, sampleBirthInput(), "50x70", "portrait", "#FFFFFF")!.maxLengthCm).toBeGreaterThanOrEqual(54);
      const fig = all.find((l) => l.type === "baby")!;
      expect(fig.yPct, b.name).toBeGreaterThanOrEqual(2.5);
      expect(fig.xPct, b.name).toBeGreaterThanOrEqual(3);
      for (const l of all.filter((x) => x.type === "text")) {
        expect(l.yPct, `${b.name} ${l.id}`).toBeGreaterThan(fig.yPct + fig.hPct - 1e-6);
        expect(l.yPct + l.hPct, `${b.name} ${l.id}`).toBeLessThanOrEqual(96.5 + 1e-6);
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
