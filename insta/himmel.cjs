// Himlen åt söder, sedd från Örebro: samma stjärnor som på tavlorna, i en vidvinkelvy.
const F = require('./film.cjs'); const D = Math.PI / 180;
const R = '/home/claude/artful-create-studio-87-2fdc8f7d/src/assets/starmap/';
const STARS = JSON.parse(F.fs.readFileSync(R + 'stars.json')), LINES = JSON.parse(F.fs.readFileSync(R + 'lines.json'));
const LAT = 59.275, LON = 15.213;
const LST17 = F.L.localSiderealDeg({ dateISO: '2026-12-31', timeHHMM: '17:00', lat: LAT, lon: LON });
const lst = (h) => LST17 + (h - 17) * 15.0410686;
const FOC = 998, A0 = 40 * D, CX = 540, CY = 770, sL = Math.sin(LAT * D), cL = Math.cos(LAT * D), sA = Math.sin(A0), cA = Math.cos(A0);
function altaz(ra, dec, l) { const H = (l - ra) * D, d = dec * D; const up = sL * Math.sin(d) + cL * Math.cos(d) * Math.cos(H); const vast = Math.cos(d) * Math.sin(H); const syd = -(cL * Math.sin(d) - sL * Math.cos(d) * Math.cos(H)); return [vast, syd, up]; }
function skarm([v, s, u]) { const f = cA * s + sA * u, y = -sA * s + cA * u; if (f < -0.55) return null; const k = 2 * FOC / (1 + f); return [CX + v * k, CY - y * k, u]; }
const punkt = (ra, dec, h) => skarm(altaz(ra, dec, lst(h)));
module.exports = { STARS, LINES, lst, altaz, skarm, punkt, LST17, D };
if (require.main === module) { for (const [n, ra, dec] of [['Sirius', 101.29, -16.72], ['Betelgeuse', 88.79, 7.41], ['Rigel', 78.63, -8.2], ['Procyon', 114.83, 5.23], ['Pollux', 116.33, 28.03], ['Capella', 79.17, 46], ['Aldebaran', 68.98, 16.51]]) { const a = altaz(ra, dec, lst(24)); console.log(n, 'az', (180 + Math.atan2(a[0], a[1]) / D).toFixed(1), 'alt', (Math.asin(a[2]) / D).toFixed(1), 'skärm', punkt(ra, dec, 24).slice(0, 2).map(Math.round)); } }
