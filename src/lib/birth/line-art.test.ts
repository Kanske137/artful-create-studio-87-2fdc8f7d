// Födelsetavlans linjestilar: barnet är exakt sin längd i trycket i alla
// poser, kundens val syns där de ska, linjen syns på alla bakgrunder och
// samma val ger alltid samma teckning.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { figureDrawing, type DrawOp } from "./figure";
import { drawBirthFront, layoutBirth, lookToFigure } from "./layout";
import { LINE_ART_STYLES, LINE_INK, WASH, WASH_CHOICES, lineInk, washFor } from "./line-art";
import { DEFAULT_LOOK, type BirthLook } from "./types";

const POSES = ["sover", "gosar", "inlindad", "stracker"] as const;
const PAPER = "#FAF8F4";
const PX_PER_CM = 48;
const look = (patch: Partial<BirthLook> = {}): BirthLook => ({ ...DEFAULT_LOOK, hair: "ingen", ...patch });
const fig = (patch: Partial<BirthLook>, style: (typeof LINE_ART_STYLES)[number], bg = PAPER, extra = {}) =>
  figureDrawing({ ...lookToFigure(look(patch)), ...extra }, style, bg);
const flat = (ops: readonly DrawOp[]): DrawOp[] => ops.flatMap((o) => (o.k === "group" ? flat(o.ops) : [o]));
const colors = (ops: readonly DrawOp[]) => new Set(flat(ops).flatMap((o) => (o.k === "fill" || o.k === "stroke" ? [o.color] : [])));

// Ett 2D-sammanhang som bara mäter de mörka linjerna (inte papperet och lavyren).
type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
class FakePath2D {
  constructor(public d: string) {}
}
function measure(draw: (ctx: CanvasRenderingContext2D) => void, ink: string) {
  let m: M = [1, 0, 0, 1, 0, 0];
  const stack: M[] = [];
  const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  const hit = (color: string) => (p: FakePath2D) => {
    if (color !== ink) return;
    for (const [, a] of p.d.matchAll(/[ML]([^MLZCQ]*)/g)) {
      const [x, y] = a!.split(",").map(Number) as [number, number];
      const X = m[0] * x + m[2] * y + m[4];
      const Y = m[1] * x + m[3] * y + m[5];
      box.minX = Math.min(box.minX, X);
      box.maxX = Math.max(box.maxX, X);
      box.minY = Math.min(box.minY, Y);
      box.maxY = Math.max(box.maxY, Y);
    }
  };
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    save: () => stack.push(m),
    restore: () => void (m = stack.pop()!),
    translate: (x: number, y: number) => void (m = mul(m, [1, 0, 0, 1, x, y])),
    scale: (x: number, y: number) => void (m = mul(m, [x, 0, 0, y, 0, 0])),
    transform: (a: number, b: number, c: number, d: number, e: number, f: number) => void (m = mul(m, [a, b, c, d, e, f])),
    fill(p: FakePath2D) {
      hit(this.fillStyle)(p);
    },
    stroke() {},
  };
  draw(ctx as unknown as CanvasRenderingContext2D);
  return box;
}

const realPath2D = (globalThis as { Path2D?: unknown }).Path2D;
beforeAll(() => void ((globalThis as { Path2D?: unknown }).Path2D = FakePath2D));
afterAll(() => void ((globalThis as { Path2D?: unknown }).Path2D = realPath2D));

