"""Nya texter till födelsetavlan i skala 1:1 (linjeteckningen), sex språk."""
import json, hashlib, re
d=json.load(open('produkt_fore.json')); tr=d['translatableResource']
body={'sv':d['product']['descriptionHtml']}
for l in ['en','da','fi','de','fr']: body[l]=next(t['value'] for t in tr[l] if t['key']=='body_html')

ingress={
'sv':("En födelsetavla där ditt barn är ritat i exakt sin längd.","En födelsetavla i line art där ditt barn är ritat i exakt sin längd."),
'en':("A birth poster with your baby drawn at their exact length.","A line art birth poster with your baby drawn at their exact length."),
'da':("En fødselsplakat, hvor dit barn er tegnet i præcis sin længde.","En fødselsplakat i line art, hvor dit barn er tegnet i præcis sin længde."),
'fi':("Syntymätaulu, jossa lapsesi on piirretty tarkalleen oikean pituisena.","Line art -tyylinen syntymätaulu, jossa lapsesi on piirretty tarkalleen oikean pituisena."),
'de':("Ein Geburtsposter, auf dem dein Baby in seiner genauen Länge gezeichnet ist.","Ein Geburtsposter im Line-Art-Stil, auf dem dein Baby in seiner genauen Länge gezeichnet ist."),
'fr':("Une affiche de naissance sur laquelle votre bébé est dessiné à sa taille exacte.","Une affiche de naissance en line art sur laquelle votre bébé est dessiné à sa taille exacte."),
}
# Första fem punkterna byts; namnraden och antal barn är oförändrade.
punkter={
'sv':["Stil: line art med ren linje, skiss, en enda obruten linje, akvarell, siluett, natthimmel med stjärnor och måne eller ett tecknat barn med kläder, i arton färdiga stilar",
"Färg på linjen, och hudton eller färg i akvarellen",
"Hår: dun, lock, tofs, kalufs, lockigt eller inget alls, och stängda eller öppna ögon",
"Mössa, björnmössa, rosett eller napp",
"Ställning: sover, gosar med en kanin, sträcker sig eller inlindad i en filt, åt höger eller vänster, och hand i hand när barnen är två",
"Kläder i de tecknade stilarna: body, pyjamas eller blöja i åtta färger, med ränder, prickar eller stjärnor"],
'en':["Style: line art with a clean line, a sketch, one continuous line, watercolour, silhouette, a night sky with stars and moon, or a cartoon baby with clothes, in eighteen ready-made styles",
"Line colour, and skin tone or colour in the watercolour",
"Hair: fuzz, a curl, a tuft, a fringe, curly or none at all, and eyes closed or open",
"Hat, bear hat, bow or dummy",
"Pose: sleeping, snuggling with a bunny, stretching or swaddled in a blanket, facing right or left, and holding hands when there are two",
"Clothes in the cartoon styles: bodysuit, pyjamas or nappy in eight colours, with stripes, dots or stars"],
'da':["Stil: line art med en ren streg, skitse, én ubrudt streg, akvarel, silhuet, nattehimmel med stjerner og måne eller et tegnet barn med tøj på, i atten færdige stilarter",
"Farve på stregen, og hudfarve eller farve i akvarellen",
"Hår: dun, krølle, top, pandehår, krøllet eller slet intet, og lukkede eller åbne øjne",
"Hue, bjørnehue, sløjfe eller sut",
"Stilling: sover, putter sig med en kanin, strækker sig eller svøbt i et tæppe, mod højre eller venstre, og hånd i hånd, når børnene er to",
"Tøj i de tegnede stilarter: body, pyjamas eller ble i otte farver, med striber, prikker eller stjerner"],
'fi':["Tyyli: line art puhtaalla viivalla, luonnos, yksi yhtenäinen viiva, vesiväri, siluetti, yötaivas tähtineen ja kuineen tai piirretty vauva vaatteissa, yhteensä kahdeksantoista valmista tyyliä",
"Viivan väri sekä ihonsävy tai väri vesivärityyleissä",
"Hiukset: untuva, kihara, tupsu, otsatukka, kiharat tai ei hiuksia lainkaan, ja silmät kiinni tai auki",
"Pipo, nallepipo, rusetti tai tutti",
"Asento: nukkuu, halailee pupua, venyttelee tai on kapaloituna peittoon, oikealle tai vasemmalle, ja käsi kädessä, kun lapsia on kaksi",
"Vaatteet piirretyissä tyyleissä: body, pyjama tai vaippa kahdeksassa värissä, raidoilla, pilkuilla tai tähdillä"],
'de':["Stil: Line Art mit klarer Linie, Skizze, eine einzige durchgehende Linie, Aquarell, Silhouette, Nachthimmel mit Sternen und Mond oder ein gezeichnetes Baby mit Kleidung, in achtzehn fertigen Stilen",
"Farbe der Linie und Hautton oder Farbe im Aquarell",
"Haare: Flaum, Locke, Büschel, Pony, lockig oder gar keine, und geschlossene oder offene Augen",
"Mütze, Bärenmütze, Schleife oder Schnuller",
"Pose: schlafend, mit einem Kuschelhasen, sich streckend oder in eine Decke gepuckt, nach rechts oder links, und Hand in Hand, wenn es zwei Kinder sind",
"Kleidung in den gezeichneten Stilen: Body, Schlafanzug oder Windel in acht Farben, mit Streifen, Punkten oder Sternen"],
'fr':["Style : line art au trait net, croquis, un seul trait continu, aquarelle, silhouette, ciel de nuit avec étoiles et lune ou bébé dessiné avec ses vêtements, parmi dix-huit styles prêts à l'emploi",
"Couleur du trait, et teint ou couleur de l'aquarelle",
"Cheveux : duvet, mèche, couette, toupet, bouclés ou aucun, et yeux fermés ou ouverts",
"Bonnet, bonnet ourson, nœud ou tétine",
"Position : endormi, en câlin avec un lapin, étiré ou emmailloté dans une couverture, vers la droite ou la gauche, et main dans la main s'il y a deux enfants",
"Vêtements dans les styles dessinés : body, pyjama ou couche en huit couleurs, à rayures, à pois ou à étoiles"],
}
meta={
'sv':"Personlig födelsetavla i skala 1:1: ditt barn i line art och exakt sin längd, med namn, datum, vikt och längd. Välj stil och se födelsepostern direkt.",
'en':"Personalized 1:1 birth poster: your baby in line art at their exact birth length, with name, date, weight and length. Choose a style and see it instantly.",
'da':"Personlig fødselsplakat i 1:1: dit barn i line art og præcis sin længde, med navn, dato, vægt og længde. Vælg stil og se plakaten med det samme.",
'fi':"Personoitu syntymätaulu mittakaavassa 1:1: lapsesi line art -piirroksena syntymäpituudessaan, nimen, päivämäärän, painon ja pituuden kanssa.",
'de':"Personalisiertes Geburtsposter im Maßstab 1:1: dein Baby als Line Art in seiner genauen Länge, mit Name, Datum, Gewicht und Größe. Sofort ansehen.",
'fr':"Affiche de naissance personnalisée à l'échelle 1:1 : votre bébé en line art, à sa taille exacte, avec prénom, date, poids et taille. Voyez le résultat aussitôt.",
}
intro={
'sv':"Ditt barn i line art och exakt sin längd, med namn, datum, vikt och längd. Välj stil, färg och ställning och se tavlan direkt.",
'en':"Your baby in line art at their exact birth length, with name, date, weight and length. Choose style, colour and pose and see the poster instantly.",
'da':"Dit barn i line art og præcis sin længde, med navn, dato, vægt og længde. Vælg stil, farve og stilling og se plakaten med det samme.",
'fi':"Lapsesi line art -piirroksena tarkalleen syntymäpituudessaan, nimen, päivämäärän, painon ja pituuden kanssa. Valitse tyyli, väri ja asento ja näe taulu heti.",
'de':"Dein Baby als Line Art in seiner genauen Länge, mit Name, Datum, Gewicht und Größe. Stil, Farbe und Pose wählen und das Bild sofort sehen.",
'fr':"Votre bébé en line art, exactement à sa taille, avec prénom, date, poids et taille. Choisissez le style, la couleur et la position, et voyez le tableau aussitôt.",
}
tvillingar={
'sv':"Ja. Välj 2 eller 3 barn, så ritas barnen bredvid varandra, vart och ett i sin egen längd och med eget namn och egna uppgifter. Två barn som sover ryms oftast på 50×70 cm, och hand i hand går det upp till cirka 49 cm per barn. Är de längre föreslår editorn ett större format eller en smalare ställning. Med tre barn blir tavlan liggande från början.",
'en':"Yes. Choose 2 or 3 babies and they are drawn side by side, each at their own length and with their own name and details. Two sleeping babies usually fit on 50×70 cm, and holding hands works up to about 49 cm per baby. If they are longer, the editor suggests a larger size or a narrower pose. With three babies the poster starts in landscape.",
'da':"Ja. Vælg 2 eller 3 børn, så tegnes børnene ved siden af hinanden, hver i sin egen længde og med eget navn og egne oplysninger. To børn, der sover, kan oftest være på 50×70 cm, og hånd i hånd går det op til ca. 49 cm pr. barn. Er de længere, foreslår editoren et større format eller en smallere stilling. Med tre børn bliver plakaten liggende fra start.",
'fi':"Kyllä. Valitse 2 tai 3 lasta, niin lapset piirretään vierekkäin, kukin omassa pituudessaan ja omalla nimellään ja tiedoillaan. Kaksi nukkuvaa vauvaa mahtuu yleensä kokoon 50×70 cm, ja käsi kädessä onnistuu noin 49 cm:iin asti vauvaa kohti. Jos vauvat ovat pidempiä, editori ehdottaa suurempaa kokoa tai kapeampaa asentoa. Kolmella lapsella taulu on valmiiksi vaakasuuntainen.",
'de':"Ja. Wähle 2 oder 3 Kinder, dann werden sie nebeneinander gezeichnet, jedes in seiner eigenen Größe und mit eigenem Namen und eigenen Angaben. Zwei schlafende Babys passen meist auf 50 × 70 cm, Hand in Hand geht es bis etwa 49 cm pro Baby. Sind sie größer, schlägt der Editor ein größeres Format oder eine schmalere Pose vor. Mit drei Kindern ist das Bild von Anfang an im Querformat.",
'fr':"Oui. Choisissez 2 ou 3 enfants : ils sont dessinés côte à côte, chacun à sa taille, avec son prénom et ses informations. Deux bébés endormis tiennent généralement sur un 50 × 70 cm, et main dans la main jusqu'à environ 49 cm par bébé. S'ils sont plus grands, l'éditeur propose un format plus grand ou une position plus étroite. Avec trois enfants, le tableau est en format paysage dès le départ.",
}
alt={
'fodelsetavla-skala-1-1-linje':{
 'sv':"Födelsetavla i skala 1:1 i line art: Alva, 51 cm, sover på sidan, ritad i verklig storlek med namn, datum, vikt och längd, i ekram",
 'en':"1:1 birth poster in line art: Alva, 51 cm, asleep on her side, drawn life-size with name, date, weight and length, in an oak frame",
 'da':"Fødselsplakat i 1:1 i line art: Alva, 51 cm, sover på siden, tegnet i naturlig størrelse med navn, dato, vægt og længde, i egetræsramme",
 'fi':"Syntymätaulu 1:1 line art -tyylissä: Alva, 51 cm, nukkuu kyljellään, piirretty luonnollisessa koossa, nimi, päivämäärä, paino ja pituus, tammikehyksessä",
 'de':"Geburtsposter im Maßstab 1:1 als Line Art: Alva, 51 cm, schläft auf der Seite, in Originalgröße gezeichnet mit Name, Datum, Gewicht und Größe, im Eichenrahmen",
 'fr':"Affiche de naissance à l'échelle 1:1 en line art : Alva, 51 cm, endormie sur le côté, dessinée en taille réelle avec prénom, date, poids et taille, dans un cadre en chêne"},
'fodelsetavla-skala-1-1-stilar':{
 'sv':"Sex av födelsetavlans stilar: akvarell i hudton, en obruten linje, salviagrön akvarell, skiss, natthimmel och siluett",
 'en':"Six of the birth poster styles: watercolour in skin tone, one continuous line, sage green watercolour, sketch, night sky and silhouette",
 'da':"Seks af fødselsplakatens stilarter: akvarel i hudfarve, én ubrudt streg, salviegrøn akvarel, skitse, nattehimmel og silhuet",
 'fi':"Kuusi syntymätaulun tyyliä: vesiväri ihonsävyssä, yksi yhtenäinen viiva, salvianvihreä vesiväri, luonnos, yötaivas ja siluetti",
 'de':"Sechs Stile des Geburtsposters: Aquarell im Hautton, eine durchgehende Linie, salbeigrünes Aquarell, Skizze, Nachthimmel und Silhouette",
 'fr':"Six styles de l'affiche de naissance : aquarelle au teint naturel, un seul trait continu, aquarelle vert sauge, croquis, ciel de nuit et silhouette"},
'fodelsetavla-skala-1-1-tvillingar':{
 'sv':"Födelsetavla i skala 1:1 med tvillingarna Saga och Nils som håller varandra i handen, i line art på sandfärgad botten, i vit ram",
 'en':"1:1 birth poster with twins Saga and Nils holding hands, in line art on a sand background, in a white frame",
 'da':"Fødselsplakat i 1:1 med tvillingerne Saga og Nils, der holder hinanden i hånden, i line art på sandfarvet baggrund, i hvid ramme",
 'fi':"Syntymätaulu 1:1, jossa kaksoset Saga ja Nils pitävät toisiaan kädestä, line art hiekanvärisellä taustalla, valkoisessa kehyksessä",
 'de':"Geburtsposter im Maßstab 1:1 mit den Zwillingen Saga und Nils Hand in Hand, als Line Art auf sandfarbenem Grund, im weißen Rahmen",
 'fr':"Affiche de naissance à l'échelle 1:1 avec les jumeaux Saga et Nils main dans la main, en line art sur fond sable, dans un cadre blanc"},
'fodelsetavla-skala-1-1-stallningar':{
 'sv':"Födelsetavlans fyra ställningar i akvarell: Alva sover med björnmössa, Noah gosar med en kanin, Ines är inlindad i en filt och Leo sträcker sig",
 'en':"The four poses of the birth poster in watercolour: Alva asleep in a bear hat, Noah snuggling a bunny, Ines swaddled in a blanket and Leo stretching",
 'da':"Fødselsplakatens fire stillinger i akvarel: Alva sover med bjørnehue, Noah putter sig med en kanin, Ines er svøbt i et tæppe, og Leo strækker sig",
 'fi':"Syntymätaulun neljä asentoa vesivärinä: Alva nukkuu nallepipo päässä, Noah halailee pupua, Ines on kapaloituna peittoon ja Leo venyttelee",
 'de':"Die vier Posen des Geburtsposters als Aquarell: Alva schläft mit Bärenmütze, Noah kuschelt mit einem Hasen, Ines ist in eine Decke gepuckt und Leo streckt sich",
 'fr':"Les quatre positions de l'affiche de naissance en aquarelle : Alva dort avec un bonnet ourson, Noah serre un lapin, Ines est emmaillotée dans une couverture et Leo s'étire"},
'fodelsetavla-skala-1-1-akvarell':{
 'sv':"Födelsetavla i skala 1:1: Ella gosar med en kanin, ritad med svart linje på rosa akvarell, i ekram",
 'en':"1:1 birth poster: Ella snuggling a bunny, drawn in a black line on pink watercolour, in an oak frame",
 'da':"Fødselsplakat i 1:1: Ella putter sig med en kanin, tegnet med sort streg på lyserød akvarel, i egetræsramme",
 'fi':"Syntymätaulu 1:1: Ella halailee pupua, piirretty mustalla viivalla vaaleanpunaisen vesivärin päälle, tammikehyksessä",
 'de':"Geburtsposter im Maßstab 1:1: Ella kuschelt mit einem Hasen, mit schwarzer Linie auf rosa Aquarell gezeichnet, im Eichenrahmen",
 'fr':"Affiche de naissance à l'échelle 1:1 : Ella serre un lapin, dessinée au trait noir sur une aquarelle rose, dans un cadre en chêne"},
'fodelsetavla-skala-1-1-liggande':{
 'sv':"Liggande födelsetavla i skala 1:1: Viggo, 52 cm, ligger och sover, i line art på dimblå botten, i vit ram",
 'en':"Landscape birth poster in 1:1 scale: Viggo, 52 cm, lying asleep, in line art on a mist blue background, in a white frame",
 'da':"Liggende fødselsplakat i 1:1: Viggo, 52 cm, ligger og sover, i line art på disblå baggrund, i hvid ramme",
 'fi':"Vaakasuuntainen syntymätaulu 1:1: Viggo, 52 cm, nukkuu makuulla, line art usvansinisellä taustalla, valkoisessa kehyksessä",
 'de':"Geburtsposter im Querformat, Maßstab 1:1: Viggo, 52 cm, liegt und schläft, als Line Art auf nebelblauem Grund, im weißen Rahmen",
 'fr':"Affiche de naissance en format paysage à l'échelle 1:1 : Viggo, 52 cm, endormi, en line art sur fond bleu brume, dans un cadre blanc"},
}
ny={}
for l,b in body.items():
    a,z=ingress[l]; assert b.count(a)==1,(l,a); b=b.replace(a,z)
    # Den första listan: byt punkt 1-5, behåll de två sista
    m=re.search(r'<ul>\s*(.*?)</ul>', b, re.S); li=re.findall(r'<li>.*?</li>', m.group(1), re.S); assert len(li)==7,(l,len(li))
    nyli=[f"<li>{p}</li>" for p in punkter[l]]+li[5:]
    sep="\n" if "\n" in m.group(1) else ""
    b=b[:m.start()]+"<ul>"+sep+sep.join(nyli)+sep+"</ul>"+b[m.end():]
    ny[l]=b; open(f'body_{l}.html','w').write(b)
if __name__=="__main__":
    for l in ny:
        h=hashlib.sha256(open(f'body_{l}.html','rb').read()).hexdigest()
        print(l,'body',len(ny[l]),h,'| meta',len(meta[l]),'| intro',len(intro[l]),'| alt',[len(alt[k][l]) for k in alt])
    print(ny['sv'][:2600])
    for l in ny:
        t=ny[l]+meta[l]+intro[l]+tvillingar[l]+' '.join(alt[k][l] for k in alt)
        for bad in ['Gelato','<strong','<b>','—']: assert bad not in t,(l,bad)
