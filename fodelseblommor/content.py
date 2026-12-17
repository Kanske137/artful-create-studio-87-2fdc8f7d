# Texter för Tavla med födelseblommor: produkt, SEO, intro och FAQ på sv/en/da/fi/de/fr.
# Blommornas namn kommer från editorns birth-flowers.ts, månaderna från Intl (months.json).
import json, os

LOCALES = ["en", "da", "fi", "de", "fr"]
PRODUCT_TYPE = {
    "en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste",
    "de": "Personalisiertes Poster", "fr": "Affiche personnalisée",
}
MONTHS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "months.json"), encoding="utf-8"))
FLOWERS = {
    "sv": ["Snödroppe", "Viol", "Påsklilja", "Tusensköna", "Liljekonvalj", "Ros", "Riddarsporre", "Vallmo", "Aster", "Ringblomma", "Krysantemum", "Järnek"],
    "en": ["Snowdrop", "Violet", "Daffodil", "Daisy", "Lily of the valley", "Rose", "Larkspur", "Poppy", "Aster", "Marigold", "Chrysanthemum", "Holly"],
    "da": ["Vintergæk", "Viol", "Påskelilje", "Tusindfryd", "Liljekonval", "Rose", "Ridderspore", "Valmue", "Asters", "Morgenfrue", "Krysantemum", "Kristtorn"],
    "fi": ["Lumikello", "Tuoksuorvokki", "Keltanarsissi", "Kaunokainen", "Kielo", "Ruusu", "Kukonkannus", "Unikko", "Asteri", "Kehäkukka", "Krysanteemi", "Piikkipaatsama"],
    "de": ["Schneeglöckchen", "Veilchen", "Osterglocke", "Gänseblümchen", "Maiglöckchen", "Rose", "Rittersporn", "Mohn", "Aster", "Ringelblume", "Chrysantheme", "Stechpalme"],
    "fr": ["Perce-neige", "Violette", "Jonquille", "Pâquerette", "Muguet", "Rose", "Pied-d'alouette", "Coquelicot", "Aster", "Souci", "Chrysanthème", "Houx"],
}
COLON = {"fr": "\u00A0:"}


def month_list(lang: str) -> str:
    """Januari: snödroppe. Februari: viol. … (substantiv behåller stor bokstav på tyska)."""
    out = []
    for m, f in zip(MONTHS[lang], FLOWERS[lang]):
        flower = f if lang == "de" else f[0].lower() + f[1:]
        out.append(f"{m[0].upper()}{m[1:]}{COLON.get(lang, ':')} {flower}.")
    return " ".join(out)


