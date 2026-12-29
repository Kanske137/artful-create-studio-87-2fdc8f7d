// Stjärnhimmelstavlan i filmen, ritad med butikens egen tryckrenderare och butikens egen mall ("Natten vi träffades").
const fs = require('fs'); const path = require('path'); const { GlobalFonts } = require('../dop/node_modules/@napi-rs/canvas');
const T = require('../dop/tavlor.cjs'); const B = T.B;
for (const [f, fam] of [['dancing-script-400', 'Dancing Script'], ['inter-400', 'Inter'], ['montserrat-400', 'Montserrat']]) GlobalFonts.registerFromPath(`${__dirname}/typsnitt/${f}.ttf`, fam);
const { MOTE } = require('./tid.cjs');
async function tavla(fil, { mall = 'mall.json', layout = null, namn = 'Göran & Petra', text = {}, size = '50x70', utan = [], hires = false } = {}) {
  const t = B.templateSchema.parse(JSON.parse(fs.readFileSync(`${__dirname}/${mall}`)));
  const block = B.getActiveLayoutBlock(t, 'poster', layout).portrait; const hidden = Object.fromEntries(utan.map((id) => [id, true])); const lv = {};
  for (const l of block.layers) {
    if (l.type === 'starmap') lv[l.id] = { kind: 'starmap', dateISO: MOTE.dateISO, timeHHMM: MOTE.timeHHMM, center: [MOTE.lon, MOTE.lat], placeName: MOTE.plats, city: MOTE.plats, country: 'Sverige', showConstellations: l.defaults.showConstellations, showGrid: l.defaults.showGrid };
    if (l.type === 'text' && l.id === 'names') lv[l.id] = { kind: 'text', text: namn, overrideText: namn, font: l.defaults.font, fontSizePt: null, visible: true };
    if (l.type === 'text' && text[l.id]) lv[l.id] = { kind: 'text', text: text[l.id], overrideText: text[l.id], font: l.defaults.font, fontSizePt: null, visible: true };
  }
  const url = await B.renderTemplateSnapshot({ locale: 'sv', template: B.buildPrintableTemplate(t, 'poster', layout, 'portrait', hidden), orientation: 'portrait', size, productType: 'poster', layoutId: layout, layerValues: lv, livePosterBgColor: block.background.color, liveMapCenter: [0, 0], liveMapZoom: 1, liveMapStyleId: '', liveMapShape: 'rect', liveShowLabels: false, liveText: '', liveTextFont: 'Inter', liveTextVisible: false, hires });
  fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64')); return block;
}
module.exports = { tavla, MOTE, B };
if (require.main === module) (async () => { const { loadImage, createCanvas } = require('../dop/node_modules/@napi-rs/canvas'); const U = `${__dirname}/tavlor/`; fs.mkdirSync(U, { recursive: true });
  // hela tavlan, och samma tavla utan texterna och ramlinjen, så att de kan tonas in en i taget
  for (const [n, utan] of [['tavla', []], ['tavla-bar', ['names', 'dedication', 'datum', 'plats', 'keyline']]]) { const f = `${U}${n}.png`; await tavla(f, { utan, hires: true }); const im = await loadImage(f), c = createCanvas(2000, 2800), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 2000, 2800); fs.writeFileSync(f, c.toBuffer('image/png')); console.log(n, im.width, im.height); }
})();
