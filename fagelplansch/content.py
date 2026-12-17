# Texter för Fågelplansch med svenska fåglar: produkt, SEO, intro och FAQ på
# sv/en/da/fi/de/fr. Fåglarnas namn kommer från editorns
# src/lib/nature/garden-birds.ts (dumpad till birds.json bredvid skriptet).
import json
import os
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
LOCALES = ["en", "da", "fi", "de", "fr"]
PRODUCT_TYPE = {
    "en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste",
    "de": "Personalisiertes Poster", "fr": "Affiche personnalisée",
}
AND = {"sv": "och", "en": "and", "da": "og", "fi": "ja", "de": "und", "fr": "et"}
BIRDS = json.load(open(os.path.join(HERE, "birds.json"), encoding="utf-8"))


# Bokstäverna efter z i de nordiska alfabeten.
NORDIC = {"sv": "åäö", "fi": "åäö", "da": "æøå"}


def _key(lang, s):
    s = s.casefold()
    if lang in NORDIC:
        return "".join("z" + str(NORDIC[lang].index(c) + 1) if c in NORDIC[lang] else c for c in s)
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


def bird_list(lang):
    names = [b["names"][lang] for b in BIRDS]
    # Mitt i en mening med liten begynnelsebokstav, utom tyskans substantiv
    # (och egennamn inne i namnet, som d'Europe).
    if lang != "de":
        names = [n[0].lower() + n[1:] for n in names]
    names.sort(key=lambda n: _key(lang, n))
    return ", ".join(names[:-1]) + f" {AND[lang]} " + names[-1]


L = {lang: bird_list(lang) for lang in ["sv", "en", "da", "fi", "de", "fr"]}

