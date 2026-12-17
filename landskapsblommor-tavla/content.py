# Texter för Tavla med landskapsblomma: produkt, SEO, intro och FAQ på sv/en/da/fi/de/fr.
# Landskapen och blommornas namn kommer från editorns src/lib/nature/landskap.ts (landskap.json).
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
LOCALES = ["en", "da", "fi", "de", "fr"]
PRODUCT_TYPE = {
    "en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste",
    "de": "Personalisiertes Poster", "fr": "Affiche personnalisée",
}
LAND = json.load(open(os.path.join(HERE, "landskap.json"), encoding="utf-8"))
COLON = {"fr": "\u00A0:"}
KEEP_CASE = {"Norway spruce"}


def land_list(lang: str) -> str:
    out = []
    for l in LAND:
        f = l["flowerNames"][lang]
        latin = f == l["latin"]
        if not latin and lang != "de" and f not in KEEP_CASE:
            f = f[0].lower() + f[1:]
        if latin:
            f = l["latin"]
        out.append(f"{l['name']}{COLON.get(lang, ':')} {f}.")
    return " ".join(out)


TWO = {
    "sv": "Där ett landskap har två blommor visar vi den som står först i listan: ek för Blekinge, blåklocka för Dalarna, mosippa för Härjedalen och gran för Medelpad.",
    "en": "Where a province has two flowers, we show the first one listed: oak for Blekinge, harebell for Dalarna, spring pasqueflower for Härjedalen and Norway spruce for Medelpad.",
    "da": "Hvor et landskab har to blomster, viser vi den, der står først på listen: eg for Blekinge, liden klokke for Dalarna, vår-kobjælde for Härjedalen og rødgran for Medelpad.",
    "fi": "Kun maakunnalla on kaksi kukkaa, näytämme listan ensimmäisen: Blekingelle tammen, Dalarnalle kissankellon, Härjedalenille kangasvuokon ja Medelpadille kuusen.",
    "de": "Hat eine Provinz zwei Blumen, zeigen wir die zuerst genannte: Stieleiche für Blekinge, Rundblättrige Glockenblume für Dalarna, Frühlings-Kuhschelle für Härjedalen und Fichte für Medelpad.",
    "fr": "Lorsqu'une province a deux fleurs, nous montrons la première de la liste\u00A0: le chêne pour le Blekinge, la campanule pour la Dalécarlie (Dalarna), la pulsatille printanière pour le Härjedalen et l'épicéa pour le Medelpad.",
}