M = {
    "sv": {
        "title": "Tavla med födelseblommor – familjens bukett med namn",
        "meta_title": "Födelseblommor tavla – familjens bukett med namn | Arthena",
        "meta_description": "Tavla med födelseblommor där varje person får sin månads blomma och sitt namn i en gemensam bukett. En personlig present till mamma eller mormor.",
        "intro": "Familjens födelseblommor i en gemensam bukett – varje person får sin månads blomma och sitt namn, i åtta stilar.",
        "keyword": "födelseblommor tavla",
        "body": (
            "<p>Varje månad har sin blomma. På tavlan med födelseblommor får alla i familjen sin – rosen för den som är född i juni, liljekonvaljen för maj och snödroppen för januari – samlade i en bukett med allas namn. Du skriver namnen, väljer födelsemånad för var och en och ser tavlan växa fram direkt.</p>"
            "<h2>Födelseblommor månad för månad</h2>"
            f"<p>{month_list('sv')} Blommorna är ritade i akvarell och tusch, och i Herbarium står varje blomma med sitt latinska namn.</p>"
            "<h2>Åtta stilar</h2>"
            "<p>Buketten samlar allas blommor med en rosett och namnen under, Vasen ställer buketten i en vas och Linjeteckning är buketten som en ren tuschteckning. Kransen binder blommorna runt efternamnet med namnen och månaderna under. Rad med namn ställer blommorna bredvid varandra med namn och månad under var och en, och Pressade blommor ser ut som blommor tejpade på papper med en lapp för varje person. Herbarium är en gammal botanisk plansch med numrerade blommor och plats för alla tolv månader. En blomma är gjord för en person, till exempel ett nyfött barn, med namnet och födelsemånaden.</p>"
            "<h2>Hela familjen på en tavla</h2>"
            "<p>Buketten, Vasen, Kransen och Linjeteckning rymmer upp till åtta personer, Rad med namn och Pressade blommor upp till sex och Herbarium upp till tolv. Är ni bara några stycken fylls buketten och kransen ut så att de ändå blir täta, och är två födda samma månad får båda samma blomma. Med många namn rekommenderar vi 30x40 eller större.</p>"
            "<h2>Din egen text</h2>"
            "<p>Namnen, månaderna och blommornas namn fyller editorn i åt dig, och de följer med när du byter stil. Rubriken och den egna raden skriver du själv, till exempel Familjen Lind, Mormors trädgård eller Vi blommar tillsammans, och du ser hela tiden hur tavlan blir.</p>"
            "<h2>En present till mamma, mormor och hela familjen</h2>"
            "<p>Tavlan med födelseblommor är en personlig present till mors dag, födelsedagar och jul, och En blomma passar som present till ett nyfött barn. Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.</p>"
            "<p>Fler idéer hittar du under <a href=\"/collections/mors-dag-present\">Mors dag-present</a>.</p>"
        ),
    },
    "en": {
        "title": "Birth Flower Print – Family Bouquet with Names",
        "meta_title": "Birth Flower Print – Family Bouquet with Names | Arthena",
        "meta_description": "A birth flower print where everyone gets the flower of their birth month and their name in one shared bouquet. A personal gift for Mum or Grandma.",
        "intro": "Your family's birth flowers in one bouquet – everyone gets the flower of their birth month and their name, in eight styles.",
        "body": (
            "<p>Every month has its own flower. On the birth flower print, everyone in the family gets theirs – the rose for a June birthday, lily of the valley for May and the snowdrop for January – gathered in one bouquet with all your names. You type the names, choose each person's birth month and watch the print come together straight away.</p>"
            "<h2>Birth flowers month by month</h2>"
            f"<p>{month_list('en')} The flowers are drawn in watercolour and ink, and in the Herbarium style each flower is shown with its Latin name.</p>"
            "<h2>Eight styles</h2>"
            "<p>The bouquet gathers everyone's flowers with a ribbon and the names below, The vase places the bouquet in a vase, and Line drawing shows the bouquet as a clean ink drawing. The wreath binds the flowers around your surname with the names and months below. Row with names lines the flowers up side by side with a name and month under each, and Pressed flowers looks like flowers taped onto paper with a tag for each person. Herbarium is an old botanical chart with numbered flowers and room for all twelve months. One flower is made for one person, such as a newborn, with their name and birth month.</p>"
            "<h2>The whole family on one print</h2>"
            "<p>The bouquet, The vase, The wreath and Line drawing fit up to eight people, Row with names and Pressed flowers up to six, and Herbarium up to twelve. If there are only a few of you, the bouquet and the wreath are filled out so they still look full, and if two people share a birth month they get the same flower. For many names we recommend 30x40 or larger.</p>"
            "<h2>Your own text</h2>"
            "<p>The editor fills in the names, months and flower names for you, and they carry over when you switch style. The heading and your own line are up to you, for example The Lind family, Grandma's garden or We bloom together, and you can see the finished design the whole time.</p>"
            "<h2>A gift for Mum, Grandma and the whole family</h2>"
            "<p>The birth flower print is a personal gift for Mother's Day, birthdays and Christmas, and One flower makes a lovely gift for a newborn. You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.</p>"
            "<p>More ideas are in our <a href=\"/en-eu/collections/mors-dag-present\">Mother's Day gifts</a>.</p>"
        ),
    },
    "da": {
        "title": "Plakat med fødselsblomster – familiens buket med navne",
        "meta_title": "Fødselsblomster plakat – familiens buket med navne | Arthena",
        "meta_description": "Plakat med fødselsblomster, hvor hver person får sin måneds blomst og sit navn i en fælles buket. En personlig gave til mor eller mormor.",
        "intro": "Familiens fødselsblomster i én buket – hver person får sin måneds blomst og sit navn, i otte stilarter.",
        "body": (
            "<p>Hver måned har sin blomst. På plakaten med fødselsblomster får alle i familien deres – rosen til den, der er født i juni, liljekonvallen til maj og vintergækken til januar – samlet i én buket med alles navne. Du skriver navnene, vælger fødselsmåned for hver person og ser plakaten tage form med det samme.</p>"
            "<h2>Fødselsblomster måned for måned</h2>"
            f"<p>{month_list('da')} Blomsterne er tegnet i akvarel og tusch, og i Herbarium står hver blomst med sit latinske navn.</p>"
            "<h2>Otte stilarter</h2>"
            "<p>Buketten samler alles blomster med en sløjfe og navnene under, Vasen sætter buketten i en vase, og Stregtegning viser buketten som en ren tuschtegning. Kransen binder blomsterne rundt om efternavnet med navnene og månederne under. Række med navne stiller blomsterne side om side med navn og måned under hver, og Pressede blomster ligner blomster tapet fast på papir med et mærkat til hver person. Herbarium er en gammel botanisk planche med nummererede blomster og plads til alle tolv måneder. Én blomst er lavet til én person, for eksempel et nyfødt barn, med navnet og fødselsmåneden.</p>"
            "<h2>Hele familien på én plakat</h2>"
            "<p>Buketten, Vasen, Kransen og Stregtegning har plads til op til otte personer, Række med navne og Pressede blomster op til seks og Herbarium op til tolv. Er I kun få, fyldes buketten og kransen ud, så de stadig ser fyldige ud, og er to født i samme måned, får de samme blomst. Med mange navne anbefaler vi 30x40 eller større.</p>"
            "<h2>Din egen tekst</h2>"
            "<p>Navnene, månederne og blomsternes navne udfylder editoren for dig, og de følger med, når du skifter stilart. Overskriften og din egen linje skriver du selv, for eksempel Familien Lind, Mormors have eller Vi blomstrer sammen, og du ser hele tiden, hvordan plakaten bliver.</p>"
            "<h2>En gave til mor, mormor og hele familien</h2>"
            "<p>Plakaten med fødselsblomster er en personlig gave til mors dag, fødselsdage og jul, og Én blomst er en fin gave til et nyfødt barn. Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.</p>"
            "<p>Flere idéer finder du i vores <a href=\"/da-dk/collections/mors-dag-present\">gaver til mors dag</a>.</p>"
        ),
    },
    "fi": {
        "title": "Syntymäkukkajuliste – perheen kimppu nimillä",
        "meta_title": "Syntymäkukkajuliste – perheen kukkakimppu nimillä | Arthena",
        "meta_description": "Juliste, jossa jokainen saa syntymäkuukautensa kukan ja nimensä yhteiseen kimppuun. Persoonallinen lahja äidille tai mummolle.",
        "intro": "Perheen syntymäkukat yhdessä kimpussa – jokainen saa syntymäkuukautensa kukan ja nimensä, kahdeksassa tyylissä.",
        "body": (
            "<p>Jokaisella kuukaudella on oma kukkansa. Syntymäkukkajulisteessa jokainen perheenjäsen saa omansa – ruusun kesäkuussa syntyneelle, kielon toukokuulle ja lumikellon tammikuulle – samaan kimppuun kaikkien nimien kanssa. Kirjoitat nimet, valitset jokaiselle syntymäkuukauden ja näet julisteen valmistuvan saman tien.</p>"
            "<h2>Syntymäkukat kuukausittain</h2>"
            f"<p>{month_list('fi')} Kukat on piirretty vesiväreillä ja tussilla, ja Kasvio-tyylissä jokaisen kukan vieressä on sen tieteellinen nimi.</p>"
            "<h2>Kahdeksan tyyliä</h2>"
            "<p>Kimppu kokoaa kaikkien kukat rusetilla sidotuksi kimpuksi nimet alla, Maljakko asettaa kimpun maljakkoon ja Viivapiirros näyttää kimpun pelkistettynä tussipiirroksena. Seppele sitoo kukat sukunimen ympärille nimet ja kuukaudet alla. Nimirivi asettaa kukat rinnakkain, ja jokaisen alla on nimi ja kuukausi, ja Prässätyt kukat näyttää paperiin teipatuilta kukilta, joilla jokaisella on oma nimilappu. Kasvio on vanha kasvitieteellinen opetustaulu numeroiduin kukin, ja siihen mahtuvat kaikki kaksitoista kuukautta. Yksi kukka on tehty yhdelle ihmiselle, esimerkiksi vastasyntyneelle, nimen ja syntymäkuukauden kanssa.</p>"
            "<h2>Koko perhe samassa taulussa</h2>"
            "<p>Kimppuun, Maljakkoon, Seppeleeseen ja Viivapiirrokseen mahtuu enintään kahdeksan henkilöä, Nimiriviin ja Prässättyihin kukkiin kuusi ja Kasvioon kaksitoista. Jos teitä on vain muutama, kimppu ja seppele täydennetään, jotta ne näyttävät silti runsailta, ja jos kaksi on syntynyt samana kuukautena, he saavat saman kukan. Monelle nimelle suosittelemme kokoa 30x40 tai suurempaa.</p>"
            "<h2>Oma tekstisi</h2>"
            "<p>Editori täyttää nimet, kuukaudet ja kukkien nimet puolestasi, ja ne säilyvät, kun vaihdat tyyliä. Otsikon ja oman rivin kirjoitat itse, esimerkiksi Perhe Lind, Mummon puutarha tai Kukoistamme yhdessä, ja näet koko ajan, millainen taulusta tulee.</p>"
            "<h2>Lahja äidille, mummolle ja koko perheelle</h2>"
            "<p>Syntymäkukkajuliste on persoonallinen lahja äitienpäiväksi, syntymäpäiväksi ja jouluksi, ja Yksi kukka on kaunis lahja vastasyntyneelle. Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja taulu painetaan lähelläsi.</p>"
            "<p>Lisää ideoita löydät <a href=\"/fi-fi/collections/mors-dag-present\">äitienpäivälahjoista</a>.</p>"
        ),
    },
    "de": {
        "title": "Geburtsblumen-Poster – Familienstrauß mit Namen",
        "meta_title": "Geburtsblumen Poster mit Namen – Familienstrauß | Arthena",
        "meta_description": "Poster mit Geburtsblumen: Jede Person bekommt die Blume ihres Geburtsmonats und ihren Namen in einem Strauß. Ein persönliches Geschenk für Mama oder Oma.",
        "intro": "Die Geburtsblumen deiner Familie in einem Strauß – jede Person bekommt die Blume ihres Geburtsmonats und ihren Namen, in acht Stilen.",
        "body": (
            "<p>Jeder Monat hat seine Blume. Auf dem Geburtsblumen-Poster bekommt jedes Familienmitglied seine eigene – die Rose für alle, die im Juni geboren sind, das Maiglöckchen für den Mai und das Schneeglöckchen für den Januar –, zusammen in einem Strauß mit allen Namen. Du gibst die Namen ein, wählst für jede Person den Geburtsmonat und siehst sofort, wie dein Poster entsteht.</p>"
            "<h2>Geburtsblumen Monat für Monat</h2>"
            f"<p>{month_list('de')} Die Blumen sind in Aquarell und Tusche gezeichnet, und im Stil Herbarium steht jede Blume mit ihrem lateinischen Namen.</p>"
            "<h2>Acht Stile</h2>"
            "<p>Der Strauß vereint alle Blumen mit einer Schleife und den Namen darunter, Die Vase stellt den Strauß in eine Vase, und Strichzeichnung zeigt den Strauß als klare Tuschezeichnung. Der Kranz bindet die Blumen um euren Nachnamen, mit Namen und Monaten darunter. Reihe mit Namen stellt die Blumen nebeneinander, mit Namen und Monat unter jeder Blume, und Gepresste Blumen sieht aus wie auf Papier geklebte Blumen mit einem Zettel für jede Person. Herbarium ist eine alte botanische Tafel mit nummerierten Blumen und Platz für alle zwölf Monate. Eine Blume ist für eine Person gemacht, zum Beispiel ein Neugeborenes, mit Namen und Geburtsmonat.</p>"
            "<h2>Die ganze Familie auf einem Poster</h2>"
            "<p>Der Strauß, Die Vase, Der Kranz und Strichzeichnung bieten Platz für bis zu acht Personen, Reihe mit Namen und Gepresste Blumen für bis zu sechs und Herbarium für bis zu zwölf. Seid ihr nur wenige, wird der Strauß oder Kranz aufgefüllt, damit er trotzdem üppig aussieht, und haben zwei im selben Monat Geburtstag, bekommen beide dieselbe Blume. Für viele Namen empfehlen wir 30x40 oder größer.</p>"
            "<h2>Dein eigener Text</h2>"
            "<p>Namen, Monate und die Namen der Blumen trägt der Editor für dich ein, und sie bleiben erhalten, wenn du den Stil wechselst. Die Überschrift und deine eigene Zeile schreibst du selbst, zum Beispiel Familie Lind, Omas Garten oder Wir blühen zusammen, und du siehst die ganze Zeit, wie dein Poster aussieht.</p>"
            "<h2>Ein Geschenk für Mama, Oma und die ganze Familie</h2>"
            "<p>Das Geburtsblumen-Poster ist ein persönliches Geschenk zum Muttertag, zum Geburtstag und zu Weihnachten, und Eine Blume ist ein schönes Geschenk zur Geburt. Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.</p>"
            "<p>Mehr Ideen findest du in unseren <a href=\"/de-de/collections/mors-dag-present\">Geschenken zum Muttertag</a>.</p>"
        ),
    },
    "fr": {
        "title": "Affiche fleurs de naissance – bouquet de famille avec prénoms",
        "meta_title": "Affiche fleurs de naissance – bouquet avec prénoms | Arthena",
        "meta_description": "Une affiche où chaque membre de la famille reçoit la fleur de son mois de naissance et son prénom dans un même bouquet. Un cadeau pour maman ou mamie.",
        "intro": "Les fleurs de naissance de votre famille réunies en un bouquet – chacun reçoit la fleur de son mois et son prénom, en huit styles.",
        "body": (
            "<p>Chaque mois a sa fleur. Sur l'affiche des fleurs de naissance, chaque membre de la famille a la sienne – la rose pour ceux qui sont nés en juin, le muguet pour mai et le perce-neige pour janvier –, réunies dans un bouquet avec tous vos prénoms. Vous saisissez les prénoms, choisissez le mois de naissance de chacun et voyez l'affiche prendre forme aussitôt.</p>"
            "<h2>Les fleurs de naissance mois par mois</h2>"
            f"<p>{month_list('fr')} Les fleurs sont dessinées à l'aquarelle et à l'encre, et dans le style Herbier chaque fleur est accompagnée de son nom latin.</p>"
            "<h2>Huit styles</h2>"
            "<p>Le bouquet réunit les fleurs de chacun avec un ruban et les prénoms en dessous, Le vase place le bouquet dans un vase et Dessin au trait présente le bouquet en dessin épuré à l'encre. La couronne entoure votre nom de famille de fleurs, avec les prénoms et les mois en dessous. Rangée de prénoms aligne les fleurs côte à côte avec un prénom et un mois sous chacune, et Fleurs pressées ressemble à des fleurs collées sur du papier avec une étiquette pour chaque personne. Herbier est une ancienne planche botanique aux fleurs numérotées, avec de la place pour les douze mois. Une fleur est pensée pour une seule personne, par exemple un nouveau-né, avec son prénom et son mois de naissance.</p>"
            "<h2>Toute la famille sur une affiche</h2>"
            "<p>Le bouquet, Le vase, La couronne et Dessin au trait accueillent jusqu'à huit personnes, Rangée de prénoms et Fleurs pressées jusqu'à six et Herbier jusqu'à douze. Si vous n'êtes que quelques-uns, le bouquet et la couronne sont complétés pour rester bien garnis, et si deux personnes sont nées le même mois, elles ont la même fleur. Pour beaucoup de prénoms, nous recommandons le format 30x40 ou plus grand.</p>"
            "<h2>Votre propre texte</h2>"
            "<p>L'éditeur remplit pour vous les prénoms, les mois et le nom des fleurs, et ils sont conservés quand vous changez de style. Le titre et votre ligne personnelle sont à écrire vous-même, par exemple La famille Lind, Le jardin de grand-mère ou Nous fleurissons ensemble, et vous voyez le résultat à tout moment.</p>"
            "<h2>Un cadeau pour maman, mamie et toute la famille</h2>"
            "<p>L'affiche des fleurs de naissance est un cadeau personnalisé pour la fête des mères, les anniversaires et Noël, et Une fleur fait un joli cadeau de naissance. Vous choisissez affiche, toile, poster métal ou plexiglas en plusieurs formats, avec ou sans cadre, et l'affiche est imprimée près de chez vous.</p>"
            "<p>Retrouvez d'autres idées dans nos <a href=\"/fr-fr/collections/mors-dag-present\">cadeaux pour la fête des mères</a>.</p>"
        ),
    },
}

