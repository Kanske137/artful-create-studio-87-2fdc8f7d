// Egen ögonfärg: irisens färger räknas ut ur en färg, namnet följer den
// närmaste ögonfärgen och pipetten struntar i reflexer och ögonfransar.
import { describe, expect, it } from "vitest";
import { anatomyPersonSchema } from "@/lib/template-schema";
import { EYE_PALETTES, type EyeColor } from "./draw/iris";
import { EYE_TONES, eyeLabel, hexToHsv, hexToLab, hsvToHex, irisPalette, labToHex, nearestEyeColor, sampleColor } from "./eye-color";
import { anatomySummary, type AnatomyChoice } from "./apply";
import { anatomyDefaultsSchema, templateSchema } from "@/lib/template-schema";
import { applyIrisSeed } from "./seed-anatomy";
import { markChoiceTexts } from "@/lib/choice-texts";
import { applyCustomerChoices } from "@/lib/customer-choices";
import { localizeTemplate } from "@/lib/template-i18n";
import { TEMPLATE_STRINGS } from "@/i18n/template-strings";
import type { SpeciesLang } from "@/lib/nature/species";

const L = (h: string) => hexToLab(h)[0];

describe("irisens färger ur en färg", () => {
  it("ger samma palett som den färdiga färgen när kunden väljer dess ton", () => {
    for (const id of Object.keys(EYE_PALETTES) as EyeColor[]) {
      const own = irisPalette(EYE_PALETTES[id].base);
      for (const k of ["base", "light", "dark", "inner"] as const) {
        const [a, b] = [hexToLab(own[k]), hexToLab(EYE_PALETTES[id][k])];
        expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), `${id} ${k}`).toBeLessThan(0.03);
      }
      expect(!!own.fleck, id).toBe(!!EYE_PALETTES[id].fleck);
    }
  });

  it("har alltid ljusare och mörkare fibrer än grundfärgen", () => {
    for (const h of [...EYE_TONES, "#000000", "#FFFFFF", "#FF00AA"]) {
      const p = irisPalette(h);
      expect(p.base).toBe(h.toUpperCase());
      expect(L(p.light), h).toBeGreaterThanOrEqual(Math.min(0.96, L(h)));
      expect(L(p.dark), h).toBeLessThanOrEqual(Math.max(0.09, L(h)));
      for (const v of Object.values(p)) expect(v).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it("räknar fram och tillbaka mellan färgrymderna", () => {
    for (const h of [...EYE_TONES, "#808080", "#12AB9F"]) {
      expect(labToHex(hexToLab(h))).toBe(h.toUpperCase());
      expect(hsvToHex(hexToHsv(h))).toBe(h.toUpperCase());
    }
  });
});

describe("namnet på färgen", () => {
  it("är den närmaste ögonfärgens om kunden inte skriver ett eget", () => {
    expect(nearestEyeColor("#5B8DB4")).toBe("blue");
    expect(nearestEyeColor("#6A8A4C")).toBe("green");
    expect(nearestEyeColor("#432413")).toBe("brown");
    expect(eyeLabel({ eyeHex: "#5B8DB4" }, "sv")).toBe("Blå");
    expect(eyeLabel({ eyeHex: "#5B8DB4", eyeName: "  Havsblå " }, "sv")).toBe("Havsblå");
    expect(eyeLabel({ eye: "hazel" }, "en")).toBe("Hazel");
  });

  it("följer med till kundvagnen", () => {
    const d = anatomyDefaultsSchema.parse({ kind: "iris", arrangement: "grid", maxPeople: 6, people: [{ name: "Elsa", eyeHex: "#A9C7DB", eyeName: "Isblå" }, { name: "Noah", eye: "brown" }] });
    expect(anatomySummary(d, "sv")).toBe("Elsa Isblå, Noah Bruna");
  });

  it("byter exempelraden under ett ensamt öga, på alla språk", () => {
    const base = templateSchema.parse({ version: 1, publishedAt: null, productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } }, orientations: ["portrait", "landscape"], defaultLayout: { portrait: { aspect: "3:4", background: { color: "#FFFFFF" }, layers: [] }, landscape: { aspect: "4:3", background: { color: "#FFFFFF" }, layers: [] } }, sizeOverrides: {}, extraLayouts: [], contentVariants: [] });
    const tpl = applyIrisSeed(base);
    const want = { sv: "Bruna ögon  ·  2027", en: "Brown eyes  ·  2027", da: "Brune øjne  ·  2027", fi: "Ruskeat silmät  ·  2027", de: "Braune Augen  ·  2027", fr: "Yeux marron  ·  2027" };
    for (const [lang, text] of Object.entries(want) as Array<[SpeciesLang, string]>) {
      const layers = localizeTemplate(markChoiceTexts(tpl), lang, TEMPLATE_STRINGS).defaultLayout.portrait.layers;
      const id = layers.find((l) => l.type === "anatomy")!.id;
      const texts = (choice?: AnatomyChoice) => applyCustomerChoices(layers, choice ? { [id]: { kind: "anatomy", choice } } : {}, lang).flatMap((l) => (l.type === "text" ? [l.defaults.text] : []));
      expect(texts({ people: [{ eye: "brown" }] }), lang).toContain(text);
      expect(texts({ people: [{ eyeHex: "#432413" }] }), lang).toContain(text);
      expect(texts(), lang).not.toContain(text);
    }
  });

  it("sparas bara som en riktig färgkod", () => {
    expect(anatomyPersonSchema.safeParse({ eyeHex: "#5B8DB4" }).success).toBe(true);
    expect(anatomyPersonSchema.safeParse({ eyeHex: "blå" }).success).toBe(false);
  });
});

describe("pipetten", () => {
  const photo = (fill: (x: number, y: number) => [number, number, number]) => {
    const w = 21;
    const data = new Uint8ClampedArray(w * w * 4);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) data.set([...fill(x, y), 255], (y * w + x) * 4);
    return { data, w };
  };

  it("ger färgen under fingret", () => {
    const { data, w } = photo(() => [91, 141, 180]);
    expect(sampleColor(data, w, w, 10, 10, 4)).toBe("#5B8DB4");
  });

  it("räknar bort en reflex och en ögonfrans", () => {
    const { data, w } = photo((x, y) => (Math.hypot(x - 11, y - 9) < 1.6 ? [255, 255, 255] : x === 8 ? [10, 8, 8] : [91, 141, 180]));
    expect(sampleColor(data, w, w, 10, 10, 5)).toBe("#5B8DB4");
  });

  it("klarar kanten av fotot", () => {
    const { data, w } = photo(() => [50, 60, 70]);
    expect(sampleColor(data, w, w, 0, 0, 4)).toBe("#323C46");
    expect(sampleColor(data, w, w, 200, 200, 4)).toBeNull();
  });
});
