# Texter för Fisktavla med din fångst (Fångsttavlan): produkt, SEO, intro och
# FAQ på sv/en/da/fi/de/fr. Fiskarnas namn är desamma som i editorns
# src/lib/nature/catch.ts.
import json

LOCALES = ["en", "da", "fi", "de", "fr"]
PRODUCT_TYPE = {
    "en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste",
    "de": "Personalisiertes Poster", "fr": "Affiche personnalisée",
}

FISH = {
    "sv": "gädda, abborre, gös, öring, havsöring, regnbåge, lax, röding, harr, karp, mal, torsk och makrill",
    "en": "pike, perch, zander, brown trout, sea trout, rainbow trout, Atlantic salmon, Arctic char, grayling, common carp, wels catfish, cod and mackerel",
    "da": "gedde, aborre, sandart, ørred, havørred, regnbueørred, laks, fjeldørred, stalling, karpe, malle, torsk og makrel",
    "fi": "hauki, ahven, kuha, taimen, meritaimen, kirjolohi, lohi, nieriä, harjus, karppi, monni, turska ja makrilli",
    "de": "Hecht, Flussbarsch, Zander, Forelle, Meerforelle, Regenbogenforelle, Lachs, Seesaibling, Äsche, Karpfen, Wels, Dorsch und Makrele",
    "fr": "brochet, perche, sandre, truite commune, truite de mer, truite arc-en-ciel, saumon atlantique, omble chevalier, ombre commun, carpe commune, silure glane, morue et maquereau",
}

