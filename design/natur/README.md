# Naturtavlor – designutforskning (17 dec 2026)

Referenskod för designförslagen till naturspåret. Ingår inte i appen (ligger utanför src). Blommorna ritas med canvas i akvarell och tusch och ska flyttas in i editorn som ett eget lager när Akram valt designer.

- flowers.mjs: tolv födelseblommor (en per månad) med stjälk, blad och blomhuvud, i tre lägen: färg (akvarell), linjeteckning och vintage. `leafScale` krymper bladen i buketter.
- fodelseblommor.mjs: åtta förslag (bukett, rad med namn, krans, en blomma, vas, herbarium, linjeteckning, pressade blommor) och kontaktark.
- test-species.mjs: testark med alla arter (`node test-species.mjs color|line|vintage`).

Körs med Node och @napi-rs/canvas och samma hjälpfunktioner som barntavlorna (../barn/lib.mjs, ../barn/text.mjs). Kör med `BARN_SYSFONTS=1` och typsnitten installerade som systemtypsnitt, annars blir vikt och kursiv fel.

Månadslistan följer den vanliga engelska listan (januari snödroppe/nejlika … december järnek/narciss). En andra blomma per månad läggs till när motorn byggs.

## Faktaplansch med valfri art (17 dec)
- creatures.mjs: igelkott i profil (taggpäls som följer kroppens rundning) och påfågelöga (ovansida, undersida, linjeteckning).
- faktaplansch.mjs: åtta förslag där kunden väljer art och får bild, fakta och en egen rad: Faktaplansch, Skolplansch, Fältguide (blomningskalender), Minimal, Naturlig storlek (1:1 med linjal), Favoritdjuret (barnrum), Linjeteckning, Herbarieark. Fakta i förslagen kontrollerade mot NRM, Naturvårdsverket, SLU och Store norske leksikon.
- Gullvivan är fridlyst i hela landet (plockförbud i Halland, Skåne och Örebro län), så herbariearket visar blåklint.

## I editorn (17 dec, kväll)
Ritningarna (flowers, birds, fish, creatures) är flyttade till `src/lib/nature/draw/` (TypeScript, samma kod). Artlagret (`species`) ritar bilden, faktarutor, månadsrad, etikettkort, barnrummets ikoner och valvet; startmallen "Faktaplansch" har de åtta stilarna. Fakta och källor: `src/lib/nature/species.ts`. Bildernas yta mäts med `src/lib/nature/zz-measure.test.ts` (committas inte) och ligger i `bbox.ts`.
