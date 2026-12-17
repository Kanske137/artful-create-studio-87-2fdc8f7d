import { writeFileSync } from "node:fs";
import { createCanvas, paper } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { drawFish, FISH, makeStyle } from "./fish.mjs";
const mode = process.argv[2] ?? "color";
const W = 1600, H = 1100;
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d");
paper(ctx, W, H, "#FBF8F2");
const st = makeStyle(mode, { scale: 1.3 });
Object.keys(FISH).forEach((id, i) => {
  const cx = 80 + (i % 2) * 780, cy = 230 + Math.floor(i / 2) * 520;
  drawFish(ctx, { id, x: cx, y: cy, L: 660, st, seed: 5 + i });
  text(ctx, `${FISH[id].name} · ${FISH[id].latin}`, cx + 330, cy + 190, { font: "Montserrat", size: 22, color: "#3A3330" });
});
writeFileSync(`/tmp/natur/fish-${mode}.jpg`, cv.toBuffer("image/jpeg", 88));
console.log("ok");