FAQ = [
    ("faq-blommor-manader", {
        "sv": ("Vilken blomma hör till vilken månad?", f"{month_list('sv')} Blomman följer födelsemånaden. Buketten, Vasen och Linjeteckning visar bara namnen och inte månaderna, så där kan du välja vilken av de tolv blommorna du vill genom att välja dess månad."),
        "en": ("Which flower belongs to which month?", f"{month_list('en')} The flower follows the birth month. The bouquet, The vase and Line drawing show only the names and not the months, so there you can pick any of the twelve flowers by choosing its month."),
        "da": ("Hvilken blomst hører til hvilken måned?", f"{month_list('da')} Blomsten følger fødselsmåneden. Buketten, Vasen og Stregtegning viser kun navnene og ikke månederne, så dér kan du vælge en hvilken som helst af de tolv blomster ved at vælge dens måned."),
        "fi": ("Mikä kukka kuuluu mihinkin kuukauteen?", f"{month_list('fi')} Kukka määräytyy syntymäkuukauden mukaan. Kimppu, Maljakko ja Viivapiirros näyttävät vain nimet eivätkä kuukausia, joten niissä voit valita minkä tahansa kahdestatoista kukasta valitsemalla sen kuukauden."),
        "de": ("Welche Blume gehört zu welchem Monat?", f"{month_list('de')} Die Blume richtet sich nach dem Geburtsmonat. Der Strauß, Die Vase und Strichzeichnung zeigen nur die Namen und nicht die Monate, dort kannst du also jede der zwölf Blumen wählen, indem du ihren Monat auswählst."),
        "fr": ("Quelle fleur correspond à quel mois\u00A0?", f"{month_list('fr')} La fleur dépend du mois de naissance. Le bouquet, Le vase et Dessin au trait n'affichent que les prénoms et pas les mois\u00A0: vous pouvez donc y choisir n'importe laquelle des douze fleurs en sélectionnant son mois."),
    }),
    ("faq-blommor-antal", {
        "sv": ("Hur många namn får plats?", "Buketten, Vasen, Kransen och Linjeteckning rymmer upp till åtta personer, Rad med namn och Pressade blommor upp till sex, Herbarium upp till tolv och En blomma en. Långa namnlistor delas automatiskt på två rader. Med många namn rekommenderar vi 30x40 eller större, så att namnen blir lätta att läsa."),
        "en": ("How many names fit?", "The bouquet, The vase, The wreath and Line drawing fit up to eight people, Row with names and Pressed flowers up to six, Herbarium up to twelve and One flower one. Long lists of names are split over two lines automatically. For many names we recommend 30x40 or larger so they're easy to read."),
        "da": ("Hvor mange navne er der plads til?", "Buketten, Vasen, Kransen og Stregtegning har plads til op til otte personer, Række med navne og Pressede blomster op til seks, Herbarium op til tolv og Én blomst én. Lange navnelister deles automatisk på to linjer. Med mange navne anbefaler vi 30x40 eller større, så navnene er nemme at læse."),
        "fi": ("Montako nimeä tauluun mahtuu?", "Kimppuun, Maljakkoon, Seppeleeseen ja Viivapiirrokseen mahtuu enintään kahdeksan henkilöä, Nimiriviin ja Prässättyihin kukkiin kuusi, Kasvioon kaksitoista ja Yhteen kukkaan yksi. Pitkät nimilistat jaetaan automaattisesti kahdelle riville. Monelle nimelle suosittelemme kokoa 30x40 tai suurempaa, jotta nimet on helppo lukea."),
        "de": ("Wie viele Namen passen darauf?", "Der Strauß, Die Vase, Der Kranz und Strichzeichnung bieten Platz für bis zu acht Personen, Reihe mit Namen und Gepresste Blumen für bis zu sechs, Herbarium für bis zu zwölf und Eine Blume für eine. Lange Namenslisten werden automatisch auf zwei Zeilen verteilt. Für viele Namen empfehlen wir 30x40 oder größer, damit sie gut lesbar sind."),
        "fr": ("Combien de prénoms peut-on ajouter\u00A0?", "Le bouquet, Le vase, La couronne et Dessin au trait accueillent jusqu'à huit personnes, Rangée de prénoms et Fleurs pressées jusqu'à six, Herbier jusqu'à douze et Une fleur une seule. Les longues listes de prénoms sont réparties automatiquement sur deux lignes. Pour beaucoup de prénoms, nous recommandons le format 30x40 ou plus grand, pour qu'ils restent faciles à lire."),
    }),
    ("faq-blommor-samma-manad", {
        "sv": ("Vad händer om två är födda samma månad?", "Då får båda samma blomma, som visas en gång för var och en. Är ni bara några stycken upprepas blommorna i Buketten, Vasen, Linjeteckning och Kransen så att tavlan ändå blir tät och fin."),
        "en": ("What if two people share a birth month?", "Then both get the same flower, shown once for each of them. If there are only a few of you, the flowers are repeated in The bouquet, The vase, Line drawing and The wreath so the print still looks full."),
        "da": ("Hvad sker der, hvis to er født i samme måned?", "Så får begge den samme blomst, som vises én gang for hver af dem. Er I kun få, gentages blomsterne i Buketten, Vasen, Stregtegning og Kransen, så plakaten stadig ser fyldig ud."),
        "fi": ("Entä jos kaksi on syntynyt samana kuukautena?", "Silloin molemmat saavat saman kukan, joka näkyy kerran kummallekin. Jos teitä on vain muutama, kukat toistuvat Kimpussa, Maljakossa, Viivapiirroksessa ja Seppeleessä, jotta taulu näyttää silti runsaalta."),
        "de": ("Was passiert, wenn zwei im selben Monat Geburtstag haben?", "Dann bekommen beide dieselbe Blume, die für jede Person einmal erscheint. Seid ihr nur wenige, werden die Blumen in den Stilen Der Strauß, Die Vase, Strichzeichnung und Der Kranz wiederholt, damit das Poster trotzdem üppig aussieht."),
        "fr": ("Que se passe-t-il si deux personnes sont nées le même mois\u00A0?", "Elles reçoivent toutes les deux la même fleur, qui apparaît une fois pour chacune. Si vous n'êtes que quelques-uns, les fleurs sont répétées dans les styles Le bouquet, Le vase, Dessin au trait et La couronne pour que l'affiche reste bien garnie."),
    }),
    ("faq-blommor-stilar", {
        "sv": ("Vad skiljer stilarna åt?", "Buketten, Vasen och Linjeteckning samlar blommorna i en bukett med namnen under. Kransen binder blommorna runt efternamnet. Rad med namn och Pressade blommor visar varje blomma för sig med namn och månad. Herbarium är en botanisk plansch med latinska namn, och En blomma är gjord för en person. Du kan byta stil när som helst i editorn, och namnen följer med."),
        "en": ("What's the difference between the styles?", "The bouquet, The vase and Line drawing gather the flowers in a bouquet with the names below. The wreath binds the flowers around your surname. Row with names and Pressed flowers show each flower on its own with a name and month. Herbarium is a botanical chart with Latin names, and One flower is made for one person. You can switch style at any time in the editor, and the names come along."),
        "da": ("Hvad er forskellen på stilarterne?", "Buketten, Vasen og Stregtegning samler blomsterne i en buket med navnene under. Kransen binder blomsterne rundt om efternavnet. Række med navne og Pressede blomster viser hver blomst for sig med navn og måned. Herbarium er en botanisk planche med latinske navne, og Én blomst er lavet til én person. Du kan skifte stilart når som helst i editoren, og navnene følger med."),
        "fi": ("Mitä eroa tyyleillä on?", "Kimppu, Maljakko ja Viivapiirros kokoavat kukat kimpuksi nimet alla. Seppele sitoo kukat sukunimen ympärille. Nimirivi ja Prässätyt kukat näyttävät jokaisen kukan erikseen nimen ja kuukauden kanssa. Kasvio on kasvitieteellinen taulu tieteellisine nimineen, ja Yksi kukka on tehty yhdelle ihmiselle. Voit vaihtaa tyyliä editorissa milloin tahansa, ja nimet säilyvät."),
        "de": ("Was unterscheidet die Stile?", "Der Strauß, Die Vase und Strichzeichnung vereinen die Blumen in einem Strauß mit den Namen darunter. Der Kranz bindet die Blumen um euren Nachnamen. Reihe mit Namen und Gepresste Blumen zeigen jede Blume einzeln mit Namen und Monat. Herbarium ist eine botanische Tafel mit lateinischen Namen, und Eine Blume ist für eine Person gemacht. Du kannst den Stil im Editor jederzeit wechseln, und die Namen bleiben erhalten."),
        "fr": ("Quelle est la différence entre les styles\u00A0?", "Le bouquet, Le vase et Dessin au trait réunissent les fleurs en un bouquet avec les prénoms en dessous. La couronne entoure votre nom de famille de fleurs. Rangée de prénoms et Fleurs pressées présentent chaque fleur séparément avec un prénom et un mois. Herbier est une planche botanique avec les noms latins, et Une fleur est pensée pour une seule personne. Vous pouvez changer de style à tout moment dans l'éditeur, et les prénoms sont conservés."),
    }),
    ("faq-blommor-texter", {
        "sv": ("Vilka texter kan jag ändra?", "Namnen skriver du och månaderna väljer du i editorn, och blommornas namn fylls i automatiskt på butikens språk. Rubriken och den egna raden, till exempel Familjen Lind eller Vi blommar tillsammans, skriver du själv, och du kan dölja dem om du vill ha tavlan helt ren. Du ser hela tiden hur tavlan blir."),
        "en": ("Which texts can I change?", "You type the names and choose the months in the editor, and the flower names are filled in automatically in the language of the shop. The heading and your own line, for example The Lind family or We bloom together, are yours to write, and you can hide them if you'd like a completely clean print. You can see the finished design the whole time."),
        "da": ("Hvilke tekster kan jeg ændre?", "Navnene skriver du, og månederne vælger du i editoren, og blomsternes navne udfyldes automatisk på butikkens sprog. Overskriften og din egen linje, for eksempel Familien Lind eller Vi blomstrer sammen, skriver du selv, og du kan skjule dem, hvis du vil have plakaten helt ren. Du ser hele tiden, hvordan plakaten bliver."),
        "fi": ("Mitä tekstejä voin muuttaa?", "Kirjoitat nimet ja valitset kuukaudet editorissa, ja kukkien nimet täyttyvät automaattisesti kaupan kielellä. Otsikon ja oman rivin, esimerkiksi Perhe Lind tai Kukoistamme yhdessä, kirjoitat itse, ja voit piilottaa ne, jos haluat taulusta täysin pelkistetyn. Näet koko ajan, millainen taulusta tulee."),
        "de": ("Welche Texte kann ich ändern?", "Die Namen gibst du ein und die Monate wählst du im Editor, und die Namen der Blumen werden automatisch in der Sprache des Shops eingetragen. Die Überschrift und deine eigene Zeile, zum Beispiel Familie Lind oder Wir blühen zusammen, schreibst du selbst, und du kannst sie ausblenden, wenn du ein ganz schlichtes Poster möchtest. Du siehst die ganze Zeit, wie dein Poster aussieht."),
        "fr": ("Quels textes puis-je modifier\u00A0?", "Vous saisissez les prénoms et choisissez les mois dans l'éditeur, et le nom des fleurs s'affiche automatiquement dans la langue de la boutique. Le titre et votre ligne personnelle, par exemple La famille Lind ou Nous fleurissons ensemble, sont à écrire vous-même, et vous pouvez les masquer si vous préférez une affiche épurée. Vous voyez le résultat à tout moment."),
    }),
]


def rich(text: str) -> str:
    return json.dumps({"type": "root", "children": [{"type": "paragraph", "children": [{"type": "text", "value": text}]}]}, ensure_ascii=False)


if __name__ == "__main__":
    for l, c in M.items():
        print(l, len(c["title"]), len(c["meta_title"]), len(c["meta_description"]), len(c["intro"]), len(c["body"]))
    print(month_list("sv"))
    print(month_list("fr"))
    print(month_list("de"))
