const { L, duk, spara, createCanvas } = require('./studio.cjs');
const V = L.V, W = 1080, H = 1350, PAPPER = '#FCFAF4', NATT = '#1B2740';
const F = [
  ['11-1', 'domherre', '#F2C24E', 640],
  ['11-2', 'blames', '#A9CFE0', 640],
  ['11-3', 'notvacka', '#F0A98C', 640],
  ['11-4', 'stjartmes', '#B9D3B0', 560],
  ['11-5', 'sidensvans', '#E3B9C6', 620],
];
function gren(x, y, st, farg, seed) {
  const p = []; for (let k = 0; k <= 30; k++) p.push(V(-30 + (k / 30) * 1140, y + Math.sin((k / 30) * 3.3 + seed) * 9 + (k / 30 - 0.5) * -46));
  L.ink(x, p, st, 4 + seed, { w: 11, color: farg });
  for (const [t, dx, dy] of [[0.14, 90, -74], [0.86, 96, -64], [0.93, 70, 62]]) { const q = p[Math.round(t * 30)]; L.ink(x, [q, V(q.x + dx * 0.6, q.y + dy * 0.5), V(q.x + dx, q.y + dy)], st, 9 + seed, { w: 5, color: farg }); }
  return (xx) => { const t = Math.max(0, Math.min(30, ((xx + 30) / 1140) * 30)); const a = p[Math.floor(t)], b = p[Math.min(30, Math.ceil(t))]; return a.y + (b.y - a.y) * (t % 1); };
}
F.forEach(([fil, id, bg, storlek], i) => {
  const st = L.makeStyle('color', { paper: PAPPER, scale: 1.7 });
  const [x0, y0, x1, y1] = L.birdBox(id);
  const S = Math.min(storlek, 900 / (x1 - x0));
  const fx = W / 2 - S * (x0 + x1) / 2; const grenY = 1140;
  for (const lage of ['fraga', 'svar']) {
    const [c, x] = duk(W, H, bg);
    const yAt = gren(x, grenY, st, lage === 'fraga' ? NATT : '#6B5140', i + 1);
    const fy = yAt(fx) - 2;
    const f = createCanvas(W, H), fxx = f.getContext('2d');
    L.drawBird(fxx, { id, x: fx, y: fy, size: S, st, seed: L.birdSeed(id) });
    if (lage === 'fraga') { fxx.globalCompositeOperation = 'source-in'; fxx.fillStyle = NATT; fxx.fillRect(0, 0, W, H); for (let k = 0; k < 4; k++) x.drawImage(f, 0, 0); }
    x.drawImage(f, 0, 0);
    spara(c, `art/${fil}-${lage}.jpg`, 93);
  }
});
// Omslag: tre fåglar på samma gren, den i mitten som siluett.
{ const bg = '#F2C24E'; const [c, x] = duk(W, H, bg); const st = L.makeStyle('color', { paper: PAPPER, scale: 1.5 });
  const rad = (y, seed, fåglar) => { const yAt = gren(x, y, st, '#5B4636', seed);
    fåglar.forEach(([id, cx, S, sil]) => { const [x0, , x1] = L.birdBox(id); const fx = cx - S * (x0 + x1) / 2;
      const f = createCanvas(W, H), g = f.getContext('2d'); L.drawBird(g, { id, x: fx, y: yAt(fx) - 2, size: S, st, seed: L.birdSeed(id) });
      if (sil) { g.globalCompositeOperation = 'source-in'; g.fillStyle = NATT; g.fillRect(0, 0, W, H); for (let q = 0; q < 4; q++) x.drawImage(f, 0, 0); }
      x.drawImage(f, 0, 0); }); };
  rad(745, 1, [['stjartmes', 290, 320, 1], ['domherre', 775, 335, 0]]);
  rad(1235, 3, [['blames', 285, 335, 0], ['sidensvans', 780, 330, 1]]);
  spara(c, 'art/11-0.jpg', 93); }
