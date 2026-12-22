# Texter för anatomiprodukterna: produkt, SEO, intro och FAQ på sv/en/da/fi/de/fr.
# Stilnamnen är desamma som i editorns startmallar (src/lib/anatomy/seed-anatomy.ts)
# och deras översättningar (src/i18n/template-strings).
import json

LOCALES = ["en", "da", "fi", "de", "fr"]
PREFIX = {"sv": "", "en": "/en-eu", "da": "/da-dk", "fi": "/fi-fi", "de": "/de-de", "fr": "/fr-fr"}
PRODUCT_TYPE = {
    "en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste",
    "de": "Personalisiertes Poster", "fr": "Affiche personnalisée",
}
MATERIALS = {
    "sv": "Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.",
    "en": "You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.",
    "da": "Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.",
    "fi": "Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja juliste painetaan lähelläsi.",
    "de": "Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.",
    "fr": "Vous choisissez affiche, toile, poster métal ou plexiglas en plusieurs formats, avec ou sans cadre, et l'affiche est imprimée près de chez vous.",
}


def link(lang, path, text):
    return f'<a href="{PREFIX[lang]}{path}">{text}</a>'


def body(parts, lang):
    """parts: första stycket, sedan (rubrik, stycke) ... Sista stycket får materialraden."""
    first, *sections = parts
    html = f"<p>{first}</p>"
    for i, (h, p) in enumerate(sections):
        if i == len(sections) - 1:
            p = f"{p} {MATERIALS[lang]}"
        html += f"<h2>{h}</h2><p>{p}</p>"
    return html


def rich(text: str) -> str:
    return json.dumps({"type": "root", "children": [{"type": "paragraph", "children": [{"type": "text", "value": text}]}]}, ensure_ascii=False)


