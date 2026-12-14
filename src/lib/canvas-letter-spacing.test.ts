// Regression 14 dec 2026: on iPhones with iOS 18.3 or older the canvas has no
// letterSpacing, so spaced titles came out tight in the print file.
import { describe, expect, it } from "vitest";
import { canvasSpacing } from "./canvas-letter-spacing";

/** A canvas stand-in where every character is 10 px wide. */
function fakeCtx(withLetterSpacing: boolean) {
  const calls: Array<[string, number, number]> = [];
  const ctx = {
    measureText: (s: string) => ({ width: [...s].length * 10 }) as TextMetrics,
    fillText: (s: string, x: number, y: number) => {
      calls.push([s, x, y]);
    },
    ...(withLetterSpacing ? { letterSpacing: "0px" } : {}),
  };
  return { ctx, calls };
}

describe("canvasSpacing", () => {
  it("uses the canvas's own letterSpacing where it exists", () => {
    const { ctx, calls } = fakeCtx(true);
    const sp = canvasSpacing(ctx, 4);
    expect((ctx as { letterSpacing?: string }).letterSpacing).toBe("4.00px");
    sp.fill("ABC", 5, 7);
    expect(calls).toEqual([["ABC", 5, 7]]);
    expect(sp.width("ABC")).toBe(30);
  });

  it("spaces the letters by hand where the canvas lacks letterSpacing", () => {
    const { ctx, calls } = fakeCtx(false);
    const sp = canvasSpacing(ctx, 4);
    sp.fill("ÅÄÖ", 5, 7);
    expect(calls).toEqual([
      ["Å", 5, 7],
      ["Ä", 19, 7],
      ["Ö", 33, 7],
    ]);
    // Same width as a canvas with letterSpacing: spacing after every character.
    expect(sp.width("ÅÄÖ")).toBe(42);
  });

  it("draws in one piece when there is no spacing", () => {
    const { ctx, calls } = fakeCtx(false);
    const sp = canvasSpacing(ctx, 0);
    sp.fill("Anna & Erik", 0, 0);
    expect(calls).toEqual([["Anna & Erik", 0, 0]]);
    expect(sp.width("Anna & Erik")).toBe(110);
  });

  it("handles tighter than normal spacing", () => {
    const { ctx } = fakeCtx(false);
    expect(canvasSpacing(ctx, -1).width("ABCD")).toBe(36);
  });
});
