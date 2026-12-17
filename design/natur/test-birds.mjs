import { writeFileSync } from "node:fs";
import { createCanvas, paper } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { drawBird, BIRDS, makeStyle } from "./birds.mjs";
import { ink } from "./flowers.mjs";
const mode = process.argv[2] ?? "color";
const W = 1600, H = 900;
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d");
paper(ctx, W, H, "#FBF8F2");
const st = makeStyle(mode, { scale: 1.3 });
Object.keys(BIRDS).forEach((id, i) => {
  const cx = 220 + (i % 4) * 390, cy = 520;
  // Kvist
  ink(ctx, [{ x: cx - 150, y: cy + 8 }, { x: cx, y: cy }, { x: cx + 150, y: cy - 10 }], st, 3 + i, { w: 3, color: "#6B5A4C" });
  drawBird(ctx, { id, x: cx, y: cy, size: 230, st, seed: 5 + i });
  text(ctx, `${BIRDS[id].name}`, cx, cy + 120, { font: "Montserrat", size: 22, color: "#3A3330" });
});
writeFileSync(`/tmp/natur/birds-${mode}.jpg`, cv.toBuffer("image/jpeg", 88));
console.log("ok");
