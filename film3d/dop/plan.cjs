// Dopfilmen: "När du blir bjuden på dop". node ../satt.cjs plan.cjs   (BILD=mapp, UT=fil)
const fs = require('fs'); const A = '/home/claude/film3d/dop/', B = A + (process.env.BILD || 'bilder') + '/', UT = process.env.UT || 'film-tyst.mp4'; const SK = A + (process.env.BILD || 'bilder') + '-skarp/'; const p = (q, i) => { const n = `${q}${String(i).padStart(4, '0')}.jpg`; return ('efg'.includes(q) && fs.existsSync(SK + n) ? SK : B) + n; }, r = (n, a, q) => Array.from({ length: n }, (_, i) => p(q, a + i));
const DEL = [['A', 'g', 73, 68], ['B', 'b', 1, 72], ['C', 'c', 1, 54], ['D', 'd', 1, 162], ['E', 'e', 1, 56], ['F', 'f', 1, 84], ['G', 'g', 1, 72]]; const S = {}; let n = 0; for (const [k, , , l] of DEL) { S[k] = n; n += l; } S.ALLT = n;
let MÅ; try { MÅ = JSON.parse(fs.readFileSync(A + 'matt.json')); } catch { MÅ = {}; }
module.exports = ({ text, fas, ease, studs, W, H }) => { const NAVY = '#16213E', OR = '#FC4C02', LJ = 'rgba(255,250,242,.9)';
  // rader som poppar in vid bild a och försvinner vid bild b
  const rad = (x, i, a, b, rader, y, px, o = {}) => { if (i < a || i >= b + 4) return; const s = studs(fas(i, a - 1, a + 5)) || .01, ut = 1 - ease(fas(i, b, b + 4)); text(x, rader, y - 24 * (1 - ut), px, { sk: s, a: ut, skugga: LJ, sb: 20, fill: NAVY, lh: 1.14, ...o }); };
  return { fps: 24, crf: 18, ut: A + UT, bilder: DEL.flatMap(([, q, a, l]) => r(l, a, q)),
    rita(x, im, t, i) { x.drawImage(im, 0, 0, W, H);
      rad(x, i, 0, S.B + 47, ['När du blir', 'bjuden på dop'], 292, 98);
      rad(x, i, S.B + 52, S.C + 51, ['och inte har', 'någon present'], 292, 98);
      rad(x, i, S.D + 5, S.D + 44, ['Tills du hittar', 'Arthena'], 292, 98);
      rad(x, i, S.D + 50, S.D + 78, ['Välj en stil'], 340, 112);
      rad(x, i, S.D + 84, S.D + 132, ['Allt du behöver', 'står i inbjudan'], 292, 98);
      rad(x, i, S.D + 143, S.D + 159, ['Eller', 'namntavlan?'], 292, 98);
      rad(x, i, S.E + 3, S.E + 34, ['Svårt', 'att välja?'], 292, 98);
      rad(x, i, S.E + 39, S.E + 53, ['Ta båda!'], 350, 150, { fill: OR });
      rad(x, i, S.F + 33, S.F + 81, ['Lika lång', 'på tavlan'], 292, 98);
      if (i >= S.F && i < S.G) { const f = i - S.F + 1, m = MÅ[f], u = fas(f, 34, 42), ut = 1 - fas(f, 78, 83); if (m && u > 0 && ut > 0) { x.save(); x.globalAlpha = ut; x.strokeStyle = OR; x.lineWidth = 7; x.lineCap = 'round'; for (const [a, b] of m) { const e = ease(u); x.setLineDash([2, 17]); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e); x.stroke(); } x.setLineDash([]);
          const v = ease(fas(f, 39, 46)), cx = m[0][2][0], y0 = m[0][2][1], y1 = m[1][2][1], my = (y0 + y1) / 2, h = (y1 - y0) / 2 * v; if (v > 0) { x.lineWidth = 9; x.strokeStyle = '#fff'; const pil = () => { x.beginPath(); x.moveTo(cx, my - h + 8); x.lineTo(cx, my + h - 8); for (const [y, d] of [[my - h + 8, 1], [my + h - 8, -1]]) { x.moveTo(cx - 17, y + 19 * d); x.lineTo(cx, y); x.lineTo(cx + 17, y + 19 * d); } x.stroke(); }; x.lineJoin = 'round'; x.lineWidth = 17; pil(); x.strokeStyle = OR; x.lineWidth = 8; pil(); }
          const s = studs(fas(f, 44, 51)); if (s > 0) { const pu = 1 + .06 * Math.sin(Math.PI * fas(f, 58, 66)); x.translate(cx, my); x.scale(s * pu, s * pu); x.fillStyle = OR; x.beginPath(); x.roundRect(-118, -48, 236, 96, 48); x.fill(); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); x.font = '58px PopB'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('51 cm', 0, 21); } x.restore(); } }
      if (i >= S.G) { const f = i - S.G + 1, ut = 1 - ease(fas(f, 51, 56)); if (ut <= 0) return; x.save(); x.globalAlpha = ut; const c = fas(f, 6, 12), d = fas(f, 10, 17); if (c > 0) text(x, ['Designa din egen'], 293, 100, { sk: studs(c), skugga: LJ, sb: 20, fill: NAVY }); if (d > 0) { const pu = 1 + .04 * Math.max(0, Math.sin((f - 22) * .3)) * (f > 22 ? 1 : 0); x.translate(W / 2, 366); x.scale(studs(d) * pu, studs(d) * pu); x.fillStyle = OR; x.beginPath(); x.roundRect(-268, -48, 536, 96, 48); x.fill(); x.font = '60px PopB'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('på arthena.se', 0, 19); } x.restore(); } } }; };
module.exports.S = S;
