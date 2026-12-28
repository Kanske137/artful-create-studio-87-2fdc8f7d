const fs = require('fs');
const napi = require('@napi-rs/canvas');
const { createCanvas, DOMMatrix, Path2D, loadImage } = napi;
globalThis.DOMMatrix = DOMMatrix; globalThis.Path2D = Path2D;
globalThis.document = { createElement: () => createCanvas(1, 1) };
const L = require('./lib.cjs');
const duk = (w, h, bg) => { const c = createCanvas(w, h); const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } return [c, x]; };
const spara = (c, p, q = 92) => fs.writeFileSync(p, p.endsWith('.png') ? c.toBuffer('image/png') : c.toBuffer('image/jpeg', q));
module.exports = { L, duk, spara, createCanvas, loadImage, Path2D, fs };
