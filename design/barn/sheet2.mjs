import { createCanvas, loadImage } from "./lib.mjs";
import * as D from "./designs2.mjs";
import { writeFileSync } from "node:fs";
const list = [
  ["v1", "1. Ängen", "portrait"],
  ["v2", "2. Morgonsolen", "portrait"],
  ["v3", "3. Regnbågen", "portrait"],
  ["v4", "4. Syskon med vimplar", "portrait"],
  ["v5", "5. Ballongerna", "portrait"],
  ["v6", "6. Namnet med djur", "portrait"],
  ["v7", "7. Namnet med egenskaper", "portrait"],
  ["v8", "8. Mitt djur i urtiden", "portrait"],
  ["v9", "9. Alfabetet runt havet", "portrait"],
  ["v10", "10. ABC med vänner", "landscape"],
];
const only = process.argv[2] ? process.argv[2].split(",") : null;
const files = [];
for (const [fn, label, o] of list) {
  if (only && !only.includes(fn)) continue;
  const W = o === "portrait" ? 1200 : 1600, H = o === "portrait" ? 1600 : 1200;
  const c = createCanvas(W, H);
  D[fn](c.getContext("2d"), W, H);
  const f = `/tmp/barn2-${fn}.png`;
  writeFileSync(f, c.toBuffer("image/png"));
  files.push([f, label]);
}
const S = 600, pad = 30, lab = 54, cols = 3;
const rows = Math.ceil(files.length / cols);
const lastWide = true;
const sheet = createCanvas(cols * (S + pad) + pad, rows * (S + lab + pad) + pad + (lastWide ? S * 0.32 : 0));
const g = sheet.getContext("2d");
g.fillStyle = "#E2DED8"; g.fillRect(0, 0, sheet.width, sheet.height);
for (let i = 0; i < files.length; i++) {
  const img = await loadImage(files[i][0]);
  const wide = img.width > img.height && i === files.length - 1 && i % cols === 0;
  const box = wide ? S * 1.6 : S;
  const sc = box / Math.max(img.width, img.height);
  const w = img.width * sc, h = img.height * sc;
  const x = wide ? (sheet.width - box) / 2 - (S - box) / 2 : pad + (i % cols) * (S + pad), y = pad + Math.floor(i / cols) * (S + lab + pad);
  const ix = wide ? (sheet.width - w) / 2 : x + (S - w) / 2, iy = wide ? y + 10 : y + (S - h) / 2;
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(ix + 4, iy + 6, w, h);
  g.drawImage(img, ix, iy, w, h);
  g.fillStyle = "#2A2A2A"; g.font = '500 22px "Montserrat"'; g.textAlign = "center";
  g.fillText(files[i][1], wide ? sheet.width / 2 : x + S / 2, wide ? iy + h + 40 : y + S + 36);
}
writeFileSync("/tmp/barn-sheet-v2.jpg", sheet.toBuffer("image/jpeg", 88));
console.log("ok", files.length);