M = {
    "sv": {
        "title": "Tavla med landskapsblomma – Sveriges 25 landskap",
        "meta_title": "Landskapsblommor tavla – ditt landskaps blomma | Arthena",
        "meta_description": "Personlig tavla med ditt landskaps blomma i akvarell eller tusch. Välj bland Sveriges 25 landskap, lägg till namn och ort och se tavlan direkt.",
        "intro": "Ditt landskaps blomma som personlig tavla – välj bland Sveriges 25 landskap, i sex stilar och med egna rader.",
        "keyword": "landskapsblommor tavla",
        "body": (
            "<p>Gullvivan i Närke, kungsängsliljan i Uppland och prästkragen i Skåne. Varje landskap har sin blomma, och på tavlan med landskapsblomma blir ditt landskap en personlig tavla i akvarell och tusch. Du väljer landskap och stil, och blomman fylls i direkt med sitt svenska och latinska namn.</p>"
            "<h2>Sveriges 25 landskapsblommor</h2>"
            f"<p>{land_list('sv')} {TWO['sv']}</p>"
            "<h2>Sex stilar</h2>"
            "<p>Landskapsblomman visar blomman stort med landskapets namn under. Skolplansch ser ut som en gammal skolplansch med det latinska namnet, landskapsdjuret och landskapsfågeln. Två landskap låter två blommor korsa varandra, för paret med rötter i olika delar av landet. Linjeteckning är en ren tuschteckning med landskapets namn överst, och Hembygden sätter orten stort under blomman, med koordinaterna under. Våra rötter ställer upp till fyra landskap bredvid varandra med ett namn under varje, för familjens generationer.</p>"
            "<h2>Din egen text</h2>"
            "<p>Landskapets namn, blomman och det latinska namnet fyller editorn i när du väljer landskap, och de följer med när du byter stil. Rubriker, namn, orter och egna rader skriver du själv, till exempel Familjen Lind, Örebro, Mormors stuga, Leksand eller Här växte jag upp, och du ser hela tiden hur tavlan blir.</p>"
            "<h2>En present med rötter</h2>"
            "<p>Tavlan med landskapsblomma passar som inflyttningspresent, till födelsedagen, till den som har flyttat hemifrån och till paret som kommer från olika landskap. Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.</p>"
            "<p>Fler idéer hittar du under <a href=\"/collections/inflyttningspresenter\">Inflyttningspresenter</a>.</p>"
        ),
    },
    "en": {
        "title": "Swedish Province Flower Print – All 25 Provinces",
        "meta_title": "Swedish Province Flower Print – Your Province | Arthena",
        "meta_description": "A personal print with your Swedish province's flower in watercolour or ink. Choose from all 25 provinces, add names and a place and see it instantly.",
        "intro": "Your province's flower as a personal print – choose from Sweden's 25 provinces, in six styles and with your own lines.",
        "body": (
            "<p>Cowslip for Närke, snake's head fritillary for Uppland and oxeye daisy for Skåne. Every Swedish province has its own flower, and the province flower print turns yours into a personal piece in watercolour and ink. You choose the province and the style, and the flower is filled in straight away with its name and Latin name.</p>"
            "<h2>Sweden's 25 province flowers</h2>"
            f"<p>{land_list('en')} {TWO['en']}</p>"
            "<h2>Six styles</h2>"
            "<p>The province flower shows the flower large with the province name below. School chart looks like an old classroom chart with the Latin name, the province animal and the province bird. Two provinces shows two flowers with crossed stems, for a couple with roots in different parts of the country. Line drawing is a clean ink drawing with the province name at the top, and Home district sets the town in large type below the flower, with its coordinates underneath. Our roots lines up to four provinces side by side with a name under each, for the generations of a family.</p>"
            "<h2>Your own text</h2>"
            "<p>The editor fills in the province name, the flower and its Latin name when you choose a province, and they carry over when you switch style. Headings, names, places and your own lines are up to you, for example The Lind family, Örebro, Grandma's cottage, Leksand or Where I grew up, and you can see the finished design the whole time.</p>"
            "<h2>A gift with roots</h2>"
            "<p>The province flower print makes a lovely housewarming or birthday gift, for someone who has moved away from home or for a couple from different provinces. You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.</p>"
            "<p>More ideas are in our <a href=\"/en-eu/collections/inflyttningspresenter\">housewarming gifts</a>.</p>"
        ),
    },
    "da": {
        "title": "Plakat med landskabsblomst – Sveriges 25 landskaber",
        "meta_title": "Svensk landskabsblomst som plakat – dit landskab | Arthena",
        "meta_description": "Personlig plakat med dit svenske landskabs blomst i akvarel eller tusch. Vælg mellem Sveriges 25 landskaber, tilføj navne og sted, og se den med det samme.",
        "intro": "Dit landskabs blomst som personlig plakat – vælg mellem Sveriges 25 landskaber, i seks stilarter og med dine egne linjer.",
        "body": (
            "<p>Hulkravet kodriver for Närke, vibeæg for Uppland og hvid okseøje for Skåne. Hvert svensk landskab har sin blomst, og plakaten med landskabsblomst gør dit landskab til en personlig plakat i akvarel og tusch. Du vælger landskab og stilart, og blomsten udfyldes med det samme med sit navn og latinske navn.</p>"
            "<h2>Sveriges 25 landskabsblomster</h2>"
            f"<p>{land_list('da')} {TWO['da']}</p>"
            "<h2>Seks stilarter</h2>"
            "<p>Landskabsblomsten viser blomsten stort med landskabets navn under. Skoleplanche ligner en gammel skoleplanche med det latinske navn, landskabsdyret og landskabsfuglen. To landskaber lader to blomster krydse hinanden, til parret med rødder i forskellige dele af landet. Stregtegning er en ren tuschtegning med landskabets navn øverst, og Hjemstavnen sætter byen stort under blomsten med koordinaterne nedenunder. Vores rødder stiller op til fire landskaber side om side med et navn under hvert, til familiens generationer.</p>"
            "<h2>Din egen tekst</h2>"
            "<p>Landskabets navn, blomsten og det latinske navn udfylder editoren, når du vælger landskab, og de følger med, når du skifter stilart. Overskrifter, navne, steder og egne linjer skriver du selv, for eksempel Familien Lind, Örebro, Mormors sommerhus, Leksand eller Her voksede jeg op, og du ser hele tiden, hvordan plakaten bliver.</p>"
            "<h2>En gave med rødder</h2>"
            "<p>Plakaten med landskabsblomst er en fin indflytningsgave og fødselsdagsgave, til den, der er flyttet hjemmefra, og til parret fra hver sit landskab. Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.</p>"
            "<p>Flere idéer finder du i vores <a href=\"/da-dk/collections/inflyttningspresenter\">indflytningsgaver</a>.</p>"
        ),
    },
    "fi": {
        "title": "Maakuntakukkajuliste – Ruotsin 25 maakuntaa",
        "meta_title": "Ruotsin maakuntakukka julisteena – maakuntasi | Arthena",
        "meta_description": "Persoonallinen juliste, jossa on ruotsalaisen maakuntasi kukka vesiväreillä tai tussilla. Valitse 25 maakunnasta, lisää nimet ja paikka ja näe taulu heti.",
        "intro": "Maakuntasi kukka persoonallisena julisteena – valitse Ruotsin 25 maakunnasta, kuudessa tyylissä ja omilla riveilläsi.",
        "body": (
            "<p>Närken kevätesikko, Upplandin kirjopikarililja ja Skånen päivänkakkara. Jokaisella Ruotsin maakunnalla on oma kukkansa, ja maakuntakukkajuliste tekee sinun maakunnastasi persoonallisen taulun vesiväreillä ja tussilla. Valitset maakunnan ja tyylin, ja kukka ilmestyy heti tauluun nimensä ja tieteellisen nimensä kanssa.</p>"
            "<h2>Ruotsin 25 maakuntakukkaa</h2>"
            f"<p>{land_list('fi')} {TWO['fi']}</p>"
            "<h2>Kuusi tyyliä</h2>"
            "<p>Maakuntakukka näyttää kukan suurena ja maakunnan nimen sen alla. Koulutaulu muistuttaa vanhaa koulun opetustaulua, jossa on tieteellinen nimi, maakuntaeläin ja maakuntalintu. Kaksi maakuntaa näyttää kaksi kukkaa, joiden varret menevät ristiin, parille, jonka juuret ovat eri puolilla maata. Viivapiirros on pelkistetty tussipiirros, jossa maakunnan nimi on ylhäällä, ja Kotiseudussa paikkakunta on suurena kukan alla ja koordinaatit sen alla. Juuremme asettaa enintään neljä maakuntaa rinnakkain, jokaisen alla nimi, perheen sukupolville.</p>"
            "<h2>Oma tekstisi</h2>"
            "<p>Editori täyttää maakunnan nimen, kukan ja tieteellisen nimen, kun valitset maakunnan, ja ne säilyvät, kun vaihdat tyyliä. Otsikot, nimet, paikat ja omat rivit kirjoitat itse, esimerkiksi Perhe Lind, Örebro, Mummon mökki, Leksand tai Täällä kasvoin, ja näet koko ajan, millainen taulusta tulee.</p>"
            "<h2>Lahja, jolla on juuret</h2>"
            "<p>Maakuntakukkajuliste on kaunis tupaantuliais- tai syntymäpäivälahja, kotoa pois muuttaneelle tai parille, joka on kotoisin eri maakunnista. Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja taulu painetaan lähelläsi.</p>"
            "<p>Lisää ideoita löydät <a href=\"/fi-fi/collections/inflyttningspresenter\">tupaantuliaislahjoista</a>.</p>"
        ),
    },
    "de": {
        "title": "Poster mit schwedischer Provinzblume – alle 25 Provinzen",
        "meta_title": "Schwedische Provinzblume als Poster – deine Provinz | Arthena",
        "meta_description": "Persönliches Poster mit der Blume deiner schwedischen Provinz in Aquarell oder Tusche. Wähle aus allen 25 Provinzen und füge Namen und Ort hinzu.",
        "intro": "Die Blume deiner Provinz als persönliches Poster – wähle aus den 25 Provinzen Schwedens, in sechs Stilen und mit eigenen Zeilen.",
        "body": (
            "<p>Die Echte Schlüsselblume für Närke, die Schachbrettblume für Uppland und die Wiesen-Margerite für Schonen (Skåne). Jede schwedische Provinz hat ihre eigene Blume, und das Poster mit Provinzblume macht deine Provinz zu einem persönlichen Bild in Aquarell und Tusche. Du wählst Provinz und Stil, und die Blume wird sofort mit ihrem Namen und lateinischen Namen eingetragen.</p>"
            "<h2>Die 25 Provinzblumen Schwedens</h2>"
            f"<p>{land_list('de')} {TWO['de']}</p>"
            "<h2>Sechs Stile</h2>"
            "<p>Die Provinzblume zeigt die Blume groß mit dem Namen der Provinz darunter. Schulwandbild sieht aus wie eine alte Schulwandtafel mit dem lateinischen Namen, dem Provinztier und dem Provinzvogel. Zwei Provinzen zeigt zwei Blumen mit gekreuzten Stielen, für ein Paar mit Wurzeln in verschiedenen Teilen des Landes. Strichzeichnung ist eine klare Tuschezeichnung mit dem Namen der Provinz oben, und Die Heimat zeigt den Ort groß unter der Blume, darunter seine Koordinaten. Unsere Wurzeln stellt bis zu vier Provinzen nebeneinander, mit einem Namen unter jeder, für die Generationen einer Familie.</p>"
            "<h2>Dein eigener Text</h2>"
            "<p>Den Namen der Provinz, die Blume und den lateinischen Namen trägt der Editor ein, wenn du eine Provinz wählst, und sie bleiben erhalten, wenn du den Stil wechselst. Überschriften, Namen, Orte und eigene Zeilen schreibst du selbst, zum Beispiel Familie Lind, Örebro, Omas Häuschen, Leksand oder Hier bin ich aufgewachsen, und du siehst die ganze Zeit, wie dein Poster aussieht.</p>"
            "<h2>Ein Geschenk mit Wurzeln</h2>"
            "<p>Das Poster mit Provinzblume ist ein schönes Geschenk zum Einzug oder Geburtstag, für alle, die von zu Hause weggezogen sind, und für Paare aus verschiedenen Provinzen. Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.</p>"
            "<p>Mehr Ideen findest du in unseren <a href=\"/de-de/collections/inflyttningspresenter\">Geschenken zum Einzug</a>.</p>"
        ),
    },
    "fr": {
        "title": "Affiche fleur de province suédoise – les 25 provinces",
        "meta_title": "Fleur de province suédoise – affiche personnalisée | Arthena",
        "meta_description": "Une affiche personnalisée avec la fleur de votre province suédoise, à l'aquarelle ou à l'encre. Choisissez parmi les 25 provinces et ajoutez prénoms et lieu.",
        "intro": "La fleur de votre province en affiche personnalisée – choisissez parmi les 25 provinces de Suède, en six styles et avec vos propres lignes.",
        "body": (
            "<p>La primevère officinale pour le Närke, la fritillaire pintade pour l'Uppland et la marguerite pour la Scanie (Skåne). Chaque province suédoise a sa fleur, et l'affiche de la fleur de province transforme la vôtre en une affiche personnalisée à l'aquarelle et à l'encre. Vous choisissez la province et le style, et la fleur s'affiche aussitôt avec son nom et son nom latin.</p>"
            "<h2>Les 25 fleurs des provinces de Suède</h2>"
            f"<p>{land_list('fr')} {TWO['fr']}</p>"
            "<h2>Six styles</h2>"
            "<p>La fleur de la province montre la fleur en grand avec le nom de la province en dessous. Planche scolaire ressemble à une ancienne planche d'école avec le nom latin, l'animal et l'oiseau emblèmes de la province. Deux provinces montre deux fleurs aux tiges croisées, pour un couple aux racines dans deux régions du pays. Dessin au trait est un dessin épuré à l'encre avec le nom de la province en haut, et Le pays natal affiche la ville en grand sous la fleur, avec ses coordonnées en dessous. Nos racines aligne jusqu'à quatre provinces côte à côte avec un prénom sous chacune, pour les générations d'une famille.</p>"
            "<h2>Votre propre texte</h2>"
            "<p>L'éditeur remplit le nom de la province, la fleur et son nom latin lorsque vous choisissez une province, et ils sont conservés quand vous changez de style. Les titres, prénoms, lieux et lignes personnelles sont à écrire vous-même, par exemple La famille Lind, Örebro, La maison de mamie, Leksand ou C'est ici que j'ai grandi, et vous voyez le résultat à tout moment.</p>"
            "<h2>Un cadeau avec des racines</h2>"
            "<p>L'affiche de la fleur de province est un joli cadeau de crémaillère ou d'anniversaire, pour celui ou celle qui a quitté sa région ou pour un couple venu de deux provinces. Vous choisissez affiche, toile, poster métal ou plexiglas en plusieurs formats, avec ou sans cadre, et l'affiche est imprimée près de chez vous.</p>"
            "<p>Retrouvez d'autres idées dans nos <a href=\"/fr-fr/collections/inflyttningspresenter\">cadeaux de crémaillère</a>.</p>"
        ),
    },
}

