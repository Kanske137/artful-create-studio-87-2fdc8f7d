const F = require('./film.cjs'); const { L, duk, W, H, text, rubrik, fas, ease, ut, syn, clamp } = F; const { vagg } = require('./vagglut.cjs');
const BEN = '#F2F6F4', ISBLA = '#BFD3DB', FILM = '#07090B', SK = 4.05, OX = 640, OY = 1385;
(async () => {
  const v = await vagg('v-hander'); const SEK = 16;
  const HP = [[1.7, 0], [2.4, 0.35], [4.2, 2.2], [6.6, 7], [8.6, 11.6], [10.4, 18]]; const alder = (t) => { if (t <= HP[0][0]) return 0; for (let i = 1; i < HP.length; i++) if (t <= HP[i][0]) { const [a, b] = HP[i - 1], [c, d] = HP[i]; return b + (d - b) * (t - a) / (c - a); } return 18; };
  const FAKTA = [[0.3, 2.2, 'Handloven ser tom ut. Benen där\när fortfarande brosk.'], [2.4, 4.7, 'De första benen i handloven\nsyns redan före ettårsdagen.'], [5.6, 7.5, 'Vid skolstarten syns sju av\nhandlovens åtta ben.'], [7.7, 9.6, 'Det åttonde kommer runt\ntioårsåldern.'], [10.4, 12.3, 'Tillväxtzonerna har slutit sig.\nHanden är färdigvuxen.']];
  const rita = (x, t) => {
    x.fillStyle = FILM; x.fillRect(0, 0, W, H); const u = fas(t, 12.3, 13.5);
    if (u < 0.3) { const a = alder(t); const m = L.handModel({ age: Math.min(a, 17.99) }); L.drawXray(x, m, { S: SK, ox: OX, oy: OY, thick: 2, seed: 9 });
      const g = x.createLinearGradient(0, OY + 40, 0, OY + 240); g.addColorStop(0, 'rgba(7,9,11,0)'); g.addColorStop(1, 'rgba(7,9,11,1)'); x.fillStyle = g; x.fillRect(0, OY + 40, W, 600);
      const al = 1 - ease(fas(t, 12.2, 12.5)); rubrik(x, 'Så växer en hand', 80, 330, { size: 138, color: BEN, alpha: al });
      for (const [p, q, s] of FAKTA) text(x, s, 86, 412, { size: 41, color: ISBLA, alpha: syn(t, p, q, 0.25) * al, lh: 1.32 });
      const ar = Math.floor(a + 0.0001); const s = t < 1.7 ? 'Nyfödd' : a < 1 ? `${Math.min(11, Math.max(1, Math.round(a * 12)))} mån` : `${Math.min(18, ar)} år`; rubrik(x, s, 80, 1480, { size: 150, color: BEN, alpha: al }); }
    if (u > 0) { x.globalAlpha = ease(u / 0.3); v(x, u, { x: -240, y: -190, w: 1560 }); x.globalAlpha = 1; }
    rubrik(x, 'Hela familjens\nhänder', 84, 330, { size: 136, alpha: ease(fas(t, 13.2, 13.6)) });
  };
  if (process.argv[2] === 'prov') await F.film('tmp/r10', SEK, rita, { provbilder: (process.argv[3] || '0.8,3.6,4.9,6.6,8.6,10.8,12.4,15').split(',').map(Number) });
  else await F.film('reels/10-handen.tyst.mp4', SEK, rita);
})();
