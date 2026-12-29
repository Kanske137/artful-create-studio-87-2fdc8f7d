// Stjärnfilmen: "Samma himmel". node ../satt.cjs plan.cjs   (BILD=mapp, UT=fil)
const fs = require('fs'); const { loadImage } = require('/home/claude/insta/node_modules/@napi-rs/canvas'); const A = '/home/claude/film3d/stjarna/', M = process.env.BILD || 'bilder', B = A + M + (fs.existsSync(A + M + '-skarp') ? '-skarp/' : '/'), KO = A + 'komp-' + M + '/', UT = process.env.UT || 'film-tyst.mp4'; const r = (m, q, a, l) => Array.from({ length: l }, (_, i) => `${m}${q}${String(a + i).padStart(4, '0')}.jpg`);
// kvällen och himlen, vardagsrummet, soffan, in i himlen och ner till paret igen
const DEL = [['A', KO, 'a', 0, 252], ['D', B, 'd', 1, 132], ['E', B, 'e', 1, 122], ['N', KO, 'n', 0, 46]]; const S = {}; let n = 0; for (const [k, , , , l] of DEL) { S[k] = n; n += l; } S.ALLT = n;
const HO = {}; for (const q of ['d', 'e']) try { HO[q] = JSON.parse(fs.readFileSync(A + `horn-${q}.json`)); } catch { HO[q] = {}; }
const mitt = (h) => h && h[0].map((p, k) => p.map((v, j) => (v + h[1][k][j]) / 2));
module.exports = ({ text, fas, ease, studs, W, H }) => { const NAVY = '#16213E', OR = '#FC4C02', MÖ = 'rgba(9,18,46,.75)'; let TA;
  const rad = (x, i, a, b, rader, y, px, o = {}) => { if (i < a || i >= b + 5) return; const s = studs(fas(i, a - 1, a + 6)) || .01, ut = 1 - ease(fas(i, b, b + 5)); text(x, rader, y - 24 * (1 - ut), px, { sk: s, a: ut, skugga: MÖ, sb: 26, fill: '#FFFFFF', lh: 1.14, ...o }); };
  // den ritade tavlan ovanpå den renderade, för en mjuk övergång
  const tavla = (x, h, a) => { if (!h || a <= 0) return; const [p, q, , s] = h, w = Math.hypot(q[0] - p[0], q[1] - p[1]), hh = Math.hypot(s[0] - p[0], s[1] - p[1]); x.save(); x.globalAlpha = a; x.translate(p[0], p[1]); x.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); x.imageSmoothingQuality = 'high'; x.drawImage(TA, 0, 0, w, hh); x.restore(); };
  return { fps: 24, crf: 18, ut: A + UT, bilder: DEL.flatMap(([, m, q, a, l]) => r(m, q, a, l)),
    async rita(x, im, t, i) { TA ||= await loadImage(A + 'tavlor/tavla.png'); x.drawImage(im, 0, 0, W, H);
      if (i >= S.D && i < S.D + 8) tavla(x, mitt(HO.d[i - S.D + 1]), 1 - ease(fas(i - S.D, 0, 8))); if (i >= S.N - 5 && i < S.N) tavla(x, mitt(HO.e[i - S.E + 1]), ease(fas(i - S.N, -5, 0)));
      rad(x, i, 7, 78, ['Kvällen då', 'de träffades'], 300, 104);
      rad(x, i, 100, 144, ['Precis så här', 'såg himlen ut'], 300, 104);
      rad(x, i, S.D + 20, S.D + 54, ['Ett år senare'], 330, 118);
      rad(x, i, S.D + 59, S.D + 101, ['Han gav henne', 'samma himmel'], 292, 104);
      rad(x, i, S.E + 5, S.E + 46, ['Vilken kväll', 'vill du minnas?'], 285, 100);
      if (i >= S.E + 50 && i < S.E + 106) { const f = i - S.E, ut = 1 - ease(fas(f, 99, 105)); x.save(); x.globalAlpha = ut; const c = fas(f, 50, 57), d = fas(f, 54, 62); if (c > 0) text(x, ['Designa din egen'], 285, 102, { sk: studs(c), skugga: MÖ, sb: 26, fill: '#FFFFFF' }); if (d > 0) { const pu = 1 + .035 * Math.max(0, Math.sin((f - 66) * .3)) * (f > 66 ? 1 : 0); x.translate(W / 2, 362); x.scale(studs(d) * pu, studs(d) * pu); x.fillStyle = OR; x.beginPath(); x.roundRect(-268, -48, 536, 96, 48); x.fill(); x.font = '60px PopB'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('på arthena.se', 0, 19); } x.restore(); } } }; };
module.exports.S = S; module.exports.DEL = DEL;
