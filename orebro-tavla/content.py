# Örebro tavla: produkttext, SEO, intro och FAQ på sv/en/da/fi/de.
# Franska saknas med flit: platser säljs inte på den franska marknaden (byggnader
# av nyligen verksamma arkitekter får inte avbildas kommersiellt där).
# Stilnamnen är desamma som i editorns startmall (src/lib/places/seed-places.ts)
# och deras översättningar (src/i18n/template-strings).
import json

LOCALES = ["en", "da", "fi", "de"]
PREFIX = {"sv": "", "en": "/en-eu", "da": "/da-dk", "fi": "/fi-fi", "de": "/de-de"}
PRODUCT_TYPE = {"en": "Personal poster", "da": "Personlig plakat", "fi": "Personoitu juliste", "de": "Personalisiertes Poster"}
MATERIALS = {
    "sv": "Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.",
    "en": "You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.",
    "da": "Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.",
    "fi": "Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja juliste painetaan lähelläsi.",
    "de": "Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.",
}


def link(lang, path, text):
    return f'<a href="{PREFIX[lang]}{path}">{text}</a>'


def body(parts, lang):
    first, *sections = parts
    html = f"<p>{first}</p>"
    for i, (h, p) in enumerate(sections):
        if i == len(sections) - 1:
            p = f"{p} {MATERIALS[lang]}"
        html += f"<h2>{h}</h2><p>{p}</p>"
    return html


def rich(text):
    return json.dumps({"type": "root", "children": [{"type": "paragraph", "children": [{"type": "text", "value": text}]}]}, ensure_ascii=False)


GENERIC_FAQ = ["gid://shopify/Metaobject/341704311130", "gid://shopify/Metaobject/481713619290", "gid://shopify/Metaobject/341704704346"]
GIFT = {"inflyttning": "341704802650", "brollop": "341704737114", "fodelsedag": "341704900954", "jul": "481715945818"}
COL = {"personliga-tavlor": "677473124698", "canvastavlor": "677473091930", "personliga-julklappar": "677027905882", "fodelsedagspresent": "677027971418", "doppresent": "677027938650"}
HANDLE = "orebro-tavla"
KEYWORD = "örebro tavla"
# "inflyttning" ger den smarta kollektionen Inflyttningspresenter.
TAGS = ["orebro", "svampen", "orebro-slott", "plats", "stad", "multi", "personalized", "print-on-demand", "present", "inflyttning"]
IMAGES = [
    ("1-huvudbild", "Örebro tavla i ekram – Svampen som resaffisch i retrostil med texten Örebro, Där allt började"),
    ("2-stilar", "Örebrotavlans åtta stilar med Svampen och Örebro slott: Linjer, Akvarell, Natt, Retro, Tidskrift, Ritning, Faktaplansch och Vykort"),
    ("3-platser", "Svampen och Örebro slott som tuschteckningar med koordinater, de två platserna att välja på"),
    ("4-akvarell-slottet", "Örebro slott i akvarell speglat i Svartån, med namnen Anna och Erik, i ekram"),
    ("5-faktaplansch-svampen", "Faktaplansch om Svampen i Örebro med mått, fakta och tidslinje, i vit ram"),
    ("6-ritning-slottet", "Ritning av Örebro slott med mått och skalstock i vitt på blått, i svart ram"),
    ("7-tidskrift-svampen", "Svampen på ett tidskriftsomslag med rubriken Familjen Lindgren, i vit ram"),
    ("8-vykort-slottet", "Vykort från Örebro med slottet, hälsning, frimärke och poststämpel, i ekram"),
    ("9-natt-slottet", "Örebro slott på natten med tända fönster och måne, i svart ram"),
    ("10-detalj", "Detalj av Örebro slotts nordvästra torn i akvarell"),
    ("stil-linjer", "Stilen Linjer"),
    ("stil-akvarell", "Stilen Akvarell"),
    ("stil-natt", "Stilen Natt"),
    ("stil-retro", "Stilen Retro"),
    ("stil-tidskrift", "Stilen Tidskrift"),
    ("stil-ritning", "Stilen Ritning"),
    ("stil-faktaplansch", "Stilen Faktaplansch"),
    ("stil-vykort", "Stilen Vykort"),
]

