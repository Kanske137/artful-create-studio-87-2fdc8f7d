import { describe, expect, it } from "vitest";
import { elementsDefaultsSchema } from "@/lib/template-schema";
import { elementsFromNumbers, layoutElements, layoutRows, layoutTable, parseCustomLines, type Tile } from "./render-elements";

const base = elementsDefaultsSchema.parse({
  font: "Montserrat",
  inkColor: "#1A1A1A",
  accentColor: "#1F3A5F",
  accentInkColor: "#FFFFFF",
});
const rect = { x: 10, y: 20, w: 900, h: 600 };
const inside = (p: { x: number; y: number; s: number }) =>
  p.x >= rect.x - 0.01 && p.y >= rect.y - 0.01 && p.x + p.s <= rect.x + rect.w + 0.01 && p.y + p.s <= rect.y + rect.h + 0.01;

describe("tal och datum", () => {
  it("gör datum till grundämnen", () => {
    expect(elementsFromNumbers("14.02.2027").map((e) => e.symbol)).toEqual(["Si", "He", "Ca", "Co"]);
    expect(elementsFromNumbers("14 februari 2027").map((e) => e.symbol)).toEqual(["Si", "He", "Ca", "Co"]);
    expect(elementsFromNumbers("1 jan 2000").map((e) => e.symbol)).toEqual(["H", "H", "Ca"]);
  });
});

describe("familjeläget", () => {
  it("läser namn, datum och tal per rad", () => {
    const p = parseCustomLines("Akram 1990-05-12\nLisa, 10/12/1996\nSaga 2019\nÅsa 30");
    expect(p.map((x) => x.symbol)).toEqual(["Ak", "Li", "Sa", "Ås"]);
    expect(p[0].date).toEqual({ y: 1990, m: 5, d: 12 });
    expect(p[1].date).toEqual({ y: 1996, m: 12, d: 10 });
    expect(p[2].date).toEqual({ y: 2019 });
    expect(p[3].number).toBe(30);
  });

  it("räknar ålder och sätter hjärta mellan paret", () => {
    const d = { ...base, mode: "custom" as const, separator: "heart" as const };
    const placed = layoutElements(rect, d, { text: "Akram 1990-05-12\nLisa 1996-12-10", lang: "sv", today: new Date(2027, 1, 14) });
    expect(placed.map((p) => p.tile.kind)).toEqual(["custom", "sign", "custom"]);
    const first = placed[0].tile as Extract<Tile, { kind: "custom" }>;
    expect(first.number).toBe("36");
    expect(placed.every(inside)).toBe(true);
  });
});

describe("layout", () => {
  it("lägger hela systemet inom rutan", () => {
    const placed = layoutTable(rect, base, new Set([6]));
    expect(placed).toHaveLength(120);
    expect(placed.every(inside)).toBe(true);
    const carbon = placed.find((p) => p.tile.kind === "element" && p.tile.el.z === 6)!;
    expect(carbon.tile).toMatchObject({ highlight: true });
  });

  it("väljer flera rader när det ger större rutor", () => {
    const word = (n: number): Tile[] => Array.from({ length: n }, () => ({ kind: "letter", letter: "A" }));
    const tall = { x: 0, y: 0, w: 400, h: 600 };
    const placed = layoutRows(tall, [word(5), word(5)], { gapPct: 8, maxRows: 3 }, 0.5);
    expect(new Set(placed.map((p) => Math.round(p.y))).size).toBe(2);
  });

  it("stavar namnet med egna rutor för bokstäver utan grundämne", () => {
    const placed = layoutElements(rect, { ...base, mode: "spell" }, { text: "Maja", lang: "sv" });
    expect(placed).toHaveLength(4);
    expect(placed.every((p) => p.tile.kind === "letter")).toBe(true);
    expect(placed.every(inside)).toBe(true);
  });

  it("visar ett grundämne stort i jubileumsläget", () => {
    const placed = layoutElements(rect, { ...base, mode: "single" }, { text: "Silverbröllop", lang: "sv" });
    expect(placed).toHaveLength(1);
    expect(placed[0].tile).toMatchObject({ kind: "element" });
    expect(placed[0].s).toBe(600);
  });
});
