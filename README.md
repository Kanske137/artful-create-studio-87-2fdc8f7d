# Utskrifter

Sidor som besökare kan skriva ut gratis.

## krysslista
"Vem är vid fågelbordet?", en krysslista i A4 till fågelräkningen Vinterfåglar inpå knuten.

- `krysslista.pdf` är den färdiga sidan.
- `ritar-faglarna.test.ts` och `kaja.ts` läggs i `src/lib/nature/` på main (byt namn till `zz-krysslista.test.ts` och `zz-kaja.ts`, checka inte in dem) och körs med `npx vitest run`. De ritar femton fåglar med butikens egen ritkod. Kajan finns bara här än så länge.
- `lista.py` sätter ihop sidan. Sökvägarna i filen pekar på arbetsytan där den gjordes.
