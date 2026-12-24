"""Uppdateringen av artikeln om alla hjärtans dag (gid://shopify/Article/616311357786), körs 5 januari 2027.
Utgår från texten som låg ute 24 december (bas.json) och lägger in Vi har kemi, Molekyltavla, Hjärtslag och Iristavla
och byter stycket med beställningsdatum. Skriver ut/valentin.<språk>.html och ut/valentin.json."""
import hashlib, html as H, json, os, re
HAR = os.path.dirname(os.path.abspath(__file__)); UT = os.path.join(HAR, "ut"); os.makedirs(UT, exist_ok=True)
BAS = json.load(open(os.path.join(HAR, "bas.json")))
CDN = "https://cdn.shopify.com/s/files/1/0913/2356/4378/files/"
PRE = {"sv": "https://www.arthena.se", "en": "https://www.arthena.se/en-eu", "da": "https://www.arthena.se/da-dk", "fi": "https://www.arthena.se/fi-fi", "de": "/de-de", "fr": "/fr-fr"}
BILD = json.load(open(os.path.join(HAR, "bilder.json")))


def bild(l, i, alt):
    return (f'<p><img src="{CDN}{BILD[l][i]}&amp;width=1200" alt="{H.escape(alt)}" loading="lazy" '
            'style="display: block; margin-left: auto; margin-right: auto; max-width: 480px; width: 100%;"></p>')


def knapp(l, handle, title, text):
    return f'<p style="text-align: center;"><a href="{PRE[l]}/products/{handle}" title="{H.escape(title)}">{text} →</a></p>'


def lank(l, handle, title, text):
    return f'<a href="{PRE[l]}/products/{handle}" title="{H.escape(title)}">{text}</a>'


