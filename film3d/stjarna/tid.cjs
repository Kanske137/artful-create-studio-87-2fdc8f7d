// kvällen de träffades. Lördag 23 augusti 2025: nymåne och klart mörker, alltså en riktig stjärnkväll. Paret är påhittat.
const MOTE = { dateISO: '2025-08-23', timeHHMM: '22:47', lat: 57.6348, lon: 18.2948, plats: 'Visby' };
const { L } = require('../../insta/film.cjs'); module.exports = { MOTE, LST: L.localSiderealDeg({ dateISO: MOTE.dateISO, timeHHMM: MOTE.timeHHMM, lat: MOTE.lat, lon: MOTE.lon }) };
