import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire('/home/claude/artful-create-studio-87-2fdc8f7d/package.json');
const esbuild = require('esbuild');
await esbuild.build({ entryPoints: ['/home/claude/artful-create-studio-87-2fdc8f7d/src/lib/elements/spell.ts'], bundle: true, format: 'esm', outfile: '/tmp/spell.mjs', logLevel: 'error' });
const { spellWithElements } = await import('/tmp/spell.mjs');
const src = readFileSync('/home/claude/utat/namn/body.html', 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
// plocka ut data och delningen ur sidans skript
const data = src.match(/var AMNEN = '([^']*)'/)[1];
const AMNEN = data.split(';').map((r, i) => { const d = r.split('|'); return { z: i + 1, t: d[0], n: d[1], m: d[2], g: d[3] }; });
const TECKEN = {}; AMNEN.forEach(a => { TECKEN[a.t.toLowerCase()] = a; });
const fn = src.match(/function dela\(ord\) \{[\s\S]*?\nreturn ut\.slice\(0, 12\);\n\}/)[0];
const dela = new Function('TECKEN', fn + '; return dela;')(TECKEN);
const namn = readFileSync('/home/claude/utat/namn/testlista.txt', 'utf8').match(/'''([\s\S]*)'''/)[1].split(/\s+/);
const kom = readFileSync('/home/claude/utat/namn/kommuner.txt', 'utf8').split(',').map(s => s.trim()).filter(k => !/[\s-]/.test(k));
const slump = Array.from({ length: 3000 }, (_, k) => { let s = ''; let x = k * 2654435761 >>> 0; const L = 1 + x % 11; for (let i = 0; i < L; i++) { x = (x * 1103515245 + 12345) >>> 0; s += 'abcdefghijklmnopqrstuvwxyzåäö'[(x >>> 8) % 29]; } return s; });
let fel = 0, n = 0;
for (const o of [...namn, ...kom, ...slump]) {
  const a = dela(o), b = spellWithElements(o); n++;
  const sa = a[0].map(x => typeof x === 'string' ? '(' + x.toLowerCase() + ')' : x.t).join('-');
  const sb = b.tokens.map(t => t.kind === 'element' ? t.element.symbol : '(' + t.text.toLowerCase() + ')').join('-');
  if (sa !== sb || a.length !== b.alternatives) { if (fel++ < 8) console.log(o, sa, sb, a.length, b.alternatives); }
}
console.log('jämförda', n, 'olika', fel, 'ämnen', AMNEN.length);
