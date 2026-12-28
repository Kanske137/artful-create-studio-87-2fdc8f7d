const F = require('./film.cjs'); const { L, W, H, text, rubrik, fas, ease, ut, syn, studs, clamp } = F; const { vagg } = require('./vagglut.cjs');
const BG = '#141B2B', LJUS = '#FFF6E6';
const KAT = { alkali: '#F3B3A1', alkaline: '#F6CF94', transition: '#F0E0A0', post: '#CFDCA8', metalloid: '#A9D3BC', nonmetal: '#A5CBE6', halogen: '#C3BCEB', noble: '#E3BCE0', lanthanide: '#EFC3BA', actinide: '#D6C6B4', unknown: '#CFD3DA' };
const EL = L.ELEMENTS; const C = 55.5, X0 = 540 - 9 * C, Y0 = 590; const pos = (e) => [X0 + (e.col - 1) * C, Y0 + (e.row <= 7 ? e.row - 1 : e.row - 1.55) * C];
const rund = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** En ruta: liten i systemet, stor i namnet. */
function ruta(x, e, a, b, s, alpha = 1, bokstav) { x.save(); x.globalAlpha *= alpha; x.fillStyle = e ? KAT[e.category] : '#2A3448'; rund(x, a, b, s, s, s * 0.09); x.fill(); if (!e) { x.strokeStyle = '#6C7A94'; x.lineWidth = Math.max(1.5, s * 0.015); x.setLineDash([s * 0.06, s * 0.05]); x.stroke(); x.setLineDash([]); }
  x.fillStyle = e ? '#17202F' : LJUS; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `700 ${s * 0.44}px Montserrat`; x.fillText(e ? e.symbol : bokstav, a + s / 2, b + s * (s > 90 ? 0.62 : 0.68)); if (e && s > 90) { x.font = `600 ${s * 0.125}px Montserrat`; x.textAlign = 'left'; x.fillText(String(e.z), a + s * 0.09, b + s * 0.18); x.textAlign = 'center'; let fs = s * 0.125; x.font = `600 ${fs}px Montserrat`; const nm = stor(e.names.sv); while (x.measureText(nm).width > s * 0.88) { fs *= 0.95; x.font = `600 ${fs}px Montserrat`; } x.fillText(nm, a + s / 2, b + s * 0.86); } x.restore(); }
const NAMN = ['Karin', 'Liam', 'Agnes', 'Oscar', 'Nora', 'Kerstin'].map((n) => ({ n, t: L.spellWithElements(n).tokens }));
const START = 0.75, STEG = 1.42;
(async () => {
  const v = await vagg('v-namn'); const SEK = 15; const SLUT = START + NAMN.length * STEG;
  const rita = (x, t) => {
    x.fillStyle = BG; x.fillRect(0, 0, W, H); const u = fas(t, 11.9, 13.0);
    if (u < 0.3) {
      const k = Math.floor((t - START) / STEG), nu = k >= 0 && k < NAMN.length ? NAMN[k] : null; const lt = nu ? (t - START) - k * STEG : 0; const med = new Set(nu ? nu.t.filter((q) => q.kind === 'element').map((q) => q.element.z) : []);
      const dim = nu ? syn(lt, 0, STEG, 0.18) : 0;
      for (const e of EL) { const [a, b] = pos(e); const trf = med.has(e.z); const puls = trf ? 1 + 0.22 * Math.sin(Math.PI * fas(lt, 0, 0.35)) : 1; const s = (C - 4) * puls; ruta(x, e, a + (C - s) / 2, b + (C - s) / 2, s, trf ? 1 : 1 - 0.72 * dim); }
      if (nu) { const n = nu.t.length, s = Math.min(236, (W - 130) / n - 14), tot = n * s + (n - 1) * 14, x0 = (W - tot) / 2, y0 = 1218; const bort = ease(fas(lt, STEG - 0.2, STEG));
        nu.t.forEach((q, i) => { const g = fas(lt, 0.08 + i * 0.09, 0.42 + i * 0.09); if (g <= 0) return; const e = q.kind === 'element' ? q.element : null; const m = studs(g); const [a, b] = e ? pos(e) : [x0 + i * (s + 14), y0]; const px = a + (x0 + i * (s + 14) - a) * ut(g), py = b + (y0 - b) * ut(g), ss = (C - 4) + (s - C + 4) * m; ruta(x, e, px, py - bort * 26, ss, Math.min(1, g * 2) * (1 - bort), q.text); });
        rubrik(x, nu.n, 540, 1222 + s + 118, { size: 118, color: LJUS, align: 'center', alpha: ease(fas(lt, 0.42, 0.62)) * (1 - bort) }); }
      if (t > SLUT) { const a = ease(fas(t, SLUT, SLUT + 0.35)) * (1 - ease(fas(t, 11.8, 12.1))); const s = 212; for (let i = 0; i < 4; i++) { const g = studs(fas(t, SLUT + 0.1 + i * 0.12, SLUT + 0.5 + i * 0.12)); if (g > 0) { const z = s * g; ruta(x, null, 540 + (i - 1.5) * (s + 16) - z / 2, 1230 + (s - z) / 2, z, a, '?'); } } text(x, 'Skriv ditt namn i kommentarerna', 540, 1520, { size: 44, color: LJUS, align: 'center', alpha: a, weight: 600 }); }
    }
    if (u > 0) { x.globalAlpha = ease(u / 0.3); v(x, u, { x: -30, y: 330, w: 1140 }); x.globalAlpha = 1; }
    const a1 = 1 - ease(fas(t, SLUT - 0.15, SLUT + 0.15));
    rubrik(x, 'Kan ditt namn stavas\nmed grundämnen?', 82, 330, { size: 104, color: LJUS, alpha: a1 });
    rubrik(x, 'Och ditt?', 80, 400, { size: 190, color: LJUS, alpha: syn(t, SLUT + 0.15, 12.2, 0.3) });
    rubrik(x, 'Hela systemet,\nmed ditt namn', 84, 320, { size: 132, alpha: ease(fas(t, 12.8, 13.2)) });
  };
  if (process.argv[2] === 'prov') await F.film('tmp/r05', SEK, rita, { provbilder: (process.argv[3] || '0.05,1.0,1.5,2.9,5.9,8.6,10.8,14.5').split(',').map(Number) });
  else await F.film('reels/05-grundamnen.tyst.mp4', SEK, rita);
})();
