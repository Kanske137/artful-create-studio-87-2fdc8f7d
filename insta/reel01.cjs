const F = require('./film.cjs'); const { L, duk, W, H, text, rubrik, fas, ease, ut, syn } = F; const { vagg } = require('./vagglut.cjs');
const P = '#FAF7F0', PW = 1080, PH = 1440, OY = 468;
(async () => {
  const bild = {}; let streck;
  for (const look of ['line', 'wash']) { const pp = look === 'line' ? '#FFFFFF' : P; const [c, x] = duk(PW, PH, pp); const r = F.spela(x);
    L.drawPlaceLayer(r.ctx, { x: 0, y: 0, w: PW, h: PH }, L.placeDefaultsSchema.parse({ kind: 'scene', place: 'slottet', look, fade: true, top: 0.06, bottom: 0.755, paper: pp, ink: look === 'line' ? '#1F2430' : '#2B2723', sky: look === 'wash' }), { lang: 'sv', shortPx: PW });
    if (look === 'line') { streck = r.streck; const [c2, x2] = duk(PW, PH, P); x2.globalCompositeOperation = 'multiply'; x2.drawImage(c, 0, 0); x2.drawImage(c, 0, 0); x2.globalAlpha = 0.5; x2.drawImage(c, 0, 0); bild.line = c2; } else bild[look] = c; }
  // Slottet växer uppåt från vattenbrynet, och speglingen nedåt.
  const VB = 770; let s = 7; const slump = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  streck.forEach((q) => { let a = 1e9, b = -1e9; for (const p of q.p) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } const m = (a + b) / 2; q.k = (m < VB ? (VB - m) : (m - VB) * 1.9) + slump() * 60; });
  streck.sort((a, b) => a.k - b.k);
  const penna = new F.Penna(streck, { w: PW, h: PH, extra: 5, pot: 0.72 });
  const vata = new F.Vata([[0.3, 0.35], [0.72, 0.4], [0.5, 0.62]], { w: PW, h: PH }); const l1 = new F.Lager(PW, PH), l2 = new F.Lager(PW, PH);
  const v = await vagg('v-stad'); const SEK = 15;
  const rita = (x, t) => {
    x.fillStyle = P; x.fillRect(0, 0, W, H);
    const u = fas(t, 11.5, 12.7);
    if (u < 0.25) {
      const d = fas(t, -0.6, 8.3); x.drawImage(l1.visa(bild.line, penna.till(d < 1 ? d * (0.75 + 0.25 * d) : 1)), 0, OY);
      const w = fas(t, 8.5, 10.5); if (w > 0) x.drawImage(l2.visa(bild.wash, vata.till(ut(w * 0.98 + (w >= 1 ? 0.02 : 0)))), 0, OY);
    }
    if (u > 0) { x.globalAlpha = ease(u / 0.22); v(x, u, { x: 0, y: OY, w: PW }); x.globalAlpha = 1; }
    rubrik(x, 'Vilken svensk stad\när det här?', 84, 340, { size: 122, alpha: 1 - ease(fas(t, 8.3, 8.6)) });
    text(x, 'Ledtråd: slottet står mitt i ån.', 86, 536, { size: 42, alpha: syn(t, 5.2, 8.6, 0.3) });
    rubrik(x, 'Örebro', 78, 400, { size: 200, alpha: syn(t, 8.75, 11.7, 0.3) });
    text(x, 'Örebro slott, mitt i Svartån', 86, 486, { size: 42, alpha: syn(t, 9.0, 11.7, 0.3) });
    rubrik(x, 'Vilken stad ska vi\nrita härnäst?', 84, 330, { size: 122, alpha: ease(fas(t, 12.4, 12.8)) });
  };
  if (process.argv[2] === 'prov') await F.film('tmp/r01', SEK, rita, { provbilder: (process.argv[3] || '0.1,2.5,5.8,8.2,9.4,11.2,11.9,14.5').split(',').map(Number) });
  else await F.film('reels/01-stad.tyst.mp4', SEK, rita);
})();
