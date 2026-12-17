// Pigmentkorn i akvarellen: samma brusplatta som barntavlorna, skalad med
// ritningens skala så att kornet blir lika stort i editorn och i tryckfilen.
import { grainTile, type Ctx } from "@/lib/kids/canvas";

const NONE = "rgba(0,0,0,0)";
let unavailable = false;

export function grainPattern(ctx: Ctx, seed: number, scale: number): CanvasPattern | string {
  if (unavailable) return NONE;
  let tile: CanvasImageSource;
  try {
    tile = grainTile(seed, 1) as unknown as CanvasImageSource;
  } catch {
    // Ingen duk att rita kornet på (t.ex. i testmiljön): akvarell utan korn.
    unavailable = true;
    return NONE;
  }
  const pat = ctx.createPattern(tile, "repeat");
  if (!pat) return NONE;
  const s = Math.max(0.5, scale);
  if (typeof DOMMatrix !== "undefined" && pat.setTransform) pat.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0]));
  return pat;
}
