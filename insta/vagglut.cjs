// Slutet: bilden krymper till en tavla på väggen.
const F = require('./film.cjs'); const rutor = JSON.parse(F.fs.readFileSync('art/vaggar.json'));
const lerp = (a, b, t) => a + (b - a) * t;
/** Ritar väggen så att tavlans yta ligger i `fran` vid u=0 och på sin plats vid u=1. */
exports.vagg = async (namn) => { const bild = await F.loadImage(`art/${namn}.jpg`); const r = rutor[namn];
  return (x, u, fran) => { const e = F.ease(u); const w = lerp(fran.w, r.w, e), k = w / r.w; const px = lerp(fran.x, r.x, e), py = lerp(fran.y, r.y, e); x.drawImage(bild, px - r.x * k, py - r.y * k, F.W * k, F.H * k); return { x: px, y: py, w, h: r.h * k }; }; };
exports.rutor = rutor;
