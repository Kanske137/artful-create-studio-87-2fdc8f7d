// Byggstenarna: fem mönster i sex färger, bokstäver med prickar och djuren.
import { createCanvas, paper, PALETTES } from "./lib.mjs";
import { drawLetter } from "./letters.mjs";
import { drawAnimal } from "./animals.mjs";
import { text } from "./text.mjs";
import { writeFileSync } from "node:fs";
const W = 2000, H = 1780;
const c = createCanvas(W, H); const g = c.getContext("2d");
paper(g, W, H, "#F4F1EC");
const pals = ["salvia", "sand", "dimbla", "rosa", "ockra", "neutral"];
const fills = [["solid", "Enfärgad"], ["stripes", "Randig"], ["dots", "Prickig"], ["flowers", "Blommig"], ["watercolor", "Akvarell"]];
const letters = "ÅÄÖÆØA";
const cell = 245, x0 = 260, y0 = 130;
fills.forEach(([f, label], r) => {
  text(g, label, x0 - 40, y0 + r * cell + cell / 2, { font: "Quicksand", weight: 700, size: 30, color: "#3A3631", align: "right" });
  pals.forEach((k, col) => {
    drawLetter(g, letters[(r + col) % letters.length], { x: x0 + col * cell + 15, y: y0 + r * cell + 12, w: cell - 30, h: cell - 24 }, { fill: f, palette: PALETTES[k], seed: r * 7 + col });
  });
});
pals.forEach((k, col) => text(g, PALETTES[k].name, x0 + col * cell + cell / 2, y0 - 40, { font: "Quicksand", weight: 700, size: 28, color: "#3A3631" }));
// djuren
const animals = [["nalle", "Nalle"], ["kanin", "Kanin"], ["rav", "Räv"], ["uggla", "Uggla"], ["val", "Val"], ["dinosaurie", "Dinosaurie"]];
animals.forEach(([a, label], i) => {
  const x = 230 + i * 310, y = 1690;
  drawAnimal(g, a, x, y - 30, 280, PALETTES.salvia);
  text(g, label, x, y + 10, { font: "Quicksand", weight: 700, size: 30, color: "#3A3631" });
});
writeFileSync("/tmp/barn-byggstenar.png", c.toBuffer("image/png"));
console.log("ok");
