# Texter för Faktaplansch med valfri art: produkt, SEO, intro och FAQ på sv/en/da/fi/de/fr.
# Artlistorna byggs från editorns artdata (/tmp/species-names.json, dumpad från species.ts).
import json

LOCALES = ["en", "da", "fi", "de", "fr"]
PRODUCT_TYPE = {
    "en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste",
    "de": "Personalisiertes Poster", "fr": "Affiche personnalisée",
}
NAMES = json.load(open("/tmp/species-names.json"))["out"]
GROUP_ORDER = ["mammal", "bird", "fish", "insect", "flower"]
GROUP_LABEL = {
    "sv": {"mammal": "Däggdjur", "bird": "Fåglar", "fish": "Fiskar", "insect": "Insekter", "flower": "Växter"},
    "en": {"mammal": "Mammals", "bird": "Birds", "fish": "Fish", "insect": "Insects", "flower": "Plants"},
    "da": {"mammal": "Pattedyr", "bird": "Fugle", "fish": "Fisk", "insect": "Insekter", "flower": "Planter"},
    "fi": {"mammal": "Nisäkkäät", "bird": "Linnut", "fish": "Kalat", "insect": "Hyönteiset", "flower": "Kasvit"},
    "de": {"mammal": "Säugetiere", "bird": "Vögel", "fish": "Fische", "insect": "Insekten", "flower": "Pflanzen"},
    "fr": {"mammal": "Mammifères", "bird": "Oiseaux", "fish": "Poissons", "insect": "Insectes", "flower": "Plantes"},
}
AND = {"sv": "och", "en": "and", "da": "og", "fi": "ja", "de": "und", "fr": "et"}
COLON = {"fr": "\u00A0:"}


def low(name: str, lang: str) -> str:
    if lang == "de" or name.startswith("Atlantic"):
        return name
    return name[0].lower() + name[1:]


def joined(names, lang):
    names = [low(n, lang) for n in names]
    return ", ".join(names[:-1]) + f" {AND[lang]} " + names[-1]


def species_list(lang):
    parts = []
    for g in GROUP_ORDER:
        parts.append(f"{GROUP_LABEL[lang][g]}{COLON.get(lang, ':')} {joined(NAMES[lang][g], lang)}.")
    return " ".join(parts)


N = sum(len(v) for v in NAMES["sv"].values())
assert N == 40, N

