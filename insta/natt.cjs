// Tavlan "Natten vi träffades" i butikens layout: dubbel ram, rund stjärnhimmel, namn och plats.
const { L, duk, spara } = require('./studio.cjs');
function tavla(fil, o) {
  const W = 1500, H = 2000, k = W / 529; const [c, x] = duk(W, H, '#FFFFFF');
  x.strokeStyle = '#1A1A1A'; x.lineWidth = 1.3 * k; x.strokeRect(28.5 * k, 28.5 * k, W - 57 * k, H - 57 * k); x.lineWidth = 1.3 * k; x.strokeRect(33.5 * k, 33.5 * k, W - 67 * k, H - 67 * k);
  const R = 168 * k, cx = W / 2, cy = 228 * k;
  L.renderStarmap(x, { x: cx - R, y: cy - R, w: 2 * R, h: 2 * R }, o.moment, { bgColor: '#0B1730', starColor: '#FFFFFF', lineColor: '#9FB2D8', showConstellations: true, showGrid: false });
  // Rensa hörnen utanför cirkeln (renderaren fyller rutan).
  x.textAlign = 'center'; x.fillStyle = '#1A1A1A';
  const t = (s, y, f, col, ls = 0) => { x.font = f; x.fillStyle = col; x.letterSpacing = ls + 'px'; x.fillText(s, W / 2 + ls / 2, y); };
  t(o.namn, 451 * k, `600 ${32 * k}px "Dancing Script"`, '#1A1A1A');
  t(o.rad, 489 * k, `400 ${11.4 * k}px Montserrat`, '#5E5E5E', 1.1 * k);
  t(o.datum, 529 * k, `500 ${14.5 * k}px Montserrat`, '#1A1A1A', 1.4 * k);
  t(o.plats, 560 * k, `400 ${10.8 * k}px Montserrat`, '#7A7A7A', 1.6 * k);
  spara(c, fil, 93);
}
tavla('art/p-natt.jpg', { moment: { dateISO: '2015-08-21', timeHHMM: '23:30', lat: 57.635, lon: 18.295 }, namn: 'Anna & Erik', rad: 'Under dessa stjärnor började allt', datum: '21.08.2015', plats: 'VISBY · 57.635°N · 18.295°E' });
tavla('art/p-nyar.jpg', { moment: { dateISO: '2027-01-01', timeHHMM: '00:00', lat: 59.859, lon: 17.639 }, namn: 'Gott nytt år', rad: 'Himlen vid tolvslaget', datum: '01.01.2027', plats: 'UPPSALA · 59.859°N · 17.639°E' });