M = {
    "sv": {
        "title": "Örebro tavla med Svampen eller Örebro slott",
        "meta_title": "Örebro tavla och poster – Svampen och slottet | Arthena",
        "meta_description": "Örebro tavla med Svampen eller Örebro slott, uppmätta och ritade av oss. Åtta stilar, från akvarell till ritning med mått. Lägg till namn, datum och egen text.",
        "intro": "Välj Svampen eller Örebro slott och en av åtta stilar, från akvarell till ritning med mått. Lägg till namn, datum och en egen rad.",
        "body": body([
            "En Örebro tavla med två av stadens mest kända byggnader att välja på: Svampen och Örebro slott. Välj stil, skriv namn, datum och en egen rad, och se tavlan ändras direkt. Du kan byta byggnad och stil när som helst, och dina texter följer med.",
            ("Ritade efter verkliga mått", "Vattentornet Svampen invigdes 1958 och är 58 meter högt. Örebro slott står på holmen i Svartån och byggdes om från borg till slott 1573–1627. Vi har mätt upp båda i fotografier från flera håll och byggt dem som modeller innan vi ritade dem. Därför sitter tornen, fönstren och vecken på rätt plats."),
            ("Fyra personliga stilar", "Linjer är en tuschteckning med platsens koordinater. Akvarell passar namn och datum, till exempel för er som sa ja i Örebro. Natt visar byggnaden under månen, och Retro är en resaffisch i varma färger."),
            ("Fyra stilar med fakta", "Tidskrift gör ett omslag med din familj som rubrik. Ritning har mått, skalstock och ritningshuvud. Faktaplansch berättar byggnadens historia på en tidslinje, där du lägger till en egen händelse. Vykort har hälsning, mottagare, frimärke och en poststämpel med ditt datum."),
            ("Present till någon med hjärtat i Örebro", f"Tavlan passar som inflyttningspresent, till den som har flyttat från stan och till familjen som har bott länge i Örebro. Fler idéer hittar du bland våra {link('sv', '/collections/inflyttningspresenter', 'inflyttningspresenter')}."),
        ], "sv"),
    },
    "en": {
        "title": "Örebro print with Svampen or Örebro Castle",
        "meta_title": "Örebro print and poster – Svampen or the castle | Arthena",
        "meta_description": "Örebro print with the Svampen water tower or Örebro Castle, measured and drawn by us. Eight styles, from watercolour to blueprint. Add names, a date and your text.",
        "intro": "Choose the Svampen water tower or Örebro Castle and one of eight styles, from watercolour to a blueprint with dimensions. Add names, a date and a line of your own.",
        "body": body([
            "An Örebro print with two of the city's best-known buildings to choose from: the Svampen water tower and Örebro Castle. Pick a style, write names, a date and a line of your own, and watch the print change as you type. You can switch building and style at any time, and your texts come along.",
            ("Drawn from real measurements", "The Svampen water tower opened in 1958 and is 58 metres tall. Örebro Castle stands on an islet in the Svartån river and was rebuilt from fortress to castle between 1573 and 1627. We measured both in photographs from several angles and built them as models before drawing them. That is why the towers, windows and folds are where they should be."),
            ("Four personal styles", "Lines is an ink drawing with the coordinates of the place. Watercolour suits names and a date, for example if you said yes in Örebro. Night shows the building under the moon, and Retro is a travel poster in warm colours."),
            ("Four styles with facts", "Magazine makes a cover with your family as the headline. Blueprint has dimensions, a scale bar and a title block. Fact poster tells the story of the building on a timeline, where you add an event of your own. Postcard has a greeting, a recipient, a stamp and a postmark with your date."),
            ("A gift for someone with Örebro in their heart", f"The print suits a housewarming, someone who has moved away from the city or a family that has lived in Örebro for years. You will find more ideas among our {link('en', '/collections/inflyttningspresenter', 'housewarming gifts')}."),
        ], "en"),
    },
    "da": {
        "title": "Örebro plakat med Svampen eller Örebro Slot",
        "meta_title": "Örebro plakat – Svampen eller Örebro Slot | Arthena",
        "meta_description": "Örebro plakat med vandtårnet Svampen eller Örebro Slot, målt op og tegnet af os. Otte stilarter, fra akvarel til tegning med mål. Tilføj navne, dato og egen tekst.",
        "intro": "Vælg vandtårnet Svampen eller Örebro Slot og en af otte stilarter, fra akvarel til tegning med mål. Tilføj navne, dato og en egen linje.",
        "body": body([
            "En Örebro plakat med to af byens mest kendte bygninger at vælge imellem: vandtårnet Svampen og Örebro Slot. Vælg stil, skriv navne, dato og en egen linje, og se plakaten ændre sig med det samme. Du kan skifte bygning og stil når som helst, og dine tekster følger med.",
            ("Tegnet efter virkelige mål", "Vandtårnet Svampen blev indviet i 1958 og er 58 meter højt. Örebro Slot ligger på en holm i åen Svartån og blev bygget om fra borg til slot 1573–1627. Vi har målt begge op i fotografier fra flere vinkler og bygget dem som modeller, før vi tegnede dem. Derfor sidder tårnene, vinduerne og folderne det rigtige sted."),
            ("Fire personlige stilarter", "Linjer er en tuschtegning med stedets koordinater. Akvarel passer til navne og dato, for eksempel til jer, der sagde ja i Örebro. Nat viser bygningen under månen, og Retro er en rejseplakat i varme farver."),
            ("Fire stilarter med fakta", "Magasin laver en forside med din familie som overskrift. Tegning har mål, målestok og tegningshoved. Faktaplakat fortæller bygningens historie på en tidslinje, hvor du tilføjer din egen begivenhed. Postkort har hilsen, modtager, frimærke og et poststempel med din dato."),
            ("Gave til en, der har hjertet i Örebro", f"Plakaten passer som indflytningsgave, til den, der er flyttet fra byen, og til familien, der har boet længe i Örebro. Flere idéer finder du i vores {link('da', '/collections/inflyttningspresenter', 'indflytningsgaver')}."),
        ], "da"),
    },
    "fi": {
        "title": "Örebro-juliste: Svampen tai Örebron linna",
        "meta_title": "Örebro-juliste – Svampen tai Örebron linna | Arthena",
        "meta_description": "Örebro-juliste, jossa on vesitorni Svampen tai Örebron linna, itse mitattuna ja piirrettynä. Kahdeksan tyyliä vesiväristä piirustukseen. Lisää nimet ja päivämäärä.",
        "intro": "Valitse vesitorni Svampen tai Örebron linna ja yksi kahdeksasta tyylistä, vesiväristä mitoitettuun piirustukseen. Lisää nimet, päivämäärä ja oma rivi.",
        "body": body([
            "Örebro-juliste, johon valitset yhden kaupungin tunnetuimmista rakennuksista: vesitorni Svampenin tai Örebron linnan. Valitse tyyli, kirjoita nimet, päivämäärä ja oma rivi, ja näet muutokset heti. Voit vaihtaa rakennusta ja tyyliä milloin tahansa, ja tekstisi säilyvät.",
            ("Piirretty todellisten mittojen mukaan", "Vesitorni Svampen vihittiin käyttöön vuonna 1958, ja se on 58 metriä korkea. Örebron linna seisoo saarella Svartån-joessa, ja se rakennettiin linnoituksesta linnaksi vuosina 1573–1627. Mittasimme molemmat valokuvista useasta kulmasta ja rakensimme niistä mallit ennen piirtämistä. Siksi tornit, ikkunat ja poimut ovat oikeilla paikoillaan."),
            ("Neljä henkilökohtaista tyyliä", "Viivat on tussipiirros, jossa on paikan koordinaatit. Vesiväri sopii nimille ja päivämäärälle, esimerkiksi teille, jotka sanoitte tahdon Örebrossa. Yö näyttää rakennuksen kuun alla, ja Retro on matkajuliste lämpimissä väreissä."),
            ("Neljä tyyliä, joissa on faktaa", "Aikakauslehti tekee kannen, jossa perheesi on otsikkona. Piirustuksessa on mitat, mittakaavajana ja otsikkotaulu. Faktajuliste kertoo rakennuksen historian aikajanalla, johon lisäät oman tapahtumasi. Postikortissa on tervehdys, vastaanottaja, postimerkki ja postileima, jossa on päivämääräsi."),
            ("Lahja sille, jonka sydän on Örebrossa", f"Juliste sopii tupaantuliaislahjaksi, kaupungista pois muuttaneelle ja perheelle, joka on asunut pitkään Örebrossa. Lisää ideoita löydät {link('fi', '/collections/inflyttningspresenter', 'tupaantuliaislahjoista')}."),
        ], "fi"),
    },
    "de": {
        "title": "Örebro Poster mit Svampen oder Schloss Örebro",
        "meta_title": "Örebro Poster – Svampen oder Schloss Örebro | Arthena",
        "meta_description": "Örebro Poster mit dem Wasserturm Svampen oder Schloss Örebro, von uns vermessen und gezeichnet. Acht Stile, vom Aquarell bis zur Blaupause. Mit Namen und Datum.",
        "intro": "Wähle den Wasserturm Svampen oder Schloss Örebro und einen von acht Stilen, vom Aquarell bis zur Blaupause mit Maßen. Ergänze Namen, Datum und eine eigene Zeile.",
        "body": body([
            "Ein Örebro Poster mit zwei der bekanntesten Gebäude der Stadt zur Auswahl: dem Wasserturm Svampen und Schloss Örebro. Wähle einen Stil, schreib Namen, Datum und eine eigene Zeile und sieh sofort, wie sich das Bild verändert. Du kannst Gebäude und Stil jederzeit wechseln, deine Texte bleiben erhalten.",
            ("Nach echten Maßen gezeichnet", "Der Wasserturm Svampen wurde 1958 eingeweiht und ist 58 Meter hoch. Schloss Örebro steht auf einer Insel im Fluss Svartån und wurde 1573–1627 von der Burg zum Schloss umgebaut. Wir haben beide auf Fotografien aus mehreren Blickwinkeln vermessen und als Modelle gebaut, bevor wir sie gezeichnet haben. Deshalb sitzen Türme, Fenster und Falten an der richtigen Stelle."),
            ("Vier persönliche Stile", "Linien ist eine Tuschezeichnung mit den Koordinaten des Ortes. Aquarell passt zu Namen und Datum, zum Beispiel wenn ihr in Örebro Ja gesagt habt. Nacht zeigt das Gebäude unter dem Mond, und Retro ist ein Reiseplakat in warmen Farben."),
            ("Vier Stile mit Fakten", "Magazin macht ein Titelblatt mit deiner Familie als Schlagzeile. Blaupause hat Maße, einen Maßstab und ein Schriftfeld. Steckbrief erzählt die Geschichte des Gebäudes auf einer Zeitleiste, auf der du ein eigenes Ereignis ergänzt. Postkarte hat einen Gruß, Empfänger, Briefmarke und einen Poststempel mit deinem Datum."),
            ("Ein Geschenk für alle, deren Herz an Örebro hängt", f"Das Bild passt zum Einzug, zu allen, die aus der Stadt weggezogen sind, und zu Familien, die schon lange in Örebro leben. Mehr Ideen findest du in unseren {link('de', '/collections/inflyttningspresenter', 'Geschenken zum Einzug')}."),
        ], "de"),
    },
}