M = {
    "sv": {
        "title": "Faktaplansch med valfri art",
        "meta_title": "Faktaplansch med valfri art – djur, fåglar och blommor | Arthena",
        "meta_description": "Välj bland 40 arter – igelkott, räv, älg, uggla, blåmes, gädda, vitsippa och fler – med kontrollerade fakta, åtta stilar och egen text. Tryckt nära dig.",
        "intro": "Din favoritart som faktaplansch – ett djur, en fågel, en fisk, en insekt eller en blomma – med kontrollerade fakta, åtta stilar och din egen text.",
        "keyword": "djurtavla",
        "body": (
            "<p>Är det igelkotten i trädgården, blåmesen vid fågelbordet, gäddan från sjön eller vitsipporna i skogen som är favoriten? Med Faktaplanschen blir arten en personlig tavla med namn, latinskt namn och fakta, ritad i akvarell och tusch. Du väljer art och stil, editorn fyller i faktan och du skriver din egen text.</p>"
            "<h2>40 arter att välja bland</h2>"
            f"<p>{species_list('sv')}</p>"
            "<h2>Fakta som stämmer</h2>"
            "<p>Faktan är kontrollerad mot källor som naturhistoriska museer, universitet och uppslagsverk. Du får artens namn och latinska namn, familj, mått och vikt, när den blommar, häckar, leker eller flyger, vad den äter, var den lever och vem som beskrev den först, till exempel Linné 1758. Varje art har dessutom en rolig fakta, som att en nyckelpiga kan äta 5\u00A0000 bladlöss under sitt liv eller att älgen kan dyka efter vattenväxter.</p>"
            "<h2>Åtta stilar</h2>"
            "<p>Faktaplansch är en klassisk plansch med arten och faktarutor. Skolplansch ser ut som en gammal skolplansch med två bilder av arten, och Fältguide har en månadsrad och ett måttstreck som visar storleken. Minimal låter namnet ta plats, och i Naturlig storlek ritas arten i verklig storlek eller i skala med en linjal under – små djur som humlan och nyckelpigan förstoras. Favoritdjuret är gjord för barnrummet med en färgglad bild och tre fakta med symboler, Linjeteckning är en ren tuschteckning och Herbarieark ser ut som en pressad växt med etikett, för växterna.</p>"
            "<h2>Din egen text</h2>"
            "<p>Namnet och faktan fyller editorn i när du väljer art, och de följer med när du byter stil. Rubriker, namn, platser och datum skriver du själv, till exempel Elsas favoritdjur, Mormors äng i Närke eller Fågelbordet hos farmor, och du ser hela tiden hur tavlan blir.</p>"
            "<h2>En present till den som älskar naturen</h2>"
            "<p>Faktaplanschen passar i barnrummet, hos fågelskådaren, fiskaren och trädgårdsvännen, och som present till födelsedag, dop eller jul. Välj barnets favoritdjur, mammas favoritblomma eller fisken från semestern. Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.</p>"
            "<p>Fler idéer till de små hittar du under <a href=\"/collections/fodelse-och-barn\">Födelse och barn</a>.</p>"
        ),
    },
    "en": {
        "title": "Nature Fact Poster with Your Choice of Species",
        "meta_title": "Nature Fact Poster – Animals, Birds and Flowers | Arthena",
        "meta_description": "Choose from 40 species – hedgehog, fox, moose, owl, blue tit, pike, wood anemone and more – with checked facts, eight styles and your own text.",
        "intro": "Your favourite species as a fact poster – an animal, bird, fish, insect or flower – with checked facts, eight styles and your own text.",
        "body": (
            "<p>Is it the hedgehog in the garden, the blue tit at the bird feeder, the pike from the lake or the wood anemones in the forest? With the Nature Fact Poster, your favourite species becomes a personal poster with its name, Latin name and facts, drawn in watercolour and ink. You choose the species and the style, the editor fills in the facts, and you add your own text.</p>"
            "<h2>40 species to choose from</h2>"
            f"<p>{species_list('en')}</p>"
            "<h2>Facts you can trust</h2>"
            "<p>The facts have been checked against sources such as natural history museums, universities and encyclopaedias. You get the species' name and Latin name, family, size and weight, when it flowers, breeds, spawns or flies, what it eats, where it lives and who first described it, for example Linnaeus in 1758. Every species also comes with a fun fact, such as a ladybird eating 5,000 aphids in its lifetime or a moose diving for water plants.</p>"
            "<h2>Eight styles</h2>"
            "<p>Fact poster is a classic chart with the species and fact boxes. School chart looks like an old classroom chart with two pictures of the species, and Field guide has a month bar and a scale bar showing the size. Minimal lets the name take centre stage, and in Life size the species is drawn at its real size or to scale with a ruler underneath – small creatures like the bumblebee and the ladybird are enlarged. Favourite animal is made for a child's room with a colourful scene and three facts with symbols, Line drawing is a clean ink drawing, and Herbarium sheet looks like a pressed plant with a label, for the plants.</p>"
            "<h2>Your own text</h2>"
            "<p>The editor fills in the name and the facts when you choose a species, and they carry over when you switch style. Headings, names, places and dates are up to you, for example Elsa's favourite animal, Grandma's meadow or The bird table at Granny's, and you can see the finished design the whole time.</p>"
            "<h2>A gift for nature lovers</h2>"
            "<p>The Nature Fact Poster suits a child's room, the birdwatcher, the angler and the keen gardener, and makes a lovely gift for a birthday, a christening or Christmas. Choose a child's favourite animal, Mum's favourite flower or the fish from the summer holiday. You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.</p>"
            "<p>More ideas for little ones are in our <a href=\"/en-eu/collections/fodelse-och-barn\">collection for babies and children</a>.</p>"
        ),
    },
    "da": {
        "title": "Faktaplakat med valgfri art",
        "meta_title": "Faktaplakat med valgfri art – dyr, fugle og blomster | Arthena",
        "meta_description": "Vælg mellem 40 arter – pindsvin, ræv, elg, natugle, blåmejse, gedde, hvid anemone og flere – med kontrollerede fakta, otte stilarter og egen tekst.",
        "intro": "Din yndlingsart som faktaplakat – et dyr, en fugl, en fisk, et insekt eller en blomst – med kontrollerede fakta, otte stilarter og din egen tekst.",
        "body": (
            "<p>Er det pindsvinet i haven, blåmejsen ved foderbrættet, gedden fra søen eller anemonerne i skoven, der er favoritten? Med Faktaplakaten bliver arten til en personlig plakat med navn, latinsk navn og fakta, tegnet i akvarel og tusch. Du vælger art og stilart, editoren udfylder fakta, og du skriver din egen tekst.</p>"
            "<h2>40 arter at vælge imellem</h2>"
            f"<p>{species_list('da')}</p>"
            "<h2>Fakta, der passer</h2>"
            "<p>Fakta er kontrolleret mod kilder som naturhistoriske museer, universiteter og opslagsværker. Du får artens navn og latinske navn, familie, mål og vægt, hvornår den blomstrer, yngler, gyder eller flyver, hvad den spiser, hvor den lever, og hvem der først beskrev den, for eksempel Linné i 1758. Hver art har desuden en sjov fakta, for eksempel at en mariehøne kan spise 5.000 bladlus i løbet af sit liv, eller at elgen kan dykke efter vandplanter.</p>"
            "<h2>Otte stilarter</h2>"
            "<p>Faktaplakat er en klassisk planche med arten og faktabokse. Skoleplanche ligner en gammel skoleplanche med to billeder af arten, og Felthåndbog har en månedsrække og en målestreg, der viser størrelsen. Minimal lader navnet fylde, og i Naturlig størrelse tegnes arten i sin rigtige størrelse eller i målestok med en lineal under – små dyr som humlebien og mariehønen forstørres. Yndlingsdyret er lavet til børneværelset med et farverigt billede og tre fakta med symboler, Stregtegning er en ren tuschtegning, og Herbarieark ligner en presset plante med etiket, til planterne.</p>"
            "<h2>Din egen tekst</h2>"
            "<p>Navnet og fakta udfylder editoren, når du vælger art, og de følger med, når du skifter stilart. Overskrifter, navne, steder og datoer skriver du selv, for eksempel Elsas yndlingsdyr, Mormors eng eller Foderbrættet hos farmor, og du ser hele tiden, hvordan plakaten bliver.</p>"
            "<h2>En gave til naturelskeren</h2>"
            "<p>Faktaplakaten passer til børneværelset, fuglekiggeren, lystfiskeren og haveentusiasten og er en fin gave til fødselsdag, barnedåb eller jul. Vælg barnets yndlingsdyr, mors yndlingsblomst eller fisken fra sommerferien. Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.</p>"
            "<p>Flere idéer til de små finder du i vores <a href=\"/da-dk/collections/fodelse-och-barn\">kollektion til baby og børn</a>.</p>"
        ),
    },
    "fi": {
        "title": "Faktajuliste valitsemastasi lajista",
        "meta_title": "Faktajuliste valitsemastasi lajista – eläimet ja kukat | Arthena",
        "meta_description": "Valitse 40 lajista – siili, kettu, hirvi, lehtopöllö, sinitiainen, hauki, valkovuokko ja muut – tarkistetut faktat, kahdeksan tyyliä ja oma teksti.",
        "intro": "Lempilajisi faktajulisteena – eläin, lintu, kala, hyönteinen tai kukka – tarkistetuin faktoin, kahdeksassa tyylissä ja omalla tekstilläsi.",
        "body": (
            "<p>Onko suosikkisi puutarhan siili, lintulaudan sinitiainen, järven hauki vai metsän valkovuokot? Faktajulisteella laji muuttuu persoonalliseksi julisteeksi, jossa on nimi, tieteellinen nimi ja faktat, piirrettynä vesiväreillä ja tussilla. Valitset lajin ja tyylin, editori täyttää faktat ja kirjoitat oman tekstisi.</p>"
            "<h2>40 lajia</h2>"
            f"<p>{species_list('fi')}</p>"
            "<h2>Faktat, joihin voi luottaa</h2>"
            "<p>Faktat on tarkistettu luonnontieteellisten museoiden, yliopistojen ja tietosanakirjojen kaltaisista lähteistä. Saat lajin nimen ja tieteellisen nimen, heimon, koon ja painon, ajan, jolloin se kukkii, pesii, kutee tai lentää, mitä se syö, missä se elää ja kuka sen ensimmäisenä kuvasi, esimerkiksi Linné vuonna 1758. Jokaisella lajilla on lisäksi hauska fakta, kuten että leppäkerttu voi syödä elämänsä aikana 5\u00A0000 kirvaa tai että hirvi voi sukeltaa vesikasvien perään.</p>"
            "<h2>Kahdeksan tyyliä</h2>"
            "<p>Faktajuliste on klassinen opetustaulu, jossa on laji ja faktaruudut. Koulutaulu muistuttaa vanhaa koulun opetustaulua, jossa lajista on kaksi kuvaa, ja Kenttäoppaassa on kuukausirivi ja mittajana, joka näyttää koon. Minimalistinen antaa nimelle tilaa, ja Luonnollinen koko -tyylissä laji piirretään todelliseen kokoonsa tai mittakaavaan viivaimen kanssa – pienet eläimet, kuten kimalainen ja leppäkerttu, suurennetaan. Lempieläin on tehty lastenhuoneeseen värikkäällä kuvalla ja kolmella symbolein merkityllä faktalla, Viivapiirros on pelkistetty tussipiirros ja Herbaarioarkki muistuttaa prässättyä kasvia etiketteineen, kasveille.</p>"
            "<h2>Oma tekstisi</h2>"
            "<p>Editori täyttää nimen ja faktat, kun valitset lajin, ja ne säilyvät, kun vaihdat tyyliä. Otsikot, nimet, paikat ja päivämäärät kirjoitat itse, esimerkiksi Elsan lempieläin, Mummon niitty tai Mummolan lintulauta, ja näet koko ajan, millainen taulusta tulee.</p>"
            "<h2>Lahja luonnon ystävälle</h2>"
            "<p>Faktajuliste sopii lastenhuoneeseen, lintuharrastajalle, kalastajalle ja puutarhaihmiselle, ja se on kaunis lahja syntymäpäiväksi, ristiäisiin tai jouluksi. Valitse lapsen lempieläin, äidin lempikukka tai kesälomalla saatu kala. Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja taulu painetaan lähelläsi.</p>"
            "<p>Lisää ideoita pienille löydät <a href=\"/fi-fi/collections/fodelse-och-barn\">vauvojen ja lasten kokoelmastamme</a>.</p>"
        ),
    },
    "de": {
        "title": "Natur-Steckbrief mit Art nach Wahl",
        "meta_title": "Natur-Steckbrief mit Art nach Wahl – Tiere, Vögel, Blumen | Arthena",
        "meta_description": "Wähle aus 40 Arten – Igel, Fuchs, Elch, Waldkauz, Blaumeise, Hecht, Buschwindröschen und mehr – mit geprüften Fakten, acht Stilen und eigenem Text.",
        "intro": "Deine Lieblingsart als Steckbrief – ein Tier, ein Vogel, ein Fisch, ein Insekt oder eine Blume – mit geprüften Fakten, acht Stilen und deinem eigenen Text.",
        "body": (
            "<p>Ist es der Igel im Garten, die Blaumeise am Futterhaus, der Hecht aus dem See oder das Buschwindröschen im Wald? Mit dem Natur-Steckbrief wird deine Lieblingsart zu einem persönlichen Poster mit Namen, lateinischem Namen und Fakten, gezeichnet in Aquarell und Tusche. Du wählst Art und Stil, der Editor trägt die Fakten ein, und du schreibst deinen eigenen Text.</p>"
            "<h2>40 Arten zur Auswahl</h2>"
            f"<p>{species_list('de')}</p>"
            "<h2>Fakten, die stimmen</h2>"
            "<p>Die Fakten sind anhand von Quellen wie naturkundlichen Museen, Universitäten und Lexika geprüft. Du bekommst den Namen und den lateinischen Namen der Art, die Familie, Größe und Gewicht, wann sie blüht, brütet, laicht oder fliegt, was sie frisst, wo sie lebt und wer sie zuerst beschrieben hat, zum Beispiel Linné im Jahr 1758. Zu jeder Art gibt es außerdem einen lustigen Fakt, etwa dass ein Marienkäfer in seinem Leben 5.000 Blattläuse fressen kann oder dass der Elch nach Wasserpflanzen taucht.</p>"
            "<h2>Acht Stile</h2>"
            "<p>Steckbrief ist eine klassische Tafel mit der Art und Faktenfeldern. Schulwandbild sieht aus wie eine alte Schulwandtafel mit zwei Abbildungen der Art, und Naturführer hat eine Monatsleiste und einen Maßstab, der die Größe zeigt. Minimal stellt den Namen in den Mittelpunkt, und in Lebensgröße wird die Art in ihrer echten Größe oder im Maßstab gezeichnet, mit einem Lineal darunter – kleine Tiere wie Hummel und Marienkäfer werden vergrößert. Lieblingstier ist fürs Kinderzimmer gemacht, mit einem farbenfrohen Bild und drei Fakten mit Symbolen, Strichzeichnung ist eine klare Tuschezeichnung, und Herbarbogen sieht aus wie eine gepresste Pflanze mit Etikett, für die Pflanzen.</p>"
            "<h2>Dein eigener Text</h2>"
            "<p>Namen und Fakten trägt der Editor ein, wenn du eine Art wählst, und sie bleiben erhalten, wenn du den Stil wechselst. Überschriften, Namen, Orte und Daten schreibst du selbst, zum Beispiel Elsas Lieblingstier, Omas Wiese oder Das Futterhaus bei Oma, und du siehst die ganze Zeit, wie dein Bild aussieht.</p>"
            "<h2>Ein Geschenk für Naturliebhaber</h2>"
            "<p>Der Natur-Steckbrief passt ins Kinderzimmer, zu Vogelbeobachtern, Anglern und Gartenfreunden und ist ein schönes Geschenk zum Geburtstag, zur Taufe oder zu Weihnachten. Wähle das Lieblingstier eines Kindes, Mamas Lieblingsblume oder den Fisch aus dem Sommerurlaub. Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.</p>"
            "<p>Mehr Ideen für die Kleinen findest du in unserer <a href=\"/de-de/collections/fodelse-och-barn\">Kollektion für Babys und Kinder</a>.</p>"
        ),
    },
    "fr": {
        "title": "Fiche nature avec l'espèce de votre choix",
        "meta_title": "Fiche nature personnalisée – animaux, oiseaux, fleurs | Arthena",
        "meta_description": "Choisissez parmi 40 espèces – hérisson, renard, élan, chouette, mésange, brochet, anémone… – avec des faits vérifiés, huit styles et votre texte.",
        "intro": "Votre espèce préférée en fiche nature – un animal, un oiseau, un poisson, un insecte ou une fleur – avec des informations vérifiées, huit styles et votre propre texte.",
        "body": (
            "<p>Le hérisson du jardin, la mésange bleue de la mangeoire, le brochet du lac ou les anémones des bois\u00A0? Avec la Fiche nature, votre espèce préférée devient une affiche personnalisée avec son nom, son nom latin et ses caractéristiques, dessinée à l'aquarelle et à l'encre. Vous choisissez l'espèce et le style, l'éditeur remplit les informations et vous ajoutez votre propre texte.</p>"
            "<h2>40 espèces au choix</h2>"
            f"<p>{species_list('fr')}</p>"
            "<h2>Des informations vérifiées</h2>"
            "<p>Les informations ont été vérifiées auprès de sources comme des muséums d'histoire naturelle, des universités et des encyclopédies. Vous obtenez le nom et le nom latin de l'espèce, sa famille, sa taille et son poids, sa période de floraison, de nidification, de frai ou de vol, son alimentation, son habitat et le nom de celui qui l'a décrite le premier, par exemple Linné en 1758. Chaque espèce s'accompagne aussi d'une anecdote, comme la coccinelle qui peut manger 5\u00A0000 pucerons au cours de sa vie ou l'élan qui plonge pour atteindre les plantes aquatiques.</p>"
            "<h2>Huit styles</h2>"
            "<p>Fiche nature est une planche classique avec l'espèce et des encadrés d'informations. Planche scolaire ressemble à une ancienne planche d'école avec deux illustrations de l'espèce, et Guide de terrain comporte une frise des mois et une barre d'échelle qui montre la taille. Minimal met le nom en valeur, et Taille réelle dessine l'espèce à sa vraie taille ou à l'échelle, avec une règle en dessous\u00A0; les petites bêtes comme le bourdon et la coccinelle sont agrandies. Animal préféré est pensé pour la chambre d'enfant, avec une illustration colorée et trois informations accompagnées de symboles, Dessin au trait est un dessin épuré à l'encre et Planche d'herbier ressemble à une plante séchée avec son étiquette, pour les plantes.</p>"
            "<h2>Votre propre texte</h2>"
            "<p>L'éditeur remplit le nom et les informations lorsque vous choisissez une espèce, et ils sont conservés quand vous changez de style. Les titres, prénoms, lieux et dates sont à écrire vous-même, par exemple L'animal préféré d'Elsa, Le pré de mamie ou La mangeoire chez grand-mère, et vous voyez le résultat à tout moment.</p>"
            "<h2>Un cadeau pour les amoureux de la nature</h2>"
            "<p>La Fiche nature trouve sa place dans une chambre d'enfant, chez l'ornithologue amateur, le pêcheur ou le jardinier, et fait un joli cadeau d'anniversaire, de baptême ou de Noël. Choisissez l'animal préféré d'un enfant, la fleur préférée de maman ou le poisson des vacances d'été. Vous choisissez affiche, toile, poster métal ou plexiglas en plusieurs formats, avec ou sans cadre, et l'affiche est imprimée près de chez vous.</p>"
            "<p>Retrouvez d'autres idées pour les petits dans notre <a href=\"/fr-fr/collections/fodelse-och-barn\">collection bébés et enfants</a>.</p>"
        ),
    },
}

