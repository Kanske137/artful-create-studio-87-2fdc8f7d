const F = require('./film.cjs'); const { L, duk, W, H, text, rubrik, fas, ease, ut, syn, createCanvas, loadImage } = F; const { vagg } = require('./vagglut.cjs');
const PW = 1080, PH = 1512, OY = 418;
(async () => {
  const tavla = await loadImage('/home/claude/insta/ny/huvud.jpg'); const [pc, px] = duk(PW, PH, '#FFFFFF'); px.drawImage(tavla, 0, 0, PW, PH);
  const pap = px.getImageData(20, PH - 60, 1, 1).data; const PAPPER = `rgb(${pap[0]},${pap[1]},${pap[2]})`;
  const FH = Math.round(PH * 0.822); const d = px.getImageData(0, 0, PW, FH).data; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let y = 0; y < FH; y++) for (let q = 0; q < PW; q++) if (d[(y * PW + q) * 4] < 120) { if (q < x0) x0 = q; if (q > x1) x1 = q; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  // Samma drag som tavlan är ritad med, i pennans ordning: huvudet, ansiktet, kroppen.
  const art = L.POSE_ART.sover, { head } = art; const rr = head.rot * Math.PI / 180, c = Math.cos(rr) * head.k, s = Math.sin(rr) * head.k; const at = ([x, y]) => [head.c[0] + x * c - y * s, head.c[1] + x * s + y * c];
  const drag = [L.SKULL, ...L.EAR, ...L.EYES.closed, L.MOUTH, ...L.HAIR_ART.dun].map((q) => L.curve(q.p.map(at), 3)).concat(art.body.map((q) => L.curve(q.p, 3)));
  let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of drag) for (const [x, y] of p) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
  const k = ((x1 - x0 - 9) / (a1 - a0) + (y1 - y0 - 9) / (b1 - b0)) / 2; const mx = (x0 + x1) / 2 - k * (a0 + a1) / 2, my = (y0 + y1) / 2 - k * (b0 + b1) / 2;
  const penna = new F.Penna(drag.map((p) => ({ p: p.map(([x, y]) => [x * k + mx, y * k + my]), w: 12 })), { w: PW, h: PH, extra: 12, pot: 0.82 });
  if (process.argv[2] === 'karta') { px.strokeStyle = 'red'; px.lineWidth = 2; for (const q of penna.s) { px.beginPath(); q.p.forEach((p, i) => (i ? px.lineTo(...p) : px.moveTo(...p))); px.stroke(); } F.spara(pc, 'tmp/r07-karta.jpg'); return; }
  const barn = createCanvas(PW, PH); barn.getContext('2d').drawImage(pc, 0, 0, PW, FH, 0, 0, PW, FH);
  const lag = new F.Lager(PW, PH); const v = await vagg('v-barn'); const SEK = 14;
  const T0 = Math.round(PH * 0.822), TH = PH - T0;
  const rita = (x, t) => {
    x.fillStyle = PAPPER; x.fillRect(0, 0, W, H); const u = fas(t, 10.3, 11.6);
    if (u < 0.3) { const e = fas(t, 0.15, 7.9); x.drawImage(lag.visa(barn, penna.till(e >= 1 ? 1 : 0.93 * e + 0.07)), 0, OY);
      const nm = ease(fas(t, 8.1, 8.8)); if (nm > 0) { x.globalAlpha = nm; x.drawImage(pc, 0, T0, PW, TH, 0, OY + T0, PW, TH); x.globalAlpha = 1; } }
    if (u > 0) { x.globalAlpha = ease(u / 0.3); v(x, u, { x: 0, y: OY, w: PW }); x.globalAlpha = 1; }
    rubrik(x, 'Minns du hur\nsmå de var?', 84, 300, { size: 134, alpha: 1 - ease(fas(t, 10.2, 10.5)) });
    const a = ease(fas(t, 11.4, 11.8)); rubrik(x, 'Ritad i\nnaturlig storlek', 84, 290, { size: 134, alpha: a }); text(x, 'Tavlan är 50 × 70 cm', 88, 490, { size: 42, alpha: a });
  };
  if (process.argv[2] === 'prov') await F.film('tmp/r07', SEK, rita, { provbilder: (process.argv[3] || '0.05,1.8,4,6.5,8,9.8,11,13.5').split(',').map(Number) });
  else await F.film('reels/07-nyfodd.tyst.mp4', SEK, rita);
})();
