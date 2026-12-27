import { describe, expect, it } from "vitest";
import { applyInks, DARK_INK, LIGHT_INK, liesOnPhoto, luminance, planInks } from "./readable-ink";
import { buildPrintableTemplate } from "./printable-template";
import { layerSchema, type Template, type TemplateLayer } from "./template-schema";

const vit = luminance(250, 248, 245);
const svart = luminance(24, 22, 20);
const bakom = (...delar: Array<[number, number]>) => delar.flatMap(([v, n]) => Array<number>(n).fill(v));
const t = (id: string, under: number[], color = "#FFFFFF", low = true) => ({ id, color, under, low });

describe("läsbar text på foton", () => {
  it("behåller vit text på en mörk bild och mörk text på en ljus", () => {
    expect(planInks("foto", [t("namn", bakom([svart, 100]))])).toEqual({});
    expect(planInks("foto", [t("namn", bakom([vit, 100]), "#222222")])).toEqual({});
  });

  it("gör alla texter mörka på en ljus bild", () => {
    expect(planInks("foto", [t("namn", bakom([vit, 95], [svart, 5])), t("rad", bakom([vit, 100]))])).toEqual({ color: { namn: DARK_INK, rad: DARK_INK } });
  });

  it("tål att en liten del av bilden är ljus", () => {
    expect(planInks("foto", [t("namn", bakom([vit, 10], [svart, 90]))])).toEqual({});
  });

  it("tonar ned fotot när bilden är både ljus och mörk, och behåller färgerna", () => {
    expect(planInks("foto", [t("namn", bakom([vit, 50], [svart, 50])), t("rad", bakom([svart, 100]))])).toEqual({ tone: ["foto"] });
  });

  it("ger text mitt på en sådan bild en skugga", () => {
    expect(planInks("foto", [t("siffra", bakom([vit, 50], [svart, 50]), "#FFFFFF", false)])).toEqual({ halo: { siffra: "dark" } });
  });

  it("gör mörk text ljus när bilden är för mörk", () => {
    expect(planInks("foto", [t("namn", bakom([svart, 100]), "#222222")])).toEqual({ color: { namn: LIGHT_INK } });
  });

  it("låter guldtext vara på en mörk målning, och gör ingenting utan mätning", () => {
    expect(planInks("foto", [t("namn", bakom([luminance(60, 45, 30), 100]), "#C4A86E")])).toEqual({});
    expect(planInks("foto", [t("namn", [])])).toEqual({});
  });
});

const locks = { position: true, move: true, size: true, shape: true, content: false, font: false, visibility: true, style: true };
const text = (id: string) => ({ id, name: id, type: "text", xPct: 10, yPct: 80, wPct: 80, hPct: 7, rotation: 0, zIndex: 2, locks, defaults: { text: "Buddy", font: "Inter", align: "center", color: "#FFFFFF" } }) as unknown as TemplateLayer;
const foto = { id: "foto", name: "Foto", type: "photo", xPct: 0, yPct: 0, wPct: 100, hPct: 100, rotation: 0, zIndex: 1, locks, defaults: { shape: "rect", fit: "cover" } } as unknown as TemplateLayer;
const toning = { ...foto, id: "toning", type: "image", defaults: {} } as unknown as TemplateLayer;

describe("vilka texter som mäts", () => {
  it("bara text direkt på fotot, inte ovanpå en toning eller under bilden", () => {
    expect(liesOnPhoto([foto, text("namn")], "namn", "foto")).toBe(true);
    expect(liesOnPhoto([foto, toning, text("namn")], "namn", "foto")).toBe(false);
    expect(liesOnPhoto([text("namn"), foto], "namn", "foto")).toBe(false);
  });
});

describe("tryckfilen", () => {
  const layers = [foto, text("namn"), text("rad")];
  const template = { productOptions: {}, defaultLayout: { portrait: { layers }, landscape: { layers } }, extraLayouts: [] } as unknown as Template;

  it("får samma färg och skugga som förhandsvisningen", () => {
    const p = buildPrintableTemplate(template, "poster", null, "portrait", {}, null, { color: { namn: DARK_INK }, halo: { rad: "dark" } });
    const [, namn, rad] = p.defaultLayout.portrait.layers;
    expect(namn.type === "text" && namn.defaults.color).toBe(DARK_INK);
    expect(rad.type === "text" && [rad.defaults.color, rad.defaults.halo]).toEqual(["#FFFFFF", "dark"]);
    expect(p.defaultLayout.landscape.layers).toEqual(layers);
  });

  it("får toningen mellan fotot och texten, över fotots nedre halva", () => {
    const p = buildPrintableTemplate(template, "poster", null, "portrait", {}, null, { tone: ["foto"] });
    const [, ton] = p.defaultLayout.portrait.layers;
    expect(p.defaultLayout.portrait.layers.map((l) => l.id)).toEqual(["foto", "foto-toning", "namn", "rad"]);
    expect([ton.xPct, ton.yPct, ton.wPct, ton.hPct]).toEqual([0, 50, 100, 50]);
    expect(layerSchema.safeParse(ton).success).toBe(true);
  });

  it("är orörd när texterna redan syns", () => {
    expect(buildPrintableTemplate(template, "poster", null, "portrait", {}, null, {})).toBe(template);
    expect(applyInks(layers, {})).toBe(layers);
  });
});
