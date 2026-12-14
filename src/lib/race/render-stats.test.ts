import { describe, expect, it } from "vitest";
import { drawRaceStats } from "./render-stats";
import type { RaceStatsDefaults } from "@/lib/template-schema";
import type { RaceStatItem } from "./derive";

// Låtsaskanvas: varje tecken är 0,6 em brett. Sparar var texten hamnar.
type Drawn = { text: string; y: number; left: number; right: number; top: number; bottom: number };

function fakeCtx() {
  const drawn: Drawn[] = [];
  let px = 10;
  const ctx = {
    fillStyle: "#000",
    globalAlpha: 1,
    textAlign: "left" as CanvasTextAlign,
    textBaseline: "alphabetic" as CanvasTextBaseline,
    set font(v: string) {
      px = parseFloat(/([\d.]+)px/.exec(v)![1]!);
    },
    get font() {
      return `${px}px x`;
    },
    measureText: (t: string) => ({ width: t.length * px * 0.6 }),
    fillText(t: string, x: number, y: number) {
      const w = t.length * px * 0.6;
      const left = ctx.textAlign === "center" ? x - w / 2 : ctx.textAlign === "right" ? x - w : x;
      drawn.push({ text: t, y, left, right: left + w, top: y - px * 0.75, bottom: y + px * 0.2 });
    },
    fillRect() {},
    save() {},
    restore() {},
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, drawn };
}

const items: RaceStatItem[] = [
  { key: "distance", label: "DURCHSCHNITTSTEMPO", value: "42,195 km" },
  { key: "time", label: "ZEIT", value: "3:59:59" },
  { key: "pace", label: "HÖHENMETER INSGESAMT", value: "5:41 /km" },
];

const base: RaceStatsDefaults = {
  items: ["distance", "time", "pace"],
  valueFont: "Inter",
  labelFont: "Inter",
  valueSizePt: 60,
  labelSizePt: 30,
  color: "#111111",
  letterSpacingEm: 0.2,
  dividers: true,
  arrange: "auto",
  align: "spread",
};

function expectInside(drawn: Drawn[], r: { x: number; y: number; w: number; h: number }) {
  expect(drawn.length).toBeGreaterThan(0);
  for (const d of drawn) {
    expect(d.left).toBeGreaterThanOrEqual(r.x - 0.5);
    expect(d.right).toBeLessThanOrEqual(r.x + r.w + 0.5);
    expect(d.top).toBeGreaterThanOrEqual(r.y - 0.5);
    expect(d.bottom).toBeLessThanOrEqual(r.y + r.h + 0.5);
  }
}

describe("statistikraden håller sig inom sin ruta", () => {
  it("spridd rad i en låg och smal ruta", () => {
    const r = { x: 20, y: 300, w: 300, h: 30 };
    const { ctx, drawn } = fakeCtx();
    drawRaceStats(ctx, r, items, { ...base, arrange: "row" }, 600);
    expectInside(drawn, r);
  });

  it("tätt packad rad mot vänster och höger", () => {
    for (const align of ["start", "end"] as const) {
      const r = { x: 40, y: 500, w: 260, h: 24 };
      const { ctx, drawn } = fakeCtx();
      drawRaceStats(ctx, r, items, { ...base, arrange: "row", align }, 600);
      expectInside(drawn, r);
    }
  });

  it("kolumn med långa etiketter", () => {
    const r = { x: 10, y: 10, w: 180, h: 240 };
    const { ctx, drawn } = fakeCtx();
    drawRaceStats(ctx, r, items, { ...base, arrange: "column" }, 600);
    expectInside(drawn, r);
    // Etiketten (ritas tecken för tecken) och värdet på samma rad överlappar inte.
    for (const it of items) {
      const v = drawn.find((d) => d.text === it.value)!;
      const label = drawn.filter((d) => d !== v && Math.abs(d.y - v.y) < 0.01);
      expect(label.length).toBe(it.label.length);
      expect(Math.max(...label.map((d) => d.right))).toBeLessThanOrEqual(v.left + 0.5);
    }
  });

  it("korta etiketter i en rymlig ruta behåller sin storlek", () => {
    const r = { x: 0, y: 0, w: 900, h: 200 };
    const short: RaceStatItem[] = [
      { key: "distance", label: "KM", value: "10" },
      { key: "time", label: "TID", value: "48:12" },
    ];
    const a = fakeCtx();
    drawRaceStats(a.ctx, r, short, { ...base, arrange: "row" }, 600);
    const valueTop = a.drawn.find((d) => d.text === "10")!;
    // 60 pt på en 600 px kortsida (A4-referens 595,276 pt) ≈ 60,5 px.
    expect(valueTop.bottom - valueTop.top).toBeCloseTo(60.47 * 0.95, 0);
  });
});