M = {
    "sv": {
        "title": "Fisktavla med din fångst – vikt, längd och plats",
        "meta_title": "Fisktavla med din fångst – personlig fiskplansch | Arthena",
        "meta_description": "Personlig fisktavla med din fångst: välj bland 13 fiskar och fyll i vikt, längd, plats och datum. En present till den som fiskar.",
        "intro": "Din fångst som personlig tavla – välj bland tretton fiskar, i fem stilar och med vikt, längd, plats och datum.",
        "keyword": "fisktavla",
        "body": (
            "<p>Gäddan från Vänern, abborren som Noah drog upp vid bryggan eller karpen som tog en hel sommarkväll. På fisktavlan blir fångsten en personlig tavla i akvarell och tusch, med fiskens namn, vikt, längd, plats och datum. Du väljer fisk och stil, fyller i måtten och ser tavlan direkt.</p>"
            "<h2>Tretton fiskar</h2>"
            f"<p>Du väljer bland {FISH['sv']}. Varje fisk är tecknad med sina kännetecken, som gäddans ljusa fläckar, abborrens ränder, harrens segelfena och karpens skäggtömmar, och det latinska namnet fylls i automatiskt.</p>"
            "<h2>Fem stilar</h2>"
            "<p>Fångsten visar fisken stort med en rubrik som Eriks gädda och vikt, längd och datum mellan två linjer. Måttbandet lägger fisken på en linjal i rätt skala, med ett streck där stjärtspetsen slutar. Skolplansch är ett fångstbevis i gammal stil med fiskare, vikt, längd, plats och datum. Säsongens fångster samlar upp till fyra fiskar med en rad under varje, och Linjeteckning är en ren tuschteckning för den som fångar och släpper.</p>"
            "<h2>Din fångst</h2>"
            "<p>Fisken, vikten, längden, datumet och platsen fyller du i editorn, och tavlan visar det som stilen använder. Lämnar du ett fält tomt syns det inte på tavlan. Rubriken i Fångsten skrivs med fiskarens namn, och egna rader som Fångad med spinnfluga en blåsig morgon skriver du själv.</p>"
            "<h2>En present till den som fiskar</h2>"
            "<p>Fisktavlan passar till fars dag, födelsedagen och jul, till sportfiskaren som har allt och till barnet som fick sin första abborre. Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.</p>"
            "<p>Fler idéer hittar du under <a href=\"/collections/fars-dag-present\">Fars dag-present</a>.</p>"
        ),
    },
    "en": {
        "title": "Fishing Catch Print – Your Fish, Weight and Length",
        "meta_title": "Personalised Fishing Catch Print | Arthena",
        "meta_description": "A personalised print of your catch: choose from 13 fish and add the weight, length, place and date. A gift for anyone who fishes.",
        "intro": "Your catch as a personal print – choose from thirteen fish, in five styles, with the weight, length, place and date.",
        "body": (
            "<p>The pike from the lake, the perch Noah pulled up by the jetty or the carp that took a whole summer evening. The catch print turns it into a personal piece in watercolour and ink, with the name of the fish, its weight, length, the place and the date. You choose the fish and the style, fill in the measurements and see the print straight away.</p>"
            "<h2>Thirteen fish</h2>"
            f"<p>Choose from {FISH['en']}. Each fish is drawn with its own features, such as the pale spots of the pike, the stripes of the perch, the sail-like fin of the grayling and the barbels of the carp, and the Latin name is filled in automatically.</p>"
            "<h2>Five styles</h2>"
            "<p>The catch shows the fish large with a heading such as Erik's pike and the weight, length and date between two lines. The tape measure lays the fish on a ruler at the right scale, with a mark where the tail ends. School chart is a catch record in an old-fashioned style with the angler, weight, length, place and date. The season's catches gathers up to four fish with a line under each, and Line drawing is a clean ink drawing for catch-and-release anglers.</p>"
            "<h2>Your catch</h2>"
            "<p>You fill in the fish, weight, length, date and place in the editor, and the print shows what the style uses. Any field you leave empty stays off the print. The heading in The catch is written with the angler's name, and your own lines, such as Caught on a spinner one windy morning, are up to you.</p>"
            "<h2>A gift for anyone who fishes</h2>"
            "<p>The catch print makes a lovely Father's Day, birthday or Christmas gift, for the angler who has everything and for the child who caught their first perch. You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.</p>"
            "<p>More ideas are in our <a href=\"/en-eu/collections/fars-dag-present\">Father's Day gifts</a>.</p>"
        ),
    },
    "da": {
        "title": "Fiskeplakat med din fangst – vægt, længde og sted",
        "meta_title": "Fiskeplakat med din fangst – personlig plakat | Arthena",
        "meta_description": "Personlig fiskeplakat med din fangst: vælg mellem 13 fisk, og tilføj vægt, længde, sted og dato. En gave til den, der fisker.",
        "intro": "Din fangst som personlig plakat – vælg mellem tretten fisk, i fem stilarter og med vægt, længde, sted og dato.",
        "body": (
            "<p>Gedden fra søen, aborren, som Noah fik op ved broen, eller karpen, der tog en hel sommeraften. Fiskeplakaten gør fangsten til en personlig plakat i akvarel og tusch med fiskens navn, vægt, længde, sted og dato. Du vælger fisk og stilart, udfylder målene og ser plakaten med det samme.</p>"
            "<h2>Tretten fisk</h2>"
            f"<p>Du vælger mellem {FISH['da']}. Hver fisk er tegnet med sine kendetegn, som geddens lyse pletter, aborrens striber, stallingens sejlfinne og karpens skægtråde, og det latinske navn udfyldes automatisk.</p>"
            "<h2>Fem stilarter</h2>"
            "<p>Fangsten viser fisken stort med en overskrift som Eriks gedde og vægt, længde og dato mellem to streger. Målebåndet lægger fisken på en lineal i rigtig skala med en streg, hvor halespidsen slutter. Skoleplanche er et fangstbevis i gammel stil med fisker, vægt, længde, sted og dato. Sæsonens fangster samler op til fire fisk med en linje under hver, og Stregtegning er en ren tuschtegning til den, der fanger og genudsætter.</p>"
            "<h2>Din fangst</h2>"
            "<p>Fisken, vægten, længden, datoen og stedet udfylder du i editoren, og plakaten viser det, stilarten bruger. Et felt, du lader stå tomt, kommer ikke med på plakaten. Overskriften i Fangsten skrives med fiskerens navn, og egne linjer som Fanget på spinner en blæsende morgen skriver du selv.</p>"
            "<h2>En gave til den, der fisker</h2>"
            "<p>Fiskeplakaten er en fin gave til fars dag, fødselsdagen og jul, til lystfiskeren, der har alt, og til barnet, der fangede sin første aborre. Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.</p>"
            "<p>Flere idéer finder du i vores <a href=\"/da-dk/collections/fars-dag-present\">gaver til fars dag</a>.</p>"
        ),
    },
    "fi": {
        "title": "Kalajuliste saaliistasi – paino, pituus ja paikka",
        "meta_title": "Kalajuliste saaliistasi – persoonallinen juliste | Arthena",
        "meta_description": "Persoonallinen kalajuliste saaliistasi: valitse 13 kalasta ja lisää paino, pituus, paikka ja päivämäärä. Lahja kalastajalle.",
        "intro": "Saaliisi persoonallisena julisteena – valitse kolmestatoista kalasta, viidessä tyylissä ja painon, pituuden, paikan ja päivämäärän kanssa.",
        "body": (
            "<p>Hauki järveltä, ahven, jonka Noah nosti laiturilta, tai karppi, jota väsytettiin koko kesäilta. Kalajulisteessa saalis muuttuu persoonalliseksi tauluksi vesiväreillä ja tussilla: kalan nimi, paino, pituus, paikka ja päivämäärä. Valitset kalan ja tyylin, täytät mitat ja näet julisteen heti.</p>"
            "<h2>Kolmetoista kalaa</h2>"
            f"<p>Valittavana ovat {FISH['fi']}. Jokainen kala on piirretty tuntomerkeillään, kuten hauen vaaleat täplät, ahvenen raidat, harjuksen purjemainen evä ja karpin viiksisäikeet, ja tieteellinen nimi täyttyy automaattisesti.</p>"
            "<h2>Viisi tyyliä</h2>"
            "<p>Saalis näyttää kalan suurena, otsikkona esimerkiksi Erikin hauki, ja painon, pituuden ja päivämäärän kahden viivan välissä. Mittanauha asettaa kalan viivaimelle oikeaan mittakaavaan, ja pyrstön kärjen kohdalla on merkki. Koulutaulu on vanhanaikainen saalistodistus, jossa ovat kalastaja, paino, pituus, paikka ja päivämäärä. Kauden saaliit kokoaa enintään neljä kalaa, jokaisen alla rivi, ja Viivapiirros on pelkistetty tussipiirros pyydä ja päästä -kalastajalle.</p>"
            "<h2>Saaliisi</h2>"
            "<p>Kalan, painon, pituuden, päivämäärän ja paikan täytät editorissa, ja juliste näyttää sen, mitä tyyli käyttää. Tyhjäksi jätetty kenttä ei näy julisteessa. Saalis-tyylin otsikko kirjoitetaan kalastajan nimellä, ja omat rivit, kuten Saatu spinnerillä tuulisena aamuna, kirjoitat itse.</p>"
            "<h2>Lahja kalastajalle</h2>"
            "<p>Kalajuliste sopii isänpäivään, syntymäpäivään ja jouluun, urheilukalastajalle, jolla on jo kaikki, ja lapselle, joka sai ensimmäisen ahvenensa. Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja juliste painetaan lähelläsi.</p>"
            "<p>Lisää ideoita löydät <a href=\"/fi-fi/collections/fars-dag-present\">isänpäivälahjoista</a>.</p>"
        ),
    },
    "de": {
        "title": "Fischposter mit deinem Fang – Gewicht, Länge und Ort",
        "meta_title": "Fischposter mit deinem Fang – personalisiert | Arthena",
        "meta_description": "Personalisiertes Fischposter mit deinem Fang: wähle aus 13 Fischen und trage Gewicht, Länge, Ort und Datum ein. Ein Geschenk für Angler.",
        "intro": "Dein Fang als persönliches Poster – wähle aus dreizehn Fischen, in fünf Stilen und mit Gewicht, Länge, Ort und Datum.",
        "body": (
            "<p>Der Hecht aus dem See, der Barsch, den Noah am Steg gefangen hat, oder der Karpfen, der einen ganzen Sommerabend gedauert hat. Das Fischposter macht deinen Fang zu einem persönlichen Bild in Aquarell und Tusche, mit dem Namen des Fisches, Gewicht, Länge, Ort und Datum. Du wählst Fisch und Stil, trägst die Maße ein und siehst dein Poster sofort.</p>"
            "<h2>Dreizehn Fische</h2>"
            f"<p>Du wählst aus {FISH['de']}. Jeder Fisch ist mit seinen Merkmalen gezeichnet, etwa den hellen Flecken des Hechts, den Streifen des Barschs, der Segelflosse der Äsche und den Barteln des Karpfens, und der lateinische Name wird automatisch eingetragen.</p>"
            "<h2>Fünf Stile</h2>"
            "<p>Der Fang zeigt den Fisch groß mit einer Überschrift wie Eriks Hecht und Gewicht, Länge und Datum zwischen zwei Linien. Das Maßband legt den Fisch maßstabsgetreu auf ein Lineal, mit einer Markierung dort, wo die Schwanzspitze endet. Schulwandbild ist eine Fangurkunde im alten Stil mit Angler, Gewicht, Länge, Ort und Datum. Die Fänge der Saison zeigt bis zu vier Fische mit einer Zeile unter jedem, und Strichzeichnung ist eine klare Tuschezeichnung für alle, die ihren Fang zurücksetzen.</p>"
            "<h2>Dein Fang</h2>"
            "<p>Fisch, Gewicht, Länge, Datum und Ort trägst du im Editor ein, und das Poster zeigt, was der Stil verwendet. Ein Feld, das du leer lässt, erscheint nicht auf dem Poster. Die Überschrift in Der Fang wird mit dem Namen des Anglers geschrieben, und eigene Zeilen wie Mit dem Spinner gefangen, an einem windigen Morgen schreibst du selbst.</p>"
            "<h2>Ein Geschenk für Angler</h2>"
            "<p>Das Fischposter ist ein schönes Geschenk zum Vatertag, zum Geburtstag und zu Weihnachten, für den Angler, der schon alles hat, und für das Kind, das seinen ersten Barsch gefangen hat. Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.</p>"
            "<p>Mehr Ideen findest du in unseren <a href=\"/de-de/collections/fars-dag-present\">Geschenken zum Vatertag</a>.</p>"
        ),
    },
    "fr": {
        "title": "Affiche de pêche personnalisée – votre prise, poids et taille",
        "meta_title": "Affiche pêche personnalisée avec votre prise | Arthena",
        "meta_description": "Une affiche de pêche personnalisée : choisissez parmi 13 poissons et indiquez le poids, la taille, le lieu et la date. Un cadeau pour pêcheur.",
        "intro": "Votre prise en affiche personnalisée – choisissez parmi treize poissons, en cinq styles, avec le poids, la taille, le lieu et la date.",
        "body": (
            "<p>Le brochet du lac, la perche que Noah a sortie près du ponton ou la carpe qui a demandé toute une soirée d'été. L'affiche de pêche transforme votre prise en une affiche personnalisée à l'aquarelle et à l'encre, avec le nom du poisson, son poids, sa taille, le lieu et la date. Vous choisissez le poisson et le style, indiquez les mesures et voyez l'affiche aussitôt.</p>"
            "<h2>Treize poissons</h2>"
            f"<p>Vous choisissez parmi {FISH['fr']}. Chaque poisson est dessiné avec ses signes distinctifs, comme les taches claires du brochet, les rayures de la perche, la nageoire en voile de l'ombre et les barbillons de la carpe, et le nom latin s'affiche automatiquement.</p>"
            "<h2>Cinq styles</h2>"
            "<p>La prise montre le poisson en grand avec un titre comme Le brochet d'Erik, et le poids, la taille et la date entre deux filets. Le mètre ruban pose le poisson sur une règle à la bonne échelle, avec un trait là où finit la queue. Planche scolaire est un certificat de capture à l'ancienne avec le pêcheur, le poids, la taille, le lieu et la date. Les prises de la saison réunit jusqu'à quatre poissons avec une ligne sous chacun, et Dessin au trait est un dessin épuré à l'encre pour les adeptes du no-kill.</p>"
            "<h2>Votre prise</h2>"
            "<p>Vous indiquez le poisson, le poids, la taille, la date et le lieu dans l'éditeur, et l'affiche montre ce que le style utilise. Un champ laissé vide n'apparaît pas sur l'affiche. Le titre de La prise reprend le prénom du pêcheur, et les lignes personnelles, comme Pris à la cuillère un matin venteux, sont à écrire vous-même.</p>"
            "<h2>Un cadeau pour pêcheur</h2>"
            "<p>L'affiche de pêche est un joli cadeau pour la fête des pères, un anniversaire ou Noël, pour le pêcheur qui a déjà tout et pour l'enfant qui a attrapé sa première perche. Vous choisissez affiche, toile, poster métal ou plexiglas en plusieurs formats, avec ou sans cadre, et l'affiche est imprimée près de chez vous.</p>"
            "<p>Retrouvez d'autres idées dans nos <a href=\"/fr-fr/collections/fars-dag-present\">cadeaux pour la fête des pères</a>.</p>"
        ),
    },
}

