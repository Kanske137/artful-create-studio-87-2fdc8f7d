# Naturtavlor – designutforskning (17 dec 2026)

Referenskod för designförslagen till naturspåret. Ingår inte i appen (ligger utanför src). Blommorna ritas med canvas i akvarell och tusch och ska flyttas in i editorn som ett eget lager när Akram valt designer.

- flowers.mjs: tolv födelseblommor (en per månad) med stjälk, blad och blomhuvud, i tre lägen: färg (akvarell), linjeteckning och vintage. `leafScale` krymper bladen i buketter.
- fodelseblommor.mjs: åtta förslag (bukett, rad med namn, krans, en blomma, vas, herbarium, linjeteckning, pressade blommor) och kontaktark.
- test-species.mjs: testark med alla arter (`node test-species.mjs color|line|vintage`).

Körs med Node och @napi-rs/canvas och samma hjälpfunktioner som barntavlorna (../barn/lib.mjs, ../barn/text.mjs). Kör med `BARN_SYSFONTS=1` och typsnitten installerade som systemtypsnitt, annars blir vikt och kursiv fel.

Månadslistan följer den vanliga engelska listan (januari snödroppe/nejlika … december järnek/narciss). En andra blomma per månad läggs till när motorn byggs.
