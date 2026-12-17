# shop-scripts

Hjälpskript för Shopify-texter, priser och översättningar (inte en del av editorn).

## artsidor/
Artsidorna för Faktaplanschen (räv, älg, uggla, rådjur, igelkott, fjäril, gädda, ekorre).
- alias_content.py: titel, SEO, intro och beskrivning på sv, en, da, fi, de och fr. Fakta och rolig fakta kommer från editorns species.ts (dumpad till alias-species.json).
- build_alias.py update <art> <produkt-gid>: payload till productUpdate (svenska texter, bilder, metafält).
- build_alias.py tr <art> <produkt-gid> <intro-metafält-gid>: översättningar till translationsRegister. Shopify lägger radbrytningar i <ul>, så body_html-digesten ska hämtas med translatableResource (eller räknas på den normaliserade svenska texten).

## faktaplansch/
Faktaplansch med valfri art (grundprodukten): texter, FAQ, översättningar och prislistor.
- prices.tsv: fasta priser per varianttitel (DKK, EUR FI, EUR DE, EUR FR), samma som resten av sortimentet.
- build_pl.py: läser variants.txt (id<TAB>titel, numeriska id) och skriver payloads till priceListFixedPricesAdd.

Prislistor: DK 31981502810, FI 31981535578, DE 32003031386, FR 32003064154.
