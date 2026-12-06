import { describe, expect, it } from "vitest";
import { isRouteRendered, waitForRouteRendered, type RouteRenderProbe } from "./route-map";

/** Låtsaskarta: rutten "ritas" efter ett visst antal kontroller. */
function fakeMap(renderAfter: number, opts: { layer?: boolean; loaded?: boolean } = {}) {
  let calls = 0;
  let repaints = 0;
  const map: RouteRenderProbe = {
    getLayer: ((id: string) => (opts.layer === false ? undefined : { id })) as RouteRenderProbe["getLayer"],
    isSourceLoaded: (() => opts.loaded !== false) as RouteRenderProbe["isSourceLoaded"],
    queryRenderedFeatures: (() => {
      calls += 1;
      return calls > renderAfter ? [{ type: "Feature" }] : [];
    }) as unknown as RouteRenderProbe["queryRenderedFeatures"],
    triggerRepaint: () => {
      repaints += 1;
    },
  };
  return { map, repaints: () => repaints };
}

describe("väntan på att rutten ritats (tryckfilen)", () => {
  it("svarar ja först när ruttlinjen finns i bilden", () => {
    expect(isRouteRendered(fakeMap(0).map)).toBe(true);
    expect(isRouteRendered(fakeMap(5).map)).toBe(false);
    expect(isRouteRendered(fakeMap(0, { layer: false }).map)).toBe(false);
    expect(isRouteRendered(fakeMap(0, { loaded: false }).map)).toBe(false);
  });

  it("väntar tills rutten syns och ber kartan rita om under tiden", async () => {
    const f = fakeMap(3);
    await waitForRouteRendered(f.map, 2000, 1);
    expect(f.repaints()).toBeGreaterThanOrEqual(3);
  });

  it("ger upp med ett fel i stället för att lämna en tryckfil utan rutt", async () => {
    await expect(waitForRouteRendered(fakeMap(Number.POSITIVE_INFINITY).map, 30, 5)).rejects.toThrow(
      "Route not rendered",
    );
  });
});