# Generiska FAQ (samma som övriga produkter)
GENERIC_FAQ = ["gid://shopify/Metaobject/341704311130", "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
GIFT_ID = {
    "brollop": "341704737114", "jubileum": "341704769882", "inflyttning": "341704802650", "fodelsedag": "341704900954",
    "examen": "341704933722", "mors-fars-dag": "341704966490", "pension": "341704999258", "jul": "481715945818",
    "alla-hjartans-dag": "494365639002", "dop": "494502904154", "ny-bebis": "494502936922",
}
COL = {
    "personliga-tavlor": "677473124698", "canvastavlor": "677473091930", "personliga-julklappar": "677027905882",
    "fodelsedagspresent": "677027971418", "doppresent": "677027938650", "mors-dag-present": "677027840346",
    "fars-dag-present": "677001888090", "karlekstavlor": "677025972570", "arsdagspresent": "677026005338",
    "brollopstavlor": "675100688730", "studentpresent": "683155980634",
}
# Faktaplanschen (originalet) ligger i de här manuella kollektionerna; kopian ärver dem.
INHERITED = ["personliga-tavlor", "canvastavlor", "personliga-julklappar", "fodelsedagspresent", "doppresent"]

P = []  # produkterna i ordning
FAQ = {}  # handle -> {lang: (fråga, svar)}


def faq(h, d):
    FAQ[h] = d
    return h


# ==================================================================== Anatomisk plansch
P.append({
    "handle": "anatomisk-plansch",
    "seed": "anatomyPlate",
    "keyword": "anatomisk plansch",
    "tags": ["anatomisk-plansch", "anatomi", "plansch", "multi", "personalized", "print-on-demand", "present", "lakare", "sjukskoterska", "tandlakare", "vard"],
    "collections": ["personliga-tavlor", "canvastavlor", "personliga-julklappar", "fodelsedagspresent"],
    "gift": ["examen", "fodelsedag", "pension", "jul"],
    "images": [
        ("1-huvudbild", "Anatomisk plansch i ekram – hjärtat i äkta färger med svenska namn och namnet Anna Lindgren"),
        ("2-stilar", "Den anatomiska planschens sju stilar: Äkta färger, Skolplansch, Anatomibok, Ritning, Medaljong, Tandkarta och Samling"),
        ("3-motiv", "Fem motiv: hjärtat, hjärnan, lungorna, handen och tänderna i stilen Äkta färger"),
        ("4-skolplansch", "Skolplansch – hjärnan med lobernas färger och latinska namn, i svart ram"),
        ("5-anatomibok", "Anatomibok – handens ben som kopparstick med latinska namn och Ex libris, i ekram"),
        ("6-ritning", "Ritning – lungorna och luftvägsträdet i vitt på blått med ritningshuvud, i vit ram"),
        ("7-medaljong", "Medaljong – hjärtat i en cirkel med namn och årtal runt om, i vit ram"),
        ("8-tandkarta", "Tandkarta – de permanenta tänderna med FDI-nummer och namnet mellan käkarna, i ekram"),
        ("9-samling", "Samling – handen, hjärtat, lungorna, hjärnan, ögat och tänderna på en plansch, i svart ram"),
        ("10-detalj", "Detalj av hjärtat i äkta färger med namnen på de stora kärlen"),
        ("stil-akta-farger", "Stilen Äkta färger"),
        ("stil-skolplansch", "Stilen Skolplansch"),
        ("stil-anatomibok", "Stilen Anatomibok"),
        ("stil-ritning", "Stilen Ritning"),
        ("stil-medaljong", "Stilen Medaljong"),
        ("stil-tandkarta", "Stilen Tandkarta"),
        ("stil-samling", "Stilen Samling"),
    ],
    "faq": [
        faq("faq-anatomi-motiv", {
            "sv": ("Vilka motiv kan jag välja?", "Hjärtat, hjärnan, lungorna, handen och tänderna. Medaljong finns med hjärtat, hjärnan eller lungorna, och Samling har sex motiv på samma plansch, även ögat."),
            "en": ("Which motifs can I choose?", "The heart, the brain, the lungs, the hand and the teeth. Medallion comes with the heart, the brain or the lungs, and Collection has six motifs on one print, including the eye."),
            "da": ("Hvilke motiver kan jeg vælge?", "Hjertet, hjernen, lungerne, hånden og tænderne. Medaljon findes med hjertet, hjernen eller lungerne, og Samling har seks motiver på samme plakat, også øjet."),
            "fi": ("Mitä aiheita voin valita?", "Sydämen, aivot, keuhkot, käden ja hampaat. Medaljonki on saatavana sydämellä, aivoilla tai keuhkoilla, ja Kokoelmassa on kuusi aihetta samassa julisteessa, myös silmä."),
            "de": ("Welche Motive kann ich wählen?", "Das Herz, das Gehirn, die Lunge, die Hand und die Zähne. Medaillon gibt es mit dem Herz, dem Gehirn oder der Lunge, und Sammlung zeigt sechs Motive auf einem Poster, auch das Auge."),
            "fr": ("Quels motifs puis-je choisir\u00a0?", "Le cœur, le cerveau, les poumons, la main et les dents. Le Médaillon existe avec le cœur, le cerveau ou les poumons, et Collection réunit six motifs sur une même affiche, dont l'œil."),
        }),
        faq("faq-anatomi-namn", {
            "sv": ("Kan delarna ha namn på svenska i stället för latin?", "Ja. I Äkta färger, Skolplansch och Anatomibok väljer du latinska namn, namn på butikens språk eller inga namn alls. Hjärtat har arton namngivna delar, hjärnan tio och handen sexton ben."),
            "en": ("Can the parts be named in English instead of Latin?", "Yes. In True colours, School chart and Anatomy book you choose Latin names, names in the language of the shop or no names at all. The heart has eighteen named parts, the brain ten and the hand sixteen bones."),
            "da": ("Kan delene have navne på dansk i stedet for latin?", "Ja. I Ægte farver, Skoleplanche og Anatomibog vælger du latinske navne, navne på butikkens sprog eller slet ingen navne. Hjertet har atten navngivne dele, hjernen ti og hånden seksten knogler."),
            "fi": ("Voivatko osien nimet olla suomeksi latinan sijaan?", "Kyllä. Aidot värit-, Koulutaulu- ja Anatomian kirja -tyyleissä valitset latinankieliset nimet, nimet kaupan kielellä tai ei nimiä lainkaan. Sydämessä on kahdeksantoista nimettyä osaa, aivoissa kymmenen ja kädessä kuusitoista luuta."),
            "de": ("Können die Teile deutsche statt lateinische Namen haben?", "Ja. In Echte Farben, Schulwandbild und Anatomiebuch wählst du lateinische Namen, Namen in der Sprache des Shops oder gar keine Namen. Das Herz hat achtzehn benannte Teile, das Gehirn zehn und die Hand sechzehn Knochen."),
            "fr": ("Les parties peuvent-elles être nommées en français plutôt qu'en latin\u00a0?", "Oui. Dans Vraies couleurs, Planche scolaire et Livre d'anatomie, vous choisissez les noms latins, les noms dans la langue de la boutique ou aucun nom. Le cœur compte dix-huit parties nommées, le cerveau dix et la main seize os."),
        }),
        faq("faq-anatomi-forlagor", {
            "sv": ("Hur är motiven ritade?", "Motiven är ritade efter anatomiska förlagor, med namnen enligt den latinska nomenklaturen. Planschen är en tavla och inte ett läromedel, så vissa detaljer är förenklade för att synas på väggen."),
            "en": ("How are the motifs drawn?", "The motifs are drawn from anatomical references, with names following the Latin nomenclature. The print is a piece of art rather than teaching material, so some details are simplified to read well on the wall."),
            "da": ("Hvordan er motiverne tegnet?", "Motiverne er tegnet efter anatomiske forlæg med navnene efter den latinske nomenklatur. Plakaten er et billede og ikke et undervisningsmateriale, så visse detaljer er forenklet for at stå tydeligt på væggen."),
            "fi": ("Miten aiheet on piirretty?", "Aiheet on piirretty anatomisten esikuvien mukaan, ja nimet noudattavat latinankielistä nimistöä. Juliste on taulu eikä oppimateriaali, joten joitakin yksityiskohtia on yksinkertaistettu, jotta ne erottuvat seinällä."),
            "de": ("Wie sind die Motive gezeichnet?", "Die Motive sind nach anatomischen Vorlagen gezeichnet, die Namen folgen der lateinischen Nomenklatur. Das Poster ist ein Bild und kein Lehrmaterial, deshalb sind manche Details vereinfacht, damit sie an der Wand gut wirken."),
            "fr": ("Comment les motifs sont-ils dessinés\u00a0?", "Les motifs sont dessinés d'après des modèles anatomiques, avec les noms de la nomenclature latine. L'affiche est une œuvre décorative et non un support pédagogique\u00a0: certains détails sont simplifiés pour bien se lire au mur."),
        }),
        faq("faq-anatomi-texter", {
            "sv": ("Vilka texter kan jag ändra?", "Rubriken med motivets latinska namn fylls i automatiskt när du byter motiv. Namnet, raden under och texten runt medaljongen skriver du själv, till exempel Specialist i neurologi · Örebro 2027."),
            "en": ("Which texts can I change?", "The heading with the motif's Latin name is filled in automatically when you change motif. The name, the line below and the text around the medallion are yours to write, for example Specialist in neurology · Örebro 2027."),
            "da": ("Hvilke tekster kan jeg ændre?", "Overskriften med motivets latinske navn udfyldes automatisk, når du skifter motiv. Navnet, linjen under og teksten rundt om medaljonen skriver du selv, for eksempel Speciallæge i neurologi · Örebro 2027."),
            "fi": ("Mitä tekstejä voin muuttaa?", "Otsikko ja aiheen latinankielinen nimi vaihtuvat automaattisesti, kun vaihdat aihetta. Nimen, sen alla olevan rivin ja medaljongin ympärillä olevan tekstin kirjoitat itse, esimerkiksi Neurologian erikoislääkäri · Örebro 2027."),
            "de": ("Welche Texte kann ich ändern?", "Die Überschrift mit dem lateinischen Namen des Motivs wird beim Wechsel des Motivs automatisch eingetragen. Den Namen, die Zeile darunter und den Text rund um das Medaillon schreibst du selbst, zum Beispiel Fachärztin für Neurologie · Örebro 2027."),
            "fr": ("Quels textes puis-je modifier\u00a0?", "Le titre avec le nom latin du motif se remplit automatiquement quand vous changez de motif. Le nom, la ligne en dessous et le texte autour du médaillon sont à écrire vous-même, par exemple Neurologue · Örebro 2027."),
        }),
    ],
    "M": {
        "sv": {
            "title": "Anatomisk plansch med namn – hjärta, hjärna, lungor, hand eller tänder",
            "meta_title": "Anatomisk plansch med namn – sju stilar | Arthena",
            "meta_description": "Anatomisk plansch med ditt namn: hjärtat, hjärnan, lungorna, handen eller tänderna i sju stilar. En personlig present till läkaren, sjuksköterskan eller tandläkaren.",
            "intro": "Hjärtat, hjärnan, lungorna, handen eller tänderna som anatomisk plansch – med namnen på latin eller svenska, i sju stilar och med ditt namn.",
            "body": [
                "Anatomiska planscher har hängt i föreläsningssalar och mottagningsrum i hundratals år. Här blir planschen personlig: du väljer motiv och stil, bestämmer om delarna ska ha latinska eller svenska namn och skriver ditt namn och en egen rad, som Sjuksköterska · Örebro 2027. Du ser tavlan direkt i editorn.",
                ("Fem motiv", "Hjärtat framifrån med de stora kärlen och kranskärlen, hjärnan från sidan med loberna, lillhjärnan och hjärnstammen, lungorna med luftvägsträdet, handens ben och de permanenta tänderna med sina nummer. Strecken pekar ut delarna med latinska namn som Ventriculus sinister och Lobus frontalis eller med namnen på svenska."),
                ("Sju stilar", "Äkta färger visar motivet i färg med namnen på svenska. Skolplansch har loberna i färg och latinska namn inom en dubbel ram, och Anatomibok ser ut som ett kopparstick med Ex libris. Ritning är vitt på blått med ett ritningshuvud, och Medaljong sätter motivet i en cirkel med text runt om. Tandkarta visar alla permanenta tänder med namnet mellan käkarna, och Samling samlar sex motiv på en plansch."),
                ("En present till vården", "Planschen passar till läkarexamen, sjuksköterskeexamen och tandläkarexamen, till specialistbeviset och pensionen och som tack till läkaren, sjuksköterskan eller tandläkaren. Till examen finns också " + link("sv", "/products/examenstavla", "Examenstavlan med lagerkrans") + "."),
            ],
        },
        "en": {
            "title": "Personalised Anatomy Print – Heart, Brain, Lungs, Hand or Teeth",
            "meta_title": "Personalised Anatomy Print – Seven Styles | Arthena",
            "meta_description": "An anatomy print with your name: the heart, brain, lungs, hand or teeth in seven styles. A personal gift for a doctor, nurse or dentist.",
            "intro": "The heart, brain, lungs, hand or teeth as an anatomy print – with Latin or English names, in seven styles and with your name.",
            "body": [
                "Anatomical charts have hung in lecture halls and consulting rooms for hundreds of years. Here the chart becomes personal: you choose the motif and the style, decide whether the parts carry Latin or English names and add your name and a line of your own, such as Nurse · Örebro 2027. You see the print straight away in the editor.",
                ("Five motifs", "The heart from the front with the great vessels and coronary arteries, the brain from the side with its lobes, cerebellum and brainstem, the lungs with the bronchial tree, the bones of the hand and the permanent teeth with their numbers. The lines point out the parts with Latin names such as Ventriculus sinister and Lobus frontalis, or with their English names."),
                ("Seven styles", "True colours shows the motif in colour with English names. School chart has the lobes in colour and Latin names inside a double frame, and Anatomy book looks like a copperplate engraving with an Ex libris. Blueprint is white on blue with a title block, and Medallion sets the motif in a circle with text around it. Dental chart shows all the permanent teeth with the name between the jaws, and Collection brings six motifs together on one print."),
                ("A gift for healthcare", "The print makes a fine gift for a medical, nursing or dental graduation, for a specialist certificate or a retirement, and as a thank-you to a doctor, nurse or dentist. For graduations there is also our " + link("en", "/products/examenstavla", "graduation print with a laurel wreath") + "."),
            ],
        },
        "da": {
            "title": "Anatomisk plakat med navn – hjerte, hjerne, lunger, hånd eller tænder",
            "meta_title": "Anatomisk plakat med navn – syv stilarter | Arthena",
            "meta_description": "Anatomisk plakat med dit navn: hjertet, hjernen, lungerne, hånden eller tænderne i syv stilarter. En personlig gave til lægen, sygeplejersken eller tandlægen.",
            "intro": "Hjertet, hjernen, lungerne, hånden eller tænderne som anatomisk plakat – med navne på latin eller dansk, i syv stilarter og med dit navn.",
            "body": [
                "Anatomiske plancher har hængt i auditorier og konsultationer i hundreder af år. Her bliver plakaten personlig: du vælger motiv og stil, bestemmer om delene skal have latinske eller danske navne og skriver dit navn og en egen linje, som Sygeplejerske · Örebro 2027. Du ser plakaten med det samme i editoren.",
                ("Fem motiver", "Hjertet forfra med de store kar og kranspulsårerne, hjernen fra siden med lapperne, lillehjernen og hjernestammen, lungerne med bronkietræet, håndens knogler og de blivende tænder med deres numre. Stregerne peger delene ud med latinske navne som Ventriculus sinister og Lobus frontalis eller med de danske navne."),
                ("Syv stilarter", "Ægte farver viser motivet i farver med danske navne. Skoleplanche har lapperne i farver og latinske navne inden for en dobbelt ramme, og Anatomibog ligner et kobberstik med Ex libris. Tegning er hvidt på blåt med et tegningshoved, og Medaljon sætter motivet i en cirkel med tekst rundt om. Tandkort viser alle de blivende tænder med navnet mellem kæberne, og Samling samler seks motiver på én plakat."),
                ("En gave til sundhedsvæsenet", "Plakaten passer til lægeeksamen, sygeplejerskeeksamen og tandlægeeksamen, til speciallægeanerkendelsen og pensionen og som tak til lægen, sygeplejersken eller tandlægen. Til eksamen findes også " + link("da", "/products/examenstavla", "eksamensplakaten med laurbærkrans") + "."),
            ],
        },
        "fi": {
            "title": "Anatominen juliste nimellä – sydän, aivot, keuhkot, käsi tai hampaat",
            "meta_title": "Anatominen juliste nimellä – seitsemän tyyliä | Arthena",
            "meta_description": "Anatominen juliste nimelläsi: sydän, aivot, keuhkot, käsi tai hampaat seitsemässä tyylissä. Persoonallinen lahja lääkärille, sairaanhoitajalle tai hammaslääkärille.",
            "intro": "Sydän, aivot, keuhkot, käsi tai hampaat anatomisena julisteena – latinan- tai suomenkielisillä nimillä, seitsemässä tyylissä ja nimelläsi.",
            "body": [
                "Anatomiset taulut ovat roikkuneet luentosaleissa ja vastaanotoilla satoja vuosia. Tässä taulusta tulee persoonallinen: valitset aiheen ja tyylin, päätät ovatko osien nimet latinaksi vai suomeksi ja kirjoitat nimesi ja oman rivisi, kuten Sairaanhoitaja · Örebro 2027. Näet julisteen heti editorissa.",
                ("Viisi aihetta", "Sydän edestä suurine verisuonineen ja sepelvaltimoineen, aivot sivulta lohkoineen, pikkuaivoineen ja aivorunkoineen, keuhkot keuhkoputkistoineen, käden luut ja pysyvät hampaat numeroineen. Viivat osoittavat osat latinankielisillä nimillä, kuten Ventriculus sinister ja Lobus frontalis, tai suomenkielisillä nimillä."),
                ("Seitsemän tyyliä", "Aidot värit näyttää aiheen väreissä suomenkielisin nimin. Koulutaulussa lohkot ovat värillisiä ja nimet latinaksi kaksoiskehyksen sisällä, ja Anatomian kirja muistuttaa vaskipiirrosta Ex libris -merkinnällä. Piirustus on valkoista sinisellä ja siinä on nimiö, ja Medaljonki asettaa aiheen ympyrään, jonka ympärillä kulkee teksti. Hammaskartta näyttää kaikki pysyvät hampaat ja nimen leukojen välissä, ja Kokoelma kokoaa kuusi aihetta samaan julisteeseen."),
                ("Lahja terveydenhuollon ammattilaiselle", "Juliste sopii lääkäriksi, sairaanhoitajaksi tai hammaslääkäriksi valmistuneelle, erikoislääkärille ja eläkkeelle jäävälle sekä kiitokseksi lääkärille, sairaanhoitajalle tai hammaslääkärille. Valmistujaisiin on myös " + link("fi", "/products/examenstavla", "valmistujaisjuliste laakeriseppeleellä") + "."),
            ],
        },
        "de": {
            "title": "Anatomie-Poster mit Namen – Herz, Gehirn, Lunge, Hand oder Zähne",
            "meta_title": "Anatomie-Poster mit Namen – sieben Stile | Arthena",
            "meta_description": "Anatomie-Poster mit deinem Namen: Herz, Gehirn, Lunge, Hand oder Zähne in sieben Stilen. Ein persönliches Geschenk für Ärztin, Arzt, Pflege oder Zahnarztpraxis.",
            "intro": "Das Herz, das Gehirn, die Lunge, die Hand oder die Zähne als Anatomie-Poster – mit lateinischen oder deutschen Namen, in sieben Stilen und mit deinem Namen.",
            "body": [
                "Anatomische Schautafeln hängen seit Jahrhunderten in Hörsälen und Praxen. Hier wird die Tafel persönlich: Du wählst Motiv und Stil, entscheidest, ob die Teile lateinische oder deutsche Namen tragen, und schreibst deinen Namen und eine eigene Zeile dazu, etwa Krankenpflegerin · Örebro 2027. Du siehst das Poster sofort im Editor.",
                ("Fünf Motive", "Das Herz von vorn mit den großen Gefäßen und den Herzkranzgefäßen, das Gehirn von der Seite mit den Lappen, dem Kleinhirn und dem Hirnstamm, die Lunge mit dem Bronchialbaum, die Knochen der Hand und die bleibenden Zähne mit ihren Nummern. Die Linien zeigen die Teile mit lateinischen Namen wie Ventriculus sinister und Lobus frontalis oder mit den deutschen Namen."),
                ("Sieben Stile", "Echte Farben zeigt das Motiv in Farbe mit deutschen Namen. Schulwandbild hat die Lappen in Farbe und lateinische Namen in einem doppelten Rahmen, und Anatomiebuch sieht aus wie ein Kupferstich mit Ex libris. Blaupause ist weiß auf blau mit einem Schriftfeld, und Medaillon setzt das Motiv in einen Kreis mit Text rundherum. Zahnschema zeigt alle bleibenden Zähne mit dem Namen zwischen den Kiefern, und Sammlung vereint sechs Motive auf einem Poster."),
                ("Ein Geschenk für Medizin und Pflege", "Das Poster passt zum Staatsexamen, zum Pflegeexamen und zum Zahnmedizinabschluss, zur Facharztanerkennung und zum Ruhestand und als Dankeschön an Ärztin, Arzt, Pflege oder Zahnarztpraxis. Zum Abschluss gibt es auch " + link("de", "/products/examenstavla", "das Abschlussposter mit Lorbeerkranz") + "."),
            ],
        },
        "fr": {
            "title": "Planche anatomique personnalisée – cœur, cerveau, poumons, main ou dents",
            "meta_title": "Planche anatomique personnalisée – sept styles | Arthena",
            "meta_description": "Une planche anatomique à votre nom\u00a0: cœur, cerveau, poumons, main ou dents en sept styles. Un cadeau personnel pour un médecin, une infirmière ou un dentiste.",
            "intro": "Le cœur, le cerveau, les poumons, la main ou les dents en planche anatomique – avec les noms en latin ou en français, en sept styles et à votre nom.",
            "body": [
                "Les planches anatomiques ornent les amphithéâtres et les cabinets depuis des siècles. Ici, la planche devient personnelle\u00a0: vous choisissez le motif et le style, décidez si les parties portent leur nom latin ou français, et ajoutez votre nom et une ligne à vous, comme Infirmière · Örebro 2027. Vous voyez l'affiche tout de suite dans l'éditeur.",
                ("Cinq motifs", "Le cœur de face avec les gros vaisseaux et les artères coronaires, le cerveau de profil avec ses lobes, le cervelet et le tronc cérébral, les poumons avec l'arbre bronchique, les os de la main et les dents définitives avec leur numéro. Les traits désignent les parties par leur nom latin, comme Ventriculus sinister et Lobus frontalis, ou par leur nom français."),
                ("Sept styles", "Vraies couleurs montre le motif en couleur avec les noms en français. Planche scolaire présente les lobes en couleur et les noms latins dans un double cadre, et Livre d'anatomie ressemble à une gravure sur cuivre avec un ex-libris. Plan est blanc sur bleu avec un cartouche, et Médaillon place le motif dans un cercle entouré de texte. Schéma dentaire montre toutes les dents définitives avec le nom entre les mâchoires, et Collection réunit six motifs sur une même affiche."),
                ("Un cadeau pour le monde de la santé", "L'affiche convient pour un diplôme de médecine, d'infirmier ou de chirurgien-dentiste, une spécialisation ou un départ à la retraite, et comme remerciement à un médecin, une infirmière ou un dentiste. Pour un diplôme, il existe aussi " + link("fr", "/products/examenstavla", "l'affiche de diplôme avec couronne de laurier") + "."),
            ],
        },
    },
})

# ==================================================================== Röntgentavla
P.append({
    "handle": "rontgentavla",
    "seed": "xray",
    "keyword": "röntgen poster",
    "tags": ["rontgentavla", "rontgen", "anatomi", "familj", "nyfodd", "multi", "personalized", "print-on-demand", "present"],
    "collections": ["personliga-tavlor", "canvastavlor", "personliga-julklappar", "fodelsedagspresent", "mors-dag-present", "fars-dag-present", "doppresent"],
    "gift": ["mors-fars-dag", "ny-bebis", "fodelsedag", "jul"],
    "images": [
        ("1-huvudbild", "Röntgentavla i ekram – familjens händer med namn och ålder under varje hand"),
        ("2-stilar", "Röntgentavlans fyra stilar: Handen, Familjens händer, Hej, lilla du och Liggande med text"),
        ("3-handen", "Handen – en sjuårings hand som röntgenbild med namn, ålder och blymarkör, i vit ram"),
        ("4-hej-lilla-du", "Hej, lilla du – förälderns hand och den nyföddas sträcker sig mot varandra, liggande i ekram"),
        ("5-liggande-med-text", "Liggande med text – vänster hand på röntgenfilm och namnet på ljust papper, i svart ram"),
        ("6-benalder", "Händerna ritas med rätt benålder – från sex månader till vuxen"),
        ("7-detalj", "Detalj av handloven med benkärnor och tillväxtzoner hos ett barn"),
        ("stil-handen", "Stilen Handen"),
        ("stil-familjens-hander", "Stilen Familjens händer"),
        ("stil-hej-lilla-du", "Stilen Hej, lilla du"),
        ("stil-liggande-med-text", "Stilen Liggande med text"),
    ],
    "faq": [
        faq("faq-rontgen-riktig", {
            "sv": ("Är det en riktig röntgenbild?", "Nej, ingen behöver röntgas. Händerna är ritade efter hur handens ben ser ut i olika åldrar, med benkärnor och tillväxtzoner hos barn, och tavlan får utseendet av en röntgenbild."),
            "en": ("Is it a real X-ray?", "No, nobody needs to be X-rayed. The hands are drawn from how the bones of the hand look at different ages, with growth centres and growth plates in children, and the print takes on the look of an X-ray."),
            "da": ("Er det et rigtigt røntgenbillede?", "Nej, ingen skal røntgenfotograferes. Hænderne er tegnet efter, hvordan håndens knogler ser ud i forskellige aldre, med knoglekerner og vækstzoner hos børn, og plakaten får udseendet af et røntgenbillede."),
            "fi": ("Onko kyseessä oikea röntgenkuva?", "Ei, ketään ei tarvitse röntgenkuvata. Kädet on piirretty sen mukaan, miltä käden luut näyttävät eri ikäisinä, lapsilla luutumiskeskuksineen ja kasvulevyineen, ja juliste näyttää röntgenkuvalta."),
            "de": ("Ist das ein echtes Röntgenbild?", "Nein, niemand muss geröntgt werden. Die Hände sind danach gezeichnet, wie die Handknochen in verschiedenen Altersstufen aussehen, bei Kindern mit Knochenkernen und Wachstumsfugen, und das Poster bekommt das Aussehen eines Röntgenbildes."),
            "fr": ("S'agit-il d'une vraie radiographie\u00a0?", "Non, personne n'a besoin d'être radiographié. Les mains sont dessinées d'après l'aspect des os de la main à chaque âge, avec les noyaux d'ossification et les cartilages de croissance chez l'enfant, et l'affiche prend l'apparence d'une radiographie."),
        }),
        faq("faq-rontgen-antal", {
            "sv": ("Hur många händer får plats?", "En hand i Handen och Liggande med text, två i Hej, lilla du och upp till sex i Familjens händer. På stående tavla läggs tre eller fler händer i två rader så att de blir större."),
            "en": ("How many hands fit on the print?", "One hand in The hand and Landscape with text, two in Hello, little one and up to six in The family's hands. On a portrait print, three or more hands are set in two rows so that they are drawn larger."),
            "da": ("Hvor mange hænder er der plads til?", "Én hånd i Hånden og Liggende med tekst, to i Hej, lille du og op til seks i Familiens hænder. På en stående plakat lægges tre eller flere hænder i to rækker, så de bliver større."),
            "fi": ("Montako kättä julisteeseen mahtuu?", "Yksi käsi Käsi- ja Vaaka ja teksti -tyyleissä, kaksi Hei, pikkuinen -tyylissä ja enintään kuusi Perheen kädet -tyylissä. Pystysuuntaisessa julisteessa kolme tai useampi käsi asetetaan kahteen riviin, jotta ne piirretään suurempina."),
            "de": ("Wie viele Hände passen auf das Poster?", "Eine Hand in Die Hand und Quer mit Text, zwei in Hallo, du Kleines und bis zu sechs in Die Hände der Familie. Auf einem Hochformat werden drei oder mehr Hände in zwei Reihen angeordnet, damit sie größer gezeichnet werden."),
            "fr": ("Combien de mains peut-on mettre\u00a0?", "Une main dans La main et Paysage avec texte, deux dans Bonjour, petit trésor et jusqu'à six dans Les mains de la famille. Sur une affiche verticale, trois mains ou plus se répartissent sur deux rangées pour être dessinées plus grandes."),
        }),
        faq("faq-rontgen-alder", {
            "sv": ("Varför frågar ni efter ålder och kön?", "Barnens händer har färre och mindre ben i handloven än vuxnas, och flickors skelett mognar tidigare än pojkars. Med ålder och kön blir varje hand rätt stor och får rätt benålder. Bebisens ålder skriver du i veckor eller månader."),
            "en": ("Why do you ask for age and sex?", "Children's hands have fewer and smaller wrist bones than adults', and girls' skeletons mature earlier than boys'. With age and sex, each hand gets the right size and the right bone age. A baby's age can be entered in weeks or months."),
            "da": ("Hvorfor spørger I om alder og køn?", "Børns hænder har færre og mindre knogler i håndleddet end voksnes, og pigers skelet modnes tidligere end drenges. Med alder og køn får hver hånd den rigtige størrelse og den rigtige knoglealder. Babyens alder skriver du i uger eller måneder."),
            "fi": ("Miksi kysytte ikää ja sukupuolta?", "Lasten kädessä on ranteessa vähemmän ja pienempiä luita kuin aikuisilla, ja tyttöjen luusto kypsyy aikaisemmin kuin poikien. Iän ja sukupuolen avulla jokainen käsi on oikean kokoinen ja oikean luuikäinen. Vauvan iän voit kirjoittaa viikkoina tai kuukausina."),
            "de": ("Warum fragt ihr nach Alter und Geschlecht?", "Kinderhände haben weniger und kleinere Handwurzelknochen als die von Erwachsenen, und das Skelett von Mädchen reift früher als das von Jungen. Mit Alter und Geschlecht bekommt jede Hand die richtige Größe und das richtige Knochenalter. Das Alter eines Babys kannst du in Wochen oder Monaten angeben."),
            "fr": ("Pourquoi demander l'âge et le sexe\u00a0?", "Les mains des enfants ont moins d'os du poignet, et plus petits, que celles des adultes, et le squelette des filles mûrit plus tôt que celui des garçons. Avec l'âge et le sexe, chaque main a la bonne taille et le bon âge osseux. L'âge d'un bébé peut s'indiquer en semaines ou en mois."),
        }),
        faq("faq-rontgen-texter", {
            "sv": ("Vilka texter kan jag ändra?", "Namn och ålder skriver du i panelen Händer, och de står på röntgenbilden eller under händerna. Rubriken och raderna, som Familjen Lindgren · Örebro 2027, skriver du själv."),
            "en": ("Which texts can I change?", "You enter names and ages in the Hands panel, and they appear on the X-ray or under the hands. The heading and lines, such as The Lindgren family · Örebro 2027, are yours to write."),
            "da": ("Hvilke tekster kan jeg ændre?", "Navne og alder skriver du i panelet Hænder, og de står på røntgenbilledet eller under hænderne. Overskriften og linjerne, som Familien Lindgren · Örebro 2027, skriver du selv."),
            "fi": ("Mitä tekstejä voin muuttaa?", "Nimet ja iät kirjoitat Kädet-paneeliin, ja ne näkyvät röntgenkuvassa tai käsien alla. Otsikon ja rivit, kuten Perhe Lindgren · Örebro 2027, kirjoitat itse."),
            "de": ("Welche Texte kann ich ändern?", "Namen und Alter trägst du im Bereich Hände ein, und sie stehen auf dem Röntgenbild oder unter den Händen. Die Überschrift und die Zeilen, etwa Familie Lindgren · Örebro 2027, schreibst du selbst."),
            "fr": ("Quels textes puis-je modifier\u00a0?", "Les prénoms et les âges se saisissent dans le panneau Mains, et ils s'affichent sur la radiographie ou sous les mains. Le titre et les lignes, comme La famille Lindgren · Örebro 2027, sont à écrire vous-même."),
        }),
    ],
    "M": {
        "sv": {
            "title": "Röntgentavla med händer – familjens händer med namn och ålder",
            "meta_title": "Röntgen poster med familjens händer och namn | Arthena",
            "meta_description": "Röntgentavla där varje hand ritas med rätt storlek och benålder: en hand, familjens händer eller förälder och bebis, med namn och ålder. Se tavlan direkt.",
            "intro": "Händerna som röntgenbild – en hand, hela familjens händer eller förälderns och den nyföddas – med rätt benålder, namn och ålder.",
            "body": [
                "På en röntgenbild syns hur en hand växer: benkärnorna i handloven, tillväxtzonerna och fingrarnas leder. Röntgentavlan ritar varje hand efter ålder och kön, så att en sjuårings hand ser ut som en sjuårings och föräldrarnas händer blir större. Du skriver namn och ålder och ser tavlan direkt.",
                ("Fyra stilar", "Handen är en röntgenbild med namn och ålder i hörnet och en blymarkör för höger eller vänster hand, som på sjukhuset. Familjens händer ställer upp till sex händer bredvid varandra med namn och ålder under varje hand. Hej, lilla du visar förälderns hand och den nyföddas som sträcker sig mot varandra. Liggande med text har röntgenbilden till vänster och namnet på ljust papper till höger."),
                ("Ålder i veckor, månader eller år", "Bebisens ålder skriver du i veckor eller månader och barnens och de vuxnas i år. Åldern står på tavlan som du skrev den, till exempel Elsa 2 veckor eller Erik 38 år."),
                ("En present till hela familjen", "Röntgentavlan passar till mors dag och fars dag, till föräldrarna när bebisen har kommit, till mor- och farföräldrar och till den som arbetar med röntgen. Fler idéer för familjen hittar du under " + link("sv", "/collections/fodelse-och-barn", "Födelse & barn") + "."),
            ],
        },
        "en": {
            "title": "Personalised X-ray Print – Your Family's Hands with Names and Ages",
            "meta_title": "X-ray Poster of Your Family's Hands with Names | Arthena",
            "meta_description": "An X-ray print where each hand is drawn at the right size and bone age: one hand, the whole family or parent and baby, with names and ages.",
            "intro": "Hands as an X-ray – one hand, the whole family's hands or a parent's and a newborn's – with the right bone age, names and ages.",
            "body": [
                "An X-ray shows how a hand grows: the growth centres in the wrist, the growth plates and the joints of the fingers. The X-ray print draws each hand by age and sex, so a seven-year-old's hand looks like a seven-year-old's and the parents' hands are larger. You add names and ages and see the print straight away.",
                ("Four styles", "The hand is an X-ray with name and age in the corner and a lead marker for the right or left hand, just like at the hospital. The family's hands lines up as many as six hands side by side with the name and age under each. Hello, little one shows a parent's hand and a newborn's reaching towards each other. Landscape with text has the X-ray on the left and the name on light paper on the right."),
                ("Age in weeks, months or years", "Enter a baby's age in weeks or months and children's and adults' ages in years. The age appears on the print just as you wrote it, for example Elsa 2 weeks or Erik 38 years."),
                ("A gift for the whole family", "The X-ray print is a lovely gift for Mother's Day and Father's Day, for new parents, for grandparents and for anyone who works with X-rays. You'll find more ideas for families under " + link("en", "/collections/fodelse-och-barn", "Birth & children") + "."),
            ],
        },
        "da": {
            "title": "Røntgenplakat med hænder – familiens hænder med navne og alder",
            "meta_title": "Røntgenplakat med familiens hænder og navne | Arthena",
            "meta_description": "Røntgenplakat, hvor hver hånd tegnes i den rigtige størrelse og knoglealder: én hånd, familiens hænder eller forælder og baby, med navne og alder.",
            "intro": "Hænderne som røntgenbillede – én hånd, hele familiens hænder eller forælderens og den nyfødtes – med den rigtige knoglealder, navne og alder.",
            "body": [
                "På et røntgenbillede kan man se, hvordan en hånd vokser: knoglekernerne i håndleddet, vækstzonerne og fingrenes led. Røntgenplakaten tegner hver hånd efter alder og køn, så en syvårigs hånd ligner en syvårigs, og forældrenes hænder bliver større. Du skriver navne og alder og ser plakaten med det samme.",
                ("Fire stilarter", "Hånden er et røntgenbillede med navn og alder i hjørnet og en blymarkør for højre eller venstre hånd, som på hospitalet. Familiens hænder stiller op til seks hænder ved siden af hinanden med navn og alder under hver hånd. Hej, lille du viser forælderens hånd og den nyfødtes, der rækker ud mod hinanden. Liggende med tekst har røntgenbilledet til venstre og navnet på lyst papir til højre."),
                ("Alder i uger, måneder eller år", "Babyens alder skriver du i uger eller måneder og børnenes og de voksnes i år. Alderen står på plakaten, som du skrev den, for eksempel Elsa 2 uger eller Erik 38 år."),
                ("En gave til hele familien", "Røntgenplakaten passer til mors dag og fars dag, til nybagte forældre, til bedsteforældre og til dem, der arbejder med røntgen. Flere idéer til familien finder du under " + link("da", "/collections/fodelse-och-barn", "Fødsel & børn") + "."),
            ],
        },
        "fi": {
            "title": "Röntgenjuliste – perheen kädet nimineen ja ikineen",
            "meta_title": "Röntgenjuliste perheen käsistä nimillä | Arthena",
            "meta_description": "Röntgenjuliste, jossa jokainen käsi piirretään oikean kokoisena ja oikean luuikäisenä: yksi käsi, perheen kädet tai vanhempi ja vauva, nimineen ja ikineen.",
            "intro": "Kädet röntgenkuvana – yksi käsi, koko perheen kädet tai vanhemman ja vastasyntyneen kädet – oikean luuiän, nimien ja ikien kanssa.",
            "body": [
                "Röntgenkuvasta näkee, miten käsi kasvaa: ranteen luutumiskeskukset, kasvulevyt ja sormien nivelet. Röntgenjuliste piirtää jokaisen käden iän ja sukupuolen mukaan, joten seitsenvuotiaan käsi näyttää seitsenvuotiaan kädeltä ja vanhempien kädet ovat suurempia. Kirjoitat nimet ja iät ja näet julisteen heti.",
                ("Neljä tyyliä", "Käsi on röntgenkuva, jonka kulmassa ovat nimi ja ikä sekä lyijymerkki oikealle tai vasemmalle kädelle, kuten sairaalassa. Perheen kädet asettaa enintään kuusi kättä vierekkäin, ja jokaisen alla ovat nimi ja ikä. Hei, pikkuinen näyttää vanhemman ja vastasyntyneen kädet ojentumassa toisiaan kohti. Vaaka ja teksti -tyylissä röntgenkuva on vasemmalla ja nimi vaalealla paperilla oikealla."),
                ("Ikä viikkoina, kuukausina tai vuosina", "Vauvan iän kirjoitat viikkoina tai kuukausina ja lasten ja aikuisten iän vuosina. Ikä näkyy julisteessa niin kuin kirjoitit sen, esimerkiksi Elsa 2 viikkoa tai Erik 38 vuotta."),
                ("Lahja koko perheelle", "Röntgenjuliste sopii äitienpäivään ja isänpäivään, tuoreille vanhemmille, isovanhemmille ja röntgenin parissa työskentelevälle. Lisää ideoita perheelle löydät kohdasta " + link("fi", "/collections/fodelse-och-barn", "Syntymä ja lapset") + "."),
            ],
        },
        "de": {
            "title": "Röntgenbild-Poster mit Händen – die Hände der Familie mit Namen und Alter",
            "meta_title": "Röntgen-Poster mit den Händen der Familie | Arthena",
            "meta_description": "Röntgen-Poster, auf dem jede Hand in der richtigen Größe und im richtigen Knochenalter gezeichnet ist: eine Hand, die ganze Familie oder Eltern und Baby.",
            "intro": "Hände als Röntgenbild – eine Hand, die Hände der ganzen Familie oder die Hand von Mama oder Papa und Baby – mit dem richtigen Knochenalter, Namen und Alter.",
            "body": [
                "Auf einem Röntgenbild sieht man, wie eine Hand wächst: die Knochenkerne der Handwurzel, die Wachstumsfugen und die Gelenke der Finger. Das Röntgen-Poster zeichnet jede Hand nach Alter und Geschlecht, sodass die Hand einer Siebenjährigen wie die einer Siebenjährigen aussieht und die Hände der Eltern größer sind. Du trägst Namen und Alter ein und siehst das Poster sofort.",
                ("Vier Stile", "Die Hand ist ein Röntgenbild mit Name und Alter in der Ecke und einem Bleimarker für die rechte oder linke Hand, wie im Krankenhaus. Die Hände der Familie stellt bis zu sechs Hände nebeneinander, mit Name und Alter unter jeder Hand. Hallo, du Kleines zeigt die Hand eines Elternteils und die eines Neugeborenen, die sich entgegenstrecken. Quer mit Text hat das Röntgenbild links und den Namen auf hellem Papier rechts."),
                ("Alter in Wochen, Monaten oder Jahren", "Das Alter eines Babys gibst du in Wochen oder Monaten an, das von Kindern und Erwachsenen in Jahren. Das Alter steht auf dem Poster so, wie du es geschrieben hast, zum Beispiel Elsa 2 Wochen oder Erik 38 Jahre."),
                ("Ein Geschenk für die ganze Familie", "Das Röntgen-Poster passt zum Muttertag und Vatertag, für frischgebackene Eltern, für Großeltern und für alle, die mit Röntgen arbeiten. Weitere Ideen für Familien findest du unter " + link("de", "/collections/fodelse-och-barn", "Geburt & Kinder") + "."),
            ],
        },
        "fr": {
            "title": "Affiche radiographie des mains – les mains de la famille avec prénoms et âges",
            "meta_title": "Affiche radiographie des mains de la famille | Arthena",
            "meta_description": "Une affiche radiographie où chaque main est dessinée à la bonne taille et au bon âge osseux\u00a0: une main, toute la famille ou un parent et son bébé.",
            "intro": "Les mains en radiographie – une main, les mains de toute la famille ou celles d'un parent et d'un nouveau-né – avec le bon âge osseux, les prénoms et les âges.",
            "body": [
                "Une radiographie montre comment une main grandit\u00a0: les noyaux d'ossification du poignet, les cartilages de croissance et les articulations des doigts. L'affiche dessine chaque main selon l'âge et le sexe, si bien que la main d'un enfant de sept ans ressemble à celle d'un enfant de sept ans et que les mains des parents sont plus grandes. Vous saisissez les prénoms et les âges et voyez l'affiche tout de suite.",
                ("Quatre styles", "La main est une radiographie avec le prénom et l'âge dans le coin et un repère en plomb pour la main droite ou gauche, comme à l'hôpital. Les mains de la famille aligne jusqu'à six mains, avec le prénom et l'âge sous chacune. Bonjour, petit trésor montre la main d'un parent et celle d'un nouveau-né qui se tendent l'une vers l'autre. Paysage avec texte place la radiographie à gauche et le prénom sur un papier clair à droite."),
                ("L'âge en semaines, en mois ou en années", "L'âge d'un bébé s'indique en semaines ou en mois, celui des enfants et des adultes en années. Il apparaît sur l'affiche tel que vous l'avez écrit, par exemple Elsa 2 semaines ou Erik 38 ans."),
                ("Un cadeau pour toute la famille", "L'affiche radiographie est un joli cadeau pour la fête des mères et la fête des pères, pour de jeunes parents, pour des grands-parents et pour celles et ceux qui travaillent en radiologie. Vous trouverez d'autres idées pour la famille dans " + link("fr", "/collections/fodelse-och-barn", "Naissance & enfants") + "."),
            ],
        },
    },
})

# ==================================================================== Iristavla
P.append({
    "handle": "iristavla",
    "seed": "iris",
    "keyword": "iris tavla",
    "tags": ["iristavla", "iris", "ogon", "anatomi", "par", "familj", "multi", "personalized", "print-on-demand", "present"],
    "collections": ["personliga-tavlor", "canvastavlor", "personliga-julklappar", "karlekstavlor", "arsdagspresent", "brollopstavlor", "mors-dag-present"],
    "gift": ["brollop", "jubileum", "alla-hjartans-dag", "mors-fars-dag", "jul"],
    "images": [
        ("1-huvudbild", "Iristavla i ekram – Två blickar med parets blå och gröna ögon som flyter ihop, namn och bröllopsdag"),
        ("2-stilar", "Iristavlans tre stilar: Ett öga, Två blickar och Familjens ögon"),
        ("3-ogonfarger", "Fem ögonfärger: blå, gröna, bruna, nötbruna och grå"),
        ("4-familjens-ogon", "Familjens ögon – fyra irisar med namn och ögonfärg, i vit ram"),
        ("5-ett-oga", "Ett öga – en blå iris på svart med namnet Elsa, i ekram"),
        ("6-detalj", "Detalj av irisens fibrer, fläckar och ringen runt pupillen"),
        ("stil-ett-oga", "Stilen Ett öga"),
        ("stil-tva-blickar", "Stilen Två blickar"),
        ("stil-familjens-ogon", "Stilen Familjens ögon"),
    ],
    "faq": [
        faq("faq-iris-foto", {
            "sv": ("Behöver jag skicka ett foto av ögat?", "Nej. Ögonen är illustrerade och ritas i den ögonfärg du väljer, så ingen behöver fotograferas. Det gör det också lätt att ge tavlan som en överraskning."),
            "en": ("Do I need to send a photo of the eye?", "No. The eyes are illustrated and drawn in the eye colour you choose, so nobody needs to be photographed. That also makes the print easy to give as a surprise."),
            "da": ("Skal jeg sende et foto af øjet?", "Nej. Øjnene er illustrerede og tegnes i den øjenfarve, du vælger, så ingen skal fotograferes. Det gør det også let at give plakaten som en overraskelse."),
            "fi": ("Pitääkö minun lähettää valokuva silmästä?", "Ei. Silmät ovat kuvitettuja ja piirretään valitsemallasi silmien värillä, joten ketään ei tarvitse kuvata. Siksi julisteen voi myös helposti antaa yllätyksenä."),
            "de": ("Muss ich ein Foto vom Auge schicken?", "Nein. Die Augen sind illustriert und werden in der Augenfarbe gezeichnet, die du wählst, sodass niemand fotografiert werden muss. Damit eignet sich das Poster auch gut als Überraschung."),
            "fr": ("Dois-je envoyer une photo de l'œil\u00a0?", "Non. Les yeux sont illustrés et dessinés dans la couleur que vous choisissez, personne n'a donc besoin d'être photographié. L'affiche se prête ainsi facilement à une surprise."),
        }),
        faq("faq-iris-farger", {
            "sv": ("Vilka ögonfärger finns?", "Blå, gröna, bruna, nötbruna och grå. Varje person får sin egen färg, och i Familjens ögon står färgen under ögat."),
            "en": ("Which eye colours are available?", "Blue, green, brown, hazel and grey. Each person gets their own colour, and in The family's eyes the colour is written under each eye."),
            "da": ("Hvilke øjenfarver findes der?", "Blå, grønne, brune, nøddebrune og grå. Hver person får sin egen farve, og i Familiens øjne står farven under øjet."),
            "fi": ("Mitä silmien värejä on?", "Siniset, vihreät, ruskeat, pähkinänruskeat ja harmaat. Jokainen saa oman värinsä, ja Perheen silmät -tyylissä väri on kirjoitettu silmän alle."),
            "de": ("Welche Augenfarben gibt es?", "Blau, Grün, Braun, Haselnussbraun und Grau. Jede Person bekommt ihre eigene Farbe, und in Die Augen der Familie steht die Farbe unter dem Auge."),
            "fr": ("Quelles couleurs d'yeux sont proposées\u00a0?", "Bleus, verts, marron, noisette et gris. Chaque personne a sa propre couleur, et dans Les yeux de la famille, la couleur est écrite sous chaque œil."),
        }),
        faq("faq-iris-antal", {
            "sv": ("Hur många ögon får plats?", "Ett i Ett öga, två i Två blickar och upp till sex i Familjens ögon."),
            "en": ("How many eyes fit on the print?", "One in One eye, two in Two gazes and up to six in The family's eyes."),
            "da": ("Hvor mange øjne er der plads til?", "Ét i Ét øje, to i To blikke og op til seks i Familiens øjne."),
            "fi": ("Montako silmää julisteeseen mahtuu?", "Yksi Yksi silmä -tyylissä, kaksi Kaksi katsetta -tyylissä ja enintään kuusi Perheen silmät -tyylissä."),
            "de": ("Wie viele Augen passen auf das Poster?", "Eines in Ein Auge, zwei in Zwei Blicke und bis zu sechs in Die Augen der Familie."),
            "fr": ("Combien d'yeux peut-on mettre\u00a0?", "Un dans Un œil, deux dans Deux regards et jusqu'à six dans Les yeux de la famille."),
        }),
        faq("faq-iris-texter", {
            "sv": ("Vilka texter kan jag ändra?", "Namn och ögonfärg väljer du i panelen Ögon. Rubriken och raderna, som Gifta 14 juni 2027 eller Fyra blickar, en familj, skriver du själv."),
            "en": ("Which texts can I change?", "You choose names and eye colours in the Eyes panel. The heading and lines, such as Married 14 June 2027 or Four gazes, one family, are yours to write."),
            "da": ("Hvilke tekster kan jeg ændre?", "Navne og øjenfarve vælger du i panelet Øjne. Overskriften og linjerne, som Gift 14. juni 2027 eller Fire blikke, én familie, skriver du selv."),
            "fi": ("Mitä tekstejä voin muuttaa?", "Nimet ja silmien värit valitset Silmät-paneelista. Otsikon ja rivit, kuten Vihitty 14. kesäkuuta 2027 tai Neljä katsetta, yksi perhe, kirjoitat itse."),
            "de": ("Welche Texte kann ich ändern?", "Namen und Augenfarben wählst du im Bereich Augen. Die Überschrift und die Zeilen, etwa Verheiratet am 14. Juni 2027 oder Vier Blicke, eine Familie, schreibst du selbst."),
            "fr": ("Quels textes puis-je modifier\u00a0?", "Les prénoms et les couleurs d'yeux se choisissent dans le panneau Yeux. Le titre et les lignes, comme Mariés le 14 juin 2027 ou Quatre regards, une famille, sont à écrire vous-même."),
        }),
    ],
    "M": {
        "sv": {
            "title": "Iristavla – illustrerade ögon i er ögonfärg med namn",
            "meta_title": "Iristavla med era ögon och namn | Arthena",
            "meta_description": "Iristavla med illustrerade ögon i fem ögonfärger: ett öga, parets två blickar eller familjens ögon med namn. Ingen fotografering behövs, och du ser tavlan direkt.",
            "intro": "Era ögon som konst – ett öga, två blickar som flyter ihop eller hela familjens ögon, i er ögonfärg och med era namn.",
            "body": [
                "Irisfotografering har blivit populärt men kräver ett besök i en studio. Iristavlan ritar ögat i stället: du väljer ögonfärg, skriver namnet och ser tavlan direkt. Varje iris har sitt eget mönster av fibrer, fläckar och en ring runt pupillen, som ett riktigt öga på nära håll.",
                ("Fem ögonfärger", "Blå, gröna, bruna, nötbruna och grå ögon. Du väljer färg för varje person, och färgen står under ögat i Familjens ögon."),
                ("Tre stilar", "Ett öga visar ett stort öga på svart med namnet under. Två blickar låter parets två ögon flyta ihop i mitten, med namnen och bröllopsdagen. Familjens ögon samlar upp till sex ögon med namn och ögonfärg under varje öga."),
                ("En present till paret och familjen", "Iristavlan passar till bröllopet, årsdagen och alla hjärtans dag, till mors dag och fars dag och som julklapp till familjen. Fler idéer hittar du under " + link("sv", "/collections/karlekstavlor", "Kärlekstavlor") + "."),
            ],
        },
        "en": {
            "title": "Personalised Iris Print – Illustrated Eyes in Your Eye Colour",
            "meta_title": "Personalised Iris Print with Your Eyes and Names | Arthena",
            "meta_description": "An iris print with illustrated eyes in five eye colours: one eye, a couple's two gazes or the whole family's eyes with names. No photo needed – see it straight away.",
            "intro": "Your eyes as art – one eye, two gazes that flow together or the whole family's eyes, in your eye colours and with your names.",
            "body": [
                "Iris photography has become popular, but it means a visit to a studio. The iris print draws the eye instead: you choose the eye colour, add the name and see the print straight away. Each iris has its own pattern of fibres, flecks and a ring around the pupil, like a real eye up close.",
                ("Five eye colours", "Blue, green, brown, hazel and grey eyes. You choose a colour for each person, and in The family's eyes the colour is written under each eye."),
                ("Three styles", "One eye shows a large eye on black with the name below. Two gazes lets a couple's two eyes flow together in the middle, with the names and the wedding date. The family's eyes brings together up to six eyes with the name and eye colour under each."),
                ("A gift for couples and families", "The iris print is a lovely gift for a wedding, an anniversary or Valentine's Day, for Mother's Day and Father's Day and as a Christmas present for the family. More ideas are in our " + link("en", "/collections/karlekstavlor", "love prints") + "."),
            ],
        },
        "da": {
            "title": "Irisplakat – illustrerede øjne i jeres øjenfarve med navne",
            "meta_title": "Irisplakat med jeres øjne og navne | Arthena",
            "meta_description": "Irisplakat med illustrerede øjne i fem øjenfarver: ét øje, parrets to blikke eller familiens øjne med navne. Ingen fotografering – se plakaten med det samme.",
            "intro": "Jeres øjne som kunst – ét øje, to blikke der flyder sammen, eller hele familiens øjne, i jeres øjenfarve og med jeres navne.",
            "body": [
                "Irisfotografering er blevet populært, men kræver et besøg i et studie. Irisplakaten tegner øjet i stedet: du vælger øjenfarve, skriver navnet og ser plakaten med det samme. Hver iris har sit eget mønster af fibre, pletter og en ring om pupillen, som et rigtigt øje helt tæt på.",
                ("Fem øjenfarver", "Blå, grønne, brune, nøddebrune og grå øjne. Du vælger farve for hver person, og farven står under øjet i Familiens øjne."),
                ("Tre stilarter", "Ét øje viser et stort øje på sort med navnet under. To blikke lader parrets to øjne flyde sammen i midten med navnene og bryllupsdagen. Familiens øjne samler op til seks øjne med navn og øjenfarve under hvert øje."),
                ("En gave til parret og familien", "Irisplakaten passer til brylluppet, bryllupsdagen og valentinsdag, til mors dag og fars dag og som julegave til familien. Flere idéer finder du under " + link("da", "/collections/karlekstavlor", "kærlighedsplakater") + "."),
            ],
        },
        "fi": {
            "title": "Iirisjuliste – kuvitetut silmät teidän silmienne värillä ja nimillä",
            "meta_title": "Iirisjuliste silmistänne ja nimistänne | Arthena",
            "meta_description": "Iirisjuliste kuvitetuin silmin viidessä silmien värissä: yksi silmä, parin kaksi katsetta tai perheen silmät nimineen. Ei kuvausta – näet julisteen heti.",
            "intro": "Silmänne taiteena – yksi silmä, kaksi toisiinsa sulautuvaa katsetta tai koko perheen silmät, teidän silmienne värillä ja nimillänne.",
            "body": [
                "Iiriskuvauksesta on tullut suosittua, mutta se vaatii käynnin studiossa. Iirisjuliste piirtää silmän sen sijaan: valitset silmien värin, kirjoitat nimen ja näet julisteen heti. Jokaisella iiriksellä on oma säikeiden ja pilkkujen kuvionsa ja rengas pupillin ympärillä, kuin oikea silmä läheltä katsottuna.",
                ("Viisi silmien väriä", "Siniset, vihreät, ruskeat, pähkinänruskeat ja harmaat silmät. Valitset värin jokaiselle, ja Perheen silmät -tyylissä väri on kirjoitettu silmän alle."),
                ("Kolme tyyliä", "Yksi silmä näyttää suuren silmän mustalla taustalla ja nimen sen alla. Kaksi katsetta sulauttaa parin kaksi silmää yhteen keskeltä, nimien ja hääpäivän kanssa. Perheen silmät kokoaa enintään kuusi silmää, ja jokaisen alla ovat nimi ja silmien väri."),
                ("Lahja parille ja perheelle", "Iirisjuliste sopii häihin, hääpäivään ja ystävänpäivään, äitienpäivään ja isänpäivään sekä joululahjaksi perheelle. Lisää ideoita löydät kohdasta " + link("fi", "/collections/karlekstavlor", "rakkausjulisteet") + "."),
            ],
        },
        "de": {
            "title": "Iris-Poster – illustrierte Augen in eurer Augenfarbe mit Namen",
            "meta_title": "Iris-Poster mit euren Augen und Namen | Arthena",
            "meta_description": "Iris-Poster mit illustrierten Augen in fünf Augenfarben: ein Auge, zwei Blicke eines Paares oder die Augen der Familie mit Namen. Ohne Fotoshooting, sofort sichtbar.",
            "intro": "Eure Augen als Kunst – ein Auge, zwei Blicke, die ineinanderfließen, oder die Augen der ganzen Familie, in euren Augenfarben und mit euren Namen.",
            "body": [
                "Irisfotografie ist beliebt geworden, erfordert aber einen Termin im Studio. Das Iris-Poster zeichnet das Auge stattdessen: Du wählst die Augenfarbe, schreibst den Namen und siehst das Poster sofort. Jede Iris hat ihr eigenes Muster aus Fasern, Flecken und einem Ring um die Pupille, wie ein echtes Auge aus nächster Nähe.",
                ("Fünf Augenfarben", "Blaue, grüne, braune, haselnussbraune und graue Augen. Du wählst für jede Person eine Farbe, und in Die Augen der Familie steht die Farbe unter dem Auge."),
                ("Drei Stile", "Ein Auge zeigt ein großes Auge auf Schwarz mit dem Namen darunter. Zwei Blicke lässt die Augen eines Paares in der Mitte ineinanderfließen, mit den Namen und dem Hochzeitstag. Die Augen der Familie vereint bis zu sechs Augen mit Name und Augenfarbe unter jedem Auge."),
                ("Ein Geschenk für Paare und Familien", "Das Iris-Poster passt zur Hochzeit, zum Jahrestag und zum Valentinstag, zum Muttertag und Vatertag und als Weihnachtsgeschenk für die Familie. Weitere Ideen findest du unter " + link("de", "/collections/karlekstavlor", "Liebesposter") + "."),
            ],
        },
        "fr": {
            "title": "Affiche iris personnalisée – des yeux illustrés à votre couleur",
            "meta_title": "Affiche iris personnalisée avec vos yeux et prénoms | Arthena",
            "meta_description": "Affiche iris aux yeux illustrés en cinq couleurs\u00a0: un œil, deux regards ou les yeux de la famille, avec prénoms. Sans séance photo, aperçu immédiat.",
            "intro": "Vos yeux en œuvre d'art – un œil, deux regards qui se fondent ou les yeux de toute la famille, à la couleur de vos yeux et avec vos prénoms.",
            "body": [
                "La photographie d'iris est devenue populaire, mais elle demande de passer en studio. L'affiche iris dessine l'œil à la place\u00a0: vous choisissez la couleur des yeux, saisissez le prénom et voyez l'affiche tout de suite. Chaque iris a son propre motif de fibres, de taches et un anneau autour de la pupille, comme un vrai œil vu de près.",
                ("Cinq couleurs d'yeux", "Yeux bleus, verts, marron, noisette et gris. Vous choisissez la couleur de chaque personne, et dans Les yeux de la famille, la couleur est écrite sous chaque œil."),
                ("Trois styles", "Un œil montre un grand œil sur fond noir avec le prénom en dessous. Deux regards fait se fondre au centre les deux yeux d'un couple, avec les prénoms et la date du mariage. Les yeux de la famille réunit jusqu'à six yeux avec le prénom et la couleur sous chacun."),
                ("Un cadeau pour le couple et la famille", "L'affiche iris est un joli cadeau pour un mariage, un anniversaire de mariage ou la Saint-Valentin, pour la fête des mères et la fête des pères et comme cadeau de Noël pour la famille. Retrouvez d'autres idées dans " + link("fr", "/collections/karlekstavlor", "nos affiches d'amour") + "."),
            ],
        },
    },
})

# ==================================================================== Hjärtslag
P.append({
    "handle": "hjartslag-tavla",
    "seed": "heartbeat",
    "keyword": "hjärtslag tavla",
    "tags": ["hjartslag", "ekg", "anatomi", "karlek", "Hjärta", "nyfodd", "multi", "personalized", "print-on-demand", "present"],
    "collections": ["personliga-tavlor", "canvastavlor", "personliga-julklappar", "karlekstavlor", "arsdagspresent", "brollopstavlor", "doppresent"],
    "gift": ["alla-hjartans-dag", "brollop", "jubileum", "ny-bebis", "jul"],
    "images": [
        ("1-huvudbild", "Hjärtslag tavla i ekram – en röd EKG-linje som blir ett hjärta, med Anna & Erik och datumet"),
        ("2-stilar", "Två stilar: Hjärtslag och Första hjärtslaget"),
        ("3-forsta-hjartslaget", "Första hjärtslaget – EKG-remsa med bebisens puls 158 slag per minut, namn, vecka och datum, i vit ram"),
        ("4-detalj", "Detalj av EKG-remsan på rutat papper med 25 mm/s och 10 mm/mV"),
        ("stil-hjartslag", "Stilen Hjärtslag"),
        ("stil-forsta-hjartslaget", "Stilen Första hjärtslaget"),
    ],
    "faq": [
        faq("faq-hjartslag-puls", {
            "sv": ("Kan jag använda bebisens riktiga puls?", "Ja. Skriv pulsen från ultraljudet, mellan 30 och 220 slag per minut, så står den på remsan och slagen ritas i den takten."),
            "en": ("Can I use the baby's real heart rate?", "Yes. Enter the heart rate from the scan, between 30 and 220 beats per minute, and it appears on the strip with the beats drawn at that rate."),
            "da": ("Kan jeg bruge babyens rigtige puls?", "Ja. Skriv pulsen fra scanningen, mellem 30 og 220 slag i minuttet, så står den på strimlen, og slagene tegnes i den takt."),
            "fi": ("Voinko käyttää vauvan oikeaa sykettä?", "Kyllä. Kirjoita syke ultraäänestä, 30–220 lyöntiä minuutissa, niin se näkyy nauhassa ja lyönnit piirretään siinä tahdissa."),
            "de": ("Kann ich den echten Herzschlag meines Babys verwenden?", "Ja. Gib den Puls aus dem Ultraschall ein, zwischen 30 und 220 Schlägen pro Minute, dann steht er auf dem Streifen und die Schläge werden in diesem Takt gezeichnet."),
            "fr": ("Puis-je utiliser le vrai rythme cardiaque de bébé\u00a0?", "Oui. Indiquez le rythme relevé à l'échographie, entre 30 et 220 battements par minute\u00a0: il s'affiche sur la bande et les battements sont dessinés à ce rythme."),
        }),
        faq("faq-hjartslag-ekg", {
            "sv": ("Är det ett riktigt EKG?", "Kurvan är ritad efter ett vanligt EKG med P-våg, QRS-komplex och T-våg, i den takt du väljer. Den är ingen mätning av någons hjärta."),
            "en": ("Is it a real ECG?", "The trace is drawn after a normal ECG with a P wave, QRS complex and T wave, at the rate you choose. It is not a measurement of anyone's heart."),
            "da": ("Er det et rigtigt EKG?", "Kurven er tegnet efter et almindeligt EKG med P-tak, QRS-kompleks og T-tak i den takt, du vælger. Den er ikke en måling af nogens hjerte."),
            "fi": ("Onko kyseessä oikea EKG?", "Käyrä on piirretty tavallisen EKG:n mukaan P-aaltoineen, QRS-komplekseineen ja T-aaltoineen valitsemassasi tahdissa. Se ei ole mittaus kenenkään sydämestä."),
            "de": ("Ist das ein echtes EKG?", "Die Kurve ist nach einem normalen EKG mit P-Welle, QRS-Komplex und T-Welle in dem Takt gezeichnet, den du wählst. Sie ist keine Messung eines echten Herzens."),
            "fr": ("Est-ce un vrai électrocardiogramme\u00a0?", "Le tracé reprend un ECG normal avec onde P, complexe QRS et onde T, au rythme que vous choisissez. Ce n'est pas la mesure du cœur de quelqu'un."),
        }),
        faq("faq-hjartslag-stilar", {
            "sv": ("Vad skiljer stilarna åt?", "Hjärtslag är en röd linje som blir ett hjärta, för par och kärlek. Första hjärtslaget är en EKG-remsa på rutat papper med puls, vecka och datum, för väntan på en bebis."),
            "en": ("How do the styles differ?", "Heartbeat is a red line that turns into a heart, for couples and love. First heartbeat is an ECG strip on grid paper with heart rate, week and date, for the wait for a baby."),
            "da": ("Hvad er forskellen på stilarterne?", "Hjerteslag er en rød linje, der bliver til et hjerte, til par og kærlighed. Det første hjerteslag er en EKG-strimmel på ternet papir med puls, uge og dato, til ventetiden på en baby."),
            "fi": ("Miten tyylit eroavat toisistaan?", "Sydämenlyönti on punainen viiva, josta tulee sydän, pareille ja rakkaudelle. Ensimmäinen sydämenlyönti on EKG-nauha ruutupaperilla sykkeineen, viikkoineen ja päivämäärineen vauvan odotukseen."),
            "de": ("Worin unterscheiden sich die Stile?", "Herzschlag ist eine rote Linie, die zu einem Herz wird, für Paare und die Liebe. Der erste Herzschlag ist ein EKG-Streifen auf Millimeterpapier mit Puls, Woche und Datum, für die Zeit, in der ihr auf ein Baby wartet."),
            "fr": ("Quelle différence entre les styles\u00a0?", "Battement de cœur est une ligne rouge qui se transforme en cœur, pour les couples et l'amour. Premier battement de cœur est une bande d'ECG sur papier quadrillé avec le rythme, la semaine et la date, pour l'attente d'un bébé."),
        }),
        faq("faq-hjartslag-texter", {
            "sv": ("Vilka texter kan jag ändra?", "Alla texter på tavlan: namn, datum, vecka och hälsning. Pulsen väljer du i panelen Puls."),
            "en": ("Which texts can I change?", "All the texts on the print: names, date, week and greeting. You choose the heart rate in the Pulse panel."),
            "da": ("Hvilke tekster kan jeg ændre?", "Alle tekster på plakaten: navne, dato, uge og hilsen. Pulsen vælger du i panelet Puls."),
            "fi": ("Mitä tekstejä voin muuttaa?", "Kaikkia julisteen tekstejä: nimiä, päivämäärää, viikkoa ja tervehdystä. Sykkeen valitset Syke-paneelista."),
            "de": ("Welche Texte kann ich ändern?", "Alle Texte auf dem Poster: Namen, Datum, Woche und Gruß. Den Puls wählst du im Bereich Puls."),
            "fr": ("Quels textes puis-je modifier\u00a0?", "Tous les textes de l'affiche\u00a0: prénoms, date, semaine et message. Le rythme cardiaque se choisit dans le panneau Pouls."),
        }),
    ],
    "M": {
        "sv": {
            "title": "Hjärtslag tavla – EKG med hjärta, namn och datum",
            "meta_title": "Hjärtslag tavla – EKG med namn och datum | Arthena",
            "meta_description": "Personlig hjärtslag tavla: en EKG-linje som blir ett hjärta, eller bebisens första hjärtslag med puls, vecka och datum. Skriv namnen och se tavlan direkt.",
            "intro": "Ett hjärtslag som tavla – en röd EKG-linje som blir ett hjärta, eller bebisens första hjärtslag med puls och datum.",
            "body": [
                "Ett EKG visar hjärtats slag som en linje med en topp för varje slag. På hjärtslagstavlan blir linjen ett minne: parets dag, bebisens första hjärtslag på ultraljudet eller ett hjärta som slår för någon. Du skriver namnen och datumet och väljer pulsen.",
                ("Två stilar", "Hjärtslag är en röd EKG-linje som blir ett hjärta, med namnen och datumet under. Första hjärtslaget är en EKG-remsa på rutat papper med bebisens puls, till exempel 158 slag per minut, vecka, datum och en hälsning."),
                ("Er puls", "Pulsen skriver du i panelen Puls, mellan 30 och 220 slag per minut. Den står på remsan, och slagen ritas tätare ju högre pulsen är."),
                ("En present med hjärta", "Tavlan passar till alla hjärtans dag, bröllopet och årsdagen, till blivande föräldrar och till babyshowern. Fler idéer hittar du under " + link("sv", "/collections/karlekstavlor", "Kärlekstavlor") + "."),
            ],
        },
        "en": {
            "title": "Personalised Heartbeat Print – ECG with a Heart, Names and Date",
            "meta_title": "Personalised Heartbeat Print with Names and Date | Arthena",
            "meta_description": "A personalised heartbeat print: an ECG line that becomes a heart, or a baby's first heartbeat with heart rate, week and date. Add the names and see it straight away.",
            "intro": "A heartbeat as a print – a red ECG line that becomes a heart, or a baby's first heartbeat with heart rate and date.",
            "body": [
                "An ECG shows the heartbeat as a line with a peak for every beat. On the heartbeat print the line becomes a memory: a couple's day, a baby's first heartbeat on the scan or a heart that beats for someone. You add the names and the date and choose the heart rate.",
                ("Two styles", "Heartbeat is a red ECG line that turns into a heart, with the names and the date below. First heartbeat is an ECG strip on grid paper with the baby's heart rate, for example 158 beats per minute, the week, the date and a greeting."),
                ("Your heart rate", "Enter the heart rate in the Pulse panel, between 30 and 220 beats per minute. It appears on the strip, and the higher the rate, the closer together the beats are drawn."),
                ("A gift from the heart", "The print is a lovely gift for Valentine's Day, a wedding or an anniversary, for parents-to-be and for a baby shower. More ideas are in our " + link("en", "/collections/karlekstavlor", "love prints") + "."),
            ],
        },
        "da": {
            "title": "Hjerteslag plakat – EKG med hjerte, navne og dato",
            "meta_title": "Hjerteslag plakat – EKG med navne og dato | Arthena",
            "meta_description": "Personlig hjerteslag plakat: en EKG-linje, der bliver til et hjerte, eller babyens første hjerteslag med puls, uge og dato. Se plakaten med det samme.",
            "intro": "Et hjerteslag som plakat – en rød EKG-linje, der bliver til et hjerte, eller babyens første hjerteslag med puls og dato.",
            "body": [
                "Et EKG viser hjertets slag som en linje med en top for hvert slag. På hjerteslagsplakaten bliver linjen et minde: parrets dag, babyens første hjerteslag på scanningen eller et hjerte, der slår for nogen. Du skriver navnene og datoen og vælger pulsen.",
                ("To stilarter", "Hjerteslag er en rød EKG-linje, der bliver til et hjerte, med navnene og datoen under. Det første hjerteslag er en EKG-strimmel på ternet papir med babyens puls, for eksempel 158 slag i minuttet, uge, dato og en hilsen."),
                ("Jeres puls", "Pulsen skriver du i panelet Puls, mellem 30 og 220 slag i minuttet. Den står på strimlen, og slagene tegnes tættere, jo højere pulsen er."),
                ("En gave med hjerte", "Plakaten passer til valentinsdag, brylluppet og bryllupsdagen, til kommende forældre og til babyshoweren. Flere idéer finder du under " + link("da", "/collections/karlekstavlor", "kærlighedsplakater") + "."),
            ],
        },
        "fi": {
            "title": "Sydämenlyönti-juliste – EKG sydämellä, nimillä ja päivämäärällä",
            "meta_title": "Sydämenlyönti-juliste nimillä ja päivämäärällä | Arthena",
            "meta_description": "Persoonallinen sydämenlyönti-juliste: EKG-viiva, josta tulee sydän, tai vauvan ensimmäinen sydämenlyönti sykkeineen, viikkoineen ja päivämäärineen.",
            "intro": "Sydämenlyönti julisteena – punainen EKG-viiva, josta tulee sydän, tai vauvan ensimmäinen sydämenlyönti sykkeen ja päivämäärän kanssa.",
            "body": [
                "EKG näyttää sydämen lyönnit viivana, jossa jokaisesta lyönnistä on huippu. Sydämenlyönti-julisteessa viivasta tulee muisto: parin päivä, vauvan ensimmäinen sydämenlyönti ultraäänessä tai sydän, joka lyö jollekulle. Kirjoitat nimet ja päivämäärän ja valitset sykkeen.",
                ("Kaksi tyyliä", "Sydämenlyönti on punainen EKG-viiva, josta tulee sydän, ja sen alla nimet ja päivämäärä. Ensimmäinen sydämenlyönti on EKG-nauha ruutupaperilla vauvan sykkeen kanssa, esimerkiksi 158 lyöntiä minuutissa, sekä viikko, päivämäärä ja tervehdys."),
                ("Teidän sykkeenne", "Sykkeen kirjoitat Syke-paneeliin, 30–220 lyöntiä minuutissa. Se näkyy nauhassa, ja lyönnit piirretään sitä tiheämmin, mitä korkeampi syke on."),
                ("Lahja sydämestä", "Juliste sopii ystävänpäivään, häihin ja hääpäivään, tuleville vanhemmille ja vauvakutsuille. Lisää ideoita löydät kohdasta " + link("fi", "/collections/karlekstavlor", "rakkausjulisteet") + "."),
            ],
        },
        "de": {
            "title": "Herzschlag-Poster – EKG mit Herz, Namen und Datum",
            "meta_title": "Herzschlag-Poster – EKG mit Namen und Datum | Arthena",
            "meta_description": "Personalisiertes Herzschlag-Poster: eine EKG-Linie, die zu einem Herz wird, oder der erste Herzschlag deines Babys mit Puls, Woche und Datum. Sofort sichtbar.",
            "intro": "Ein Herzschlag als Poster – eine rote EKG-Linie, die zu einem Herz wird, oder der erste Herzschlag eures Babys mit Puls und Datum.",
            "body": [
                "Ein EKG zeigt den Herzschlag als Linie mit einem Ausschlag für jeden Schlag. Auf dem Herzschlag-Poster wird die Linie zur Erinnerung: euer Tag als Paar, der erste Herzschlag eures Babys im Ultraschall oder ein Herz, das für jemanden schlägt. Du schreibst die Namen und das Datum und wählst den Puls.",
                ("Zwei Stile", "Herzschlag ist eine rote EKG-Linie, die zu einem Herz wird, mit den Namen und dem Datum darunter. Der erste Herzschlag ist ein EKG-Streifen auf Millimeterpapier mit dem Puls des Babys, zum Beispiel 158 Schläge pro Minute, Woche, Datum und einem Gruß."),
                ("Euer Puls", "Den Puls trägst du im Bereich Puls ein, zwischen 30 und 220 Schlägen pro Minute. Er steht auf dem Streifen, und je höher der Puls, desto dichter werden die Schläge gezeichnet."),
                ("Ein Geschenk mit Herz", "Das Poster passt zum Valentinstag, zur Hochzeit und zum Jahrestag, für werdende Eltern und zur Babyparty. Weitere Ideen findest du unter " + link("de", "/collections/karlekstavlor", "Liebesposter") + "."),
            ],
        },
        "fr": {
            "title": "Affiche battement de cœur – ECG avec cœur, prénoms et date",
            "meta_title": "Affiche battement de cœur personnalisée | Arthena",
            "meta_description": "Une affiche battement de cœur personnalisée\u00a0: une ligne d'ECG qui devient un cœur, ou le premier battement de cœur de bébé avec le rythme, la semaine et la date.",
            "intro": "Un battement de cœur en affiche – une ligne d'ECG rouge qui devient un cœur, ou le premier battement de cœur de bébé avec son rythme et la date.",
            "body": [
                "Un ECG montre les battements du cœur sous forme d'une ligne avec un pic pour chaque battement. Sur l'affiche, la ligne devient un souvenir\u00a0: le jour du couple, le premier battement de cœur de bébé à l'échographie ou un cœur qui bat pour quelqu'un. Vous saisissez les prénoms et la date et choisissez le rythme.",
                ("Deux styles", "Battement de cœur est une ligne d'ECG rouge qui se transforme en cœur, avec les prénoms et la date en dessous. Premier battement de cœur est une bande d'ECG sur papier quadrillé avec le rythme de bébé, par exemple 158 battements par minute, la semaine, la date et un message."),
                ("Votre rythme", "Le rythme se saisit dans le panneau Pouls, entre 30 et 220 battements par minute. Il s'affiche sur la bande, et plus il est élevé, plus les battements sont rapprochés."),
                ("Un cadeau qui vient du cœur", "L'affiche convient pour la Saint-Valentin, un mariage ou un anniversaire de mariage, pour de futurs parents et pour une baby shower. Retrouvez d'autres idées dans " + link("fr", "/collections/karlekstavlor", "nos affiches d'amour") + "."),
            ],
        },
    },
})

# ==================================================================== Mammas hjärta och pappas hjärna
P.append({
    "handle": "mammas-hjarta-pappas-hjarna",
    "seed": "ownWords",
    "keyword": "mammas hjärta",
    "tags": ["egna-ord", "mammas-hjarta", "pappas-hjarna", "anatomi", "mamma", "pappa", "multi", "personalized", "print-on-demand", "present"],
    "collections": ["personliga-tavlor", "canvastavlor", "personliga-julklappar", "fodelsedagspresent", "mors-dag-present", "fars-dag-present"],
    "gift": ["mors-fars-dag", "fodelsedag", "jul"],
    "images": [
        ("1-huvudbild", "Mammas hjärta i ekram – hjärtat med egna ord som Tålamod, Godnattsagor och Varma kramar"),
        ("2-stilar", "Två stilar: Mammas hjärta och Pappas hjärna"),
        ("3-pappas-hjarna", "Pappas hjärna – hjärnan med egna ord som Fotboll, Pappaskämt och Var är fjärrisen?, i svart ram"),
        ("4-detalj", "Detalj av hjärtat med handskrivna egna ord vid strecken"),
        ("stil-mammas-hjarta", "Stilen Mammas hjärta"),
        ("stil-pappas-hjarna", "Stilen Pappas hjärna"),
    ],
    "faq": [
        faq("faq-egna-ord-antal", {
            "sv": ("Hur många ord får plats?", "Nio runt hjärtat och sju runt hjärnan, med upp till 32 tecken per rad. Långa rader delas på två rader, och tomma rader syns inte på tavlan."),
            "en": ("How many words fit?", "Nine around the heart and seven around the brain, with up to 32 characters per line. Long lines are split over two lines, and empty lines don't appear on the print."),
            "da": ("Hvor mange ord er der plads til?", "Ni rundt om hjertet og syv rundt om hjernen, med op til 32 tegn pr. linje. Lange linjer deles på to linjer, og tomme linjer vises ikke på plakaten."),
            "fi": ("Montako sanaa mahtuu?", "Yhdeksän sydämen ympärille ja seitsemän aivojen ympärille, enintään 32 merkkiä riviä kohden. Pitkät rivit jaetaan kahdelle riville, eivätkä tyhjät rivit näy julisteessa."),
            "de": ("Wie viele Wörter passen darauf?", "Neun rund um das Herz und sieben rund um das Gehirn, mit bis zu 32 Zeichen pro Zeile. Lange Zeilen werden auf zwei Zeilen verteilt, und leere Zeilen erscheinen nicht auf dem Poster."),
            "fr": ("Combien de mots peut-on écrire\u00a0?", "Neuf autour du cœur et sept autour du cerveau, avec jusqu'à 32 caractères par ligne. Les lignes longues passent sur deux lignes, et les lignes vides n'apparaissent pas sur l'affiche."),
        }),
        faq("faq-egna-ord-motiv", {
            "sv": ("Kan pappa få ett hjärta och mamma en hjärna?", "Ja. Du kan byta mellan hjärtat och hjärnan i båda stilarna, och rubriken skriver du själv."),
            "en": ("Can Dad have a heart and Mum a brain?", "Yes. You can switch between the heart and the brain in both styles, and you write the heading yourself."),
            "da": ("Kan far få et hjerte og mor en hjerne?", "Ja. Du kan skifte mellem hjertet og hjernen i begge stilarter, og overskriften skriver du selv."),
            "fi": ("Voiko isä saada sydämen ja äiti aivot?", "Kyllä. Voit vaihtaa sydämen ja aivojen välillä kummassakin tyylissä, ja otsikon kirjoitat itse."),
            "de": ("Kann Papa ein Herz und Mama ein Gehirn bekommen?", "Ja. Du kannst in beiden Stilen zwischen Herz und Gehirn wechseln, und die Überschrift schreibst du selbst."),
            "fr": ("Papa peut-il avoir un cœur et maman un cerveau\u00a0?", "Oui. Vous pouvez passer du cœur au cerveau dans les deux styles, et le titre est à écrire vous-même."),
        }),
        faq("faq-egna-ord-exempel", {
            "sv": ("Vad brukar man skriva?", "Det som är typiskt för personen: intressen, uttryck, mat, vanor och kärleken till familjen. Exemplen i editorn, som Pappaskämt, Var är fjärrisen? och Varma kramar, kan du behålla eller skriva över."),
            "en": ("What do people usually write?", "Whatever is typical of the person: interests, sayings, food, habits and love for the family. You can keep the examples in the editor, such as Dad jokes, Where's the remote? and Warm hugs, or write over them."),
            "da": ("Hvad plejer man at skrive?", "Det, der er typisk for personen: interesser, udtryk, mad, vaner og kærligheden til familien. Eksemplerne i editoren, som Farjokes, Hvor er fjernbetjeningen? og Varme kram, kan du beholde eller skrive over."),
            "fi": ("Mitä yleensä kirjoitetaan?", "Sitä, mikä on henkilölle tyypillistä: harrastuksia, sanontoja, ruokaa, tapoja ja rakkautta perheeseen. Editorin esimerkit, kuten Isävitsit, Missä kaukosäädin? ja Lämpimät halaukset, voit pitää tai kirjoittaa niiden päälle."),
            "de": ("Was schreibt man üblicherweise?", "Was typisch für die Person ist: Hobbys, Sprüche, Essen, Gewohnheiten und die Liebe zur Familie. Die Beispiele im Editor, etwa Papa-Witze, Wo ist die Fernbedienung? und Warme Umarmungen, kannst du behalten oder überschreiben."),
            "fr": ("Que met-on en général\u00a0?", "Ce qui caractérise la personne\u00a0: passions, expressions, plats, habitudes et amour de la famille. Vous pouvez garder les exemples de l'éditeur, comme Blagues de papa, Où est la télécommande\u00a0? et Câlins, ou les remplacer."),
        }),
        faq("faq-egna-ord-texter", {
            "sv": ("Vilka texter kan jag ändra?", "Allt: rubriken, raden under och orden vid strecken. Orden skriver du i panelen Anatomi, ett per rad."),
            "en": ("Which texts can I change?", "Everything: the heading, the line below and the words by the lines. You write the words in the Anatomy panel, one per line."),
            "da": ("Hvilke tekster kan jeg ændre?", "Det hele: overskriften, linjen under og ordene ved stregerne. Ordene skriver du i panelet Anatomi, ét pr. linje."),
            "fi": ("Mitä tekstejä voin muuttaa?", "Kaikkia: otsikkoa, sen alla olevaa riviä ja viivojen vieressä olevia sanoja. Sanat kirjoitat Anatomia-paneeliin, yksi riville."),
            "de": ("Welche Texte kann ich ändern?", "Alles: die Überschrift, die Zeile darunter und die Wörter an den Linien. Die Wörter schreibst du im Bereich Anatomie, eins pro Zeile."),
            "fr": ("Quels textes puis-je modifier\u00a0?", "Tout\u00a0: le titre, la ligne en dessous et les mots le long des traits. Les mots se saisissent dans le panneau Anatomie, un par ligne."),
        }),
    ],
    "M": {
        "sv": {
            "title": "Mammas hjärta och pappas hjärna – tavla med egna ord",
            "meta_title": "Mammas hjärta och pappas hjärna – egna ord | Arthena",
            "meta_description": "Hjärtat eller hjärnan med egna ord i stället för latin: allt mamma har plats för och allt pappa tänker på. En personlig present till mors dag och fars dag.",
            "intro": "Hjärtat eller hjärnan med era egna ord vid strecken – allt mamma har plats för och allt pappa tänker på.",
            "body": [
                "Vad tänker pappa på egentligen? Fotboll, kaffe och var fjärrkontrollen är. Och vad ryms i mammas hjärta? Godnattsagor, kanelbullar och plats för alla. På tavlan pekar strecken på hjärtat eller hjärnan som på en anatomisk plansch, men med era egna ord i stället för latin.",
                ("Två stilar", "Mammas hjärta är hjärtat i varma, gamla färger med nio egna ord runt om. Pappas hjärna är hjärnan från sidan med sju egna ord. Du kan byta motiv i båda stilarna, så att pappa får ett hjärta eller mamma en hjärna."),
                ("Era egna ord", "Orden skriver du i panelen Anatomi, ett per rad, med exempel som hjälp. Tomma rader syns inte på tavlan, så det går bra med färre ord. Rubriken och raden under, som Med kärlek från Elsa och Noah · Fars dag 2027, skriver du också själv."),
                ("En present till mamma och pappa", "Tavlan passar till mors dag och fars dag, till födelsedagen och som julklapp, och den blir lika fin till mormor, farfar eller en vän. Fler idéer hittar du under " + link("sv", "/collections/mors-dag-present", "Mors dag-present") + " och " + link("sv", "/collections/fars-dag-present", "Fars dag-present") + "."),
            ],
        },
        "en": {
            "title": "Mum's Heart and Dad's Brain – Personalised Print with Your Own Words",
            "meta_title": "Mum's Heart and Dad's Brain – Your Own Words | Arthena",
            "meta_description": "The heart or the brain with your own words instead of Latin: all Mum has room for and all Dad thinks about. A personal gift for Mother's and Father's Day.",
            "intro": "The heart or the brain with your own words by the lines – everything Mum has room for and everything Dad thinks about.",
            "body": [
                "What does Dad really think about? Football, coffee and where the remote is. And what fits in Mum's heart? Bedtime stories, cinnamon buns and room for everyone. On the print, the lines point to the heart or the brain just like on an anatomy chart, but with your own words instead of Latin.",
                ("Two styles", "Mum's heart is the heart in warm, vintage colours with nine words of your own around it. Dad's brain is the brain from the side with seven words of your own. You can switch the motif in both styles, so Dad can have a heart or Mum a brain."),
                ("Your own words", "You write the words in the Anatomy panel, one per line, with examples to help you. Empty lines don't appear on the print, so fewer words work fine. You also write the heading and the line below, such as With love from Elsa and Noah · Father's Day 2027."),
                ("A gift for Mum and Dad", "The print is a lovely gift for Mother's Day and Father's Day, for a birthday and for Christmas, and just as fine for a grandparent or a friend. More ideas are in our " + link("en", "/collections/mors-dag-present", "Mother's Day gifts") + " and " + link("en", "/collections/fars-dag-present", "Father's Day gifts") + "."),
            ],
        },
        "da": {
            "title": "Mors hjerte og fars hjerne – plakat med egne ord",
            "meta_title": "Mors hjerte og fars hjerne – plakat med egne ord | Arthena",
            "meta_description": "Hjertet eller hjernen med jeres egne ord i stedet for latin: alt, mor har plads til, og alt, far tænker på. En personlig gave til mors dag og fars dag.",
            "intro": "Hjertet eller hjernen med jeres egne ord ved stregerne – alt, mor har plads til, og alt, far tænker på.",
            "body": [
                "Hvad tænker far egentlig på? Fodbold, kaffe og hvor fjernbetjeningen er. Og hvad er der plads til i mors hjerte? Godnathistorier, kanelsnegle og plads til alle. På plakaten peger stregerne på hjertet eller hjernen som på en anatomisk planche, men med jeres egne ord i stedet for latin.",
                ("To stilarter", "Mors hjerte er hjertet i varme, gamle farver med ni egne ord rundt om. Fars hjerne er hjernen fra siden med syv egne ord. Du kan skifte motiv i begge stilarter, så far får et hjerte eller mor en hjerne."),
                ("Jeres egne ord", "Ordene skriver du i panelet Anatomi, ét pr. linje, med eksempler som hjælp. Tomme linjer vises ikke på plakaten, så det går fint med færre ord. Overskriften og linjen under, som Med kærlighed fra Elsa og Noah · Fars dag 2027, skriver du også selv."),
                ("En gave til mor og far", "Plakaten passer til mors dag og fars dag, til fødselsdagen og som julegave, og den er lige så fin til en bedsteforælder eller en ven. Flere idéer finder du under " + link("da", "/collections/mors-dag-present", "gaver til mors dag") + " og " + link("da", "/collections/fars-dag-present", "gaver til fars dag") + "."),
            ],
        },
        "fi": {
            "title": "Äidin sydän ja isän aivot – juliste omin sanoin",
            "meta_title": "Äidin sydän ja isän aivot – juliste omin sanoin | Arthena",
            "meta_description": "Sydän tai aivot omin sanoin latinan sijaan: kaikki, mille äidin sydämessä on tilaa, ja kaikki, mitä isä ajattelee. Persoonallinen lahja äitienpäivään ja isänpäivään.",
            "intro": "Sydän tai aivot omin sanoin viivojen vieressä – kaikki, mille äidin sydämessä on tilaa, ja kaikki, mitä isä ajattelee.",
            "body": [
                "Mitä isä oikeastaan ajattelee? Jalkapalloa, kahvia ja sitä, missä kaukosäädin on. Ja mitä äidin sydämeen mahtuu? Iltasatuja, korvapuusteja ja tilaa kaikille. Julisteessa viivat osoittavat sydäntä tai aivoja kuin anatomisessa taulussa, mutta latinan sijaan niissä ovat teidän omat sananne.",
                ("Kaksi tyyliä", "Äidin sydän on sydän lämpimin, vanhanaikaisin värein ja yhdeksällä omalla sanalla ympärillään. Isän aivot ovat aivot sivulta seitsemällä omalla sanalla. Voit vaihtaa aihetta kummassakin tyylissä, joten isä voi saada sydämen tai äiti aivot."),
                ("Teidän omat sananne", "Sanat kirjoitat Anatomia-paneeliin, yksi riville, esimerkkien avulla. Tyhjät rivit eivät näy julisteessa, joten vähemmilläkin sanoilla pärjää. Otsikon ja sen alla olevan rivin, kuten Rakkaudella Elsa ja Noah · Isänpäivä 2027, kirjoitat myös itse."),
                ("Lahja äidille ja isälle", "Juliste sopii äitienpäivään ja isänpäivään, syntymäpäivään ja joululahjaksi, ja se on yhtä kaunis isovanhemmalle tai ystävälle. Lisää ideoita löydät kohdista " + link("fi", "/collections/mors-dag-present", "äitienpäivälahjat") + " ja " + link("fi", "/collections/fars-dag-present", "isänpäivälahjat") + "."),
            ],
        },
        "de": {
            "title": "Mamas Herz und Papas Gehirn – Poster mit eigenen Worten",
            "meta_title": "Mamas Herz und Papas Gehirn – eigene Worte | Arthena",
            "meta_description": "Herz oder Gehirn mit euren eigenen Worten statt Latein: alles, wofür Mama Platz hat, und woran Papa denkt. Ein persönliches Geschenk zum Mutter- und Vatertag.",
            "intro": "Das Herz oder das Gehirn mit euren eigenen Worten an den Linien – alles, wofür Mama Platz hat, und alles, woran Papa denkt.",
            "body": [
                "Woran denkt Papa eigentlich? An Fußball, Kaffee und wo die Fernbedienung ist. Und was passt in Mamas Herz? Gutenachtgeschichten, Zimtschnecken und Platz für alle. Auf dem Poster zeigen die Linien auf das Herz oder das Gehirn wie auf einer anatomischen Schautafel, aber mit euren eigenen Worten statt Latein.",
                ("Zwei Stile", "Mamas Herz ist das Herz in warmen, alten Farben mit neun eigenen Worten rundherum. Papas Gehirn ist das Gehirn von der Seite mit sieben eigenen Worten. Du kannst das Motiv in beiden Stilen wechseln, sodass Papa ein Herz oder Mama ein Gehirn bekommt."),
                ("Eure eigenen Worte", "Die Wörter schreibst du im Bereich Anatomie, eins pro Zeile, mit Beispielen als Hilfe. Leere Zeilen erscheinen nicht auf dem Poster, es geht also auch mit weniger Wörtern. Die Überschrift und die Zeile darunter, etwa In Liebe, Elsa und Noah · Vatertag 2027, schreibst du ebenfalls selbst."),
                ("Ein Geschenk für Mama und Papa", "Das Poster passt zum Muttertag und Vatertag, zum Geburtstag und als Weihnachtsgeschenk, und es ist genauso schön für Oma, Opa oder eine Freundin. Weitere Ideen findest du unter " + link("de", "/collections/mors-dag-present", "Geschenke zum Muttertag") + " und " + link("de", "/collections/fars-dag-present", "Geschenke zum Vatertag") + "."),
            ],
        },
        "fr": {
            "title": "Le cœur de maman et le cerveau de papa – affiche avec vos mots",
            "meta_title": "Cœur de maman, cerveau de papa – vos propres mots | Arthena",
            "meta_description": "Le cœur ou le cerveau avec vos mots au lieu du latin\u00a0: tout ce que maman a dans le cœur et ce à quoi papa pense. Pour la fête des mères et des pères.",
            "intro": "Le cœur ou le cerveau avec vos propres mots le long des traits – tout ce que maman a dans le cœur et tout ce à quoi papa pense.",
            "body": [
                "À quoi papa pense-t-il vraiment\u00a0? Au foot, au café et à l'endroit où se cache la télécommande. Et que contient le cœur de maman\u00a0? Des histoires du soir, des brioches à la cannelle et de la place pour tous. Sur l'affiche, les traits désignent le cœur ou le cerveau comme sur une planche anatomique, mais avec vos propres mots au lieu du latin.",
                ("Deux styles", "Le cœur de maman montre le cœur dans des couleurs chaudes et anciennes avec neuf mots à vous autour. Le cerveau de papa montre le cerveau de profil avec sept mots à vous. Vous pouvez changer de motif dans les deux styles, pour que papa ait un cœur ou maman un cerveau."),
                ("Vos propres mots", "Les mots se saisissent dans le panneau Anatomie, un par ligne, avec des exemples pour vous aider. Les lignes vides n'apparaissent pas sur l'affiche, vous pouvez donc mettre moins de mots. Le titre et la ligne en dessous, comme Avec amour, Elsa et Noah · Fête des pères 2027, sont aussi à écrire vous-même."),
                ("Un cadeau pour maman et papa", "L'affiche convient pour la fête des mères et la fête des pères, un anniversaire ou Noël, et elle fait tout aussi plaisir à une grand-mère, un grand-père ou un ami. Retrouvez d'autres idées dans " + link("fr", "/collections/mors-dag-present", "nos cadeaux fête des mères") + " et " + link("fr", "/collections/fars-dag-present", "nos cadeaux fête des pères") + "."),
            ],
        },
    },
})

# ==================================================================== Examenstavla
P.append({
    "handle": "examenstavla",
    "seed": "academic",
    "keyword": "examenspresent",
    "tags": ["examenstavla", "examen", "examenspresent", "lagerkrans", "anatomi", "lakare", "sjukskoterska", "tandlakare", "vard", "multi", "personalized", "print-on-demand", "present"],
    "collections": ["personliga-tavlor", "canvastavlor", "studentpresent"],
    "gift": ["examen"],
    "images": [
        ("1-huvudbild", "Examenstavla i ekram – guldkrans kring hjärtat med namnet Sara Lindgren, Läkarexamen och mottot Salus aegroti suprema lex"),
        ("2-stilar", "Tre stilar: Examen, Spikbladet och Doktorshatten"),
        ("3-motiv", "Motiv i kransen: hjärtat, hjärnan, tänderna, ögat, handen eller bara kransen"),
        ("4-spikbladet", "Spikbladet – avhandlingens spikblad uppspikat, i vit ram"),
        ("5-doktorshatten", "Doktorshatten – hatt och lagerkrans i guld på svart med namn och promotionsdag, i ekram"),
        ("6-detalj", "Detalj av lagerkransen i guld kring hjärtat"),
        ("stil-examen", "Stilen Examen"),
        ("stil-spikbladet", "Stilen Spikbladet"),
        ("stil-doktorshatten", "Stilen Doktorshatten"),
    ],
    "faq": [
        faq("faq-examen-motiv", {
            "sv": ("Vilka motiv finns i kransen?", "Hjärtat, hjärnan, lungorna, handen, tänderna och ögat, eller bara kransen utan motiv."),
            "en": ("Which motifs can go inside the wreath?", "The heart, the brain, the lungs, the hand, the teeth and the eye, or just the wreath without a motif."),
            "da": ("Hvilke motiver findes der i kransen?", "Hjertet, hjernen, lungerne, hånden, tænderne og øjet, eller kun kransen uden motiv."),
            "fi": ("Mitä aiheita seppeleen sisään voi valita?", "Sydämen, aivot, keuhkot, käden, hampaat ja silmän tai pelkän seppeleen ilman aihetta."),
            "de": ("Welche Motive gibt es im Kranz?", "Das Herz, das Gehirn, die Lunge, die Hand, die Zähne und das Auge, oder nur den Kranz ohne Motiv."),
            "fr": ("Quels motifs peut-on placer dans la couronne\u00a0?", "Le cœur, le cerveau, les poumons, la main, les dents et l'œil, ou seulement la couronne sans motif."),
        }),
        faq("faq-examen-utbildning", {
            "sv": ("Passar tavlan andra examina än vårdens?", "Ja. Välj bara kransen så passar den alla examina, och skriv examen och motto som passar, till exempel Civilingenjörsexamen och Ad astra per aspera."),
            "en": ("Does the print suit degrees outside healthcare?", "Yes. Choose just the wreath and it suits any degree, then write the degree and a motto that fit, for example Master of Science in Engineering and Ad astra per aspera."),
            "da": ("Passer plakaten til andre eksamener end sundhedsfagenes?", "Ja. Vælg kun kransen, så passer den til alle eksamener, og skriv den eksamen og det motto, der passer, for eksempel Civilingeniør og Ad astra per aspera."),
            "fi": ("Sopiiko juliste muillekin kuin terveysalan tutkinnoille?", "Kyllä. Valitse pelkkä seppele, niin se sopii kaikkiin tutkintoihin, ja kirjoita sopiva tutkinto ja motto, esimerkiksi Diplomi-insinööri ja Ad astra per aspera."),
            "de": ("Passt das Poster auch zu Abschlüssen außerhalb der Medizin?", "Ja. Wähle nur den Kranz, dann passt er zu jedem Abschluss, und schreibe den Abschluss und ein Motto dazu, zum Beispiel Master of Science und Ad astra per aspera."),
            "fr": ("L'affiche convient-elle à d'autres diplômes que ceux de la santé\u00a0?", "Oui. Choisissez seulement la couronne et elle convient à tous les diplômes, puis écrivez le diplôme et une devise, par exemple Diplôme d'ingénieur et Ad astra per aspera."),
        }),
        faq("faq-examen-motto", {
            "sv": ("Vad kan stå som motto?", "Valfri text, till exempel Salus aegroti suprema lex (patientens väl är högsta lag), Primum non nocere eller en egen rad."),
            "en": ("What can the motto say?", "Any text you like, for example Salus aegroti suprema lex (the welfare of the patient is the highest law), Primum non nocere or a line of your own."),
            "da": ("Hvad kan der stå som motto?", "Valgfri tekst, for eksempel Salus aegroti suprema lex (patientens vel er den højeste lov), Primum non nocere eller en egen linje."),
            "fi": ("Mitä mottona voi lukea?", "Mitä tahansa, esimerkiksi Salus aegroti suprema lex (potilaan hyvä on korkein laki), Primum non nocere tai oma rivi."),
            "de": ("Was kann als Motto dastehen?", "Ein beliebiger Text, zum Beispiel Salus aegroti suprema lex (das Wohl des Kranken ist oberstes Gesetz), Primum non nocere oder eine eigene Zeile."),
            "fr": ("Que peut dire la devise\u00a0?", "Le texte de votre choix, par exemple Salus aegroti suprema lex (le salut du malade est la loi suprême), Primum non nocere ou une ligne à vous."),
        }),
        faq("faq-examen-texter", {
            "sv": ("Vilka texter kan jag ändra?", "Alla: namn, examen, ort och datum och motto. På spikbladet och vid doktorshatten skriver du titel, namn, tid och plats."),
            "en": ("Which texts can I change?", "All of them: name, degree, place and date, and motto. On the thesis notice and with the doctoral hat you write the title, name, time and place."),
            "da": ("Hvilke tekster kan jeg ændre?", "Alle: navn, eksamen, sted og dato og motto. På afhandlingsopslaget og ved doktorhatten skriver du titel, navn, tid og sted."),
            "fi": ("Mitä tekstejä voin muuttaa?", "Kaikkia: nimeä, tutkintoa, paikkaa ja päivämäärää sekä mottoa. Väitösilmoitukseen ja tohtorinhattuun kirjoitat otsikon, nimen, ajan ja paikan."),
            "de": ("Welche Texte kann ich ändern?", "Alle: Name, Abschluss, Ort und Datum sowie Motto. Auf dem Disputationsaushang und beim Doktorhut schreibst du Titel, Name, Zeit und Ort."),
            "fr": ("Quels textes puis-je modifier\u00a0?", "Tous\u00a0: nom, diplôme, lieu et date, et devise. Sur l'avis de soutenance et avec le chapeau de docteur, vous écrivez le titre, le nom, l'heure et le lieu."),
        }),
    ],
    "M": {
        "sv": {
            "title": "Examenstavla med lagerkrans – personlig examenspresent",
            "meta_title": "Examenspresent – personlig examenstavla med namn | Arthena",
            "meta_description": "Examenstavla med guldkrans, namn, examen och motto – med hjärtat, hjärnan eller ett annat motiv i kransen, eller bara kransen. En personlig examenspresent.",
            "intro": "En personlig examenspresent – lagerkransen i guld med namn, examen och motto, med ett anatomiskt motiv eller bara kransen.",
            "body": [
                "Lagerkransen har krönt segrare och lärda sedan antiken och delas fortfarande ut vid promotioner. På examenstavlan omger en guldkrans ett motiv som hjärtat, hjärnan eller ögat, eller ingenting alls, med namnet, examen och ett motto under. Du skriver texterna och ser tavlan direkt.",
                ("Ett motiv för varje examen", "Hjärtat, hjärnan, lungorna, handen, tänderna eller ögat passar läkare, sjuksköterskor, tandläkare, fysioterapeuter och optiker. Utan motiv passar kransen alla utbildningar, från civilingenjör till jurist."),
                ("Tre stilar", "Examen är guldkransen med motiv, namn, examen och motto. Spikbladet visar avhandlingens spikblad uppspikat, och Doktorshatten är hatten och kransen i guld på svart, för den som disputerat. För doktorer finns också " + link("sv", "/products/disputationstavla", "Disputationstavlan") + "."),
                ("Er egen text", "Namnet, examen, ort och datum och mottot skriver du själv, till exempel Läkarexamen · Örebro juni 2027 och Salus aegroti suprema lex."),
            ],
        },
        "en": {
            "title": "Graduation Print with a Laurel Wreath – Personalised Graduation Gift",
            "meta_title": "Personalised Graduation Gift – Laurel Wreath Print | Arthena",
            "meta_description": "A graduation print with a gold laurel wreath, name, degree and motto – with the heart, the brain or another motif inside, or just the wreath. A personal gift.",
            "intro": "A personal graduation gift – a gold laurel wreath with name, degree and motto, with an anatomical motif or just the wreath.",
            "body": [
                "The laurel wreath has crowned victors and scholars since antiquity and is still awarded at doctoral conferments. On the graduation print, a gold wreath surrounds a motif such as the heart, the brain or the eye, or nothing at all, with the name, the degree and a motto below. You write the texts and see the print straight away.",
                ("A motif for every degree", "The heart, the brain, the lungs, the hand, the teeth or the eye suit doctors, nurses, dentists, physiotherapists and opticians. Without a motif, the wreath suits any degree, from engineering to law."),
                ("Three styles", "Graduation is the gold wreath with a motif, name, degree and motto. Thesis notice shows the doctoral thesis notice pinned up, and Doctoral hat is the hat and wreath in gold on black, for those who have defended a thesis. For new doctors there is also our " + link("en", "/products/disputationstavla", "thesis defence print") + "."),
                ("Your own text", "You write the name, the degree, the place and date and the motto yourself, for example Medical degree · Örebro June 2027 and Salus aegroti suprema lex."),
            ],
        },
        "da": {
            "title": "Eksamensplakat med laurbærkrans – personlig eksamensgave",
            "meta_title": "Eksamensgave – personlig eksamensplakat med navn | Arthena",
            "meta_description": "Eksamensplakat med guldkrans, navn, eksamen og motto – med hjertet, hjernen eller et andet motiv i kransen, eller kun kransen. En personlig eksamensgave.",
            "intro": "En personlig eksamensgave – laurbærkransen i guld med navn, eksamen og motto, med et anatomisk motiv eller kun kransen.",
            "body": [
                "Laurbærkransen har kronet sejrherrer og lærde siden antikken og uddeles stadig ved doktorpromotioner. På eksamensplakaten omkranser en guldkrans et motiv som hjertet, hjernen eller øjet, eller slet ingenting, med navnet, eksamen og et motto under. Du skriver teksterne og ser plakaten med det samme.",
                ("Et motiv til hver eksamen", "Hjertet, hjernen, lungerne, hånden, tænderne eller øjet passer til læger, sygeplejersker, tandlæger, fysioterapeuter og optikere. Uden motiv passer kransen til alle uddannelser, fra ingeniør til jurist."),
                ("Tre stilarter", "Eksamen er guldkransen med motiv, navn, eksamen og motto. Afhandlingsopslaget viser afhandlingens opslag sat op, og Doktorhatten er hatten og kransen i guld på sort, til den, der har forsvaret sin afhandling. Til nye doktorer findes også " + link("da", "/products/disputationstavla", "disputatsplakaten") + "."),
                ("Jeres egen tekst", "Navnet, eksamen, sted og dato og mottoet skriver du selv, for eksempel Lægeeksamen · Örebro juni 2027 og Salus aegroti suprema lex."),
            ],
        },
        "fi": {
            "title": "Valmistujaisjuliste laakeriseppeleellä – persoonallinen valmistujaislahja",
            "meta_title": "Valmistujaislahja – persoonallinen juliste nimellä | Arthena",
            "meta_description": "Valmistujaisjuliste kultaisella seppeleellä, nimellä, tutkinnolla ja motolla – sydän, aivot tai muu aihe seppeleen sisällä tai pelkkä seppele. Persoonallinen lahja.",
            "intro": "Persoonallinen valmistujaislahja – kultainen laakeriseppele nimen, tutkinnon ja moton kanssa, anatomisella aiheella tai pelkkänä seppeleenä.",
            "body": [
                "Laakeriseppele on kruunannut voittajia ja oppineita antiikista asti, ja sitä jaetaan yhä tohtoripromootioissa. Valmistujaisjulisteessa kultainen seppele ympäröi aihetta, kuten sydäntä, aivoja tai silmää, tai ei mitään, ja alla ovat nimi, tutkinto ja motto. Kirjoitat tekstit ja näet julisteen heti.",
                ("Aihe jokaiseen tutkintoon", "Sydän, aivot, keuhkot, käsi, hampaat tai silmä sopivat lääkäreille, sairaanhoitajille, hammaslääkäreille, fysioterapeuteille ja optikoille. Ilman aihetta seppele sopii kaikkiin tutkintoihin diplomi-insinööristä juristiin."),
                ("Kolme tyyliä", "Valmistuminen on kultainen seppele aiheen, nimen, tutkinnon ja moton kanssa. Väitösilmoitus näyttää väitöskirjan ilmoituksen seinälle kiinnitettynä, ja Tohtorinhattu on hattu ja seppele kullanvärisinä mustalla, väitelleelle. Uusille tohtoreille on myös " + link("fi", "/products/disputationstavla", "väitösjuliste") + "."),
                ("Teidän oma tekstinne", "Nimen, tutkinnon, paikan ja päivämäärän sekä moton kirjoitat itse, esimerkiksi Lääkärin tutkinto · Örebro kesäkuu 2027 ja Salus aegroti suprema lex."),
            ],
        },
        "de": {
            "title": "Abschluss-Poster mit Lorbeerkranz – persönliches Geschenk zum Abschluss",
            "meta_title": "Geschenk zum Abschluss – Poster mit Lorbeerkranz | Arthena",
            "meta_description": "Abschluss-Poster mit goldenem Kranz, Name, Abschluss und Motto – mit Herz, Gehirn oder einem anderen Motiv im Kranz, oder nur dem Kranz. Ein persönliches Geschenk.",
            "intro": "Ein persönliches Geschenk zum Abschluss – der goldene Lorbeerkranz mit Name, Abschluss und Motto, mit einem anatomischen Motiv oder nur dem Kranz.",
            "body": [
                "Der Lorbeerkranz krönt seit der Antike Sieger und Gelehrte und wird bei Promotionsfeiern bis heute verliehen. Auf dem Abschluss-Poster umgibt ein goldener Kranz ein Motiv wie das Herz, das Gehirn oder das Auge, oder gar nichts, mit dem Namen, dem Abschluss und einem Motto darunter. Du schreibst die Texte und siehst das Poster sofort.",
                ("Ein Motiv für jeden Abschluss", "Das Herz, das Gehirn, die Lunge, die Hand, die Zähne oder das Auge passen zu Ärztinnen und Ärzten, Pflegekräften, Zahnmedizin, Physiotherapie und Optik. Ohne Motiv passt der Kranz zu jedem Studium, vom Ingenieurwesen bis Jura."),
                ("Drei Stile", "Abschluss ist der goldene Kranz mit Motiv, Name, Abschluss und Motto. Disputationsaushang zeigt den Aushang der Doktorarbeit, angeheftet wie an der Universität, und Doktorhut zeigt Hut und Kranz in Gold auf Schwarz für alle, die promoviert haben. Für frisch Promovierte gibt es auch " + link("de", "/products/disputationstavla", "das Poster zur Disputation") + "."),
                ("Dein eigener Text", "Den Namen, den Abschluss, Ort und Datum und das Motto schreibst du selbst, zum Beispiel Medizinisches Staatsexamen · Örebro Juni 2027 und Salus aegroti suprema lex."),
            ],
        },
        "fr": {
            "title": "Affiche de diplôme avec couronne de laurier – cadeau de diplôme personnalisé",
            "meta_title": "Cadeau de diplôme – affiche personnalisée au laurier | Arthena",
            "meta_description": "Une affiche de diplôme avec couronne dorée, nom, diplôme et devise – avec le cœur, le cerveau ou un autre motif dans la couronne, ou la couronne seule.",
            "intro": "Un cadeau de diplôme personnalisé – la couronne de laurier dorée avec le nom, le diplôme et une devise, avec un motif anatomique ou la couronne seule.",
            "body": [
                "La couronne de laurier distingue les vainqueurs et les savants depuis l'Antiquité, et elle est encore remise lors des cérémonies de doctorat. Sur l'affiche, une couronne dorée entoure un motif comme le cœur, le cerveau ou l'œil, ou rien du tout, avec le nom, le diplôme et une devise en dessous. Vous écrivez les textes et voyez l'affiche tout de suite.",
                ("Un motif pour chaque diplôme", "Le cœur, le cerveau, les poumons, la main, les dents ou l'œil conviennent aux médecins, infirmiers, chirurgiens-dentistes, kinésithérapeutes et opticiens. Sans motif, la couronne convient à tous les diplômes, de l'ingénieur au juriste."),
                ("Trois styles", "Diplôme est la couronne dorée avec le motif, le nom, le diplôme et la devise. Avis de soutenance montre l'avis de soutenance de thèse épinglé, et Chapeau de docteur présente le chapeau et la couronne dorés sur fond noir, pour celles et ceux qui ont soutenu une thèse. Pour les nouveaux docteurs, il existe aussi " + link("fr", "/products/disputationstavla", "l'affiche de soutenance de thèse") + "."),
                ("Votre propre texte", "Le nom, le diplôme, le lieu et la date et la devise sont à écrire vous-même, par exemple Diplôme de médecine · Örebro juin 2027 et Salus aegroti suprema lex."),
            ],
        },
    },
})

# ==================================================================== Disputationstavla
P.append({
    "handle": "disputationstavla",
    "seed": "disputation",
    "keyword": "disputation present",
    "tags": ["disputationstavla", "disputation", "doktorshatt", "spikblad", "examen", "multi", "personalized", "print-on-demand", "present"],
    "collections": ["personliga-tavlor", "canvastavlor"],
    "gift": ["examen"],
    "images": [
        ("1-huvudbild", "Disputationstavla i ekram – avhandlingens spikblad uppspikat med titel, namn, tid och plats"),
        ("2-stilar", "Tre stilar: Spikbladet, Doktorshatten och Examen"),
        ("3-doktorshatten", "Doktorshatten – hatt och lagerkrans i guld på svart med Dr. med. Erik Lindgren och promotionsdagen, i vit ram"),
        ("4-detalj", "Detalj av spikbladet med avhandlingens titel och namnet"),
        ("stil-spikbladet", "Stilen Spikbladet"),
        ("stil-doktorshatten", "Stilen Doktorshatten"),
        ("stil-examen", "Stilen Examen"),
    ],
    "faq": [
        faq("faq-disputation-spikblad", {
            "sv": ("Kan jag skriva av vårt riktiga spikblad?", "Ja. Spikbladet har rader för avhandling, examen, titel och undertitel, namn, tid, plats, opponent och handledare. Skriv dem som på originalet och dölj de rader du inte behöver."),
            "en": ("Can I copy our real thesis notice?", "Yes. The thesis notice has lines for the dissertation, the degree, the title and subtitle, the name, the time, the place, the opponent and the supervisor. Write them as on the original and hide any lines you don't need."),
            "da": ("Kan jeg skrive vores rigtige opslag af?", "Ja. Afhandlingsopslaget har linjer til afhandling, grad, titel og undertitel, navn, tid, sted, opponent og vejleder. Skriv dem som på originalen, og skjul de linjer, du ikke har brug for."),
            "fi": ("Voinko kopioida oikean väitösilmoituksemme?", "Kyllä. Väitösilmoituksessa on rivit väitöskirjalle, tutkinnolle, otsikolle ja alaotsikolle, nimelle, ajalle, paikalle, vastaväittäjälle ja ohjaajalle. Kirjoita ne kuten alkuperäisessä ja piilota rivit, joita et tarvitse."),
            "de": ("Kann ich unseren echten Aushang abschreiben?", "Ja. Der Disputationsaushang hat Zeilen für Dissertation, Grad, Titel und Untertitel, Name, Zeit, Ort, Gutachter und Betreuer. Schreib sie wie auf dem Original und blende Zeilen aus, die du nicht brauchst."),
            "fr": ("Puis-je reprendre notre véritable avis de soutenance\u00a0?", "Oui. L'avis de soutenance comporte des lignes pour la thèse, le diplôme, le titre et le sous-titre, le nom, l'heure, le lieu, le rapporteur et le directeur de thèse. Écrivez-les comme sur l'original et masquez celles dont vous n'avez pas besoin."),
        }),
        faq("faq-disputation-hatt", {
            "sv": ("Kan jag skriva titeln före namnet?", "Ja. Doktorshatten har en egen rad för titeln, till exempel Med. dr eller Fil. dr, ovanför namnet, och en rad för promotionsdagen."),
            "en": ("Can I write the title before the name?", "Yes. Doctoral hat has its own line for the title, for example MD, PhD or Dr, above the name, and a line for the conferment day."),
            "da": ("Kan jeg skrive titlen før navnet?", "Ja. Doktorhatten har sin egen linje til titlen, for eksempel Dr.med. eller ph.d., over navnet og en linje til promotionsdagen."),
            "fi": ("Voinko kirjoittaa arvonimen ennen nimeä?", "Kyllä. Tohtorinhatussa on oma rivi arvonimelle, esimerkiksi LT tai FT, nimen yläpuolella ja rivi promootiopäivälle."),
            "de": ("Kann ich den Titel vor den Namen schreiben?", "Ja. Doktorhut hat eine eigene Zeile für den Titel, zum Beispiel Dr. med. oder Dr. phil., über dem Namen und eine Zeile für den Tag der Promotion."),
            "fr": ("Puis-je écrire le titre avant le nom\u00a0?", "Oui. Chapeau de docteur comporte une ligne pour le titre, par exemple Dr, au-dessus du nom, et une ligne pour la date de la remise du diplôme."),
        }),
        faq("faq-disputation-amne", {
            "sv": ("Passar tavlan alla ämnen?", "Ja. Spikbladet och Doktorshatten passar alla ämnen. Lagerkransen i stilen Examen kan ha ett anatomiskt motiv för medicinska avhandlingar eller vara utan motiv."),
            "en": ("Does the print suit every subject?", "Yes. Thesis notice and Doctoral hat suit every subject. The laurel wreath in the Graduation style can have an anatomical motif for medical theses or none at all."),
            "da": ("Passer plakaten til alle fag?", "Ja. Afhandlingsopslaget og Doktorhatten passer til alle fag. Laurbærkransen i stilen Eksamen kan have et anatomisk motiv til medicinske afhandlinger eller være uden motiv."),
            "fi": ("Sopiiko juliste kaikille aloille?", "Kyllä. Väitösilmoitus ja Tohtorinhattu sopivat kaikille aloille. Valmistuminen-tyylin laakeriseppeleessä voi olla anatominen aihe lääketieteellisiin väitöskirjoihin tai ei aihetta lainkaan."),
            "de": ("Passt das Poster zu jedem Fach?", "Ja. Disputationsaushang und Doktorhut passen zu jedem Fach. Der Lorbeerkranz im Stil Abschluss kann ein anatomisches Motiv für medizinische Doktorarbeiten haben oder ganz ohne Motiv sein."),
            "fr": ("L'affiche convient-elle à toutes les disciplines\u00a0?", "Oui. Avis de soutenance et Chapeau de docteur conviennent à toutes les disciplines. La couronne de laurier du style Diplôme peut porter un motif anatomique pour une thèse de médecine ou rester sans motif."),
        }),
        faq("faq-disputation-texter", {
            "sv": ("Vilka texter kan jag ändra?", "Alla texter. Långa titlar krymps så att de ryms, och du kan dölja rader du inte behöver."),
            "en": ("Which texts can I change?", "All the texts. Long titles are shrunk to fit, and you can hide lines you don't need."),
            "da": ("Hvilke tekster kan jeg ændre?", "Alle tekster. Lange titler gøres mindre, så de passer, og du kan skjule linjer, du ikke har brug for."),
            "fi": ("Mitä tekstejä voin muuttaa?", "Kaikkia tekstejä. Pitkät otsikot pienennetään mahtumaan, ja voit piilottaa rivit, joita et tarvitse."),
            "de": ("Welche Texte kann ich ändern?", "Alle Texte. Lange Titel werden verkleinert, damit sie passen, und du kannst Zeilen ausblenden, die du nicht brauchst."),
            "fr": ("Quels textes puis-je modifier\u00a0?", "Tous les textes. Les titres longs sont réduits pour tenir, et vous pouvez masquer les lignes inutiles."),
        }),
    ],
    "M": {
        "sv": {
            "title": "Disputationstavla – spikblad och doktorshatt med namn",
            "meta_title": "Disputationspresent – spikblad och doktorshatt | Arthena",
            "meta_description": "Personlig disputationspresent: avhandlingens spikblad med titel, namn och datum, eller doktorshatten och lagerkransen i guld. Se tavlan direkt i editorn.",
            "intro": "Avhandlingen som tavla – spikbladet med titel, namn och disputationsdag, eller doktorshatten och lagerkransen i guld.",
            "body": [
                "Spikningen, disputationen och promotionen är höjdpunkterna efter åren av forskning. Disputationstavlan sparar dem: avhandlingens spikblad uppspikat som på universitetet, eller doktorshatten och kransen i guld med titeln före namnet. Du skriver texterna och ser tavlan direkt.",
                ("Tre stilar", "Spikbladet är ett spikblad med avhandlingens titel, namnet, tid och plats för disputationen, opponent och handledare, uppspikat med en spik. Doktorshatten visar hatten och lagerkransen i guld på svart med namn och promotionsdag. Examen är lagerkransen med ett anatomiskt motiv eller bara kransen."),
                ("Avhandlingens egna ord", "Titeln, undertiteln, namnet, datumet och hörsalen skriver du själv, rad för rad, precis som på det riktiga spikbladet. Långa titlar krymps så att de ryms."),
                ("En present till doktorn", "Tavlan passar som disputationspresent från familj, kollegor och handledare, till promotionen och som minne på kontorsväggen. Till andra examina finns " + link("sv", "/products/examenstavla", "Examenstavlan") + "."),
            ],
        },
        "en": {
            "title": "Thesis Defence Print – Thesis Notice and Doctoral Hat with Name",
            "meta_title": "PhD Gift – Thesis Notice and Doctoral Hat Print | Arthena",
            "meta_description": "A personal PhD gift: the thesis notice with title, name and date, or the doctoral hat and laurel wreath in gold. See the print straight away in the editor.",
            "intro": "The thesis as a print – the thesis notice with title, name and defence day, or the doctoral hat and laurel wreath in gold.",
            "body": [
                "Posting the thesis, the defence and the conferment are the highlights after years of research. The thesis defence print keeps them: the thesis notice pinned up as at the university, or the doctoral hat and wreath in gold with the title before the name. You write the texts and see the print straight away.",
                ("Three styles", "Thesis notice is a notice with the title of the thesis, the name, the time and place of the defence, the opponent and the supervisor, pinned up with a nail. Doctoral hat shows the hat and laurel wreath in gold on black with the name and the conferment day. Graduation is the laurel wreath with an anatomical motif or just the wreath."),
                ("The thesis in its own words", "You write the title, subtitle, name, date and lecture hall yourself, line by line, just like on the real notice. Long titles are shrunk to fit."),
                ("A gift for the new doctor", "The print makes a fine PhD gift from family, colleagues and supervisors, for the conferment and as a keepsake on the office wall. For other degrees there is our " + link("en", "/products/examenstavla", "graduation print") + "."),
            ],
        },
        "da": {
            "title": "Disputatsplakat – afhandlingsopslag og doktorhat med navn",
            "meta_title": "Gave til ph.d.-forsvar – opslag og doktorhat | Arthena",
            "meta_description": "En personlig gave til forsvaret: afhandlingens opslag med titel, navn og dato, eller doktorhatten og laurbærkransen i guld. Se plakaten med det samme i editoren.",
            "intro": "Afhandlingen som plakat – opslaget med titel, navn og forsvarsdag, eller doktorhatten og laurbærkransen i guld.",
            "body": [
                "Opslaget, forsvaret og promotionen er højdepunkterne efter årene med forskning. Disputatsplakaten gemmer dem: afhandlingens opslag sat op som på universitetet, eller doktorhatten og kransen i guld med titlen før navnet. Du skriver teksterne og ser plakaten med det samme.",
                ("Tre stilarter", "Afhandlingsopslaget er et opslag med afhandlingens titel, navnet, tid og sted for forsvaret, opponent og vejleder, sat op med et søm. Doktorhatten viser hatten og laurbærkransen i guld på sort med navn og promotionsdag. Eksamen er laurbærkransen med et anatomisk motiv eller kun kransen."),
                ("Afhandlingens egne ord", "Titlen, undertitlen, navnet, datoen og auditoriet skriver du selv, linje for linje, præcis som på det rigtige opslag. Lange titler gøres mindre, så de passer."),
                ("En gave til den nye doktor", "Plakaten passer som gave til forsvaret fra familie, kolleger og vejledere, til promotionen og som minde på kontorvæggen. Til andre eksamener findes " + link("da", "/products/examenstavla", "eksamensplakaten") + "."),
            ],
        },
        "fi": {
            "title": "Väitösjuliste – väitösilmoitus ja tohtorinhattu nimellä",
            "meta_title": "Väitöslahja – väitösilmoitus ja tohtorinhattu | Arthena",
            "meta_description": "Persoonallinen väitöslahja: väitöskirjan ilmoitus otsikoineen, nimineen ja päivämäärineen tai tohtorinhattu ja laakeriseppele kullanvärisinä. Näet julisteen heti.",
            "intro": "Väitöskirja julisteena – väitösilmoitus otsikoineen, nimineen ja väitöspäivineen tai tohtorinhattu ja laakeriseppele kullanvärisinä.",
            "body": [
                "Väitöksen julkistaminen, väitöstilaisuus ja promootio ovat tutkimusvuosien kohokohdat. Väitösjuliste tallentaa ne: väitöskirjan ilmoitus seinälle kiinnitettynä kuin yliopistossa tai tohtorinhattu ja seppele kullanvärisinä, arvonimi ennen nimeä. Kirjoitat tekstit ja näet julisteen heti.",
                ("Kolme tyyliä", "Väitösilmoitus on ilmoitus, jossa ovat väitöskirjan otsikko, nimi, väitöstilaisuuden aika ja paikka, vastaväittäjä ja ohjaaja, kiinnitettynä naulalla. Tohtorinhattu näyttää hatun ja laakeriseppeleen kullanvärisinä mustalla nimen ja promootiopäivän kanssa. Valmistuminen on laakeriseppele anatomisella aiheella tai pelkkänä seppeleenä."),
                ("Väitöskirjan omat sanat", "Otsikon, alaotsikon, nimen, päivämäärän ja salin kirjoitat itse rivi riviltä, aivan kuten oikeassa ilmoituksessa. Pitkät otsikot pienennetään mahtumaan."),
                ("Lahja uudelle tohtorille", "Juliste sopii väitöslahjaksi perheeltä, kollegoilta ja ohjaajilta, promootioon ja muistoksi työhuoneen seinälle. Muihin tutkintoihin on " + link("fi", "/products/examenstavla", "valmistujaisjuliste") + "."),
            ],
        },
        "de": {
            "title": "Disputations-Poster – Aushang und Doktorhut mit Namen",
            "meta_title": "Geschenk zur Promotion – Aushang und Doktorhut | Arthena",
            "meta_description": "Ein persönliches Geschenk zur Promotion: der Disputationsaushang mit Titel, Name und Datum, oder Doktorhut und Lorbeerkranz in Gold. Sofort im Editor sichtbar.",
            "intro": "Die Doktorarbeit als Poster – der Aushang mit Titel, Name und Tag der Disputation, oder Doktorhut und Lorbeerkranz in Gold.",
            "body": [
                "Der Aushang, die Disputation und die Promotionsfeier sind die Höhepunkte nach Jahren der Forschung. Das Disputations-Poster bewahrt sie: den Aushang der Doktorarbeit, angeheftet wie an der Universität, oder Doktorhut und Kranz in Gold mit dem Titel vor dem Namen. Du schreibst die Texte und siehst das Poster sofort.",
                ("Drei Stile", "Disputationsaushang ist ein Aushang mit dem Titel der Arbeit, dem Namen, Zeit und Ort der Disputation, Gutachter und Betreuer, mit einem Nagel angeheftet. Doktorhut zeigt Hut und Lorbeerkranz in Gold auf Schwarz mit Name und Tag der Promotion. Abschluss ist der Lorbeerkranz mit einem anatomischen Motiv oder nur der Kranz."),
                ("Die Arbeit in eigenen Worten", "Titel, Untertitel, Name, Datum und Hörsaal schreibst du selbst, Zeile für Zeile, genau wie auf dem echten Aushang. Lange Titel werden verkleinert, damit sie passen."),
                ("Ein Geschenk für frisch Promovierte", "Das Poster passt als Geschenk zur Disputation von Familie, Kollegium und Betreuung, zur Promotionsfeier und als Erinnerung an der Bürowand. Für andere Abschlüsse gibt es " + link("de", "/products/examenstavla", "das Abschluss-Poster") + "."),
            ],
        },
        "fr": {
            "title": "Affiche de soutenance de thèse – avis de soutenance et chapeau de docteur",
            "meta_title": "Cadeau de soutenance de thèse personnalisé | Arthena",
            "meta_description": "Un cadeau de soutenance personnalisé\u00a0: l'avis de soutenance avec titre, nom et date, ou le chapeau de docteur et la couronne de laurier dorés. Aperçu immédiat.",
            "intro": "La thèse en affiche – l'avis de soutenance avec le titre, le nom et la date, ou le chapeau de docteur et la couronne de laurier dorés.",
            "body": [
                "Le dépôt de la thèse, la soutenance et la remise du diplôme sont les grands moments après des années de recherche. L'affiche les garde en mémoire\u00a0: l'avis de soutenance épinglé comme à l'université, ou le chapeau de docteur et la couronne dorés avec le titre avant le nom. Vous écrivez les textes et voyez l'affiche tout de suite.",
                ("Trois styles", "Avis de soutenance reprend le titre de la thèse, le nom, l'heure et le lieu de la soutenance, le rapporteur et le directeur de thèse, épinglés par un clou. Chapeau de docteur montre le chapeau et la couronne de laurier dorés sur fond noir, avec le nom et la date. Diplôme est la couronne de laurier avec un motif anatomique ou seule."),
                ("La thèse avec ses propres mots", "Le titre, le sous-titre, le nom, la date et l'amphithéâtre sont à écrire vous-même, ligne par ligne, comme sur le véritable avis. Les titres longs sont réduits pour tenir."),
                ("Un cadeau pour le nouveau docteur", "L'affiche est un beau cadeau de soutenance de la part de la famille, des collègues et du directeur de thèse, pour la remise du diplôme et comme souvenir au bureau. Pour les autres diplômes, découvrez " + link("fr", "/products/examenstavla", "l'affiche de diplôme") + "."),
            ],
        },
    },
})


def bodies():
    for p in P:
        for lang, c in p["M"].items():
            if isinstance(c["body"], list):
                c["body"] = body(c["body"], lang)


bodies()

if __name__ == "__main__":
    for p in P:
        for l, c in p["M"].items():
            flags = []
            if len(c["meta_title"]) > 62:
                flags.append(f"meta_title {len(c['meta_title'])}")
            if len(c["meta_description"]) > 165:
                flags.append(f"meta_desc {len(c['meta_description'])}")
            if "<b>" in c["body"] or "<strong>" in c["body"]:
                flags.append("BOLD")
            print(p["handle"], l, len(c["title"]), len(c["meta_title"]), len(c["meta_description"]), len(c["intro"]), len(c["body"]), flags)
    print(len(P), "produkter", len(FAQ), "FAQ")