FAQ = [
    ("faq-orebro-platser", {
        "sv": ("Vilka platser i Örebro kan jag välja?", "Vattentornet Svampen och Örebro slott. Du väljer en av dem i editorn och kan byta innan du beställer. Stilen och dina texter följer med."),
        "en": ("Which places in Örebro can I choose?", "The Svampen water tower and Örebro Castle. You choose one of them in the editor and can switch before you order. The style and your texts come along."),
        "da": ("Hvilke steder i Örebro kan jeg vælge?", "Vandtårnet Svampen og Örebro Slot. Du vælger et af dem i editoren og kan skifte, før du bestiller. Stilen og dine tekster følger med."),
        "fi": ("Mitkä Örebron paikat voin valita?", "Vesitorni Svampenin ja Örebron linnan. Valitset toisen niistä editorissa ja voit vaihtaa ennen tilausta. Tyyli ja tekstisi säilyvät."),
        "de": ("Welche Orte in Örebro kann ich wählen?", "Den Wasserturm Svampen und Schloss Örebro. Du wählst einen davon im Editor und kannst vor der Bestellung wechseln. Stil und Texte bleiben erhalten."),
    }),
    ("faq-orebro-ritade", {
        "sv": ("Ser Svampen och slottet ut som i verkligheten?", "Ja. Vi har mätt upp båda i fotografier från flera håll och kontrollerat ritningarna mot dem. Träden, himlen och vattnet runt om är fri illustration."),
        "en": ("Do Svampen and the castle look like they do in real life?", "Yes. We measured both in photographs from several angles and checked the drawings against them. The trees, sky and water around them are free illustration."),
        "da": ("Ser Svampen og slottet ud som i virkeligheden?", "Ja. Vi har målt begge op i fotografier fra flere vinkler og kontrolleret tegningerne mod dem. Træerne, himlen og vandet omkring er fri illustration."),
        "fi": ("Näyttävätkö Svampen ja linna samalta kuin todellisuudessa?", "Kyllä. Mittasimme molemmat valokuvista useasta kulmasta ja tarkistimme piirrokset niitä vasten. Puut, taivas ja vesi ympärillä ovat vapaata kuvitusta."),
        "de": ("Sehen Svampen und das Schloss aus wie in Wirklichkeit?", "Ja. Wir haben beide auf Fotografien aus mehreren Blickwinkeln vermessen und die Zeichnungen damit abgeglichen. Bäume, Himmel und Wasser rundherum sind freie Illustration."),
    }),
    ("faq-orebro-fakta", {
        "sv": ("Varifrån kommer faktan på tavlan?", "Årtal, höjder och namn kommer främst från Länsstyrelsen i Örebro län. Mått som vi har mätt själva är märkta med ca i stilen Ritning."),
        "en": ("Where do the facts on the print come from?", "Years, heights and names come mainly from the County Administrative Board of Örebro. Dimensions that we measured ourselves are marked approx. in the Blueprint style."),
        "da": ("Hvor kommer fakta på plakaten fra?", "Årstal, højder og navne kommer hovedsageligt fra Länsstyrelsen i Örebro län. Mål, som vi selv har taget, er markeret med ca. i stilen Tegning."),
        "fi": ("Mistä julisteen tiedot ovat peräisin?", "Vuosiluvut, korkeudet ja nimet ovat pääosin Örebron lääninhallituksesta. Itse ottamamme mitat on merkitty Piirustus-tyylissä lyhenteellä n."),
        "de": ("Woher stammen die Fakten auf dem Bild?", "Jahreszahlen, Höhen und Namen stammen vor allem von der Provinzialregierung in Örebro (Länsstyrelsen). Maße, die wir selbst genommen haben, sind im Stil Blaupause mit ca. gekennzeichnet."),
    }),
    ("faq-orebro-texter", {
        "sv": ("Vad kan jag skriva själv?", "Namn, datum och egna rader i alla stilar. På Faktaplansch lägger du till en egen händelse på tidslinjen, och på Vykort skriver du hälsning, mottagare och datum i poststämpeln. Rader som du inte vill ha kan du dölja."),
        "en": ("What can I write myself?", "Names, dates and lines of your own in every style. On Fact poster you add an event of your own to the timeline, and on Postcard you write the greeting, the recipient and the date in the postmark. You can hide any lines you don't want."),
        "da": ("Hvad kan jeg selv skrive?", "Navne, datoer og egne linjer i alle stilarter. På Faktaplakat tilføjer du din egen begivenhed på tidslinjen, og på Postkort skriver du hilsen, modtager og dato i poststemplet. Linjer, du ikke vil have med, kan du skjule."),
        "fi": ("Mitä voin kirjoittaa itse?", "Nimiä, päivämääriä ja omia rivejä kaikissa tyyleissä. Faktajulisteessa lisäät oman tapahtumasi aikajanalle, ja Postikortissa kirjoitat tervehdyksen, vastaanottajan ja postileiman päivämäärän. Rivit, joita et halua, voit piilottaa."),
        "de": ("Was kann ich selbst schreiben?", "Namen, Daten und eigene Zeilen in allen Stilen. Im Steckbrief ergänzt du ein eigenes Ereignis auf der Zeitleiste, und auf der Postkarte schreibst du Gruß, Empfänger und das Datum im Poststempel. Zeilen, die du nicht möchtest, kannst du ausblenden."),
    }),
]

if __name__ == "__main__":
    for l, c in M.items():
        print(l, "titel", len(c["title"]), "meta", len(c["meta_title"]), len(c["meta_description"]), "intro", len(c["intro"]), "text", len(c["body"]))
        assert len(c["meta_title"]) <= 60 and len(c["meta_description"]) <= 165
    bad = ["<b>", "<strong>", "Gelato", "arbetsdag", "Sie ", "Ihr "]
    s = json.dumps([M, FAQ], ensure_ascii=False)
    print([b for b in bad if b in s])
