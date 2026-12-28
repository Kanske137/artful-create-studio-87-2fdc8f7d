const { L, duk, spara } = require('./studio.cjs');
const V = L.V;
// omslag födelseblommor
{ const bg = '#F6E3DA'; const [c, x] = duk(1080, 1350, bg);
  const people = [6, 7, 8, 4, 9, 10, 1, 5].map((m) => ({ name: 'A', month: m }));
  const d = L.flowersDefaultsSchema.parse({ layout: 'bouquet', people, paper: bg, ribbon: '#C9564B' });
  L.drawFlowersLayer(x, { x: 40, y: 430, w: 1000, h: 940 }, d, { lang: 'sv', shortPx: 1080 });
  spara(c, 'tmp/p-bukett.jpg'); }
// månad
{ const bg = '#E9E4F2'; const [c, x] = duk(1080, 1350, bg);
  const st = L.makeStyle('color', { paper: bg, scale: 1.5 });
  L.drawFlower(x, 'viol', { base: V(520, 1330), head: V(560, 560), size: 210, seed: 77, leafScale: 0.7 }, st);
  spara(c, 'tmp/p-viol.jpg'); }
// molekyl
{ const bg = '#C8452F'; const [c, x] = duk(1080, 1350, bg);
  L.drawMolecule(x, L.moleculeById('koffein'), { x: 110, y: 300, w: 860, h: 640 }, { mode: 'skeletal', line: '#FFF6E9', label: '#FFF6E9', labelFont: 'Montserrat', labelWeight: 600, lineW: 0.075, maxBond: 190 });
  spara(c, 'tmp/p-koffein.jpg'); }
// hjärta
{ const bg = '#F3D9D1'; const [c, x] = duk(1080, 1350, bg);
  const [a, b, d, e] = L.HEART_BOX; const S = 5.1; L.drawHeart(x, { S, ox: 540 - (a + d) / 2 * S, oy: 780 - (b + e) / 2 * S, mode: 'color', paper: bg, seed: 3 });
  spara(c, 'tmp/p-hjarta.jpg'); }
// fåglar
{ const bg = '#F0C75A'; const [c, x] = duk(1080, 1350, bg);
  const st = L.makeStyle('color', { paper: bg, scale: 1.6 });
  L.drawBird(x, { id: 'domherre', x: 560, y: 1080, size: 560, st, seed: L.birdSeed('domherre') });
  spara(c, 'tmp/p-domherre.jpg'); }
// slott
{ const bg = '#F7F2E9'; const [c, x] = duk(1080, 1350, bg);
  const look = { ...L.LOOKS.line, paper: bg, lw: 1.8 };
  const p = new L.Pen(x, 9.2, 540, 1010, look); L.drawSlott(p);
  spara(c, 'tmp/p-slott.jpg'); }