T = dict(
    sv=dict(
        titel="Alla hjärtans dag-present – 11 personliga idéer som betyder något", seo="Alla hjärtans dag-present – 11 personliga idéer | Arthena",
        meta="Present till Alla hjärtans dag som betyder något: stjärnkarta från natten ni träffades, era namn som atomer, hjärtslag, iristavla och fler personliga idéer.",
        ingress="<p>Letar du present till Alla hjärtans dag? Elva personliga idéer som handlar om er två, från stjärnhimlen natten ni träffades till era namn som atomer, och hur du räknar ut när du ska beställa.</p>",
        antal=("Här är åtta idéer", "Här är elva idéer"),
        punkt=("<li>Ni har en plats som betyder något:", "<li>Ni har kemi: era namn som två atomer eller två molekyler med ett hjärta emellan.</li>\n"),
        kemi=("3. Ni har kemi, på riktigt", lambda l: f"I {lank(l, 'vi-har-kemi', 'Vi har kemi', 'Vi har kemi')} blir ni två atomer vars banor går in i varandra, med ett hjärta i mitten. De två första bokstäverna i era namn blir kemiska tecken, och dagen ni träffades skrivs med grundämnen: 14 februari 2019 blir Si, He, Ca och K. Vill du hellre ha riktiga molekyler ställer {lank(l, 'molekyltavla', 'Molekyltavla', 'Molekyltavlan')} till exempel dopamin och serotonin bredvid varandra, med era namn under.",
              "Vi har kemi: tavla med Anna och Erik som två atomer med ett hjärta emellan, i ekram", "Vi har kemi", "Designa Vi har kemi"),
        slag=("4. Era hjärtslag", lambda l: f"På {lank(l, 'hjartslag-tavla', 'Hjärtslag tavla', 'hjärtslagstavlan')} blir en EKG-linje till ett hjärta, med era namn och ett datum under. Raden överst skriver du själv, till exempel Våra hjärtan slår i samma takt. Väntar ni barn finns också en remsa med bebisens första hjärtslag, med puls och vecka.",
              "Hjärtslagstavla i ekram: en röd EKG-linje som blir ett hjärta över Anna & Erik", "Hjärtslag tavla", "Designa hjärtslagstavlan"),
        iris=("5. Två blickar", lambda l: f"På {lank(l, 'iristavla', 'Iristavla', 'iristavlan')} flyter era ögon ihop i mitten. Du väljer ögonfärg för var och en, blå, grön, brun, nötbrun eller grå, och varje iris ritas med sitt eget mönster. Ingen av er behöver fotograferas.",
              "Iristavla i ekram: ett blått och ett grönt öga som flyter ihop över Anna & Erik", "Iristavla", "Designa iristavlan"),
        nar="<p>Varje tavla trycks på beställning, nära dig. Leveranstiden beror på material och land och står på produktsidan. Den 14 februari 2027 är en söndag, så räkna bakåt från fredagen den 12 februari och lägg till några dagars marginal. Tavlan kan skickas direkt till mottagaren om du anger hens adress som leveransadress i kassan.</p>"),
    en=dict(
        titel="Valentine's Day gifts – 11 personal ideas that mean something", seo="Valentine's Day gifts – 11 personal ideas | Arthena",
        meta="Valentine's Day gifts that mean something: a star map of the night you met, your names as atoms, heartbeats, an iris print and more personal ideas.",
        ingress="<p>Looking for a Valentine's Day gift? Eleven personal ideas about the two of you, from the starry sky on the night you met to your names as atoms, and how to work out when to order.</p>",
        antal=("Here are eight ideas", "Here are eleven ideas"),
        punkt=("<li>You have a place that matters:", "<li>You have chemistry: your names as two atoms, or two molecules with a heart between them.</li>\n"),
        kemi=("3. You have chemistry, literally", lambda l: f"In {lank(l, 'vi-har-kemi', 'We Have Chemistry', 'We Have Chemistry')}, the two of you become atoms whose orbits overlap, with a heart in the middle. The first two letters of your names turn into chemical symbols, and the day you met is written in elements: 14 February 2019 becomes Si, He, Ca and K. If you'd rather have real molecules, the {lank(l, 'molekyltavla', 'Molecule print', 'molecule print')} can place dopamine and serotonin side by side, with your names underneath.",
              "We have chemistry: a print with Anna and Erik as two atoms with a heart between them, in an oak frame", "We Have Chemistry", "Design We Have Chemistry"),
        slag=("4. Your heartbeats", lambda l: f"On the {lank(l, 'hjartslag-tavla', 'Heartbeat print', 'heartbeat print')}, an ECG line turns into a heart, with your names and a date underneath. You write the line at the top yourself, for example Our hearts beat as one. If you're expecting, there is also a strip with the baby's first heartbeat, with the rate and the week.",
              "Heartbeat print in an oak frame: a red ECG line turning into a heart above Anna & Erik", "Heartbeat print", "Design the heartbeat print"),
        iris=("5. Two gazes", lambda l: f"On the {lank(l, 'iristavla', 'Iris print', 'iris print')}, your eyes merge in the middle. Choose an eye colour for each of you, blue, green, brown, hazel or grey, and every iris is drawn with its own pattern. Neither of you needs to be photographed.",
              "Iris print in an oak frame: a blue eye and a green eye merging above Anna & Erik", "Iris print", "Design the iris print"),
        nar="<p>Every print is made to order, close to you. Delivery time depends on material and country and is shown on the product page. 14 February 2027 is a Sunday, so count back from Friday 12 February and add a few days to be safe. Your print can be sent straight to the recipient if you enter their address as the delivery address at checkout.</p>"),
    da=dict(
        titel="Valentinsgave – 11 personlige idéer, der betyder noget", seo="Valentinsgave – 11 personlige idéer | Arthena",
        meta="Valentinsgave, der betyder noget: stjernekort fra natten, I mødtes, jeres navne som atomer, hjerteslag, irisplakat og flere personlige idéer.",
        ingress="<p>Leder du efter en valentinsgave? Elleve personlige idéer, der handler om jer to, fra stjernehimlen den nat, I mødtes, til jeres navne som atomer, og hvordan du regner ud, hvornår du skal bestille.</p>",
        antal=("Her er otte idéer", "Her er elleve idéer"),
        punkt=("<li>I har et sted, der betyder noget:", "<li>I har kemi: jeres navne som to atomer eller to molekyler med et hjerte imellem.</li>\n"),
        kemi=("3. I har kemi, helt bogstaveligt", lambda l: f"I {lank(l, 'vi-har-kemi', 'Vi har kemi', 'Vi har kemi')} bliver I to atomer, hvis baner går ind i hinanden, med et hjerte i midten. De to første bogstaver i jeres navne bliver kemiske tegn, og dagen, I mødtes, skrives med grundstoffer: 14. februar 2019 bliver til Si, He, Ca og K. Vil du hellere have rigtige molekyler, sætter {lank(l, 'molekyltavla', 'Molekyleplakat', 'molekyleplakaten')} for eksempel dopamin og serotonin side om side med jeres navne under.",
              "Vi har kemi: plakat med Anna og Erik som to atomer med et hjerte imellem, i egetræsramme", "Vi har kemi", "Design Vi har kemi"),
        slag=("4. Jeres hjerteslag", lambda l: f"På {lank(l, 'hjartslag-tavla', 'Hjerteslag plakat', 'hjerteslagsplakaten')} bliver en EKG-linje til et hjerte med jeres navne og en dato under. Linjen øverst skriver du selv, for eksempel Vores hjerter slår i samme takt. Venter I barn, er der også en strimmel med babyens første hjerteslag med puls og uge.",
              "Hjerteslagsplakat i egetræsramme: en rød EKG-linje, der bliver til et hjerte over Anna & Erik", "Hjerteslag plakat", "Design hjerteslagsplakaten"),
        iris=("5. To blikke", lambda l: f"På {lank(l, 'iristavla', 'Irisplakat', 'irisplakaten')} flyder jeres øjne sammen i midten. Du vælger øjenfarve til hver af jer, blå, grøn, brun, nøddebrun eller grå, og hver iris tegnes med sit eget mønster. Ingen af jer behøver at blive fotograferet.",
              "Irisplakat i egetræsramme: et blåt og et grønt øje, der flyder sammen over Anna & Erik", "Irisplakat", "Design irisplakaten"),
        nar="<p>Hver plakat trykkes på bestilling, tæt på dig. Leveringstiden afhænger af materiale og land og står på produktsiden. Den 14. februar 2027 er en søndag, så regn baglæns fra fredag den 12. februar, og læg et par dages margen til. Plakaten kan sendes direkte til modtageren, hvis du angiver modtagerens adresse som leveringsadresse ved kassen.</p>"),
    fi=dict(
        titel="Ystävänpäivälahja – 11 henkilökohtaista ideaa, joilla on merkitystä", seo="Ystävänpäivälahja – 11 henkilökohtaista ideaa | Arthena",
        meta="Ystävänpäivälahja, jolla on merkitystä: tähtikartta yöltä, jona tapasitte, nimenne atomeina, sydämenlyönnit, iirisjuliste ja muita ideoita.",
        ingress="<p>Etsitkö ystävänpäivälahjaa kumppanille tai parhaalle ystävälle? Yksitoista henkilökohtaista ideaa tähtitaivaasta yöltä, jona tapasitte, nimiinne atomeina, sekä miten lasket, milloin pitää tilata.</p>",
        antal=("Tässä kahdeksan ideaa", "Tässä yksitoista ideaa"),
        punkt=("<li>Teillä on paikka, jolla on merkitystä:", "<li>Teillä on kemiaa: nimenne kahtena atomina tai kaksi molekyyliä, joiden välissä on sydän.</li>\n"),
        kemi=("3. Teillä on kemiaa, ihan oikeasti", lambda l: f"{lank(l, 'vi-har-kemi', 'Meillä on kemiaa', 'Meillä on kemiaa')} -julisteessa teistä tulee kaksi atomia, joiden radat menevät toistensa sisään, ja keskellä on sydän. Nimienne kaksi ensimmäistä kirjainta muuttuvat kemiallisiksi merkeiksi, ja päivä, jona tapasitte, kirjoitetaan alkuaineilla: 14. helmikuuta 2019 on Si, He, Ca ja K. Jos haluat mieluummin oikeita molekyylejä, {lank(l, 'molekyltavla', 'Molekyylijuliste', 'molekyylijuliste')} asettaa vierekkäin esimerkiksi dopamiinin ja serotoniinin, joiden alla ovat nimenne.",
              "Meillä on kemiaa: juliste, jossa Anna ja Erik ovat kaksi atomia ja välissä on sydän, tammikehyksessä", "Meillä on kemiaa", "Suunnittele Meillä on kemiaa"),
        slag=("4. Teidän sydämenlyöntinne", lambda l: f"{lank(l, 'hjartslag-tavla', 'Sydämenlyönti-juliste', 'Sydämenlyönti-julisteessa')} EKG-viiva muuttuu sydämeksi, ja sen alla ovat nimenne ja päivämäärä. Ylimmän rivin kirjoitat itse, esimerkiksi Sydämemme lyövät samaan tahtiin. Jos odotatte lasta, valittavana on myös nauha vauvan ensimmäisistä sydämenlyönneistä sykkeineen ja viikkoineen.",
              "Sydämenlyönti-juliste tammikehyksessä: punainen EKG-viiva muuttuu sydämeksi nimien Anna & Erik yllä", "Sydämenlyönti-juliste", "Suunnittele Sydämenlyönti-juliste"),
        iris=("5. Kaksi katsetta", lambda l: f"{lank(l, 'iristavla', 'Iirisjuliste', 'Iirisjulisteessa')} silmänne sulautuvat yhteen keskeltä. Valitset kummallekin silmien värin, sinisen, vihreän, ruskean, pähkinänruskean tai harmaan, ja jokainen iiris piirretään omalla kuviollaan. Kumpaakaan ei tarvitse valokuvata.",
              "Iirisjuliste tammikehyksessä: sininen ja vihreä silmä sulautuvat yhteen nimien Anna & Erik yllä", "Iirisjuliste", "Suunnittele iirisjuliste"),
        nar="<p>Jokainen taulu painetaan tilauksesta, lähellä sinua. Toimitusaika riippuu materiaalista ja maasta, ja se näkyy tuotesivulla. 14. helmikuuta 2027 on sunnuntai, joten laske taaksepäin perjantaista 12. helmikuuta ja lisää muutama päivä varaa. Taulun voi lähettää suoraan lahjan saajalle, kun annat hänen osoitteensa toimitusosoitteeksi kassalla.</p>"),
    de=dict(
        titel="Valentinstag Geschenk – 11 persönliche Ideen, die wirklich etwas bedeuten", seo="Valentinstag Geschenk – 11 persönliche Ideen | Arthena",
        meta="Ein Valentinstag Geschenk mit Bedeutung: Sternenkarte vom Kennenlernen, eure Namen als Atome, Herzschlag, Iris-Poster und mehr persönliche Ideen.",
        ingress="<p>Du suchst ein Geschenk zum Valentinstag? Elf persönliche Ideen, bei denen es um euch zwei geht, vom Sternenhimmel der Nacht, in der ihr euch kennengelernt habt, bis zu euren Namen als Atome, und wie du ausrechnest, wann du bestellen solltest.</p>",
        antal=("Hier sind acht Ideen", "Hier sind elf Ideen"),
        punkt=("<li>Ihr habt einen Ort, der euch etwas bedeutet:", "<li>Zwischen euch stimmt die Chemie: eure Namen als zwei Atome oder zwei Moleküle mit einem Herz dazwischen.</li>\n"),
        kemi=("3. Bei euch stimmt die Chemie, ganz wörtlich", lambda l: f"In {lank(l, 'vi-har-kemi', 'Die Chemie stimmt', 'Die Chemie stimmt')} werdet ihr zu zwei Atomen, deren Bahnen sich überschneiden, mit einem Herz in der Mitte. Die ersten beiden Buchstaben eurer Namen werden zu chemischen Symbolen, und der Tag, an dem ihr euch kennengelernt habt, steht in Elementen da: Aus dem 14. Februar 2019 werden Si, He, Ca und K. Möchtest du lieber echte Moleküle, stellt das {lank(l, 'molekyltavla', 'Molekül-Poster', 'Molekül-Poster')} zum Beispiel Dopamin und Serotonin nebeneinander, mit euren Namen darunter.",
              "Die Chemie stimmt: Poster mit Anna und Erik als zwei Atome mit einem Herz dazwischen, im Eichenrahmen", "Die Chemie stimmt", "Die Chemie stimmt gestalten"),
        slag=("4. Euer Herzschlag", lambda l: f"Auf dem {lank(l, 'hjartslag-tavla', 'Herzschlag-Poster', 'Herzschlag-Poster')} wird eine EKG-Linie zum Herz, mit euren Namen und einem Datum darunter. Die Zeile oben schreibst du selbst, zum Beispiel Unsere Herzen schlagen im selben Takt. Erwartet ihr ein Kind, gibt es auch einen Streifen mit dem ersten Herzschlag des Babys, mit Puls und Woche.",
              "Herzschlag-Poster im Eichenrahmen: eine rote EKG-Linie wird zum Herz über Anna & Erik", "Herzschlag-Poster", "Herzschlag-Poster gestalten"),
        iris=("5. Zwei Blicke", lambda l: f"Auf dem {lank(l, 'iristavla', 'Iris-Poster', 'Iris-Poster')} fließen eure Augen in der Mitte ineinander. Du wählst für jeden die Augenfarbe, Blau, Grün, Braun, Haselnuss oder Grau, und jede Iris wird mit ihrem eigenen Muster gezeichnet. Niemand von euch muss dafür fotografiert werden.",
              "Iris-Poster im Eichenrahmen: ein blaues und ein grünes Auge fließen über Anna & Erik ineinander", "Iris-Poster", "Iris-Poster gestalten"),
        nar="<p>Jedes Bild wird auf Bestellung in deiner Nähe gedruckt. Die Lieferzeit hängt von Material und Land ab und steht auf der Produktseite. Der 14. Februar 2027 ist ein Sonntag, rechne also von Freitag, dem 12. Februar, zurück und plane ein paar Tage Puffer ein. Das Bild kann direkt an die beschenkte Person geschickt werden, wenn du ihre Adresse an der Kasse als Lieferadresse angibst.</p>"),
    fr=dict(
        titel="Cadeau Saint-Valentin personnalisé – 11 idées qui ont du sens", seo="Cadeau Saint-Valentin personnalisé – 11 idées | Arthena",
        meta="Un cadeau de Saint-Valentin qui a du sens : carte du ciel de votre rencontre, vos prénoms en atomes, battement de cœur, affiche iris et d'autres idées.",
        ingress="<p>Vous cherchez un cadeau pour la Saint-Valentin ? Onze idées personnelles qui parlent de vous deux, du ciel étoilé de votre rencontre à vos prénoms en atomes, et comment calculer quand commander.</p>",
        antal=("Voici huit idées", "Voici onze idées"),
        punkt=("<li>Vous avez un lieu qui compte", "<li>Entre vous, l'alchimie est là : vos prénoms en deux atomes, ou deux molécules avec un cœur au milieu.</li>\n"),
        kemi=("3. Une belle alchimie, au sens propre", lambda l: f"Dans {lank(l, 'vi-har-kemi', 'Une belle alchimie', 'Une belle alchimie')}, vous devenez deux atomes dont les orbites se croisent, avec un cœur au milieu. Les deux premières lettres de vos prénoms forment des symboles chimiques, et le jour de votre rencontre s'écrit avec des éléments : le 14 février 2019 devient Si, He, Ca et K. Si vous préférez de vraies molécules, l'{lank(l, 'molekyltavla', 'Affiche molécule', 'affiche molécule')} place par exemple la dopamine et la sérotonine côte à côte, avec vos prénoms en dessous.",
              "Une belle alchimie : affiche avec Anna et Erik en deux atomes et un cœur au milieu, cadre en chêne", "Une belle alchimie", "Créer Une belle alchimie"),
        slag=("4. Vos battements de cœur", lambda l: f"Sur l'{lank(l, 'hjartslag-tavla', 'Affiche battement de cœur', 'affiche battement de cœur')}, une ligne d'ECG se transforme en cœur, avec vos prénoms et une date en dessous. La phrase du haut est à vous, par exemple Nos cœurs battent au même rythme. Si vous attendez un enfant, il existe aussi une bande avec le premier battement de cœur de bébé, avec le rythme et la semaine.",
              "Affiche battement de cœur, cadre en chêne : une ligne d'ECG rouge devient un cœur au-dessus d'Anna & Erik", "Affiche battement de cœur", "Créer l'affiche battement de cœur"),
        iris=("5. Deux regards", lambda l: f"Sur l'{lank(l, 'iristavla', 'Affiche iris', 'affiche iris')}, vos yeux se fondent l'un dans l'autre. Vous choisissez la couleur de chacun, bleu, vert, marron, noisette ou gris, et chaque iris est dessiné avec son propre motif. Aucun de vous n'a besoin d'être photographié.",
              "Affiche iris, cadre en chêne : un œil bleu et un œil vert se fondent au-dessus d'Anna & Erik", "Affiche iris", "Créer l'affiche iris"),
        nar="<p>Chaque tableau est imprimé à la commande près de chez vous. Le délai de livraison dépend du support et du pays et figure sur la page du produit. Le 14 février 2027 est un dimanche : comptez à rebours depuis le vendredi 12 février et ajoutez quelques jours de marge. Le tableau peut être envoyé directement au destinataire si vous indiquez son adresse comme adresse de livraison lors du paiement.</p>"),
)
HANDLE = dict(kemi="vi-har-kemi", slag="hjartslag-tavla", iris="iristavla")
if __name__ == "__main__":
    man = {}
    for l, t in T.items():
        b = BAS[l]["body_html"]
        assert b.count(t["antal"][0]) == 1, (l, "antal"); b = b.replace(*t["antal"])
        assert b.count(t["punkt"][0]) == 1, (l, "punkt"); b = b.replace(t["punkt"][0], t["punkt"][1] + t["punkt"][0])
        b = re.sub(r"<h2>([3-8])\. ", lambda m: f"<h2>{int(m[1]) + 3}. ", b)
        ny = ""
        for i, k in enumerate(("kemi", "slag", "iris")):
            rub, f, alt, tit, cta = t[k]
            ny += f"<h2>{rub}</h2>\n<p>{f(l)}</p>\n{bild(l, i, alt)}\n{knapp(l, HANDLE[k], tit, cta)}\n"
        i = b.index("<h2>6. "); b = b[:i] + ny + b[i:]
        # Stycket efter rubriken om när man ska beställa
        j = b.index("<h2>", b.index("<h2>11. ") + 5); k = b.index("</h2>", j) + 5; e = b.index("</p>", k) + 4
        b = b[:k] + "\n" + t["nar"] + b[e:]
        if l == "fr": b = re.sub(r" ([?!:;])", "\u00a0\\1", b)
        nr = [int(x) for x in re.findall(r"<h2>(\d+)\. ", b)]
        assert nr == list(range(1, 12)), (l, nr)
        assert not re.search(r"arbetsdag|working days|hverdage|arkipäiv|Werktag|jours ouvrés|elato", b), l
        assert len(t["seo"]) <= 60 and len(t["meta"]) <= 158, (l, len(t["seo"]), len(t["meta"]))
        p = os.path.join(UT, f"valentin.{l}.html"); open(p, "w", encoding="utf-8").write(b)
        man[l] = dict(titel=t["titel"], seo=t["seo"], meta=t["meta"], ingress=t["ingress"], fil=p, sha=hashlib.sha256(b.encode()).hexdigest())
        print(l, len(b), len(t["seo"]), len(t["meta"]), man[l]["sha"])
    json.dump(man, open(os.path.join(UT, "valentin.json"), "w"), ensure_ascii=False, indent=1)
