const { L, duk, spara, fs } = require('./studio.cjs');
const W = 1080, H = 1350, LJUS = '#FFF7EA';
const S = [
  ['08-0', 'koffein', '#C5432D', 205, 0],
  ['08-1', 'koffein', '#5A3828', 170, 0],
  ['08-2', 'teobromin', '#A4503F', 170, 0],
  ['08-3', 'kapsaicin', '#B3261E', 88, 0],
  ['08-4', 'melatonin', '#1D2B52', 135, 0],
  ['08-5', 'dopamin', '#1F6F6B', 160, 0],
  ['08-6', 'oxytocin', '#B4506B', 78, 0],
];
const fakta = {};
for (const [fil, id, bg, maxBond, rot] of S) {
  const [c, x] = duk(W, H, bg);
  const m = L.moleculeById(id);
  const box = fil === '08-0' ? { x: 90, y: 640, w: 900, h: 640 } : { x: 75, y: 330, w: 930, h: 560 };
  const r = L.drawMolecule(x, m, box, { mode: 'skeletal', line: LJUS, label: LJUS, labelFont: 'Montserrat', labelWeight: 600, lineW: id === 'oxytocin' ? 0.115 : id === 'kapsaicin' ? 0.09 : 0.072, maxBond, rotate: rot });
  fakta[fil] = { id, formel: L.prettyFormula(m.formula), bond: r.bond, ruta: r.drawn };
  spara(c, `art/${fil}.jpg`, 94);
}
fs.writeFileSync('art/08.json', JSON.stringify(fakta, null, 1)); console.log(JSON.stringify(fakta));