FAQ = [
    ("faq-fakta-arter", {
        "sv": ("Vilka arter kan jag välja?", f"Du kan välja bland 40 arter. {species_list('sv')} Herbariearket visar bara växter."),
        "en": ("Which species can I choose?", f"You can choose from 40 species. {species_list('en')} The Herbarium sheet style shows plants only."),
        "da": ("Hvilke arter kan jeg vælge?", f"Du kan vælge mellem 40 arter. {species_list('da')} Stilarten Herbarieark viser kun planter."),
        "fi": ("Mitä lajeja voin valita?", f"Voit valita 40 lajista. {species_list('fi')} Herbaarioarkki-tyyli näyttää vain kasveja."),
        "de": ("Welche Arten kann ich wählen?", f"Du kannst aus 40 Arten wählen. {species_list('de')} Der Stil Herbarbogen zeigt nur Pflanzen."),
        "fr": ("Quelles espèces puis-je choisir\u00A0?", f"Vous pouvez choisir parmi 40 espèces. {species_list('fr')} Le style Planche d'herbier ne montre que des plantes."),
    }),
    ("faq-fakta-kallor", {
        "sv": ("Var kommer faktan ifrån?", "Faktan är kontrollerad mot källor som naturhistoriska museer, universitet, myndigheter och uppslagsverk. Mått och vikter gäller vuxna djur och växter, och månaderna visar den vanliga perioden i norra och mellersta Europa – de kan skilja några veckor mellan norr och söder och från år till år."),
        "en": ("Where do the facts come from?", "The facts have been checked against sources such as natural history museums, universities, public agencies and encyclopaedias. Sizes and weights refer to adult animals and plants, and the months show the usual period in northern and central Europe – they can differ by a few weeks from north to south and from year to year."),
        "da": ("Hvor kommer fakta fra?", "Fakta er kontrolleret mod kilder som naturhistoriske museer, universiteter, myndigheder og opslagsværker. Mål og vægt gælder voksne dyr og planter, og månederne viser den almindelige periode i Nord- og Mellemeuropa – de kan variere med et par uger fra nord til syd og fra år til år."),
        "fi": ("Mistä faktat ovat peräisin?", "Faktat on tarkistettu luonnontieteellisten museoiden, yliopistojen, viranomaisten ja tietosanakirjojen kaltaisista lähteistä. Koot ja painot koskevat aikuisia eläimiä ja kasveja, ja kuukaudet näyttävät tavallisen ajan Pohjois- ja Keski-Euroopassa – ne voivat vaihdella muutamalla viikolla pohjoisesta etelään ja vuodesta toiseen."),
        "de": ("Woher kommen die Fakten?", "Die Fakten sind anhand von Quellen wie naturkundlichen Museen, Universitäten, Behörden und Lexika geprüft. Größen und Gewichte gelten für ausgewachsene Tiere und Pflanzen, und die Monate zeigen den üblichen Zeitraum in Nord- und Mitteleuropa – sie können sich von Nord nach Süd und von Jahr zu Jahr um einige Wochen unterscheiden."),
        "fr": ("D'où viennent les informations\u00A0?", "Les informations ont été vérifiées auprès de sources comme des muséums d'histoire naturelle, des universités, des organismes publics et des encyclopédies. Les tailles et les poids concernent des animaux et des plantes adultes, et les mois indiquent la période habituelle en Europe du Nord et en Europe centrale\u00A0; ils peuvent varier de quelques semaines du nord au sud et d'une année à l'autre."),
    }),
    ("faq-fakta-storlek", {
        "sv": ("Hur fungerar Naturlig storlek?", "I stilen Naturlig storlek ritas arten i verklig storlek om den får plats, annars i skala, till exempel 1:5. Små djur som humlan och nyckelpigan förstoras i stället, till exempel 10:1. Linjalen under bilden och skalan visar hur stor arten är i verkligheten."),
        "en": ("How does Life size work?", "In the Life size style the species is drawn at its real size if it fits, otherwise to scale, for example 1:5. Small creatures such as the bumblebee and the ladybird are enlarged instead, for example 10:1. The ruler under the picture and the scale show how big the species really is."),
        "da": ("Hvordan fungerer Naturlig størrelse?", "I stilarten Naturlig størrelse tegnes arten i sin rigtige størrelse, hvis den kan være der, ellers i målestok, for eksempel 1:5. Små dyr som humlebien og mariehønen forstørres i stedet, for eksempel 10:1. Linealen under billedet og målestokken viser, hvor stor arten er i virkeligheden."),
        "fi": ("Miten Luonnollinen koko toimii?", "Luonnollinen koko -tyylissä laji piirretään todelliseen kokoonsa, jos se mahtuu, muuten mittakaavassa, esimerkiksi 1:5. Pienet eläimet, kuten kimalainen ja leppäkerttu, suurennetaan sen sijaan, esimerkiksi 10:1. Kuvan alla oleva viivain ja mittakaava kertovat, kuinka suuri laji on todellisuudessa."),
        "de": ("Wie funktioniert Lebensgröße?", "Im Stil Lebensgröße wird die Art in ihrer echten Größe gezeichnet, wenn sie Platz hat, sonst im Maßstab, zum Beispiel 1:5. Kleine Tiere wie Hummel und Marienkäfer werden stattdessen vergrößert, zum Beispiel 10:1. Das Lineal unter dem Bild und der Maßstab zeigen, wie groß die Art in Wirklichkeit ist."),
        "fr": ("Comment fonctionne Taille réelle\u00A0?", "Dans le style Taille réelle, l'espèce est dessinée à sa vraie taille si elle tient sur l'affiche, sinon à l'échelle, par exemple 1:5. Les petites bêtes comme le bourdon et la coccinelle sont au contraire agrandies, par exemple 10:1. La règle sous l'illustration et l'échelle indiquent la taille réelle de l'espèce."),
    }),
    ("faq-fakta-texter", {
        "sv": ("Vilka texter kan jag ändra?", "Artens namn, latinska namn och fakta fylls i automatiskt när du väljer art, så att de alltid stämmer. Rubriker, namn, platser och datum skriver du själv, och du kan dölja dem om du vill ha tavlan helt ren. Du ser hela tiden hur tavlan blir."),
        "en": ("Which texts can I change?", "The species' name, Latin name and facts are filled in automatically when you choose a species, so they're always correct. Headings, names, places and dates are yours to write, and you can hide them if you'd like a completely clean poster. You can see the finished design the whole time."),
        "da": ("Hvilke tekster kan jeg ændre?", "Artens navn, latinske navn og fakta udfyldes automatisk, når du vælger art, så de altid passer. Overskrifter, navne, steder og datoer skriver du selv, og du kan skjule dem, hvis du vil have plakaten helt ren. Du ser hele tiden, hvordan plakaten bliver."),
        "fi": ("Mitä tekstejä voin muuttaa?", "Lajin nimi, tieteellinen nimi ja faktat täyttyvät automaattisesti, kun valitset lajin, joten ne ovat aina oikein. Otsikot, nimet, paikat ja päivämäärät kirjoitat itse, ja voit piilottaa ne, jos haluat taulusta täysin pelkistetyn. Näet koko ajan, millainen taulusta tulee."),
        "de": ("Welche Texte kann ich ändern?", "Name, lateinischer Name und Fakten der Art werden automatisch eingetragen, wenn du eine Art wählst, damit sie immer stimmen. Überschriften, Namen, Orte und Daten schreibst du selbst, und du kannst sie ausblenden, wenn du ein ganz schlichtes Bild möchtest. Du siehst die ganze Zeit, wie dein Bild aussieht."),
        "fr": ("Quels textes puis-je modifier\u00A0?", "Le nom, le nom latin et les informations sur l'espèce se remplissent automatiquement lorsque vous choisissez une espèce, pour qu'ils soient toujours exacts. Les titres, prénoms, lieux et dates sont à écrire vous-même, et vous pouvez les masquer si vous préférez une affiche épurée. Vous voyez le résultat à tout moment."),
    }),
    ("faq-fakta-sprak", {
        "sv": ("Vilket språk står faktan på?", "Faktan följer språket i butiken du beställer från, så här står den på svenska. Det latinska namnet är detsamma på alla språk."),
        "en": ("Which language are the facts in?", "The facts follow the language of the shop you order from, so here they're in English. The Latin name is the same in every language."),
        "da": ("Hvilket sprog står fakta på?", "Fakta følger sproget i den butik, du bestiller fra, så her står de på dansk. Det latinske navn er det samme på alle sprog."),
        "fi": ("Millä kielellä faktat ovat?", "Faktat ovat sen kaupan kielellä, josta tilaat, joten täällä ne ovat suomeksi. Tieteellinen nimi on sama kaikilla kielillä."),
        "de": ("In welcher Sprache stehen die Fakten?", "Die Fakten folgen der Sprache des Shops, in dem du bestellst, hier also Deutsch. Der lateinische Name ist in allen Sprachen gleich."),
        "fr": ("Dans quelle langue sont les informations\u00A0?", "Les informations suivent la langue de la boutique où vous commandez, ici le français. Le nom latin est le même dans toutes les langues."),
    }),
]


def rich(text: str) -> str:
    return json.dumps({"type": "root", "children": [{"type": "paragraph", "children": [{"type": "text", "value": text}]}]}, ensure_ascii=False)


if __name__ == "__main__":
    for l, c in M.items():
        print(l, len(c["meta_title"]), len(c["meta_description"]), len(c["intro"]), len(c["body"]))
    print(species_list("en"))
    print(species_list("fr"))
