// Regression 3 dec 2026: en karttavla lades i varukorgen med texten
// "[[city]] / [[country]] / [[coords]]" i tryckfilen. Kunden hade bytt stil men
// aldrig flyttat kartan, så det gamla live-textvärdet var mallens råtext.
import { describe, expect, it } from "vitest";
import { templateSchema, type Template } from "./template-schema";
import { buildEffectiveTextWithSpans } from "./text-typography";
import { textOverrideFor } from "./template-snapshot";
import { __hydrateLayerValuesForTest as hydrate } from "@/stores/editorStore";

const locks = { position: true, size: true, shape: true, content: false, font: true, visibility: true, style: true };
const RAW = "[[city]]\n—— [[country]] ——\n[[coords]]";

function karttavla(): Template {
  const layers = [
    {
      id: "map", name: "Karta", type: "map", xPct: 10, yPct: 10, wPct: 80, hPct: 60, zIndex: 1, locks,
      defaults: { shape: "circle", styleId: "light-v11", center: [18.0686, 59.3293], zoom: 12, showLabels: false, placeName: "Stockholm, Sverige", city: "Stockholm", country: "Sverige" },
    },
    {
      id: "label", name: "Text", type: "text", xPct: 10, yPct: 75, wPct: 80, hPct: 15, zIndex: 2, locks,
      defaults: { text: RAW, font: "Montserrat", align: "center", color: "#111111", linkedMapLayerId: "map" },
    },
  ];
  const block = { aspect: "3:4", background: { color: "#FFFFFF" }, layers };
  return templateSchema.parse({
    version: 1,
    productOptions: { poster: { enabled: true, allowedSizes: ["30x40"], allowedFrames: ["Ingen"] } },
    orientations: ["portrait"],
    defaultLayout: { portrait: block, landscape: block },
  });
}

describe("karttavlans text i tryckfilen", () => {
  it("startar med orten ifylld, inte med platshållarna", () => {
    const values = hydrate(karttavla(), "portrait", "poster");
    const tv = values.label;
    const text = tv?.kind === "text" ? tv.text : "";
    expect(text).not.toContain("[[");
    expect(text.toLowerCase()).toContain("stockholm");
    expect(text).toContain("Sverige");
    expect(tv?.kind === "text" && tv.overrideText).toBeNull();
  });

  it("använder kartans automatiska text när kunden inte ändrat texten", () => {
    const tpl = karttavla();
    const layer = tpl.defaultLayout.portrait.layers.find((l) => l.id === "label")!;
    if (layer.type !== "text") throw new Error("fel lagertyp");
    // Värsta fallet: den gamla live-texten bär fortfarande råtexten.
    const override = textOverrideFor({ overrideText: null }, true, RAW);
    expect(override).toBeNull();
    const place = { placeName: "Stockholm, Sverige", city: "Stockholm", country: "Sverige", center: [18.0686, 59.3293] as [number, number] };
    const { text } = buildEffectiveTextWithSpans(layer.defaults, place, override);
    expect(text).not.toContain("[[");
    expect(text.split("\n")[0]!.toLowerCase()).toBe("stockholm");
    expect(text).toContain("Sverige");
  });

  it("behåller kundens egen text och live-texten för mallar utan lagervärden", () => {
    expect(textOverrideFor({ overrideText: "Vår gata" }, true, RAW)).toBe("Vår gata");
    expect(textOverrideFor({ overrideText: "" }, true, RAW)).toBe("");
    expect(textOverrideFor(null, true, "Gammal text")).toBe("Gammal text");
    expect(textOverrideFor(undefined, false, "Gammal text")).toBeNull();
  });
});
