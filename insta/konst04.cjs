const { L, duk, spara, fs } = require('./studio.cjs');
const V = L.V, W = 1080, H = 1350;
const by = Object.fromEntries(L.LANDSKAP.map((l) => [l.id, l]));
const PAPPER = '#FCFAF4';
const size = (id) => L.BOUQUET_SIZE[id] ?? L.LANDSKAP_FLOWER_SIZE[id] ?? { h: 0.9, r: 0.85 };
const SIDOR = [
  { fil: '04-1', namn: 'Götaland', bg: '#DDE9F0', ids: ['skane', 'blekinge', 'halland', 'smaland', 'oland'] },
  { fil: '04-2', namn: 'Götaland', bg: '#DDE9F0', ids: ['gotland', 'ostergotland', 'vastergotland', 'dalsland', 'bohuslan'] },
  { fil: '04-3', namn: 'Svealand', bg: '#F6E7CD', ids: ['narke', 'sodermanland', 'uppland', 'vastmanland', 'varmland', 'dalarna'] },
  { fil: '04-4', namn: 'Norrland', bg: '#DFE9DC', ids: ['gastrikland', 'halsingland', 'harjedalen', 'medelpad', 'angermanland'] },
  { fil: '04-5', namn: 'Norrland', bg: '#DFE9DC', ids: ['jamtland', 'vasterbotten', 'norrbotten', 'lappland'] },
];
const etiketter = {};
for (const s of SIDOR) {
  const [c, x] = duk(W, H, s.bg);
  const st = L.makeStyle('color', { paper: PAPPER, scale: 1.45 });
  const n = s.ids.length, rader = n === 4 ? [2, 2] : n === 5 ? [3, 2] : [3, 3];
  const y0 = [655, 1180]; etiketter[s.fil] = [];
  let k = 0;
  rader.forEach((m, r) => {
    const cw = (W - 80) / m;
    for (let i = 0; i < m; i++, k++) {
      const l = by[s.ids[k]]; const cx = 40 + cw * (i + 0.5); const base = y0[r];
      const sz = size(l.flower);
      // Rita först på en tom duk, mät formen och passa in den i rutan ovanför etiketten.
      const rita = (g) => L.drawFlower(g, l.flower, { base: V(500, 900), head: V(510, 900 - 320 * Math.min(1.08, sz.h / 0.85)), size: 92 * (sz.r / 0.85), bend: 0.05, seed: 40 + k * 7, flip: k % 2 === 1, leafScale: 0.82 }, st);
      const [m0, mx] = duk(1000, 1000); rita(mx); const px = mx.getImageData(0, 0, 1000, 1000).data;
      let x0 = 1e9, x1 = 0, t = 1e9, u = 0; for (let yy = 0; yy < 1000; yy++) for (let xx = 0; xx < 1000; xx++) if (px[(yy * 1000 + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < t) t = yy; if (yy > u) u = yy; }
      const kk = Math.min(1.12, (r ? 372 : 392) / (u - t), (cw - 34) / (x1 - x0));
      const mitt = Math.abs((x0 + x1) / 2 - 505) > 60 ? (x0 + x1) / 2 * 0.6 + 505 * 0.4 : 505;
      x.save(); x.translate(cx - mitt * kk, base - 6 - u * kk); x.scale(kk, kk); rita(x); x.restore();
      etiketter[s.fil].push({ x: cx, y: base, landskap: l.name, blomma: l.flowerNames.sv, bredd: cw });
    }
  });
  spara(c, `art/${s.fil}.jpg`, 93);
}
fs.writeFileSync('art/04.json', JSON.stringify(etiketter, null, 1));
// Omslag: en äng med landskapsblommor som växer upp ur nederkanten.
{ const bg = '#CFE0EB'; const [c, x] = duk(W, H, bg);
  const st = L.makeStyle('color', { paper: PAPPER, scale: 1.6 });
  const ang = [['blaklint', 560, 620, 118, 1], ['prastkrage', 190, 760, 150, 0], ['kungsangslilja', 905, 700, 118, 1], ['gullviva', 375, 850, 110, 0], ['blaklocka', 735, 860, 118, 1], ['linnea', 1000, 985, 92, 0], ['skogsstjarna', 60, 1010, 92, 0]];
  ang.sort((a, b) => a[2] - b[2]).forEach(([id, hx, hy, s, f], i) => L.drawFlower(x, id, { base: V(hx + (540 - hx) * 0.12, 1420), head: V(hx, hy), size: s, bend: (hx - 540) / 9000, seed: 21 + i * 9, flip: !!f, leafScale: 0.8 }, st));
  spara(c, 'art/04-0.jpg', 93); }
