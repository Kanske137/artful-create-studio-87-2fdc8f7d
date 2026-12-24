// Födelsetavlans startmall: giltig mall, barnpanelerna påslagna, samma lager
// i alla stilar, 1:1-rutan rymmer normala längder, raden "Ritad i skala 1:1"
// är dold som standard och allt kunden ser är översatt.
import { describe, expect, it } from "vitest";
import { templateSchema, type Template } from "@/lib/template-schema";
import { collectTranslatableStrings, localizeTemplate } from "@/lib/template-i18n";
import { SAME_IN_ALL_LANGUAGES, TEMPLATE_STRINGS } from "@/i18n/template-strings";
import { applyBirthSeed, BIRTH_LAYER_IDS, BIRTH_SIZES, BIRTH_STYLE_KEYS, upgradeBirthTemplate } from "./seed-template";
import { birthLayoutForLayers, sampleBirthInput } from "./layout";
import { WASH_CHOICES } from "./line-art";
import { applyFlowLayout } from "@/lib/flow-layout";
import { resolveTemplate } from "@/lib/template-migrate";
import type { ProductConfig } from "@/lib/product-config";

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
  it("är en giltig mall (stående som standard, liggande valbart) med barnpanelerna påslagna och formaten där barn ryms", () => {
    expect(tpl.productOptions.birthOptions?.enabled).toBe(true);
    expect(tpl.orientations).toEqual(["portrait", "landscape"]);
    expect(tpl.defaultOrientation).toBe("portrait");
    expect(tpl.productOptions.poster?.allowedSizes).toEqual([...BIRTH_SIZES]);
    expect(blocks(tpl)).toHaveLength(BIRTH_STYLE_KEYS.length);
  });

  it("linje på vitt är standard och de tecknade barnen ligger sist", () => {
    const names = blocks(tpl).map((b) => b.name);
    expect(names[0]).toBe("Linje – vit");
    expect(names.slice(-4)).toEqual(["Tecknad – sand", "Tecknad – salvia", "Tecknad – rosa", "Tecknad – dimblå"]);
    // Den gamla standardstilen har nu ett eget id, och linjestilarna sina gamla.
    expect(tpl.extraLayouts.map((x) => x.id)).toEqual(expect.arrayContaining(["birth-sand", "birth-linje-sand", "birth-linje-dimbla"]));
  });

  it("delar lager-id mellan alla stilar och format och har linjestilarna och de tecknade", () => {
    const styles = new Set<string>();
    for (const b of blocks(tpl)) {
      for (const o of ["portrait", "landscape"] as const) {
        const layers = b.block[o].layers;
        expect(layers.map((l) => l.id).sort(), `${b.name} ${o}`).toEqual(Object.values(BIRTH_LAYER_IDS).sort());
        const fig = layers.find((l) => l.type === "baby");
        if (fig?.type === "baby") styles.add(fig.defaults.style);
      }
    }
    expect([...styles].sort()).toEqual(["akvarell", "enlinje", "flack", "form", "mjuk", "penna", "skiss"]);
  });

  it("liggande format: barnen ligger, stående: de står; siluetter har färg och natthimlen stjärnor", () => {
    for (const b of blocks(tpl)) {
      const p = b.block.portrait.layers.find((l) => l.type === "baby")!;
      const l = b.block.landscape.layers.find((x) => x.type === "baby")!;
      if (p.type !== "baby" || l.type !== "baby") throw new Error("figurlager saknas");
      expect(p.defaults.lying, b.name).toBeFalsy();
      expect(l.defaults.lying, b.name).toBe(true);
      expect(b.block.landscape.aspect).toBe("4:3");
      if (p.defaults.style === "form") expect(p.defaults.solidColor, b.name).toMatch(/^#[0-9A-F]{6}$/i);
      if (p.defaults.style === "akvarell" || p.defaults.style === "flack") {
        expect(WASH_CHOICES[p.defaults.style], b.name).toContain(p.defaults.wash);
      }
      expect(!!p.defaults.stars, b.name).toBe(b.name.startsWith("Natthimmel"));
      expect(!!l.defaults.stars, b.name).toBe(b.name.startsWith("Natthimmel"));
    }
  });

  it("liggande: ett barn på 51 cm ryms på 50×70 och 70×100, men inte på 40×50", () => {
    const b = blocks(tpl)[0]!.block.landscape;
    const hidden = new Set<string>([BIRTH_LAYER_IDS.custom, BIRTH_LAYER_IDS.scale]);
    const flowed = applyFlowLayout(b.layers, b.flow, (id) => hidden.has(id)).filter((l) => !hidden.has(l.id));
    const kid = { children: [{ look: sampleBirthInput().children[0]!.look, lengthCm: 51 }] };
    const fit = (size: string) => {
      const l = birthLayoutForLayers(flowed, kid, size, "landscape", "#FFFFFF")!;
      return l.lying && l.tooLong.length === 0 && !l.tooWide;
    };
    expect(fit("50x70")).toBe(true);
    expect(fit("70x100")).toBe(true);
    expect(fit("40x50")).toBe(false);
  });

  it("uppdatering av en befintlig födelsetavla behåller produktval, översättningar och publicering", () => {
    const old: Template = {
      ...tpl,
      orientations: ["portrait"],
      extraLayouts: tpl.extraLayouts.slice(0, 2),
      productOptions: { ...tpl.productOptions, poster: { enabled: true, allowedSizes: ["50x70"], allowedFrames: ["Ingen", "Ek"] } },
      i18n: { en: { Alva: "Alva" } },
      publishedAt: "2026-12-06T10:00:00.000Z",
    };
    const up = templateSchema.parse(upgradeBirthTemplate(old));
    expect(up.orientations).toEqual(["portrait", "landscape"]);
    expect(up.extraLayouts).toHaveLength(BIRTH_STYLE_KEYS.length - 1);
    expect(up.productOptions).toEqual(old.productOptions);
    expect(up.i18n).toEqual(old.i18n);
    expect(up.publishedAt).toBe(old.publishedAt);
    // Stilarnas id är oförändrade, så sparade designer hittar sin stil.
    expect(up.extraLayouts.slice(0, 2).map((x) => x.id)).toEqual(old.extraLayouts.map((x) => x.id));
  });

  it("en sparad mall med bara tecknade barn får linjestilarna när den laddas; en mall som redan har dem rörs inte", () => {
    const cfg = { shopify_handle: "fodelsetavla-1-1", product_type: "posters", sizes: [] } as unknown as ProductConfig;
    const cartoon = tpl.extraLayouts.filter((x) => x.name.startsWith("Tecknad"));
    const old = { ...tpl, defaultLayoutName: "Sand", defaultLayout: cartoon[0]!.defaultLayout, extraLayouts: cartoon.slice(1), publishedAt: "2026-12-06T10:00:00.000Z" };
    const up = resolveTemplate(cfg, old).template;
    expect(up.defaultLayoutName).toBe("Linje – vit");
    expect(up.extraLayouts).toHaveLength(BIRTH_STYLE_KEYS.length - 1);
    expect(up.publishedAt).toBe(old.publishedAt);
    const edited = { ...tpl, extraLayouts: tpl.extraLayouts.slice(0, 3) };
    expect(resolveTemplate(cfg, edited).template.extraLayouts.map((x) => x.id)).toEqual(edited.extraLayouts.map((x) => x.id));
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

  it.each(["en", "da", "fi", "de", "fr"] as const)("allt kunden ser finns på %s", (lang) => {
    const dict = TEMPLATE_STRINGS[lang]!;
    const missing = collectTranslatableStrings(tpl)
      .map((s) => s.source)
      .filter((s) => dict[s] === undefined && !SAME_IN_ALL_LANGUAGES.has(s));
    expect(missing).toEqual([]);
    const local = localizeTemplate(tpl, lang, TEMPLATE_STRINGS);
    expect(local.extraLayouts.map((x) => x.name)).not.toEqual(tpl.extraLayouts.map((x) => x.name));
  });
});
