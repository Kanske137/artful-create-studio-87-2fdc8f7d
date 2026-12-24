# Födelsetavlan i skala 1:1: linjeteckningen (24 december 2026)

- `ritning/`: källan till barnet i linje. `export.ts`, `kontur.py` och `gen.ts` körs i den ordningen
  och skriver `src/lib/birth/line-art-data.ts` i editorns repo. Ändra teckningen här, inte i den filen.
- `ritning/render-affischer.test.ts.txt`: tillfälligt testverktyg som ritar affischer med tryckkoden.
  Läggs i editorns `src/lib/birth/` som `zz-…test.ts` och körs med `JOBS_FILE=<fil>`. Committas aldrig där.
- `bildjobb.py`: affischerna till produktbilderna. `produktbilder.py`: ramar och ark, 2000×2000.
  Färdiga bilder: grenen `product-images-fodelsetavla`.
- `texter.py`: produkttexten, metabeskrivningen, introt, tvillingfrågan och alt-texterna på sex språk.
