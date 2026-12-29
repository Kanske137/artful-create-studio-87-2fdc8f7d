// Filmens tavlor, ritade med butikens egen tryckrenderare (barn.cjs, byggs av bygg.sh). Barnet är påhittat.
const fs = require('fs'); const path = require('path'); const { createCanvas, Path2D, DOMMatrix, Image, GlobalFonts, loadImage } = require('@napi-rs/canvas');
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'style' ? {} : el()), apply: () => el(), set: () => true });
Object.assign(globalThis, { Path2D, DOMMatrix, Image, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: { createElement: (t) => (t.toLowerCase() === 'canvas' ? createCanvas(1, 1) : el()), createElementNS: () => el(), fonts: { load: async () => [], ready: Promise.resolve(), add() {} }, head: el(), body: el(), documentElement: { lang: 'sv', style: {} }, querySelector: () => null, addEventListener() {} } });
globalThis.window = globalThis; globalThis.location = { search: '', href: 'https://www.arthena.se/', hostname: 'www.arthena.se', pathname: '/' }; globalThis.addEventListener ||= () => {}; globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
// typsnitten är samma som i editorn (SIL Open Font License)
for (const [f, fam] of [['fraunces-400', 'Fraunces'], ['jost-400', 'Jost'], ['fredoka-500', 'Fredoka'], ['fredoka-600', 'Fredoka'], ['quicksand-600', 'Quicksand'], ['quicksand-700', 'Quicksand']]) GlobalFonts.registerFromPath(`${__dirname}/typsnitt/${f}.ttf`, fam);
const B = require('./barn.cjs');
const base = (o = ['portrait', 'landscape']) => ({ version: 1, publishedAt: null, productOptions: { poster: { enabled: true, allowedSizes: ['30x40', '40x50', '50x70', '70x100'], allowedFrames: ['Ingen'] } }, orientations: o, defaultLayout: { portrait: { aspect: '3:4', background: { color: '#FFFFFF' }, layers: [] }, landscape: { aspect: '4:3', background: { color: '#FFFFFF' }, layers: [] } }, sizeOverrides: {}, extraLayouts: [], contentVariants: [] });
const cache = {};
async function rendera(seed, stil, text, { size = '50x70', hidden = {}, birth, extra = {}, fil }) {
  const t = (cache[seed] ||= B.templateSchema.parse(B[seed](base()))); const st = [{ id: null, name: t.defaultLayoutName }, ...t.extraLayouts.map((l) => ({ id: l.id, name: l.name }))].find((x) => x.name === stil); if (!st) throw new Error('okänd stil ' + stil + ': ' + [t.defaultLayoutName, ...t.extraLayouts.map((l) => l.name)].join(', '));
  const block = B.getActiveLayoutBlock(t, 'poster', st.id).portrait; const layerValues = { ...extra }; for (const l of block.layers) if (l.type === 'text') { const v = text[l.id] ?? l.defaults.text; layerValues[l.id] = { kind: 'text', text: v, overrideText: v, font: l.defaults.font, fontSizePt: null, visible: true }; }
  const url = await B.renderTemplateSnapshot({ locale: 'sv', template: B.buildPrintableTemplate(t, 'poster', st.id, 'portrait', hidden), orientation: 'portrait', size, productType: 'poster', layoutId: st.id, layerValues, livePosterBgColor: block.background.color, liveMapCenter: [0, 0], liveMapZoom: 1, liveMapStyleId: '', liveMapShape: 'rect', liveShowLabels: false, liveText: '', liveTextFont: 'Inter', liveTextVisible: false, hires: false, birth });
  fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64')); return fil;
}
const ALMA = { name: 'Alma', dateISO: '2026-10-14', time: '04:12', weightG: 3480, lengthCm: 51 };
function fodelse(stil, fil, { barn = ALMA, look = {}, uppgifter = true, namn = true } = {}) { const I = B.BIRTH_LAYER_IDS, kids = [barn]; const hidden = { [I.custom]: true, [I.scale]: true }; return rendera('applyBirthSeed', stil, { [I.names]: namn ? B.birthNamesText(kids) : ' ', [I.details]: uppgifter ? B.birthDetailsText(kids, '', 'sv') : ' ' }, { hidden, fil, birth: { children: kids.map((k) => ({ look: { ...B.DEFAULT_LOOK, ...look }, lengthCm: k.lengthCm })) } }); }
function namn(stil, fil, { text = {}, val, seed = 'applyNameBoardSeed' } = {}) { const I = B.KIDS_LAYER_IDS; return rendera(seed, stil, Object.fromEntries(Object.entries(text).map(([k, v]) => [I[k] || k, v])), { fil, extra: val ? { [I.scene]: { kind: 'kids', ...val } } : {} }); }
module.exports = { fodelse, namn, rendera, ALMA, B };
if (require.main === module) (async () => { const u = (f) => path.join(__dirname, 'tavlor', f + '.png'); const AK = 'Akvarell – hudton', L = { pose: 'gosar', skin: 's3', wash: 's3' };
  // presenterna
  await fodelse(AK, u('fodelse'), { look: L }); await fodelse(AK, u('fodelse-bild'), { look: L, namn: false, uppgifter: false }); await fodelse(AK, u('fodelse-namn'), { look: L, uppgifter: false });
  await namn('Namnet med djur', u('namn'), { text: { name: 'Alma', date: 'Född 14 oktober 2026' } });
  // flödet i mobilen: exempel i butikens stilar, påhittade namn
  const b = (name, dateISO, time, weightG, lengthCm) => ({ name, dateISO, time, weightG, lengthCm });
  await namn('Ängen', u('f1'), { seed: 'applyLetterPosterSeed', text: { date: 'Född 3 maj 2026' } }); await fodelse('Akvarell – rosa', u('f2'), { barn: b('Ella', '2026-05-03', '06:42', 3540, 50), look: { pose: 'sover' } }); await namn('Namnet med egenskaper', u('f3')); await namn('Regnbågen', u('f4'), { seed: 'applyLetterPosterSeed', text: { date: 'Född 14 juni 2026' } });
  await namn('Namnet med djur', u('f9'), { text: { name: 'Elsa Lind', date: 'Född 3 maj 2026' } });
  await fodelse('Natthimmel – linje', u('f5'), { barn: b('Noah', '2026-02-11', '23:17', 3710, 52), look: { pose: 'stracker' } }); await namn('Ballongerna', u('f6'), { seed: 'applyLetterPosterSeed', text: { date: 'Född 2 februari 2026' } }); await namn('Alfabetet runt havet', u('f7'), { seed: 'applyAbcSeed', text: { date: 'Född 20 mars 2026' } }); await fodelse('Linje – dimblå', u('f8'), { barn: b('Viggo', '2026-08-21', '14:05', 3390, 51), look: { pose: 'inlindad' } });
})().catch((e) => { console.error(e); process.exit(1); });
