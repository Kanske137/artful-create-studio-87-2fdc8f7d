// Testark: alla tolv arter i färg, linje och vintage.
import { writeFileSync } from "node:fs";
import { createCanvas, paper } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { drawFlower, makeStyle, MONTH_FLOWERS, V } from "./flowers.mjs";

const mode = process.argv[2] ?? "color";
const W = 1600, H = 1500;
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d");
paper(ctx, W, H, "#FBF8F2");
const st = makeStyle(mode, { scale: 1.3 });
MONTH_FLOWERS.forEach(([m, id, name], i) => {
  const cx = 200 + (i % 4) * 400, cy = 80 + Math.floor(i / 4) * 480;
  const base = V(cx, cy + 400), head = V(cx + 10, cy + 120);
  drawFlower(ctx, id, { base, head, size: 70, bend: 0.12, seed: 10 + i }, st);
  text(ctx, `${name} · ${m}`, cx, cy + 440, { font: "Montserrat", size: 22, color: "#3A3330" });
});
writeFileSync(`/tmp/natur/species-${mode}.jpg`, cv.toBuffer("image/jpeg", 88));
console.log("ok");
