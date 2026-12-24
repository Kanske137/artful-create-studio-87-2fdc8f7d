# Bloggartiklarna om de nya produkterna

- `artiklar/*.py`: texterna på alla språk, en modul per artikel. Upplägget beskrivs överst i `bygg.py`.
- `bygg.py <modul>`: kontrollerar att språken har samma upplägg och skriver HTML till `ut/`.
- `gora.py <modul> skapa [boka]` och `gora.py <modul> oversatt <artikel-id>`: skriver ut anropen till Shopify.
- `valentin/`: uppdateringen av Alla hjärtans dag-present, inlagd 24 december 2026 (`bygg_valentin.py`, sedan `anrop.py`).
- `bilder/`: omslagen och de inramade tavlorna. Bilderna ligger i grenen `product-images-blogg`.

| Artikel | Id | Publicerad | Språk |
| --- | --- | --- | --- |
| Present till 1-åring | 616563179866 | 24 december 2026 | sv fi da de fr |
| Fåglar vid fågelbordet | 616563245402 | 24 december 2026 | sv fi da |
| Examenspresent till sjuksköterska | 616563278170 | 24 december 2026 | sv da de fr |
| Månadsblommor | 616563310938 | 24 december 2026 | sv fi da |
| Present till mormor och farmor | 616563343706 | 24 december 2026 | sv da de fr |

Kategorierna Barnrumstavlor, Djurtavlor, Natur & vetenskap, Present till sjuksköterska och läkare
och Mors dag-present länkar till var sin artikel, bara på språken där artikeln finns.
