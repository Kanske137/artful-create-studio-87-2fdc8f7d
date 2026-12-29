// Görans tavla i tre lägen för övergången: bara linjen, och färdig. Ritad med butikens kod.
const fs = require('fs'); const { rita } = require('../tavla/tavla.cjs'); const falt = { runnerName: 'Göran', city: 'Personbästa' };
fs.writeFileSync('linje.png', rita(1500, { falt, text: 0 }).c.toBuffer('image/png')); fs.writeFileSync('hel.png', rita(1500, { falt }).c.toBuffer('image/png'));