STYLE_DIFF = {
    "sv": "Landskapsblomman, Linjeteckning och Hembygden visar ett landskaps blomma stort, med landskapets namn, blommans latinska namn eller orten och koordinaterna. Skolplansch är en gammal skolplansch med landskapsdjuret och landskapsfågeln. Två landskap och Våra rötter visar två eller upp till fyra landskap med namn. Du kan byta stil när som helst i editorn, och landskapen följer med.",
    "en": "The province flower, Line drawing and Home district show one province's flower large, with the province name, the Latin name or the town and its coordinates. School chart is an old classroom chart with the province animal and the province bird. Two provinces and Our roots show two or up to four provinces with names. You can switch style at any time in the editor, and the provinces come along.",
    "da": "Landskabsblomsten, Stregtegning og Hjemstavnen viser ét landskabs blomst stort, med landskabets navn, det latinske navn eller byen og koordinaterne. Skoleplanche er en gammel skoleplanche med landskabsdyret og landskabsfuglen. To landskaber og Vores rødder viser to eller op til fire landskaber med navne. Du kan skifte stilart når som helst i editoren, og landskaberne følger med.",
    "fi": "Maakuntakukka, Viivapiirros ja Kotiseutu näyttävät yhden maakunnan kukan suurena, maakunnan nimen, tieteellisen nimen tai paikkakunnan ja koordinaattien kanssa. Koulutaulu on vanha opetustaulu, jossa on maakuntaeläin ja maakuntalintu. Kaksi maakuntaa ja Juuremme näyttävät kaksi tai enintään neljä maakuntaa nimineen. Voit vaihtaa tyyliä editorissa milloin tahansa, ja maakunnat säilyvät.",
    "de": "Die Provinzblume, Strichzeichnung und Die Heimat zeigen die Blume einer Provinz groß, mit dem Namen der Provinz, dem lateinischen Namen oder dem Ort und seinen Koordinaten. Schulwandbild ist eine alte Schulwandtafel mit Provinztier und Provinzvogel. Zwei Provinzen und Unsere Wurzeln zeigen zwei oder bis zu vier Provinzen mit Namen. Du kannst den Stil im Editor jederzeit wechseln, und die Provinzen bleiben erhalten.",
    "fr": "La fleur de la province, Dessin au trait et Le pays natal montrent en grand la fleur d'une province, avec son nom, le nom latin ou la ville et ses coordonnées. Planche scolaire est une ancienne planche d'école avec l'animal et l'oiseau emblèmes. Deux provinces et Nos racines montrent deux provinces, ou jusqu'à quatre, avec des prénoms. Vous pouvez changer de style à tout moment dans l'éditeur, et les provinces sont conservées.",
}