describe("linjestilarna i skala 1:1", () => {
  const BOX = { xPct: 2, yPct: 2, wPct: 96, hPct: 82 };

  it.each(POSES)("%s: 51 cm från hjässa till häl i tryckfilen (±2 mm)", (pose) => {
    for (const style of ["penna", "enlinje", "akvarell", "flack"] as const) {
      const layout = layoutBirth({ children: [{ look: look({ pose }), lengthCm: 51 }] }, BOX, 50, 70, style, PAPER);
      const box = measure((ctx) => drawBirthFront(ctx, layout, 50, 70, { x: 0, y: 0, w: 50 * PX_PER_CM, h: 70 * PX_PER_CM }), LINE_INK.svart);
      expect(Math.abs(box.maxY - box.minY - 51 * PX_PER_CM), style).toBeLessThanOrEqual(0.4 * PX_PER_CM);
      // Linjens mitt är barnets mått: halva linjebredden sticker ut på varje sida.
      expect(Math.abs(box.maxY - layout.heelCm * PX_PER_CM), style).toBeLessThanOrEqual(0.2 * PX_PER_CM);
      expect(layout.tooWide).toBe(false);
    }
  });

  it("liggande: samma längd på bredden, med huvudet åt vänster", () => {
    const layout = layoutBirth({ children: [{ look: look(), lengthCm: 51 }] }, { xPct: 3, yPct: 3.5, wPct: 94, hPct: 72 }, 70, 50, "penna", PAPER, { lying: true });
    const box = measure((ctx) => drawBirthFront(ctx, layout, 70, 50, { x: 0, y: 0, w: 70 * PX_PER_CM, h: 50 * PX_PER_CM }), LINE_INK.svart);
    expect(Math.abs(box.maxX - box.minX - 51 * PX_PER_CM)).toBeLessThanOrEqual(0.4 * PX_PER_CM);
  });

  it("mössa och hår räknas som höjd ovanför hjässan, inte som längd", () => {
    const bare = fig({}, "penna");
    const hat = fig({ detail: "mossa" }, "penna");
    expect(bare.headroom).toBeLessThan(6);
    expect(hat.headroom).toBeGreaterThan(50);
    expect(hat.s).toBe(bare.s);
    expect(hat.top).toBe(bare.top);
    // Fjunen är så korta att 57 cm ryms på 50×70 med 8 mm till kanten.
    const dun = figureDrawing(lookToFigure(DEFAULT_LOOK), "penna", PAPER);
    expect((dun.headroom / 1000) * 57).toBeLessThan(59.2 - 57 - 0.8);
  });

  it("Hand i hand: armarna sträcks mot varandra och händerna möts", () => {
    const pair = {
      children: [
        { look: look({ pose: "handihand", gaze: "right" }), lengthCm: 48 },
        { look: look({ pose: "handihand", gaze: "left" }), lengthCm: 49 },
      ],
    };
    const l = layoutBirth(pair, BOX, 50, 70, "penna", PAPER);
    expect(l.tooWide).toBe(false);
    const [a, b] = l.placements;
    const hand = (p: typeof a) => p!.cxCm + (p!.fig.reach![0] / 1000) * p!.lengthCm;
    expect(hand(b) - hand(a)).toBeGreaterThan(0);
    expect(hand(b) - hand(a)).toBeLessThan(1.5);
  });

  it("två barn på sidan ryms bredvid varandra på 50×70", () => {
    const two = (pose: BirthLook["pose"], L: number) =>
      layoutBirth({ children: [{ look: look({ pose, gaze: "right" }), lengthCm: L }, { look: look({ pose, gaze: "left" }), lengthCm: L }] }, BOX, 50, 70, "penna", PAPER).tooWide;
    expect(two("sover", 53)).toBe(false);
    expect(two("gosar", 53)).toBe(false);
    expect(two("inlindad", 53)).toBe(false);
  });
});

