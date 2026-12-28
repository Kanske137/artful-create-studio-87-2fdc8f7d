const { L, duk, spara, spela } = require('./film.cjs');
const w = 1080, h = 1440, P = '#FAF7F0';
for (const look of ['line', 'wash']) {
  const [c, x] = duk(w, h, P); const r = spela(x);
  const d = L.placeDefaultsSchema.parse({ kind: 'scene', place: 'slottet', look, fade: true, top: 0.06, bottom: 0.755, paper: P, ink: '#2B2723', sky: look === 'wash' });
  L.drawPlaceLayer(r.ctx, { x: 0, y: 0, w, h }, d, { lang: 'sv', shortPx: w });
  spara(c, `tmp/slott-${look}.jpg`); console.log(look, r.streck.length, 'streck', Math.round(r.streck.reduce((a, s) => a + require('./film.cjs').langd(s.p), 0)));
}
