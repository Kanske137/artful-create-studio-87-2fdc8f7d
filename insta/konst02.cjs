const { L, duk, spara } = require('./studio.cjs');
const V = L.V;
const W = 1080, H = 1350;
// bakgrund, huvudets plats, storlek, böjning
const M = {
  1: ['#D3DFE6', [585, 610], 300, { bend: 0.05, by: 1400, bx: 500 }],
  2: ['#E7E1F1', [575, 660], 205, { bend: 0.04 }],
  3: ['#F6EBC6', [570, 640], 215, { bend: 0.03 }],
  4: ['#E3ECDD', [560, 640], 215, { bend: 0.04 }],
  5: ['#D6E7DA', [640, 520], 285, { bend: 0.03, by: 1400, bx: 400 }],
  6: ['#F7DDDC', [565, 640], 205, { bend: 0.03 }],
  7: ['#DCE6F3', [575, 520], 235, { bend: 0.02 }],
  8: ['#F8E2D4', [560, 640], 215, { bend: 0.04 }],
  9: ['#E9E3F2', [565, 640], 215, { bend: 0.03 }],
  10: ['#F9E6C4', [560, 640], 205, { bend: 0.03 }],
  11: ['#F3DFD0', [560, 640], 205, { bend: 0.03 }],
  12: ['#DDE8DE', [560, 560], 235, { bend: 0.03 }],
};
for (const f of L.BIRTH_FLOWERS) {
  const [bg, head, size, o] = M[f.month];
  const [c, x] = duk(W, H, bg);
  const st = L.makeStyle('color', { paper: '#FCFAF4', scale: 1.5 });
  L.drawFlower(x, f.id, { base: V(o.bx ?? 520, o.by ?? 1410), head: V(...head), size, bend: o.bend, seed: 77, leafScale: 0.72 }, st);
  spara(c, `art/02-${String(f.month).padStart(2, '0')}.jpg`, 93);
}
// Omslaget: buketten växer upp ur nederkanten.
{ const bg = '#F6E0D6'; const [c, x] = duk(W, H, bg);
  const people = [6, 7, 8, 4, 9, 10, 1, 5].map((m) => ({ name: 'A', month: m }));
  const d = L.flowersDefaultsSchema.parse({ layout: 'bouquet', people, paper: '#FCF6F0', ribbon: '#C9564B' });
  L.drawFlowersLayer(x, { x: -110, y: 395, w: 1300, h: 1190 }, d, { lang: 'sv', shortPx: 1250 });
  spara(c, 'art/02-omslag.jpg', 93); }