describe("kundens val i linjestilarna", () => {
  it("vänster är standard, höger speglar barnet och rakt fram blir vänster", () => {
    const left = fig({ gaze: "left" }, "penna");
    const right = fig({ gaze: "right" }, "penna");
    expect(left.mirror).toBe(false);
    expect(right.mirror).toBe(true);
    expect(right.minx).toBeCloseTo(-left.maxx, 6);
    expect(fig({ gaze: "center" }, "penna").mirror).toBe(false);
  });

  it("linjens färg: stilens egen, kundens val, och alltid läsbar mot bakgrunden", () => {
    expect(colors(fig({}, "penna").ops)).toContain(LINE_INK.svart);
    expect(colors(fig({ ink: "marin" }, "penna").ops)).toContain(LINE_INK.marin);
    expect(colors(fig({}, "penna", "#1F2B45", { solid: "#F3EBDD" }).ops)).toContain("#F3EBDD");
    // Svart linje på mörkt papper blir ljus, och ljus linje på vitt blir svart.
    expect(lineInk(LINE_INK.svart, "#1A1A1A")).toBe(LINE_INK.vit);
    expect(lineInk(LINE_INK.vit, "#FFFFFF")).toBe(LINE_INK.svart);
    for (const bg of ["#EFE7D6", "#FFFFFF", "#F8F4EC", "#E5E5E5", "#D9CDB5", "#D6E4D2", "#CFE0EA"]) {
      expect(lineInk(LINE_INK.svart, bg)).toBe(LINE_INK.svart);
    }
  });

  it("akvarellen målar barnet i hudton, aldrig i grått eller en tygfärg", () => {
    expect(washFor("akvarell", "salvia", "s1")).toBe("s1");
    expect(washFor("akvarell", "gra", "s1")).toBe("s1");
    expect(washFor("akvarell", "s5", "s1")).toBe("s5");
    expect(washFor("flack", "s5", "rosa")).toBe("rosa");
    expect(washFor("flack", "senap", "rosa")).toBe("senap");
    const skin = colors(fig({ wash: "s4" }, "akvarell").ops);
    expect(skin).toContain(WASH.s4);
    expect(colors(fig({ wash: "salvia" }, "akvarell").ops)).not.toContain(WASH.salvia);
  });

  it("filten och mössan får egna färger i akvarellen", () => {
    const c = colors(fig({ pose: "inlindad", cloth: "rosa", detail: "mossa", detailColor: "senap", wash: "s2" }, "akvarell").ops);
    for (const k of ["s2", "rosa", "senap"] as const) expect(c, k).toContain(WASH[k]);
  });

  it("siluetten har stilens färg tills kunden väljer en annan", () => {
    expect(colors(fig({}, "form", PAPER, { solid: "#8A6F5C" }).ops)).toContain("#8A6F5C");
    const c = colors(fig({ wash: "marin" }, "form", PAPER, { solid: "#8A6F5C" }).ops);
    expect(c).toContain(WASH.marin);
    expect(c).not.toContain("#8A6F5C");
  });

  it("En linje är ett enda drag i alla poser; mössan delar det vid hårfästet", () => {
    // Det långa draget har många gånger fler punkter än ögat och kaninens nos.
    const long = (patch: Partial<BirthLook>) => flat(fig(patch, "enlinje").ops).filter((o) => o.k === "fill" && o.color === LINE_INK.svart && o.d.length > 9000).length;
    for (const pose of POSES) expect(long({ pose }), pose).toBe(1);
    expect(long({ detail: "mossa" })).toBe(2);
  });

  it("varje hår, detalj och pose ritas i alla stilar utan trasiga tal", () => {
    for (const style of LINE_ART_STYLES) {
      for (const pose of POSES) {
        for (const patch of [{ hair: "dun" }, { hair: "lock" }, { hair: "tofs" }, { hair: "kalufs" }, { hair: "lockigt" }, { detail: "napp" }, { detail: "mossa" }, { detail: "bjornmossa" }, { detail: "rosett" }, { eyes: "open" }] as Partial<BirthLook>[]) {
          const f = figureDrawing(lookToFigure(look({ pose, ...patch })), style, PAPER, true);
          const paths = flat(f.ops).map((o) => (o.k === "fill" || o.k === "stroke" ? o.d : ""));
          expect(paths.length, `${style} ${pose}`).toBeGreaterThan(3);
          expect(paths.join(" ")).not.toMatch(/NaN|undefined|Infinity/);
          expect(f.minx).toBeGreaterThan(-330);
          expect(f.maxx).toBeLessThan(330);
        }
      }
    }
  });

  it("samma val ger samma teckning, och färgerna finns för alla val i panelen", () => {
    const again = () => JSON.stringify(figureDrawing({ ...lookToFigure(look({ pose: "gosar" })), solid: `#2B272${Math.floor(Math.random() * 9)}` }, "skiss", PAPER).ops.map((o) => ("d" in o ? o.d : "")));
    expect(again()).toBe(again());
    for (const list of Object.values(WASH_CHOICES)) for (const k of list!) expect(WASH[k]).toMatch(/^#[0-9A-F]{6}$/);
  });
});
