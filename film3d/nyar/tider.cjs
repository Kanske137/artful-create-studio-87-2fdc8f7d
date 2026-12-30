// ordningen i filmen. Loopen: himlen (h) går in genom fönstret (r1), och filmen börjar vid r29 där kameran har stannat.
const N = { r: 72, v: 66, b: 60, j: 112, s: 130, h: 54 }, NR = 28; const DEL = [['A', 'r', NR + 1, N.r - NR], ['V', 'v', 1, N.v], ['B', 'b', 1, N.b], ['J', 'j', 1, N.j], ['S', 's', 1, N.s], ['H', 'h', 1, N.h], ['R', 'r', 1, NR]]; const P = {}; let n = 0; for (const [k, , , l] of DEL) { P[k] = n; n += l; } P.ALLT = n;
// S[q]: filmens bild för scenens bild 1. r räknas så att slutet (r1-r28) hänger ihop med himlen före.
const S = { r: P.R, v: P.V, b: P.B, j: P.J, s: P.S, h: P.H, ALLT: n }; module.exports = { N, NR, DEL, P, S, HIT: (P.S + 37) / 24 };