M = {
    "sv": {
        "title": "Fågelplansch med svenska fåglar – era fåglar och namn",
        "meta_title": "Fågelplansch med svenska fåglar och ert namn | Arthena",
        "meta_description": "Personlig fågelplansch med svenska fåglar: välj upp till sex av 20 fåglar från er trädgård, lägg till namn och se tavlan direkt.",
        "intro": "Fåglarna vid ert hus som personlig plansch – välj bland tjugo fåglar, i tre stilar och med era namn.",
        "keyword": "fågelplansch",
        "body": (
            "<p>Talgoxen på fågelbordet, rödhaken under syrenen och domherrarna som kommer när snön faller. På fågelplanschen blir fåglarna vid ert hus en personlig tavla i akvarell och tusch, med fåglarnas namn och latinska namn. Du väljer fåglarna och stilen och ser tavlan direkt.</p>"
            "<h2>Tjugo fåglar</h2>"
            f"<p>Du väljer bland {L['sv']}. Varje fågel är tecknad med sina kännetecken, som domherrens röda bröst, steglitsens röda ansikte, sidensvansens tofs och stjärtmesens långa stjärt, och det latinska namnet fylls i automatiskt.</p>"
            "<h2>Tre stilar</h2>"
            "<p>Fåglarna vid vårt hus sätter upp till sex fåglar på var sin kvist med ett nummer och en förklaring med namn och latin, under en rubrik som Fåglarna vid Lindgården. Familjen på grenen ger varje person en egen fågel på samma gren, med namnet under och mindre fåglar för barnen. Skolplansch är en fågelplansch i gammal stil med ram och nummer, namn och latin under varje fågel.</p>"
            "<h2>Era fåglar och namn</h2>"
            "<p>Fåglarna och deras ordning väljer du i editorn, och på grenen skriver du ett namn under varje fågel. Rubriken och raderna, som Våra vintergäster eller Hemma i Örebro sedan 2015, skriver du själv.</p>"
            "<h2>En present till fågelvänner</h2>"
            "<p>Fågelplanschen passar som inflyttningspresent och till födelsedagen, mors dag, fars dag och jul, till fågelskådaren och till familjen som matar fåglarna varje vinter. Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.</p>"
            "<p>Fler idéer hittar du under <a href=\"/collections/inflyttningspresenter\">Inflyttningspresenter</a>.</p>"
        ),
    },
    "en": {
        "title": "Personalised Bird Print – Your Garden Birds and Names",
        "meta_title": "Personalised Garden Bird Print | Arthena",
        "meta_description": "A personalised bird print in school chart style: choose up to six of 20 garden birds, add your names and see the print straight away.",
        "intro": "The birds at your house as a personal print – choose from twenty birds, in three styles and with your names.",
        "body": (
            "<p>The great tit at the bird table, the robin under the lilac and the bullfinches that arrive when the snow falls. The bird print turns the birds at your house into a personal piece in watercolour and ink, with the name and Latin name of each bird. You choose the birds and the style and see the print straight away.</p>"
            "<h2>Twenty birds</h2>"
            f"<p>Choose from {L['en']}. Each bird is drawn with its own features, such as the red breast of the bullfinch, the red face of the goldfinch, the crest of the waxwing and the long tail of the long-tailed tit, and the Latin name is filled in automatically.</p>"
            "<h2>Three styles</h2>"
            "<p>The birds at our house places up to six birds on a twig each, with a number and a key with the names and Latin names, under a heading such as The birds at Lindgården. The family on the branch gives each person their own bird on the same branch, with the name underneath and smaller birds for the children. School chart is an old-fashioned bird plate with a frame and the number, name and Latin name under each bird.</p>"
            "<h2>Your birds and names</h2>"
            "<p>You choose the birds and their order in the editor, and on the branch you write a name under each bird. The heading and lines, such as Our winter visitors or At home in Örebro since 2015, are up to you.</p>"
            "<h2>A gift for bird lovers</h2>"
            "<p>The bird print makes a lovely housewarming gift and a present for birthdays, Mother's Day, Father's Day and Christmas, for the birdwatcher and for the family that feeds the birds every winter. You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.</p>"
            "<p>More ideas are in our <a href=\"/en-eu/collections/inflyttningspresenter\">housewarming gifts</a>.</p>"
        ),
    },
    "da": {
        "title": "Fugleplakat med jeres fugle – 20 havefugle og navne",
        "meta_title": "Fugleplakat med jeres fugle – personlig plakat | Arthena",
        "meta_description": "Personlig fugleplakat i skoleplanchestil: vælg op til seks af 20 havefugle, tilføj jeres navne, og se plakaten med det samme.",
        "intro": "Fuglene ved jeres hus som personlig plakat – vælg mellem tyve fugle, i tre stilarter og med jeres navne.",
        "body": (
            "<p>Musvitten på foderbrættet, rødhalsen under syrenen og dompapperne, der kommer, når sneen falder. Fugleplakaten gør fuglene ved jeres hus til en personlig plakat i akvarel og tusch med fuglenes navne og latinske navne. Du vælger fugle og stilart og ser plakaten med det samme.</p>"
            "<h2>Tyve fugle</h2>"
            f"<p>Du vælger mellem {L['da']}. Hver fugl er tegnet med sine kendetegn, som dompappens røde bryst, stillitsens røde ansigt, silkehalens top og halemejsens lange hale, og det latinske navn udfyldes automatisk.</p>"
            "<h2>Tre stilarter</h2>"
            "<p>Fuglene ved vores hus sætter op til seks fugle på hver sin kvist med et nummer og en forklaring med navne og latin under en overskrift som Fuglene ved Lindgården. Familien på grenen giver hver person sin egen fugl på samme gren med navnet under og mindre fugle til børnene. Skoleplanche er en fugleplanche i gammel stil med ramme og nummer, navn og latin under hver fugl.</p>"
            "<h2>Jeres fugle og navne</h2>"
            "<p>Fuglene og rækkefølgen vælger du i editoren, og på grenen skriver du et navn under hver fugl. Overskriften og linjerne, som Vores vintergæster eller Hjemme i Örebro siden 2015, skriver du selv.</p>"
            "<h2>En gave til fuglevenner</h2>"
            "<p>Fugleplakaten er en fin indflytningsgave og passer til fødselsdagen, mors dag, fars dag og jul, til fuglekiggeren og til familien, der fodrer fuglene hver vinter. Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.</p>"
            "<p>Flere idéer finder du i vores <a href=\"/da-dk/collections/inflyttningspresenter\">indflytningsgaver</a>.</p>"
        ),
    },
    "fi": {
        "title": "Lintujuliste pihanne linnuista – 20 lintua ja nimet",
        "meta_title": "Persoonallinen lintujuliste pihan linnuista | Arthena",
        "meta_description": "Persoonallinen lintujuliste koulutaulun tyyliin: valitse enintään kuusi lintua 20 pihalinnusta, lisää nimenne ja näet julisteen heti.",
        "intro": "Kotipihanne linnut persoonallisena julisteena – valitse kahdestakymmenestä linnusta, kolmessa tyylissä ja nimienne kanssa.",
        "body": (
            "<p>Talitiainen lintulaudalla, punarinta syreenin alla ja punatulkut, jotka tulevat lumen mukana. Lintujulisteessa kotipihanne linnut muuttuvat persoonalliseksi tauluksi vesiväreillä ja tussilla, ja jokaisen linnun nimi ja tieteellinen nimi ovat mukana. Valitset linnut ja tyylin ja näet julisteen heti.</p>"
            "<h2>Kaksikymmentä lintua</h2>"
            f"<p>Valittavana ovat {L['fi']}. Jokainen lintu on piirretty tuntomerkkeineen, kuten punatulkun punainen rinta, tiklin punainen naama, tilhen töyhtö ja pyrstötiaisen pitkä pyrstö, ja tieteellinen nimi täyttyy automaattisesti.</p>"
            "<h2>Kolme tyyliä</h2>"
            "<p>Kotipihan linnut asettaa enintään kuusi lintua kukin omalle oksalleen numeroineen ja selitteineen, jossa ovat nimet ja tieteelliset nimet, otsikon kuten Lindgårdenin linnut alle. Perhe oksalla antaa jokaiselle oman linnun samalle oksalle, nimi alla ja lapsille pienemmät linnut. Koulutaulu on vanhanaikainen lintutaulu kehyksineen, ja jokaisen linnun alla ovat numero, nimi ja tieteellinen nimi.</p>"
            "<h2>Teidän lintunne ja nimenne</h2>"
            "<p>Linnut ja niiden järjestyksen valitset editorissa, ja oksalla kirjoitat nimen jokaisen linnun alle. Otsikon ja rivit, kuten Talvivieraamme tai Kotona Örebrossa vuodesta 2015, kirjoitat itse.</p>"
            "<h2>Lahja lintujen ystävälle</h2>"
            "<p>Lintujuliste sopii tupaantuliaislahjaksi sekä syntymäpäivään, äitienpäivään, isänpäivään ja jouluun, lintuharrastajalle ja perheelle, joka ruokkii lintuja joka talvi. Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja juliste painetaan lähelläsi.</p>"
            "<p>Lisää ideoita löydät <a href=\"/fi-fi/collections/inflyttningspresenter\">tupaantuliaislahjoista</a>.</p>"
        ),
    },
    "de": {
        "title": "Vogelposter mit deinen Gartenvögeln – 20 Vögel und Namen",
        "meta_title": "Personalisiertes Vogelposter mit Gartenvögeln | Arthena",
        "meta_description": "Personalisiertes Vogelposter im Schulwandbild-Stil: Wähle bis zu sechs von 20 Gartenvögeln, füge Namen hinzu und sieh dein Poster sofort.",
        "intro": "Die Vögel an deinem Haus als persönliches Poster – wähle aus zwanzig Vögeln, in drei Stilen und mit euren Namen.",
        "body": (
            "<p>Die Kohlmeise am Futterhaus, das Rotkehlchen unter dem Flieder und die Gimpel, die mit dem ersten Schnee kommen. Das Vogelposter macht die Vögel an deinem Haus zu einem persönlichen Bild in Aquarell und Tusche, mit dem Namen und dem lateinischen Namen jedes Vogels. Du wählst Vögel und Stil und siehst dein Poster sofort.</p>"
            "<h2>Zwanzig Vögel</h2>"
            f"<p>Du wählst aus {L['de']}. Jeder Vogel ist mit seinen Merkmalen gezeichnet, etwa der roten Brust des Gimpels, dem roten Gesicht des Stieglitzes, der Haube des Seidenschwanzes und dem langen Schwanz der Schwanzmeise, und der lateinische Name wird automatisch eingetragen.</p>"
            "<h2>Drei Stile</h2>"
            "<p>Die Vögel an unserem Haus setzt bis zu sechs Vögel auf je einen Zweig, mit einer Nummer und einer Legende mit Namen und Latein, unter einer Überschrift wie Die Vögel am Lindgården. Die Familie auf dem Ast gibt jeder Person einen eigenen Vogel auf demselben Ast, mit dem Namen darunter und kleineren Vögeln für die Kinder. Schulwandbild ist eine Vogeltafel im alten Stil mit Rahmen und Nummer, Name und Latein unter jedem Vogel.</p>"
            "<h2>Eure Vögel und Namen</h2>"
            "<p>Die Vögel und ihre Reihenfolge wählst du im Editor, und auf dem Ast schreibst du einen Namen unter jeden Vogel. Überschrift und Zeilen wie Unsere Wintergäste oder Zu Hause in Örebro seit 2015 schreibst du selbst.</p>"
            "<h2>Ein Geschenk für Vogelfreunde</h2>"
            "<p>Das Vogelposter ist ein schönes Geschenk zum Einzug und passt zum Geburtstag, Muttertag, Vatertag und zu Weihnachten, für Vogelbeobachter und für die Familie, die jeden Winter die Vögel füttert. Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.</p>"
            "<p>Mehr Ideen findest du in unseren <a href=\"/de-de/collections/inflyttningspresenter\">Geschenken zum Einzug</a>.</p>"
        ),
    },
    "fr": {
        "title": "Affiche oiseaux personnalisée – vos oiseaux et vos prénoms",
        "meta_title": "Affiche oiseaux du jardin personnalisée | Arthena",
        "meta_description": "Affiche d'oiseaux personnalisée façon planche scolaire\u00A0: jusqu'à six des 20 oiseaux du jardin, avec vos prénoms et un aperçu immédiat.",
        "intro": "Les oiseaux de votre maison en affiche personnalisée – choisissez parmi vingt oiseaux, en trois styles et avec vos prénoms.",
        "body": (
            "<p>La mésange charbonnière à la mangeoire, le rougegorge sous le lilas et les bouvreuils qui arrivent avec la neige. L'affiche transforme les oiseaux de votre maison en une affiche personnalisée à l'aquarelle et à l'encre, avec le nom et le nom latin de chaque oiseau. Vous choisissez les oiseaux et le style, et voyez l'affiche aussitôt.</p>"
            "<h2>Vingt oiseaux</h2>"
            f"<p>Vous choisissez parmi {L['fr']}. Chaque oiseau est dessiné avec ses signes distinctifs, comme la poitrine rouge du bouvreuil, le masque rouge du chardonneret, la huppe du jaseur et la longue queue de la mésange à longue queue, et le nom latin s'affiche automatiquement.</p>"
            "<h2>Trois styles</h2>"
            "<p>Les oiseaux de notre maison pose jusqu'à six oiseaux chacun sur sa branche, avec un numéro et une légende avec les noms et les noms latins, sous un titre comme Les oiseaux de Lindgården. La famille sur la branche donne à chacun son oiseau sur la même branche, avec le prénom en dessous et des oiseaux plus petits pour les enfants. Planche scolaire est une planche d'oiseaux à l'ancienne, avec un cadre et le numéro, le nom et le nom latin sous chaque oiseau.</p>"
            "<h2>Vos oiseaux et vos prénoms</h2>"
            "<p>Vous choisissez les oiseaux et leur ordre dans l'éditeur, et sur la branche vous écrivez un prénom sous chaque oiseau. Le titre et les lignes, comme Nos visiteurs d'hiver ou Chez nous à Örebro depuis 2015, sont à écrire vous-même.</p>"
            "<h2>Un cadeau pour les amoureux des oiseaux</h2>"
            "<p>L'affiche est un joli cadeau de pendaison de crémaillère et convient aussi pour un anniversaire, la fête des mères, la fête des pères ou Noël, pour l'ornithologue amateur et pour la famille qui nourrit les oiseaux chaque hiver. Vous choisissez affiche, toile, poster métal ou plexiglas en plusieurs formats, avec ou sans cadre, et l'affiche est imprimée près de chez vous.</p>"
            "<p>Retrouvez d'autres idées dans nos <a href=\"/fr-fr/collections/inflyttningspresenter\">cadeaux de pendaison de crémaillère</a>.</p>"
        ),
    },
}

