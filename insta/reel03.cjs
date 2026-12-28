const F = require('./film.cjs'), S = require('./himmel.cjs'); const { duk, W, H, text, rubrik, fas, ease, ut, syn, createCanvas, clamp } = F; const { vagg } = require('./vagglut.cjs');
const LJUS = '#FFF6E6', HOR = 1496; let s0 = 11; const r = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
const FARG = [[101.29, -16.72, '#E6EFFF'], [88.79, 7.41, '#FFC79C'], [78.63, -8.2, '#CFE0FF'], [114.83, 5.23, '#FFF7E2'], [116.33, 28.03, '#FFDFB4'], [79.17, 46, '#FFF0CC'], [68.98, 16.51, '#FFCB9E']];
const fargFor = (ra, de) => { for (const [a, b, c] of FARG) if (Math.abs(a - ra) < 0.4 && Math.abs(b - de) < 0.4) return c; return '#FFFFFF'; };
const stj = S.STARS.map(([ra, de, m], i) => ({ ra, de, m, c: fargFor(ra, de), p: r() * 6.28, z: Math.max(0.45, Math.pow(6.3 - m, 1.12) * 0.3) * 1.75 })).sort((a, b) => b.m - a.m);
const boll = (R, rgb) => { const c = createCanvas(R * 2, R * 2), x = c.getContext('2d'), g = x.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.25, `rgba(${rgb},0.38)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 2 * R, 2 * R); return c; };
const glod = boll(60, '205,222,255'), dis = (() => { const R = 120, c = createCanvas(R * 2, R * 2), x = c.getContext('2d'), g = x.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, 'rgba(170,190,235,1)'); g.addColorStop(1, 'rgba(170,190,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 2 * R, 2 * R); return c; })();
// Vintergatan: galaktiska ekvatorn → ra/dec.
const VG = []; { const D = S.D, ag = 192.85948 * D, dg = 27.12825 * D, ln = 122.93192 * D; for (let l = 0; l < 360; l += 3) for (const b of [-4, 3]) { const L = l * D, B = (b + (r() - 0.5) * 6) * D; const sd = Math.sin(dg) * Math.sin(B) + Math.cos(dg) * Math.cos(B) * Math.cos(ln - L); const y = Math.cos(B) * Math.sin(ln - L), x = Math.cos(dg) * Math.sin(B) - Math.sin(dg) * Math.cos(B) * Math.cos(ln - L); VG.push([(ag + Math.atan2(y, x)) / D, Math.asin(sd) / D, 0.7 + r() * 0.6]); } }
// Snö, gran och stuga.
const mark = (() => { const c = createCanvas(W, H), x = c.getContext('2d'); const gran = (gx, gy, h, col) => { x.fillStyle = col; const n = 7 + Math.round(h / 45); x.beginPath(); x.moveTo(gx, gy - h); for (let i = 1; i <= n; i++) { const t = i / n, b = h * 0.21 * Math.pow(t, 0.9) * (0.85 + r() * 0.3); x.lineTo(gx + b, gy - h * (1 - t) + h * 0.03); x.lineTo(gx + b * 0.55, gy - h * (1 - t)); } x.lineTo(gx + h * 0.02, gy + 6); x.lineTo(gx - h * 0.02, gy + 6); for (let i = n; i >= 1; i--) { const t = i / n, b = h * 0.21 * Math.pow(t, 0.9) * (0.85 + r() * 0.3); x.lineTo(gx - b * 0.55, gy - h * (1 - t)); x.lineTo(gx - b, gy - h * (1 - t) + h * 0.03); } x.closePath(); x.fill(); };
  x.fillStyle = '#1D2D52'; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 60; i++) x.lineTo(i * 18, HOR - 16 - 26 * Math.sin(i * 0.13 + 1) - 10 * Math.sin(i * 0.41)); x.lineTo(W, H); x.fill();
  for (let i = 0; i < 64; i++) { const gx = r() * W; gran(gx, HOR + 6, 34 + r() * 46, '#142243'); }
  const g = x.createLinearGradient(0, HOR, 0, H); g.addColorStop(0, '#4A5F8F'); g.addColorStop(0.35, '#2F426F'); g.addColorStop(1, '#17233F'); x.fillStyle = g; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 60; i++) x.lineTo(i * 18, HOR + 14 + 9 * Math.sin(i * 0.11 + 2)); x.lineTo(W, H); x.fill();
  // stugan
  const sx = 306, sy = HOR + 34; const lj = x.createRadialGradient(sx + 60, sy + 26, 4, sx + 60, sy + 26, 210); lj.addColorStop(0, 'rgba(255,198,110,0.55)'); lj.addColorStop(1, 'rgba(255,198,110,0)'); x.fillStyle = lj; x.save(); x.beginPath(); x.rect(0, HOR + 16, W, 400); x.clip(); x.translate(0, sy * 0.62); x.scale(1, 0.38); x.fillRect(sx - 170, sy - 200, 470, 480); x.restore();
  x.fillStyle = '#6E2A28'; x.fillRect(sx, sy - 58, 124, 60); x.beginPath(); x.moveTo(sx - 9, sy - 56); x.lineTo(sx + 62, sy - 106); x.lineTo(sx + 133, sy - 56); x.closePath(); x.fillStyle = '#6E2A28'; x.fill(); x.strokeStyle = '#D9E3F5'; x.lineWidth = 11; x.lineJoin = 'round'; x.beginPath(); x.moveTo(sx - 12, sy - 57); x.lineTo(sx + 62, sy - 110); x.lineTo(sx + 136, sy - 57); x.stroke(); x.fillStyle = '#3A1D20'; x.fillRect(sx + 88, sy - 116, 17, 34); x.fillStyle = '#D9E3F5'; x.fillRect(sx + 85, sy - 121, 23, 8);
  for (const wx of [18, 80]) { x.fillStyle = '#FFD489'; x.fillRect(sx + wx, sy - 44, 26, 28); x.strokeStyle = '#F2EBDD'; x.lineWidth = 3; x.strokeRect(sx + wx, sy - 44, 26, 28); x.beginPath(); x.moveTo(sx + wx + 13, sy - 44); x.lineTo(sx + wx + 13, sy - 16); x.moveTo(sx + wx, sy - 30); x.lineTo(sx + wx + 26, sy - 30); x.stroke(); }
  for (const [gx, h] of [[40, 300], [118, 215], [-6, 390], [196, 150], [470, 92], [560, 70], [640, 104], [760, 128], [838, 178], [925, 262], [1012, 340], [1078, 420], [968, 190]]) gran(gx, HOR + 30 + h * 0.06, h, '#0A1328');
  return c; })();
const rok = boll(26, '190,203,232');
const RAKET = [[7.15, 170, 1200, 150, '#FFD78A'], [7.55, 900, 1255, 165, '#FF9FB0'], [8.15, 96, 1330, 120, '#A9D8FF'], [8.6, 985, 1130, 130, '#FFE9B8'], [9.3, 230, 1290, 140, '#FFC27A']].map((q) => ({ q, st: Array.from({ length: 54 }, () => ({ a: r() * 6.283, v: 0.55 + r() * 0.45 })) }));
(async () => {
  const v = await vagg('v-natt'); const SEK = 15;
  const rita = (x, t) => {
    const u = fas(t, 11.6, 12.7);
    if (u < 0.4) {
      const e = fas(t, 0.9, 7.0); const e2 = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2; const h = 16 + 8 * (0.35 * e + 0.65 * e2); const dh = t > 0.9 && t < 7.0 ? 0.095 * (0.35 + 0.65 * Math.sin(Math.PI * e) * 1.7) : 0;
      const g = x.createLinearGradient(0, 0, 0, HOR); g.addColorStop(0, '#0A1230'); g.addColorStop(0.55, '#16244E'); g.addColorStop(1, '#3A5080'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const sk = 1 - ease(fas(h, 16.1, 18.2)); if (sk > 0) { x.globalAlpha = 0.85 * sk; const q = x.createLinearGradient(0, 520, 0, HOR); q.addColorStop(0, 'rgba(120,120,190,0)'); q.addColorStop(0.35, 'rgba(150,130,190,0.22)'); q.addColorStop(0.62, 'rgba(206,140,160,0.5)'); q.addColorStop(0.85, 'rgba(240,164,132,0.86)'); q.addColorStop(1, 'rgba(255,196,146,1)'); x.fillStyle = q; x.fillRect(0, 520, W, HOR - 520); x.globalAlpha = 1; }
      x.globalCompositeOperation = 'screen'; for (const [ra, de, k] of VG) { const p = S.punkt(ra, de, h); if (p && p[2] > -0.1 && p[0] > -160 && p[0] < W + 160 && p[1] > -160) { x.globalAlpha = 0.055 * k * (0.35 + 0.65 * (1 - sk)); x.drawImage(dis, p[0] - 150 * k, p[1] - 150 * k, 300 * k, 300 * k); } } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
      const lin = ease(fas(t, 7.0, 8.0)) * (1 - ease(fas(t, 11.4, 11.9)));
      if (lin > 0) { x.strokeStyle = '#B9CCF5'; x.lineWidth = 2.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.globalAlpha = 0.62 * lin; for (const poly of S.LINES) { x.beginPath(); let pen = false; for (const [ra, de] of poly) { const p = S.punkt(ra, de, h); if (!p || p[2] < 0) { pen = false; continue; } if (pen) x.lineTo(p[0], p[1]); else { x.moveTo(p[0], p[1]); pen = true; } } const my = S.punkt(poly[poly.length >> 1][0], poly[poly.length >> 1][1], h); x.globalAlpha = (my && my[1] < 640 + F.TDY ? 0.2 : 0.62) * lin; x.stroke(); } x.globalAlpha = 1; }
      const natt = 0.3 + 0.7 * (1 - sk);
      for (const q of stj) { const p = S.punkt(q.ra, q.de, h); if (!p || p[2] < 0.004 || p[0] < -30 || p[0] > W + 30 || p[1] < -30) continue; const slock = clamp(p[2] / 0.09); const bl = q.m < 2.2 ? 0.88 + 0.12 * Math.sin(t * 7 + q.p) : 1; const iText = p[0] > 60 && p[0] < 1000 && p[1] > 215 && p[1] < 625 + F.TDY ? 0.22 : 1; const al = (q.m > 4.8 ? 0.55 * natt * natt : q.m > 3.5 ? 0.8 * natt : 1) * slock * bl * iText;
        x.globalAlpha = al; x.fillStyle = q.c; if (dh > 0.01) { const o = S.punkt(q.ra, q.de, h - dh); if (o) { x.strokeStyle = q.c; x.lineWidth = q.z * 1.5; x.lineCap = 'round'; x.globalAlpha = al * 0.5; x.beginPath(); x.moveTo(o[0], o[1]); x.lineTo(p[0], p[1]); x.stroke(); x.globalAlpha = al; } }
        x.beginPath(); x.arc(p[0], p[1], q.z, 0, 7); x.fill(); if (q.m < 1.6) { const R = 26 + (1.6 - q.m) * 15; x.globalAlpha = al * 0.62; x.drawImage(glod, p[0] - R, p[1] - R, R * 2, R * 2); } }
      x.globalAlpha = 1; x.drawImage(mark, 0, 0);
      for (let k = 0; k < 7; k++) { const a = ((t * 0.16 + k / 7) % 1); x.globalAlpha = 0.2 * Math.sin(Math.PI * a); const R = 16 + a * 34; x.drawImage(rok, 402 + Math.sin(a * 5 + k) * 8 + a * 38 - R, HOR - 82 - a * 170 - R, R * 2, R * 2); } x.globalAlpha = 1;
      for (const { q: [t0, fx, fy, R, col], st } of RAKET) { const a = t - t0; if (a < -0.45 || a > 1.9) continue; x.strokeStyle = col; x.fillStyle = col; x.lineCap = 'round';
        if (a < 0) { const y = fy + (HOR - fy) * (-a / 0.45); x.globalAlpha = 0.9; x.lineWidth = 3; x.beginPath(); x.moveTo(fx, y); x.lineTo(fx, y + 34); x.stroke(); }
        else for (const p of st) { const d = (b) => R * p.v * (1 - Math.exp(-3.2 * b)); const P = (b) => [fx + Math.cos(p.a) * d(b), fy + Math.sin(p.a) * d(b) + 46 * b * b]; const A = P(a), B = P(Math.max(0, a - 0.11)); x.globalAlpha = Math.pow(1 - a / 1.9, 1.5) * 0.95; x.lineWidth = 3.2; x.beginPath(); x.moveTo(...B); x.lineTo(...A); x.stroke(); } } x.globalAlpha = 1;
      if (lin > 0) { const Sir = S.punkt(101.29, -16.72, h), Ori = S.punkt(84.05, -1.2, h), Pro = S.punkt(114.83, 5.23, h); const et = (s, px, py, al = 'left', z = 46) => text(x, s, px, py, { font: F.SERIF, italic: true, weight: 600, size: z, color: LJUS, align: al, alpha: lin });
        x.globalAlpha = lin; x.strokeStyle = LJUS; x.lineWidth = 2.4; const puls = 1 + 0.06 * Math.sin(t * 4); x.beginPath(); x.arc(Sir[0], Sir[1], 44 * puls, 0, 7); x.stroke(); x.globalAlpha = 1; et('Sirius', Sir[0] - 62, Sir[1] + 16, 'right', 64); et('Orion', Ori[0] + 78, Ori[1] - 6, 'left', 56); et('Procyon', Pro[0] - 26, Pro[1] + 14, 'right', 46);
        text(x, 'SÖDER', Sir[0] + 12, HOR + 104, { size: 30, weight: 600, color: LJUS, align: 'center', alpha: lin * 0.95, ls: 8 }); }
      const a1 = 1 - ease(fas(t, 7.0, 7.3));
      rubrik(x, 'Så vrider sig himlen\npå nyårsafton', 84, 320, { size: 116, color: LJUS, alpha: a1 });
      if (a1 > 0) { const m = Math.min(1440, Math.round(h * 60)); const hh = String(Math.floor(m / 60) % 24).padStart(2, '0'), mm = String(m % 60).padStart(2, '0'); [...`${hh}:${mm}`].forEach((d, i) => text(x, d, 84 + [38, 114, 171, 228, 304][i], 580, { size: 128, weight: 500, color: LJUS, align: 'center', alpha: a1 })); }
      const a2 = syn(t, 7.3, 11.9, 0.35); rubrik(x, 'Vid tolvslaget', 80, 360, { size: 158, color: LJUS, alpha: a2 }); text(x, 'Titta rakt åt söder. Den klaraste\nstjärnan är Sirius.', 86, 450, { size: 44, color: LJUS, alpha: a2, lh: 1.32 });
    }
    if (u > 0) { x.globalAlpha = ease(u / 0.4); v(x, u, { x: -60, y: 260, w: 1200 }); x.globalAlpha = 1; }
    rubrik(x, 'Vilken kväll\nvill du spara?', 84, 330, { size: 132, color: LJUS, alpha: ease(fas(t, 12.4, 12.8)) });
  };
  if (process.argv[2] === 'prov') await F.film('tmp/r03', SEK, rita, { provbilder: (process.argv[3] || '0.1,2.6,4.6,6.9,7.7,9.5,12.1,14.5').split(',').map(Number) });
  else await F.film('reels/03-himlen.tyst.mp4', SEK, rita);
})();
