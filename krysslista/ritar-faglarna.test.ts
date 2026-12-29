// TILLFÄLLIG: fåglarna till krysslistan som genomskinliga bilder (committas inte).
import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { drawBird, BIRDS } from "./draw/birds";
import { makeStyle, ink, V } from "./draw/flowers";
import { KAJA } from "./zz-kaja";
import { birdSeed } from "./garden-birds";
(BIRDS as Record<string, unknown>).kaja = KAJA;
it("ritar", async () => {
  const napi = await import("/tmp/rtools/node_modules/@napi-rs/canvas/index.js");
  const { createCanvas, DOMMatrix } = napi.default ?? napi;
  (globalThis as unknown as { DOMMatrix: unknown }).DOMMatrix = DOMMatrix;
  const orig = document.createElement.bind(document);
  document.createElement = ((tag: string, o?: ElementCreationOptions) =>
    tag.toLowerCase() === "canvas" ? createCanvas(1, 1) : orig(tag, o)) as typeof document.createElement;
  const ids = "talgoxe,blames,pilfink,koltrast,domherre,gulsparv,skata,gronfink,kaja,grasparv,steglits,stjartmes,notvacka,rodhake,sidensvans".split(",");
  for (const id of ids) {
    const S = 620, W = 1700, H = 900;
    const cv = createCanvas(W, H);
    const ctx = cv.getContext("2d") as unknown as CanvasRenderingContext2D;
    const st = makeStyle("color", { paper: "#FFFFFF", scale: 3.1 });
    const fx = 640, fy = 800;
    const pts = [];
    for (let k = 0; k <= 20; k++) pts.push(V(fx - S * 0.62 + (k / 20) * 1.24 * S, fy + Math.sin(k / 3) * S * 0.012));
    ink(ctx, pts, st, 4, { w: 3.2, color: "#6B5A4C" });
    drawBird(ctx, { id, x: fx, y: fy, size: S, st, seed: id === "kaja" ? 31 : birdSeed(id) });
    writeFileSync(`/home/claude/utat/faglar/${id}.png`, cv.toBuffer("image/png"));
  }
}, 300000);
