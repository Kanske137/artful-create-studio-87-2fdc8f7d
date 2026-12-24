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

## fodelseblommor/
Tavla med födelseblommor (produkt 11117314343258, handle fodelseblommor), dubblerad från Faktaplanschen 17 dec 2026.
- content.py: titel, SEO, intro, beskrivning och fem FAQ på sv, en, da, fi, de och fr. Blommornas namn från editorns birth-flowers.ts, månaderna från Intl (months.json).
- build_payloads.py faq | update <produkt-gid> <FAQ-gid x5>: FAQ-metaobjekt och productUpdate (texter, metafält, kollektioner, bilder från grenen product-images-blommor).
- build_pl.py: fasta priser i DK, FI, DE och FR (variants.txt, priser från faktaplansch/prices.tsv).
- build_tr.py <locale>: översättningar med digester från Shopify (digests hämtas med translatableResourcesByIds).
- mockup_blommor.py: produktbilderna från tryckrenderarens bilder (SEED_HIRES=1).

## landskapsblommor-tavla/
Tavla med landskapsblomma (produkt 11117429490010, handle landskapsblommor-tavla), dubblerad från Faktaplanschen 17 dec 2026.
- content.py: titel, SEO, intro, beskrivning (alla 25 landskap med blomma) och fem FAQ på sv, en, da, fi, de och fr. Landskapen, blommorna, djuren och fåglarna från editorns landskap.ts (dumpad till landskap.json).
- build_payloads.py faq | update <produkt-gid> <FAQ-gid x5>: FAQ-metaobjekt och productUpdate (texter, metafält, kollektioner, bilder från grenen product-images-landskap). Taggen inflyttning ger den smarta kollektionen Inflyttningspresenter.
- build_pl.py: fasta priser i DK, FI, DE och FR (variants.txt, priser från faktaplansch/prices.tsv).
- build_tr.py <locale>: översättningar med digester från Shopify (digests hämtas med translatableResourcesByIds).
- mockup_landskap.py: produktbilderna från tryckrenderarens bilder (SEED_HIRES=1) och planschen med alla 25 landskap.

## fangsttavla/
Fisktavla med din fångst (produkt 11117506167130, handle fisktavla), dubblerad från Faktaplanschen 17 dec 2026.
- content.py: titel, SEO, intro, beskrivning och fem FAQ på sv, en, da, fi, de och fr. Fiskarnas namn som i editorns catch.ts (tretton fiskar).
- build_payloads.py faq | update <produkt-gid> <FAQ-gid x5>: FAQ-metaobjekt och productUpdate (texter, metafält, kollektioner, bilder från grenen product-images-fangst). Brödsmulan går till Sporttavlor (Sport → Fiske), och Fars dag är presenttillfälle.
- build_pl.py: fasta priser i DK, FI, DE och FR (variants.txt, priser från faktaplansch/prices.tsv).
- build_tr.py <locale>: översättningar med digester från Shopify (digests hämtas med translatableResourcesByIds).
- mockup_fangst.py: produktbilderna från tryckrenderarens bilder (SEED_HIRES=1), karpen och planschen med alla tretton fiskar.

## fagelplansch/
Fågelplansch med svenska fåglar (produkt 11117586121050, handle fagelplansch), dubblerad från Faktaplanschen 17 dec 2026.
- content.py: titel, SEO, intro, beskrivning (alla tjugo fåglar i bokstavsordning på varje språk) och fem FAQ på sv, en, da, fi, de och fr. Fåglarnas namn från editorns garden-birds.ts (dumpad till birds.json).
- build_payloads.py faq | update <produkt-gid> <FAQ-gid x5>: FAQ-metaobjekt och productUpdate (texter, metafält, kollektioner, bilder från grenen product-images-fagel). Taggen inflyttning ger den smarta kollektionen Inflyttningspresenter.
- build_pl.py: fasta priser i DK, FI, DE och FR (variants.txt, priser från faktaplansch/prices.tsv).
- build_tr.py <locale>: översättningar med digester från Shopify (digests hämtas med translatableResourcesByIds).
- mockup_fagel.py [x0 y0 sida]: produktbilderna från tryckrenderarens bilder (SEED_HIRES=1), planschen med alla tjugo fåglar och detaljbilden.

## anatomi/
Anatomispåret: sju produkter dubblerade från Faktaplanschen 22 dec 2026 (id i ids.md): Anatomisk plansch, Röntgentavla, Iristavla, Hjärtslag tavla, Mammas hjärta och pappas hjärna, Examenstavla och Disputationstavla.
- content.py: titel, SEO, intro, beskrivning, taggar, kollektioner, presenttillfällen, bilder med alt-texter och 28 FAQ på sv, en, da, fi, de och fr.
- build_payloads.py update: productUpdate per produkt (texter, metafält, kollektioner, bilder från grenen product-images-anatomi).
- build_payloads.py prices: fasta priser i DK, FI, DE och FR i en mutation per produkt. Dokumentet får vara högst 16 384 tecken, så priserna skickas som variabler.
- build_tr.py <locale>: översättningar med digester från Shopify (digests.json hämtas med translatableResourcesByIds), två anrop per språk.
- mockup_anatomi.py och jobs.json: produktbilderna från tryckrenderarens bilder (zz-anatomy-prod-render).

## orebro-tavla/
Örebro tavla med Svampen eller Örebro slott (produkt 11128093049178, handle orebro-tavla), dubblerad från Faktaplanschen 23 dec 2026. Mönstret för nästa städer.
- content.py: titel, SEO, intro, beskrivning, bilder med alt-texter och fyra FAQ på sv, en, da, fi och de. Franska saknas med flit: platser säljs inte i Frankrike.
- build_payloads.py update: productUpdate (texter, metafält, kollektioner, bilder från grenen product-images-platser). Taggen inflyttning ger den smarta kollektionen Inflyttningspresenter.
- build_payloads.py prices: fasta priser i DK, FI och DE i en mutation (variants.json, priser från faktaplansch/prices.tsv).
- build_tr.py <locale>: översättningar med digester från Shopify (digests.json), ett anrop per språk.
- mockup_platser.py: produktbilderna från tryckrenderarens bilder (SEED_HIRES=1).

## kategorier/
De sju nya kategorierna (24 dec 2026): text, SEO, bild och vanliga frågor på sex språk.

## presenter/
Sidan Presenter (160517063002) på sex språk. ut/ är det innehåll som ligger live sedan 24 dec 2026.

## tema-2027/
Källfilerna till livetemat 195667034458 (publicerat 24 dec 2026).
- bygg.py: läser de ursprungliga filerna ur org/ och skriver de ändrade till ny/ (menyn med åtta flikar, startsidan, produktsidans länkar till editorn). Mapparna ligger bara i arbetsmiljön; filerna här är resultatet.
- Produkter som inte säljs på alla marknader har taggen ej-alla-marknader. Menyn döljer dem där de inte är publicerade (all_products svarar tomt). grandchildlink.object är aldrig tomt för en sådan produkt, så det går inte att använda.
- Menytitlarna översätts i locales (objektet arthena_meny), inte i Shopifys översättningar.

## blogg/
Underlag till bloggstrategin (24 dec 2026): sökvolymer ur Google Keyword Planner för Sverige och Tyskland, och matrisen med ämnen, länder och valda språk.
