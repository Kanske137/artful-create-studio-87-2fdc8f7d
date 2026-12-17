// Testark: landskapsblommorna.
import { writeFileSync } from "node:fs";
import { createCanvas, paper } from "../barn/lib.mjs";
import { text } from "../barn/text.mjs";
import { drawFlower, makeStyle, V } from "./flowers.mjs";
const mode = process.argv[2] ?? "color";
const list = [["gullviva", "Gullviva · Närke"], ["kungsangslilja", "Kungsängslilja · Uppland"], ["prastkrage", "Prästkrage · Skåne"], ["blaklocka", "Blåklocka · Dalarna"], ["blaklint", "Blåklint · Östergötland"], ["linnea", "Linnea · Småland"], ["fjallsippa", "Fjällsippa · Lappland"], ["skogsstjarna", "Skogsstjärna · Värmland"]];
const W = 1600, H = 1000;
const cv = createCanvas(W, H);
const ctx = cv.getContext("2d");
paper(ctx, W, H, "#FBF8F2");
const st = makeStyle(mode, { scale: 1.3 });
list.forEach(([id, name], i) => {
  const cx = 200 + (i % 4) * 400, cy = 40 + Math.floor(i / 4) * 480;
  drawFlower(ctx, id, { base: V(cx, cy + 400), head: V(cx + 6, cy + 110), size: 70, bend: 0.1, seed: 10 + i }, st);
  text(ctx, name, cx, cy + 445, { font: "Montserrat", size: 22, color: "#3A3330" });
});
writeFileSync(`/tmp/natur/landskap-${mode}.jpg`, cv.toBuffer("image/jpeg", 88));
console.log("ok");