FAQ = [
    ("faq-landskap-blommor", {
        "sv": ("Vilka landskapsblommor finns?", f"Alla Sveriges 25 landskap finns med, från Blekinge till Östergötland. I editorn väljer du landskap i en lista där varje landskap står med sin blomma, och hela listan finns också i produktbeskrivningen. {TWO['sv']}"),
        "en": ("Which province flowers are included?", f"All 25 Swedish provinces are included, from Blekinge to Östergötland. In the editor you choose the province from a list that shows each province with its flower, and the full list is also in the product description. {TWO['en']}"),
        "da": ("Hvilke landskabsblomster findes der?", f"Alle Sveriges 25 landskaber er med, fra Blekinge til Östergötland. I editoren vælger du landskab på en liste, hvor hvert landskab står med sin blomst, og hele listen står også i produktbeskrivelsen. {TWO['da']}"),
        "fi": ("Mitkä maakuntakukat on mukana?", f"Kaikki Ruotsin 25 maakuntaa ovat mukana, Blekingestä Östergötlandiin. Editorissa valitset maakunnan listasta, jossa jokaisen maakunnan kohdalla on sen kukka, ja koko lista on myös tuotekuvauksessa. {TWO['fi']}"),
        "de": ("Welche Provinzblumen gibt es?", f"Alle 25 schwedischen Provinzen sind dabei, von Blekinge bis Östergötland. Im Editor wählst du die Provinz aus einer Liste, in der jede Provinz mit ihrer Blume steht, und die ganze Liste findest du auch in der Produktbeschreibung. {TWO['de']}"),
        "fr": ("Quelles fleurs de province sont disponibles\u00A0?", f"Les 25 provinces suédoises sont disponibles, du Blekinge à l'Östergötland. Dans l'éditeur, vous choisissez la province dans une liste qui indique la fleur de chacune, et la liste complète figure aussi dans la description du produit. {TWO['fr']}"),
    }),
    ("faq-landskap-djur", {
        "sv": ("Står landskapsdjuret och landskapsfågeln på tavlan?", "I stilen Skolplansch står landskapsdjuret och landskapsfågeln under blomman, till exempel havsörn för Uppland och kronhjort och röd glada för Skåne. Djuren och fåglarna är inte ritade på tavlan; det är landskapets blomma som syns."),
        "en": ("Are the province animal and bird on the print?", "In the School chart style the province animal and the province bird are named under the flower, for example white-tailed eagle for Uppland and red deer and red kite for Skåne. The animals and birds aren't drawn on the print; it's the province flower that's shown."),
        "da": ("Står landskabsdyret og landskabsfuglen på plakaten?", "I stilarten Skoleplanche står landskabsdyret og landskabsfuglen under blomsten, for eksempel havørn for Uppland og krondyr og rød glente for Skåne. Dyrene og fuglene er ikke tegnet på plakaten; det er landskabets blomst, der vises."),
        "fi": ("Onko maakuntaeläin ja maakuntalintu taulussa?", "Koulutaulu-tyylissä maakuntaeläin ja maakuntalintu mainitaan kukan alla, esimerkiksi merikotka Upplandille sekä saksanhirvi ja isohaarahaukka Skånelle. Eläimiä ja lintuja ei ole piirretty tauluun; taulussa näkyy maakunnan kukka."),
        "de": ("Stehen Provinztier und Provinzvogel auf dem Poster?", "Im Stil Schulwandbild stehen Provinztier und Provinzvogel unter der Blume, zum Beispiel Seeadler für Uppland sowie Rothirsch und Rotmilan für Skåne. Tiere und Vögel sind nicht gezeichnet; zu sehen ist die Blume der Provinz."),
        "fr": ("L'animal et l'oiseau de la province figurent-ils sur l'affiche\u00A0?", "Dans le style Planche scolaire, l'animal et l'oiseau emblèmes de la province sont nommés sous la fleur, par exemple le pygargue à queue blanche pour l'Uppland, le cerf élaphe et le milan royal pour la Scanie (Skåne). Les animaux et les oiseaux ne sont pas dessinés\u00A0; c'est la fleur de la province qui est représentée."),
    }),
    ("faq-landskap-flera", {
        "sv": ("Kan jag ha flera landskap på samma tavla?", "Ja. Två landskap visar två blommor som korsar varandra med era namn, och Våra rötter visar upp till fyra landskap bredvid varandra med ett namn under varje, till exempel tre generationer. Övriga stilar visar ett landskap."),
        "en": ("Can I have several provinces on one print?", "Yes. Two provinces shows two flowers with crossed stems and your names, and Our roots shows up to four provinces side by side with a name under each, for example three generations. The other styles show one province."),
        "da": ("Kan jeg have flere landskaber på samme plakat?", "Ja. To landskaber viser to blomster, der krydser hinanden, med jeres navne, og Vores rødder viser op til fire landskaber side om side med et navn under hvert, for eksempel tre generationer. De øvrige stilarter viser ét landskab."),
        "fi": ("Voiko samassa taulussa olla useita maakuntia?", "Kyllä. Kaksi maakuntaa näyttää kaksi kukkaa nimienne kanssa niin, että varret menevät ristiin, ja Juuremme näyttää enintään neljä maakuntaa rinnakkain, jokaisen alla nimi, esimerkiksi kolme sukupolvea. Muut tyylit näyttävät yhden maakunnan."),
        "de": ("Kann ich mehrere Provinzen auf einem Poster haben?", "Ja. Zwei Provinzen zeigt zwei Blumen mit gekreuzten Stielen und euren Namen, und Unsere Wurzeln zeigt bis zu vier Provinzen nebeneinander mit einem Namen unter jeder, zum Beispiel drei Generationen. Die übrigen Stile zeigen eine Provinz."),
        "fr": ("Puis-je avoir plusieurs provinces sur la même affiche\u00A0?", "Oui. Deux provinces montre deux fleurs aux tiges croisées avec vos prénoms, et Nos racines montre jusqu'à quatre provinces côte à côte avec un prénom sous chacune, par exemple trois générations. Les autres styles montrent une seule province."),
    }),
    ("faq-landskap-stilar", {
        "sv": ("Vad skiljer stilarna åt?", STYLE_DIFF["sv"]),
        "en": ("What's the difference between the styles?", STYLE_DIFF["en"]),
        "da": ("Hvad er forskellen på stilarterne?", STYLE_DIFF["da"]),
        "fi": ("Mitä eroa tyyleillä on?", STYLE_DIFF["fi"]),
        "de": ("Was unterscheidet die Stile?", STYLE_DIFF["de"]),
        "fr": ("Quelle est la différence entre les styles\u00A0?", STYLE_DIFF["fr"]),
    }),
    ("faq-landskap-texter", {
        "sv": ("Vilka texter kan jag ändra?", "Landskapets namn, blomman och det latinska namnet fylls i automatiskt när du väljer landskap, så att de alltid stämmer. Blommornas namn följer butikens språk, och landskapens namn står på svenska. Rubriker, namn, orter och egna rader skriver du själv, och du kan dölja dem om du vill ha tavlan helt ren."),
        "en": ("Which texts can I change?", "The province name, the flower and its Latin name are filled in automatically when you choose a province, so they're always correct. The flower names follow the language of the shop, and the province names are in Swedish. Headings, names, places and your own lines are yours to write, and you can hide them if you'd like a completely clean print."),
        "da": ("Hvilke tekster kan jeg ændre?", "Landskabets navn, blomsten og det latinske navn udfyldes automatisk, når du vælger landskab, så de altid passer. Blomsternes navne følger butikkens sprog, og landskabernes navne står på svensk. Overskrifter, navne, steder og egne linjer skriver du selv, og du kan skjule dem, hvis du vil have plakaten helt ren."),
        "fi": ("Mitä tekstejä voin muuttaa?", "Maakunnan nimi, kukka ja tieteellinen nimi täyttyvät automaattisesti, kun valitset maakunnan, joten ne ovat aina oikein. Kukkien nimet ovat kaupan kielellä, ja maakuntien nimet ovat ruotsiksi. Otsikot, nimet, paikat ja omat rivit kirjoitat itse, ja voit piilottaa ne, jos haluat taulusta täysin pelkistetyn."),
        "de": ("Welche Texte kann ich ändern?", "Name der Provinz, Blume und lateinischer Name werden automatisch eingetragen, wenn du eine Provinz wählst, damit sie immer stimmen. Die Namen der Blumen folgen der Sprache des Shops, die Namen der Provinzen stehen auf Schwedisch. Überschriften, Namen, Orte und eigene Zeilen schreibst du selbst, und du kannst sie ausblenden, wenn du ein ganz schlichtes Poster möchtest."),
        "fr": ("Quels textes puis-je modifier\u00A0?", "Le nom de la province, la fleur et son nom latin se remplissent automatiquement lorsque vous choisissez une province, pour qu'ils soient toujours exacts. Le nom des fleurs suit la langue de la boutique, et le nom des provinces reste en suédois. Les titres, prénoms, lieux et lignes personnelles sont à écrire vous-même, et vous pouvez les masquer si vous préférez une affiche épurée."),
    }),
]


def rich(text: str) -> str:
    return json.dumps({"type": "root", "children": [{"type": "paragraph", "children": [{"type": "text", "value": text}]}]}, ensure_ascii=False)


if __name__ == "__main__":
    for l, c in M.items():
        print(l, len(c["title"]), len(c["meta_title"]), len(c["meta_description"]), len(c["intro"]), len(c["body"]))
    print(land_list("sv"))
    print(land_list("da"))
