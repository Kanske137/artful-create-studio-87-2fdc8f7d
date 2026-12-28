const { L, duk, spara, fs } = require('./studio.cjs');
const W = 1080, H = 1350; const [a, b, d, e] = L.HEART_BOX;
const DEL = [['aorta', 'Aortabågen', 'Arcus aortae'], ['svc', 'Övre hålvenen', 'Vena cava superior'], ['pt', 'Lungartärstammen', 'Truncus pulmonalis'], ['ra', 'Höger förmak', 'Atrium dextrum'], ['rv', 'Höger kammare', 'Ventriculus dexter'], ['lv', 'Vänster kammare', 'Ventriculus sinister'], ['rca', 'Höger kranskärl', 'Arteria coronaria dextra'], ['apex', 'Hjärtspetsen', 'Apex cordis']];
const ut = {};
for (const [fil, bg, S, cx, cy] of [['09-0', '#F1CFC6', 5.8, 560, 1012], ['09-1', '#F7ECE3', 4.75, 540, 780], ['09-2', '#F7ECE3', 3.25, 540, 455]]) {
  const [c, x] = duk(W, H, bg); const ox = cx - ((a + d) / 2) * S, oy = cy - ((b + e) / 2) * S;
  L.drawHeart(x, { S, ox, oy, mode: 'color', paper: bg, seed: 3 });
  ut[fil] = DEL.map(([k, sv, la], i) => { const p = L.HEART_ANCHORS[k]; return { nr: i + 1, sv, la, x: Math.round(ox + p.x * S), y: Math.round(oy + p.y * S) }; });
  spara(c, `art/${fil}.jpg`, 94);
}
fs.writeFileSync('art/09.json', JSON.stringify(ut, null, 1)); console.log(JSON.stringify(ut['09-1'].map((q) => [q.nr, q.sv, q.x, q.y])));