FAQ = [
    ("faq-fagel-faglar", {
        "sv": ("Vilka fåglar finns?", f"Tjugo fåglar: {L['sv']}. Saknar du en fågel är du välkommen att höra av dig."),
        "en": ("Which birds can I choose?", f"Twenty birds: {L['en']}. If you're missing a bird, you're welcome to get in touch."),
        "da": ("Hvilke fugle findes der?", f"Tyve fugle: {L['da']}. Savner du en fugl, er du velkommen til at kontakte os."),
        "fi": ("Mitä lintuja on valittavana?", f"Kaksikymmentä lintua: {L['fi']}. Jos kaipaat jotain lintua, ota rohkeasti yhteyttä."),
        "de": ("Welche Vögel gibt es?", f"Zwanzig Vögel: {L['de']}. Fehlt dir ein Vogel, melde dich gern bei uns."),
        "fr": ("Quels oiseaux puis-je choisir\u00A0?", f"Vingt oiseaux\u00A0: {L['fr']}. S'il vous manque un oiseau, n'hésitez pas à nous contacter."),
    }),
    ("faq-fagel-antal", {
        "sv": ("Hur många fåglar får plats?", "Upp till sex fåglar i alla tre stilarna. Fåglarna ordnas i rader efter hur många du väljer, och på grenen kan fem eller sex fåglar fördelas på två grenar så att de blir större."),
        "en": ("How many birds fit on the print?", "Up to six birds in all three styles. The birds are arranged in rows depending on how many you choose, and on the branch five or six birds can be spread over two branches so that they are drawn larger."),
        "da": ("Hvor mange fugle er der plads til?", "Op til seks fugle i alle tre stilarter. Fuglene ordnes i rækker efter, hvor mange du vælger, og på grenen kan fem eller seks fugle fordeles på to grene, så de bliver større."),
        "fi": ("Montako lintua julisteeseen mahtuu?", "Enintään kuusi lintua kaikissa kolmessa tyylissä. Linnut asettuvat riveihin sen mukaan, montako valitset, ja oksalla viisi tai kuusi lintua voidaan jakaa kahdelle oksalle, jotta ne piirretään suurempina."),
        "de": ("Wie viele Vögel passen auf das Poster?", "Bis zu sechs Vögel in allen drei Stilen. Die Vögel werden je nach Anzahl in Reihen angeordnet, und auf dem Ast können fünf oder sechs Vögel auf zwei Äste verteilt werden, damit sie größer gezeichnet werden."),
        "fr": ("Combien d'oiseaux peut-on mettre\u00A0?", "Jusqu'à six oiseaux dans les trois styles. Les oiseaux se placent en rangées selon leur nombre, et sur la branche, cinq ou six oiseaux peuvent se répartir sur deux branches pour être dessinés plus grands."),
    }),
    ("faq-fagel-namn", {
        "sv": ("Kan vi ha våra namn på tavlan?", "Ja. I Familjen på grenen får varje person en egen fågel med namnet under, och barnens fåglar kan göras mindre. I alla stilar skriver du rubriken och raderna själv, till exempel Familjen Lind eller Fåglarna vid Lindgården."),
        "en": ("Can we have our names on the print?", "Yes. In The family on the branch each person gets their own bird with their name underneath, and the children's birds can be made smaller. In every style you write the heading and lines yourself, for example The Lind family or The birds at Lindgården."),
        "da": ("Kan vi få vores navne på plakaten?", "Ja. I Familien på grenen får hver person sin egen fugl med navnet under, og børnenes fugle kan gøres mindre. I alle stilarter skriver du selv overskriften og linjerne, for eksempel Familien Lind eller Fuglene ved Lindgården."),
        "fi": ("Voiko julisteessa olla meidän nimemme?", "Kyllä. Perhe oksalla -tyylissä jokainen saa oman linnun nimensä kanssa, ja lasten linnut voi tehdä pienemmiksi. Kaikissa tyyleissä kirjoitat otsikon ja rivit itse, esimerkiksi Perhe Lind tai Lindgårdenin linnut."),
        "de": ("Können unsere Namen auf das Poster?", "Ja. In Die Familie auf dem Ast bekommt jede Person einen eigenen Vogel mit dem Namen darunter, und die Vögel der Kinder können kleiner sein. In allen Stilen schreibst du Überschrift und Zeilen selbst, zum Beispiel Familie Lind oder Die Vögel am Lindgården."),
        "fr": ("Peut-on mettre nos prénoms sur l'affiche\u00A0?", "Oui. Dans La famille sur la branche, chacun a son oiseau avec son prénom en dessous, et les oiseaux des enfants peuvent être plus petits. Dans tous les styles, vous écrivez vous-même le titre et les lignes, par exemple La famille Lind ou Les oiseaux de Lindgården."),
    }),
    ("faq-fagel-stilar", {
        "sv": ("Vad skiljer stilarna åt?", "Fåglarna vid vårt hus visar fåglarna på var sin kvist med nummer och en förklaring under. Familjen på grenen sätter en fågel per person på samma gren. Skolplansch är en fågelplansch i gammal stil med ram och nummer, namn och latin under varje fågel."),
        "en": ("How do the styles differ?", "The birds at our house shows the birds on a twig each, with numbers and a key underneath. The family on the branch puts one bird per person on the same branch. School chart is an old-fashioned bird plate with a frame and the number, name and Latin name under each bird."),
        "da": ("Hvad er forskellen på stilarterne?", "Fuglene ved vores hus viser fuglene på hver sin kvist med numre og en forklaring nederst. Familien på grenen sætter én fugl pr. person på samme gren. Skoleplanche er en fugleplanche i gammel stil med ramme og nummer, navn og latin under hver fugl."),
        "fi": ("Miten tyylit eroavat toisistaan?", "Kotipihan linnut näyttää linnut kukin omalla oksallaan numeroineen ja selitteineen. Perhe oksalla asettaa yhden linnun kullekin samalle oksalle. Koulutaulu on vanhanaikainen lintutaulu kehyksineen, ja jokaisen linnun alla ovat numero, nimi ja tieteellinen nimi."),
        "de": ("Worin unterscheiden sich die Stile?", "Die Vögel an unserem Haus zeigt die Vögel auf je einem Zweig mit Nummern und einer Legende darunter. Die Familie auf dem Ast setzt einen Vogel pro Person auf denselben Ast. Schulwandbild ist eine Vogeltafel im alten Stil mit Rahmen und Nummer, Name und Latein unter jedem Vogel."),
        "fr": ("Quelle différence entre les styles\u00A0?", "Les oiseaux de notre maison montre chaque oiseau sur sa branche, avec un numéro et une légende en dessous. La famille sur la branche pose un oiseau par personne sur la même branche. Planche scolaire est une planche d'oiseaux à l'ancienne, avec un cadre et le numéro, le nom et le nom latin sous chaque oiseau."),
    }),
    ("faq-fagel-texter", {
        "sv": ("Vilka texter kan jag ändra?", "Fåglarnas namn och latinska namn fylls i automatiskt på butikens språk, och figurnumren på skolplanschen följer antalet fåglar. Rubriker och egna rader skriver du själv, och du kan dölja dem om du vill ha tavlan helt ren."),
        "en": ("Which texts can I change?", "The birds' names and Latin names are filled in automatically in the language of the shop, and the figure numbers on the school chart follow the number of birds. Headings and your own lines are yours to write, and you can hide them if you'd like a completely clean print."),
        "da": ("Hvilke tekster kan jeg ændre?", "Fuglenes navne og latinske navne udfyldes automatisk på butikkens sprog, og figurnumrene på skoleplanchen følger antallet af fugle. Overskrifter og egne linjer skriver du selv, og du kan skjule dem, hvis du vil have plakaten helt ren."),
        "fi": ("Mitä tekstejä voin muuttaa?", "Lintujen nimet ja tieteelliset nimet täyttyvät automaattisesti kaupan kielellä, ja koulutaulun kuvanumerot seuraavat lintujen määrää. Otsikot ja omat rivit kirjoitat itse, ja voit piilottaa ne, jos haluat julisteesta täysin pelkistetyn."),
        "de": ("Welche Texte kann ich ändern?", "Die Namen und lateinischen Namen der Vögel werden automatisch in der Sprache des Shops eingetragen, und die Abbildungsnummern auf dem Schulwandbild folgen der Anzahl der Vögel. Überschriften und eigene Zeilen schreibst du selbst, und du kannst sie ausblenden, wenn du ein ganz schlichtes Poster möchtest."),
        "fr": ("Quels textes puis-je modifier\u00A0?", "Les noms des oiseaux et leurs noms latins s'affichent automatiquement dans la langue de la boutique, et les numéros de figures de la planche scolaire suivent le nombre d'oiseaux. Les titres et les lignes personnelles sont à écrire vous-même, et vous pouvez les masquer si vous préférez une affiche épurée."),
    }),
]


def rich(text: str) -> str:
    return json.dumps({"type": "root", "children": [{"type": "paragraph", "children": [{"type": "text", "value": text}]}]}, ensure_ascii=False)


if __name__ == "__main__":
    for l, c in M.items():
        print(l, len(c["title"]), len(c["meta_title"]), len(c["meta_description"]), len(c["intro"]), len(c["body"]))
    for l in L:
        print(l, L[l])