FAQ = [
    ("faq-fangst-fiskar", {
        "sv": ("Vilka fiskar finns?", f"Tretton fiskar: {FISH['sv']}. Saknar du en fisk är du välkommen att höra av dig."),
        "en": ("Which fish can I choose?", f"Thirteen fish: {FISH['en']}. If you're missing a fish, you're welcome to get in touch."),
        "da": ("Hvilke fisk findes der?", f"Tretten fisk: {FISH['da']}. Savner du en fisk, er du velkommen til at kontakte os."),
        "fi": ("Mitä kaloja on valittavana?", f"Kolmetoista kalaa: {FISH['fi']}. Jos kaipaat jotain kalaa, ota rohkeasti yhteyttä."),
        "de": ("Welche Fische gibt es?", f"Dreizehn Fische: {FISH['de']}. Fehlt dir ein Fisch, melde dich gern bei uns."),
        "fr": ("Quels poissons puis-je choisir\u00A0?", f"Treize poissons\u00A0: {FISH['fr']}. S'il vous manque un poisson, n'hésitez pas à nous contacter."),
    }),
    ("faq-fangst-matt", {
        "sv": ("Måste jag fylla i vikt och längd?", "Nej. Fälten är valfria, och det du lämnar tomt syns inte på tavlan. Måttbandet bygger på längden, så där behövs den för att fisken ska ligga i rätt skala på linjalen."),
        "en": ("Do I have to fill in the weight and length?", "No. The fields are optional, and anything you leave empty stays off the print. The tape measure is built on the length, so that style needs it to lay the fish on the ruler at the right scale."),
        "da": ("Skal jeg udfylde vægt og længde?", "Nej. Felterne er valgfrie, og det, du lader stå tomt, kommer ikke med på plakaten. Målebåndet bygger på længden, så der skal den med, for at fisken ligger i rigtig skala på linealen."),
        "fi": ("Pitääkö painon ja pituuden olla mukana?", "Ei. Kentät ovat vapaaehtoisia, eikä tyhjäksi jätetty kenttä näy julisteessa. Mittanauha perustuu pituuteen, joten siinä pituus tarvitaan, jotta kala on viivaimella oikeassa mittakaavassa."),
        "de": ("Muss ich Gewicht und Länge eintragen?", "Nein. Die Felder sind freiwillig, und was du leer lässt, erscheint nicht auf dem Poster. Das Maßband baut auf der Länge auf, dort braucht es sie, damit der Fisch maßstabsgetreu auf dem Lineal liegt."),
        "fr": ("Dois-je indiquer le poids et la taille\u00A0?", "Non. Les champs sont facultatifs, et ce que vous laissez vide n'apparaît pas sur l'affiche. Le mètre ruban repose sur la taille\u00A0: il en a besoin pour poser le poisson sur la règle à la bonne échelle."),
    }),
    ("faq-fangst-skala", {
        "sv": ("Är fisken i rätt skala på Måttbandet?", "Ja. På Måttbandet ritas fisken i samma skala som linjalen, så att stjärtspetsen hamnar vid längden du fyller i. Linjalen räcker till närmaste tiotal centimeter över längden. I de andra stilarna ritas fisken så stor som tavlan ger plats för."),
        "en": ("Is the fish to scale on The tape measure?", "Yes. On The tape measure the fish is drawn at the same scale as the ruler, so the tip of the tail lands at the length you fill in. The ruler runs to the nearest ten centimetres above the length. In the other styles the fish is drawn as large as the print allows."),
        "da": ("Er fisken i rigtig skala på Målebåndet?", "Ja. På Målebåndet tegnes fisken i samme skala som linealen, så halespidsen ender ved den længde, du udfylder. Linealen går til nærmeste ti centimeter over længden. I de andre stilarter tegnes fisken så stor, som plakaten giver plads til."),
        "fi": ("Onko kala oikeassa mittakaavassa Mittanauhassa?", "Kyllä. Mittanauhassa kala piirretään samassa mittakaavassa kuin viivain, joten pyrstön kärki osuu täyttämääsi pituuteen. Viivain ulottuu lähimpään kymmeneen senttimetriin pituuden yläpuolella. Muissa tyyleissä kala piirretään niin suureksi kuin juliste antaa tilaa."),
        "de": ("Ist der Fisch auf dem Maßband maßstabsgetreu?", "Ja. Im Stil Das Maßband wird der Fisch im selben Maßstab wie das Lineal gezeichnet, sodass die Schwanzspitze bei der eingetragenen Länge liegt. Das Lineal reicht bis zum nächsten vollen Zehner über der Länge. In den anderen Stilen wird der Fisch so groß gezeichnet, wie das Poster Platz bietet."),
        "fr": ("Le poisson est-il à l'échelle sur Le mètre ruban\u00A0?", "Oui. Sur Le mètre ruban, le poisson est dessiné à la même échelle que la règle, afin que le bout de la queue tombe sur la taille indiquée. La règle va jusqu'à la dizaine de centimètres supérieure. Dans les autres styles, le poisson est dessiné aussi grand que l'affiche le permet."),
    }),
    ("faq-fangst-flera", {
        "sv": ("Kan jag ha flera fiskar på samma tavla?", "Ja. Säsongens fångster tar upp till fyra fångster med en rad under varje, till exempel årets bästa gädda, gös och abborre, och längre fiskar ritas större. Övriga stilar visar en fångst."),
        "en": ("Can I have several fish on one print?", "Yes. The season's catches takes up to four catches with a line under each, for example the year's best pike, zander and perch, and longer fish are drawn larger. The other styles show one catch."),
        "da": ("Kan jeg have flere fisk på samme plakat?", "Ja. Sæsonens fangster tager op til fire fangster med en linje under hver, for eksempel årets bedste gedde, sandart og aborre, og længere fisk tegnes større. De øvrige stilarter viser én fangst."),
        "fi": ("Voiko samassa julisteessa olla useita kaloja?", "Kyllä. Kauden saaliit näyttää enintään neljä saalista, jokaisen alla rivi, esimerkiksi vuoden paras hauki, kuha ja ahven, ja pidemmät kalat piirretään suuremmiksi. Muut tyylit näyttävät yhden saaliin."),
        "de": ("Kann ich mehrere Fische auf einem Poster haben?", "Ja. Die Fänge der Saison zeigt bis zu vier Fänge mit einer Zeile unter jedem, zum Beispiel den besten Hecht, Zander und Barsch des Jahres, und längere Fische werden größer gezeichnet. Die übrigen Stile zeigen einen Fang."),
        "fr": ("Puis-je avoir plusieurs poissons sur la même affiche\u00A0?", "Oui. Les prises de la saison réunit jusqu'à quatre prises avec une ligne sous chacune, par exemple le meilleur brochet, sandre et perche de l'année, et les poissons plus longs sont dessinés plus grands. Les autres styles montrent une seule prise."),
    }),
    ("faq-fangst-texter", {
        "sv": ("Vilka texter kan jag ändra?", "Fiskens namn, det latinska namnet, måtten och datumet fylls i automatiskt på butikens språk. Rubriken i Fångsten skrivs med fiskarens namn, till exempel Eriks gädda. Övriga rubriker och egna rader skriver du själv, och du kan dölja dem om du vill ha tavlan helt ren."),
        "en": ("Which texts can I change?", "The name of the fish, the Latin name, the measurements and the date are filled in automatically in the language of the shop. The heading in The catch is written with the angler's name, for example Erik's pike. Other headings and your own lines are yours to write, and you can hide them if you'd like a completely clean print."),
        "da": ("Hvilke tekster kan jeg ændre?", "Fiskens navn, det latinske navn, målene og datoen udfyldes automatisk på butikkens sprog. Overskriften i Fangsten skrives med fiskerens navn, for eksempel Eriks gedde. Andre overskrifter og egne linjer skriver du selv, og du kan skjule dem, hvis du vil have plakaten helt ren."),
        "fi": ("Mitä tekstejä voin muuttaa?", "Kalan nimi, tieteellinen nimi, mitat ja päivämäärä täyttyvät automaattisesti kaupan kielellä. Saalis-tyylin otsikko kirjoitetaan kalastajan nimellä, esimerkiksi Erikin hauki. Muut otsikot ja omat rivit kirjoitat itse, ja voit piilottaa ne, jos haluat julisteesta täysin pelkistetyn."),
        "de": ("Welche Texte kann ich ändern?", "Name des Fisches, lateinischer Name, Maße und Datum werden automatisch in der Sprache des Shops eingetragen. Die Überschrift in Der Fang wird mit dem Namen des Anglers geschrieben, zum Beispiel Eriks Hecht. Andere Überschriften und eigene Zeilen schreibst du selbst, und du kannst sie ausblenden, wenn du ein ganz schlichtes Poster möchtest."),
        "fr": ("Quels textes puis-je modifier\u00A0?", "Le nom du poisson, son nom latin, les mesures et la date s'affichent automatiquement dans la langue de la boutique. Le titre de La prise reprend le prénom du pêcheur, par exemple Le brochet d'Erik. Les autres titres et les lignes personnelles sont à écrire vous-même, et vous pouvez les masquer si vous préférez une affiche épurée."),
    }),
]


def rich(text: str) -> str:
    return json.dumps({"type": "root", "children": [{"type": "paragraph", "children": [{"type": "text", "value": text}]}]}, ensure_ascii=False)


if __name__ == "__main__":
    for l, c in M.items():
        print(l, len(c["title"]), len(c["meta_title"]), len(c["meta_description"]), len(c["intro"]), len(c["body"]))
