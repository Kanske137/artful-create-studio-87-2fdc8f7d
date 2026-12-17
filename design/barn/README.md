# Barntavlor – designutforskning (17 dec 2026)

Referenskod för designförslagen till bokstavsposter, namntavla och ABC-tavla. Ingår inte i appen (ligger utanför src). Bokstäver, mönster och djur ritas med canvas och ska flyttas in i editorns bokstavslager när Akram valt designer.

- lib.mjs: paletter, papper och korn
- letters.mjs: bokstav i rundat typsnitt med fem mönster (enfärgad, randig, prickig, blommig, akvarell) och ballong
- animals.mjs: nalle, kanin, räv, uggla, val, dinosaurie (sittande och tittar fram)
- designs.mjs: de tio förslagen
- sheet.mjs och blocks.mjs: kontaktark

Körs med Node och @napi-rs/canvas plus @fontsource-typsnitt (sökvägen /tmp/rtools i lib.mjs).
