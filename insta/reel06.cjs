const F = require('./film.cjs'); const { L, duk, W, H, text, rubrik, fas, ease, ut, syn, createCanvas, loadImage, studs } = F; const { vagg } = require('./vagglut.cjs');
const PW = 1080, PH = 1440, OY = 380;
(async () => {
  const tavla = await loadImage('/home/claude/blommor-shop/img/fodelseblommor-stil-rad-med-namn.jpg'); const [pc, px] = duk(PW, PH, '#FFFFFF'); px.drawImage(tavla, 0, 0, PW, PH);
  // Papperet runt om: samma ton som tavlans kant.
  const rad = (y) => { const d = px.getImageData(0, y, PW, 1).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 60; i++) { r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; } return [r / 60, g / 60, b / 60].map(Math.round); };
  const BG = rad(720); const bg = `rgb(${BG.join(',')})`;
  // Blommorna ligger mellan y 0.27 och 0.757; namnen under linjen.
  const Y0 = 372, LIN = 1050, NY = 1144; const xs = [84, 254, 433, 628, 825, 1000]; const mitt = [185, 362, 536, 718, 894];
  // Lös upp papperet så att bara tusch och färg blir kvar (multiplicera mot bakgrunden).
  const id = px.getImageData(0, 0, PW, PH), dd = id.data; const bl = createCanvas(PW, PH), bx = bl.getContext('2d'); const ut2 = bx.createImageData(PW, PH);
  for (let y = 0; y < PH; y++) for (let q = 0; q < PW; q++) { const i = (y * PW + q) * 4; const vinj = [0, 1, 2].map((c) => Math.min(255, dd[i + c] / BG[c] * 255)); const m = Math.min(...vinj); const a = 255 - Math.max(0, Math.min(255, (m - 226) / 20 * 255)); ut2.data[i] = dd[i]; ut2.data[i + 1] = dd[i + 1]; ut2.data[i + 2] = dd[i + 2]; ut2.data[i + 3] = a; } bx.putImageData(ut2, 0, 0);
  const BLOMMA = [[-0.45, 'Anna'], [0.95, 'Erik'], [2.2, 'Elsa'], [3.45, 'Noah'], [4.7, 'Alva']]; const v = await vagg('v-tradgard'); const SEK = 14;
  const bit = createCanvas(PW, PH), bc = bit.getContext('2d');
  const rita = (x, t) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); const u = fas(t, 9.2, 10.5);
    if (u < 0.3) {
      x.drawImage(bl, 0, LIN - 2, PW, 6, 0, OY + LIN - 2, PW, 6);
      BLOMMA.forEach(([t0], i) => { const g = fas(t, t0, t0 + 1.35); if (g > 0) { const e = 1 - Math.pow(1 - g, 2.2); const topp = LIN - (LIN - Y0 + 60) * e; const X0 = xs[i], X1 = xs[i + 1];
          bc.globalCompositeOperation = 'source-over'; bc.clearRect(0, 0, PW, PH); bc.drawImage(bl, X0, Y0, X1 - X0, LIN - Y0 - 2, X0, Y0, X1 - X0, LIN - Y0 - 2);
          if (e < 1) { bc.globalCompositeOperation = 'destination-out'; const m = bc.createLinearGradient(0, topp - 46, 0, topp + 46); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)'); bc.fillStyle = m; bc.fillRect(X0, 0, X1 - X0, topp + 46); }
          // Växer: lite ihoptryckt och vajande i början.
          const sy = 0.82 + 0.18 * studs(g), vaj = Math.sin(g * 6) * 0.035 * (1 - g); x.save(); x.translate(mitt[i], OY + LIN); x.transform(1, 0, vaj, sy, 0, 0); x.drawImage(bit, -mitt[i], -LIN); x.restore();
          const n = ease(fas(t, t0 + 0.75, t0 + 1.2)); if (n > 0) { x.globalAlpha = n; x.drawImage(bl, X0, LIN + 6, X1 - X0, NY - LIN, X0, OY + LIN + 6, X1 - X0, NY - LIN); x.globalAlpha = 1; } } });
    }
    if (u > 0) { x.globalAlpha = ease(u / 0.3); v(x, u, { x: 0, y: OY, w: PW }); x.globalAlpha = 1; }
    rubrik(x, 'Mormor har\nfem barnbarn', 84, 320, { size: 138, alpha: 1 - ease(fas(t, 6.5, 6.8)) });
    rubrik(x, 'En blomma\nför var och en', 84, 320, { size: 138, alpha: syn(t, 6.85, 9.5, 0.35) });
    rubrik(x, 'Vilka växer i\nhennes trädgård?', 84, 310, { size: 126, alpha: ease(fas(t, 10.3, 10.7)) });
  };
  if (process.argv[2] === 'prov') await F.film('tmp/r06', SEK, rita, { provbilder: (process.argv[3] || '0.05,1.1,2.4,4.2,6.4,8.5,9.8,13.5').split(',').map(Number) });
  else await F.film('reels/06-tradgard.tyst.mp4', SEK, rita);
})();
