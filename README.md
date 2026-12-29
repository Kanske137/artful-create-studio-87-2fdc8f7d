# Utskrifter

Sidor som besökare kan skriva ut gratis.

## krysslista
"Vem är vid fågelbordet?", en krysslista i A4 till fågelräkningen Vinterfåglar inpå knuten.

- De färdiga sidorna: `krysslista-faglar-vid-fagelbordet.pdf` (svenska), `afkrydsningsliste-fugle-ved-foderbraettet.pdf` (danska) och `rastituslista-lintulaudan-linnut.pdf` (finska). Bilderna med samma namn visar listan i bruk och ligger i guiden.
- `ritar-faglarna.test.ts` och `kaja.ts` läggs i `src/lib/nature/` på main (byt namn till `zz-krysslista.test.ts` och `zz-kaja.ts`, checka inte in dem) och körs med `npx vitest run`. De ritar femton fåglar med butikens egen ritkod. Kajan finns bara här än så länge.
- `lista.py` sätter ihop sidan (`python3 lista.py sv|da|fi`) och `forhand.py` gör bilderna. Sökvägarna i filerna pekar på arbetsytan där de gjordes.
