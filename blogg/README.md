# Bloggartiklarna om de nya produkterna

- `artiklar/*.py`: texterna på alla språk, en modul per artikel. Upplägget beskrivs överst i `bygg.py`.
- `bygg.py <modul>`: kontrollerar att språken har samma upplägg och skriver HTML till `ut/`.
- `gora.py <modul> skapa [boka]` och `gora.py <modul> oversatt <artikel-id>`: skriver ut anropen till Shopify.
- `valentin/`: uppdateringen av Alla hjärtans dag-present, körs 5 januari 2027 (`bygg_valentin.py`, sedan `anrop.py`).
- `bilder/`: omslagen och de inramade tavlorna. Bilderna ligger i grenen `product-images-blogg`.

| Artikel | Id | Går ut | Språk |
| --- | --- | --- | --- |
| Present till 1-åring | 616563179866 | När Akram har läst den, plan 28 december 2026 | sv fi da de fr |
| Fåglar vid fågelbordet | 616563245402 | 4 januari 2027 | sv fi da |
| Examenspresent till sjuksköterska | 616563278170 | 11 januari 2027 | sv da de fr |
| Månadsblommor | 616563310938 | 25 januari 2027 | sv fi da |
| Present till mormor och farmor | 616563343706 | 8 februari 2027 | sv da de fr |
