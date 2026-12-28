// Löpartavlan ritad med butikens egen layout och egna ritfunktioner. Banan är påhittad.
const fs = require('fs'); const napi = require('@napi-rs/canvas'); const { createCanvas, Path2D, GlobalFonts } = napi;
globalThis.Path2D = Path2D; globalThis.document = { createElement: () => createCanvas(1, 1) };
const R = require('./race.cjs');
for (const w of ['Regular', 'Medium', 'SemiBold', 'Bold']) GlobalFonts.registerFromPath(`/usr/share/fonts/opentype/inter/Inter-${w}.otf`, 'Inter');
// Egen bana: runt en sjö, ut på en udde och tillbaka genom parken.
const K = [[0, 0], [.35, .28], [.95, .42], [1.5, .2], [2.05, .38], [2.3, .95], [2.02, 1.42], [2.28, 1.95], [2.9, 2.2], [3.02, 2.75], [2.55, 3.15], [1.95, 2.98], [1.62, 2.52], [1.2, 2.42], [.95, 2.85], [.5, 3.22], [-.12, 3.1], [-.42, 2.6], [-.2, 2.12], [-.52, 1.7], [-.86, 1.18], [-.62, .62], [-.2, .42], [.12, .12]];
function spline(P, n = 14) { const o = []; for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, a = t * t, b = a * t; o.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * a + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * b))); } } o.push(P[P.length - 1]); return o; }
let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
let C = spline(K); const B = Array.from({ length: 60 }, () => [r() - .5, r() - .5]);
C = C.map(([x, y], i) => { const u = i / 5.6, a = Math.floor(u) % 60, f = u - Math.floor(u), g = f * f * (3 - 2 * f), q = B[a], w = B[(a + 1) % 60]; const k = i < 6 || i > C.length - 6 ? 0 : .055; return [x + k * (q[0] * (1 - g) + w[0] * g), y + k * (q[1] * (1 - g) + w[1] * g)]; });
let L = 0; for (let i = 1; i < C.length; i++) L += Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]);
const LAT = 59.3, m = 5000 / L; const coords = C.map(([x, y]) => [18.05 + x * m / (111320 * Math.cos(LAT * Math.PI / 180)), LAT + y * m / 110574]);
const ele = coords.map((_, i) => { const t = i / coords.length; return 22 + 9 * Math.sin(t * 7.1 + .6) + 6 * Math.sin(t * 15.3) + 13 * Math.exp(-((t - .58) ** 2) / .006); });
const route = { coords, ele, distanceKm: 5, bbox: null };
const base = { productOptions: {}, orientations: [], contentVariants: [] };
function rita(short, { palett = 'Midnatt', andel = 1, falt = {}, text = 1, visaHojd = true } = {}) {
  const T = R.applyRaceSeed(base); const lay = palett === 'Midnatt' ? T.defaultLayout.portrait : T.extraLayouts.find((e) => e.name === palett).defaultLayout.portrait;
  const race = { route, fields: { title: '5 km under 20', city: 'Mitt snabbaste lopp', runnerName: 'Elin', dateISO: '2026-05-16', finishTime: '19:56', bib: '1956', placement: '', customLine: '', distanceKm: '', pace: '', ...falt }, show: { distance: true, time: true, pace: true, bib: true, placement: false, startFinish: true, kmMarkers: false }, routeColor: null, locale: 'sv', splits: null };
  const W = short, H = Math.round(short * 4 / 3); const c = createCanvas(W, H), x = c.getContext('2d'); x.fillStyle = lay.background.color; x.fillRect(0, 0, W, H);
  const dold = (id) => ['race-photo', 'race-custom', 'race-splits'].includes(id) || (!visaHojd && id === 'race-elevation'); const syn = R.applyFlowLayout(lay.layers, lay.flow, dold).filter((l) => !dold(l.id));
  const px = (l) => ({ x: l.xPct / 100 * W, y: l.yPct / 100 * H, w: l.wPct / 100 * W, h: l.hPct / 100 * H });
  const karta = syn.find((l) => l.type === 'map'), st = karta.defaults.routeStyle; const pad = R.routeFitPaddingPx(st, W, H, R.overlayAvoidPct(syn, karta));
  const my = (la) => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI; const P = coords.map(([a, b]) => [a, my(b)]); const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const bw = W - pad.left - pad.right, bh = H - pad.top - pad.bottom, k = Math.min(bw / (x1 - x0), bh / (y1 - y0)); const Q = P.map(([a, b]) => [pad.left + bw / 2 + (a - (x0 + x1) / 2) * k, pad.top + bh / 2 - (b - (y0 + y1) / 2) * k]);
  const w = R.routeThicknessPx(st, W); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = st.color; x.lineWidth = w; const n = Math.max(1, Math.floor(andel * (Q.length - 1))); if (andel > 0) { x.beginPath(); Q.slice(0, n + 1).forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
    const ring = Math.max(1, w * .5), rad = w * 1.35; x.beginPath(); x.arc(Q[0][0], Q[0][1], rad + ring / 2, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = ring; x.stroke();
    if (andel >= 1) { const f = R.finishFlagSizePx(w); const fc = createCanvas(Math.ceil(f.width), Math.ceil(f.height)); R.drawFinishFlag(fc.getContext('2d'), fc.width, fc.height, st.color); const e = Q[Q.length - 1]; x.drawImage(fc, e[0] - f.pole / 2, e[1] - f.height); } }
  x.globalAlpha = text;
  for (const l of syn) { const q = px(l), d = l.defaults;
    if (l.type === 'text') { let t = R.raceFieldText(d.raceField, race); if (d.raceFieldUppercase) t = t.toUpperCase(); if (!t) continue; let f = R.resolveFontPx(d, W); const fet = (d.spans || []).some((z) => z.bold); const satt = () => { x.font = `${fet ? 700 : 400} ${f}px Inter`; x.letterSpacing = `${(d.letterSpacingEm || 0) * f}px`; }; satt(); while (x.measureText(t).width > q.w) { f *= .98; satt(); }
      x.fillStyle = d.color; x.textAlign = d.align; x.textBaseline = 'alphabetic'; const yy = d.valign === 'top' ? q.y + f * .86 : d.valign === 'bottom' ? q.y + q.h - f * .22 : q.y + q.h / 2 + f * .36; x.fillText(t, d.align === 'right' ? q.x + q.w : q.x, yy); x.letterSpacing = '0px'; }
    if (l.type === 'raceStats') R.drawRaceStats(x, q, R.raceStatItems(d.items, race), d, W);
    if (l.type === 'elevation') R.drawElevationProfile(x, q, ele, d, st.color, W); }
  x.globalAlpha = 1; return { c, Q, W, H };
}
module.exports = { rita, coords, C };
if (require.main === module) { const sp = (c, f) => fs.writeFileSync(f, c.toBuffer('image/png')); sp(rita(1500).c, 'elin.png'); sp(rita(1500, { falt: { runnerName: 'Göran', city: 'Personbästa' } }).c, 'goran.png'); sp(rita(1500, { andel: 0, text: 0 }).c, 'tom.png'); const { c, Q, W, H } = rita(1500); fs.writeFileSync('rutt.json', JSON.stringify({ Q: Q.map(([a, b]) => [a / W, b / H]), C })); fs.writeFileSync('elin.jpg', c.toBuffer('image/jpeg', 90)); }
