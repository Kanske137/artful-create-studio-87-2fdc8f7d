import { describe, expect, it } from "vitest";
import { elementsDefaultsSchema } from "@/lib/template-schema";
import { elementsFromNumbers, layoutElements, layoutMolecule, layoutRows, layoutTable, parseCustomLines, type Tile } from "./render-elements";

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

  it("lägger många barn i en solfjäder inom rutan utan att atomer krockar", () => {
    const tall = { x: 0, y: 0, w: 600, h: 520 };
    const text = "Anna 1988\nErik 1986\nSaga 2012\nLiam 2014\nElla 2017\nNoah 2019\nAlice 2022";
    const m = layoutMolecule(tall, { ...base, mode: "molecule" }, { text, lang: "sv" });
    expect(m.atoms).toHaveLength(7);
    for (const a of m.atoms) {
      expect(a.x).toBeGreaterThanOrEqual(-0.01);
      expect(a.y).toBeGreaterThanOrEqual(-0.01);
      expect(a.x + a.s).toBeLessThanOrEqual(600.01);
      expect(a.y + a.s).toBeLessThanOrEqual(520.01);
    }
    for (let i = 0; i < m.atoms.length; i++) {
      for (let j = i + 1; j < m.atoms.length; j++) {
        const [a, b] = [m.atoms[i], m.atoms[j]];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        expect(d, `${i}-${j}`).toBeGreaterThanOrEqual(a.s * 0.99);
      }
    }
    // Större atomer än i en enda barnrad.
    expect(m.atoms[0].s).toBeGreaterThan(600 / (5 * 1.15));
  });

  it("drar barnens streck från en stam under föräldrarnas namn", () => {
    for (const box of [{ x: 0, y: 0, w: 600, h: 520 }, { x: 0, y: 0, w: 730, h: 430 }]) {
      for (const kids of [4, 5, 6]) {
        const lines = ["Anna 1988", "Erik 1986", ...["Saga", "Liam", "Ella", "Noah", "Alice", "Elsa"].slice(0, kids).map((n) => `${n} 2015`)];
        const m = layoutMolecule(box, { ...base, mode: "molecule" }, { text: lines.join("\n"), lang: "sv" });
        const s = m.atoms[0].s;
        const jy = m.atoms[0].y + 0.42 * s;
        const kidBonds = m.bonds.slice(2);
        expect(kidBonds).toHaveLength(kids);
        for (const b of kidBonds) expect(b.y1).toBeGreaterThanOrEqual(jy + 0.7 * s);
        // Strecket till ett barn går minst en halv atom från varje annat barns kärna.
        const cores = m.atoms.slice(2).map((a) => ({ x: a.x + a.s / 2, y: a.y + 0.42 * a.s }));
        kidBonds.forEach((b, i) => {
          cores.forEach((c, j) => {
            if (i === j) return;
            const t = Math.max(0, Math.min(1, ((c.x - b.x1) * (b.x2 - b.x1) + (c.y - b.y1) * (b.y2 - b.y1)) / ((b.x2 - b.x1) ** 2 + (b.y2 - b.y1) ** 2)));
            const d = Math.hypot(b.x1 + t * (b.x2 - b.x1) - c.x, b.y1 + t * (b.y2 - b.y1) - c.y);
            expect(d, `${kids} barn, streck ${i} mot barn ${j}`).toBeGreaterThanOrEqual(0.4 * s);
          });
        });
      }
    }
  });

  it("visar reservämnet när tillfället inte är ett grundämne", () => {
    const placed = layoutElements(rect, { ...base, mode: "single", placeholder: "79" }, { text: "Rubinbröllop", lang: "sv" });
    expect(placed).toHaveLength(1);
    expect(placed[0].tile).toMatchObject({ kind: "element", el: { symbol: "Au" } });
  });

  it("hittar guld och silver i jubileumstexten på alla språk", () => {
    const sym = (text: string) => {
      const t = layoutElements(rect, { ...base, mode: "single" }, { text, lang: "sv" })[0]?.tile;
      return t && t.kind === "element" ? t.el.symbol : null;
    };
    for (const text of ["Guldbröllop", "Golden wedding", "Guldbryllup", "Kultahäät", "Goldene Hochzeit", "Noces d'or"]) {
      expect(sym(text), text).toBe("Au");
    }
    for (const text of ["Silverbröllop", "Silver wedding", "Sølvbryllup", "Hopeahäät", "Silberhochzeit", "Noces d'argent"]) {
      expect(sym(text), text).toBe("Ag");
    }
  });
});
