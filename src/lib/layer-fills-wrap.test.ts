// Canvasens vikta kant: bakgrunder och papperets ton går ut i kanten, men
// motiven och papperets vinjett räknas alltid från framsidan.
import { describe, expect, it, vi } from "vitest";
import { drawBackdrop } from "@/lib/elements/render-backdrop";
import { createLayer, layerFillsWrap } from "@/lib/layer-utils";
import { backdropDefaultsSchema, type TemplateLayer } from "@/lib/template-schema";
import { frontRectOf } from "@/components/editor/layers/useLayerCanvas";

const backdrop = (kind: "paper" | "grid") => ({ ...createLayer("backdrop", []), defaults: backdropDefaultsSchema.parse({ kind, color: "#6B5233", opacity: 0.3 }) }) as TemplateLayer;

describe("canvasens kant", () => {
  it("förlänger bilder, barnmotiv, platser och papper, men inte text och mönster", () => {
    for (const t of ["map", "image", "photo", "kids", "place"] as const) expect(layerFillsWrap(createLayer(t, [])), t).toBe(true);
    for (const t of ["text", "species", "anatomy"] as const) expect(layerFillsWrap(createLayer(t, [])), t).toBe(false);
    expect(layerFillsWrap(backdrop("paper"))).toBe(true);
    expect(layerFillsWrap(backdrop("grid"))).toBe(false);
  });

  it("räknar papperets vinjett från framsidan när ytan är förlängd", () => {
    const grad = { addColorStop: vi.fn() };
    const ctx = { createRadialGradient: vi.fn(() => grad), createPattern: () => null, fillRect: vi.fn(), save: vi.fn(), restore: vi.fn(), fillStyle: "" };
    const make = () => ({ getContext: () => null }) as unknown as HTMLCanvasElement;
    const front = { x: 50, y: 50, w: 300, h: 400 };
    const outer = { x: 0, y: 0, w: 400, h: 500 };
    drawBackdrop(ctx as unknown as CanvasRenderingContext2D, outer, backdropDefaultsSchema.parse({ kind: "paper", color: "#6B5233", opacity: 0.3 }), 300, 300, make, front);
    const [cx, cy, , , , r] = ctx.createRadialGradient.mock.calls[0] as unknown as number[];
    expect([cx, cy]).toEqual([200, 250]);
    expect(r).toBeCloseTo(250, 5);
    // Tonen täcker hela den förlängda ytan.
    expect(ctx.fillRect).toHaveBeenLastCalledWith(0, 0, 400, 500);
  });

  it("räknar om framsidans andel till ritytans px", () => {
    expect(frontRectOf(undefined, 200, 100)).toEqual({ x: 0, y: 0, w: 200, h: 100 });
    expect(frontRectOf({ x: 0.1, y: 0.2, w: 0.8, h: 0.6 }, 200, 100)).toEqual({ x: 20, y: 20, w: 160, h: 60 });
  });
});
