# Present till mormor och farmor. Bokad till 8 februari 2027.
import json, os
B = json.load(open(os.path.join(os.path.dirname(__file__), "..", "bilder.json")))
A = dict(
    handle="present-till-mormor-och-farmor", datum="2027-02-08T07:00:00+01:00", sprak=["sv", "da", "de", "fr"],
    taggar=["Familj", "Födelseblommor", "Mors dag", "Present till mormor", "Presenttips"],
    top="fodelseblommor", relaterade=["fodelseblommor", "rontgentavla", "mammas-hjarta-pappas-hjarna", "fagelplansch"],
    bild={"tradgard": B["mormors-tradgard-fodelseblommor.jpg"], "hander": B["barnbarnens-hander-rontgentavla.jpg"], "hjarta": B["mormors-hjarta-tavla.jpg"],
          "grenen": B["fagelplansch-4-familjen-pa-grenen.jpg"]},
    bild_da={"tradgard": B["mormors-have-foedselsblomster.jpg"], "hander": B["boernebornenes-haender-plakat.jpg"], "hjarta": B["mormors-hjerte-plakat.jpg"]},
    bild_de={"tradgard": B["omas-garten-geburtsblumen.jpg"], "hander": B["haende-der-enkel-poster.jpg"], "hjarta": B["omas-herz-poster.jpg"]},
    bild_fr={"tradgard": B["jardin-de-mamie-fleurs.jpg"], "hander": B["mains-des-petits-enfants-affiche.jpg"], "hjarta": B["coeur-de-mamie-affiche.jpg"]},
    omslag=dict(fil="present-till-mormor-och-farmor.jpg",
                sv="Tre tavlor till mormor: barnbarnens födelseblommor, deras händer och hennes hjärta med egna ord",
                da="Tre plakater til mormor: børnebørnenes fødselsblomster, deres hænder og hendes hjerte med egne ord",
                de="Drei Bilder für Oma: die Geburtsblumen der Enkel, ihre Hände und ihr Herz mit eigenen Worten",
                fr="Trois affiches pour mamie : les fleurs de naissance des petits-enfants, leurs mains et son cœur avec vos mots"),
    sv=dict(
        titel="Present till mormor och farmor – 8 idéer med barnbarnen",
        seo="Present till mormor och farmor – 8 idéer | Arthena",
        meta="Present till mormor eller farmor? Åtta idéer med barnbarnen: födelseblommor i en bukett, händer på en tavla, era ord om henne och tid tillsammans.",
        ingress="Åtta presenter där barnbarnen är med, från en ensam födelseblomma till ett kollage med sexton bilder, och vad ni kan skriva på kortet.",
        text="""
En bra present till mormor eller farmor handlar om barnbarnen. Det kan vara deras födelseblommor i en bukett, deras händer på en tavla eller en eftermiddag då de har henne för sig själva. Här är åtta idéer, för ett barnbarn eller sexton. Fler tavlor till henne finns under [mors dag-present](c:mors-dag-present).
## Snabbguide: hur många barnbarn är de?
- Ett: [barnet i verklig storlek](p:fodelsetavla-1-1) eller en ensam födelseblomma med namnet.
- Två till sex: händerna på röntgentavlan eller varsin fågel på samma gren.
- Upp till åtta: en bukett med allas födelseblommor.
- Fler än åtta: den botaniska planschen med plats för tolv, eller ett kollage med upp till 16 bilder.
## 1. Mormors trädgård med barnbarnens blommor
Varje månad har sin blomma: juni har rosen, maj liljekonvaljen och januari snödroppen. På [tavlan med födelseblommor](p:fodelseblommor) skriver du barnbarnens namn och månader, och editorn ritar rätt blommor. Rad med namn ställer dem bredvid varandra med namnen under, medan Buketten och Vasen samlar dem. Rubriken väljer du själv, till exempel Mormors trädgård eller Farmors bukett.
!tradgard | Tavla i ekram med rubriken Mormors trädgård: snödroppe, påsklilja, ros, vallmo och aster med namn och månad under
>> p:fodelseblommor | Designa mormors trädgård
## 2. Barnbarnens händer
Små händer växer fort. På [röntgentavlan](p:rontgentavla) ritas varje hand efter barnets ålder, och hos de yngsta syns bara några få av handlovens ben, eftersom resten fortfarande är brosk. Ingen behöver röntgas: du skriver namn och ålder för upp till sex barnbarn.
!hander | Röntgentavla i ekram med rubriken Barnbarnens händer: fyra händer i olika åldrar med namn och ålder under
>> p:rontgentavla | Designa barnbarnens händer
## 3. Mormors hjärta med era egna ord
Be varje barnbarn om ett ord om henne. Tålamod, kanelbullar och kortspel säger mer än ett långt tal. På [tavlan med egna ord](p:mammas-hjarta-pappas-hjarna) pekar strecken på hjärtat som på en anatomisk plansch, och runt det får nio ord plats. Rubriken ändrar du till Mormors hjärta eller Farmors hjärta.
!hjarta | Tavla i vit ram med rubriken Mormors hjärta: ett hjärta med orden Tålamod, Kortspel, Kanelbullar och Oändlig kärlek
>> p:mammas-hjarta-pappas-hjarna | Skriv era ord
## 4. En fågel för varje barnbarn
I stilen Familjen på grenen på [fågelplanschen](p:fagelplansch) får var och en sin egen fågel med namnet under, och barnen får mindre fåglar. Låt barnbarnen välja själva: domherren, blåmesen eller rödhaken. Den passar extra bra till en mormor som matar fåglarna utanför köksfönstret.
!grenen | Fågelplansch i vit ram: familjen Lind som domherre, talgoxe, blåmes och rödhake på samma gren
>> p:fagelplansch | Välj fåglarna
## 5. Bilderna hon inte har sett
De bästa bilderna ligger ofta kvar i någons mobil. Be alla föräldrar om sina favoriter från året och samla dem i ett [fotokollage](p:fotokollage) med 4, 6, 9, 12 eller 16 rutor. Vardagsbilder blir ofta roligare än uppställda: gummistövlar, frukostbord och tappade tänder.
## 6. Platsen där hon växte upp
En [karttavla](p:karttavla) kan visa byn, gatan eller sommarstugan där hon själv var barn. Skriv hennes flicknamn och årtalet, så får barnbarnen något att fråga om.
## 7. En eftermiddag i månaden
Lägg tolv kuvert i en ask, ett för varje månad, med något att göra tillsammans: baka hennes bullar, gå på museum, plantera om krukväxter eller spela kort. Skriv vilket barnbarn som kommer. För många är tiden tillsammans den bästa presenten.
## 8. Hennes recept i en bok
Låt ett barnbarn sitta med vid spisen och skriva ner recepten, även de där det bara står lite mjöl. Skriv rent dem, kopiera boken och ge alla i familjen varsin. Då blir presenten till henne också en present från henne.
## Vad ska man skriva på kortet eller tavlan?
- Till världens bästa mormor, från oss som äter upp alla bullar.
- Farmor, du har alltid tid. Tack för det.
- Allt vi kan om kortspel har vi lärt oss av dig.
- Vi är många, men hos dig är alla favoriter.
## Vanliga frågor
? Vad ger man en mormor som har allt? | Något som bara finns i ett exemplar: barnbarnens namn, händer eller ord om henne. Eller en eftermiddag då hon bestämmer.
? Vad ger man någon som just har blivit mormor eller farmor? | En ensam födelseblomma med barnets namn, eller [födelsetavlan i verklig storlek](p:fodelsetavla-1-1) som visar hur liten den nyfödda var.
? Hur många namn får plats på tavlan? | Rad med namn rymmer sex, Buketten, Vasen och Kransen åtta och Herbarium tolv. Med många namn rekommenderar vi 30×40 cm eller större.
? När är det mors dag 2027? | Söndagen den 30 maj i Sverige. I Danmark, Finland och Tyskland är det redan den 9 maj.
>> c:mors-dag-present | Se alla presenter till mors dag
## Källor
- [Radiopaedia: Ossification centres of the hand (på engelska)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
"""),
    da=dict(
        titel="Gave til mormor og farmor – 8 idéer med børnebørnene",
        seo="Gave til mormor og farmor – 8 idéer | Arthena",
        meta="Gave til mormor eller farmor? Otte idéer med børnebørnene: fødselsblomster i en buket, hænder på en plakat, jeres ord om hende og tid sammen.",
        ingress="Otte gaver, hvor børnebørnene er med, fra en enkelt fødselsblomst til en collage med seksten billeder, og hvad I kan skrive på kortet.",
        text="""
En god gave til mormor eller farmor handler om børnebørnene. Det kan være deres fødselsblomster i en buket, deres hænder på en plakat eller en eftermiddag, hvor de har hende for sig selv. Her er otte idéer, til ét barnebarn eller seksten. Flere plakater til hende finder du under [mors dag-gave](c:mors-dag-present).
## Hurtig guide: hvor mange børnebørn er de?
- Ét: [barnet i naturlig størrelse](p:fodelsetavla-1-1) eller en enkelt fødselsblomst med navnet.
- To til seks: hænderne på røntgenplakaten eller hver sin fugl på samme gren.
- Op til otte: en buket med alles fødselsblomster.
- Flere end otte: den botaniske planche med plads til tolv eller en collage med op til 16 billeder.
## 1. Mormors have med børnebørnenes blomster
Hver måned har sin blomst: juni har rosen, maj liljekonvallen og januar vintergækken. På [plakaten med fødselsblomster](p:fodelseblommor) skriver du børnebørnenes navne og måneder, og editoren tegner de rigtige blomster. Række med navne stiller dem side om side med navnene under, mens Buketten og Vasen samler dem. Overskriften vælger du selv, for eksempel Mormors have eller Farmors buket.
!tradgard | Plakat i egetræsramme med overskriften Mormors have: vintergæk, påskelilje, rose, valmue og asters med navn og måned under
>> p:fodelseblommor | Design mormors have
## 2. Børnebørnenes hænder
Små hænder vokser hurtigt. På [røntgenplakaten](p:rontgentavla) tegnes hver hånd efter barnets alder, og hos de yngste ses kun nogle få af håndleddets knogler, fordi resten stadig er brusk. Ingen skal røntgenfotograferes: du skriver navn og alder på op til seks børnebørn.
!hander | Røntgenplakat i egetræsramme med overskriften Børnebørnenes hænder: fire hænder i forskellig alder med navn og alder under
>> p:rontgentavla | Design børnebørnenes hænder
## 3. Mormors hjerte med jeres egne ord
Bed hvert barnebarn om ét ord om hende. Tålmodighed, kanelsnegle og kortspil siger mere end en lang tale. På [plakaten med egne ord](p:mammas-hjarta-pappas-hjarna) peger stregerne på hjertet som på en anatomisk planche, og rundt om det er der plads til ni ord. Overskriften ændrer du til Mormors hjerte eller Farmors hjerte.
!hjarta | Plakat i hvid ramme med overskriften Mormors hjerte: et hjerte med ordene Tålmodighed, Kortspil, Kanelsnegle og Uendelig kærlighed
>> p:mammas-hjarta-pappas-hjarna | Skriv jeres ord
## 4. En fugl til hvert barnebarn
I stilarten Familien på grenen på [fugleplakaten](p:fagelplansch) får hver person sin egen fugl med navnet under, og børnene får mindre fugle. Lad børnebørnene vælge selv: dompappen, blåmejsen eller rødhalsen. Den passer ekstra godt til en mormor, der fodrer fuglene uden for køkkenvinduet.
!grenen | Fugleplakat i hvid ramme: en familie som dompap, musvit, blåmejse og rødhals på samme gren
>> p:fagelplansch | Vælg fuglene
## 5. Billederne, hun ikke har set
De bedste billeder ligger tit stadig i en telefon. Bed alle forældre om deres favoritter fra året, og saml dem i en [fotocollage](p:fotokollage) med 4, 6, 9, 12 eller 16 felter. Hverdagsbilleder bliver ofte sjovere end opstillede: gummistøvler, morgenborde og tabte tænder.
## 6. Stedet, hvor hun voksede op
En [kortplakat](p:karttavla) kan vise landsbyen, gaden eller sommerhuset, hvor hun selv var barn. Skriv hendes pigenavn og årstallet, så har børnebørnene noget at spørge om.
## 7. En eftermiddag om måneden
Læg tolv kuverter i en æske, én til hver måned, med noget at lave sammen: bage hendes boller, gå på museum, ompotte planter eller spille kort. Skriv, hvilket barnebarn der kommer. For mange er tiden sammen den bedste gave.
## 8. Hendes opskrifter i en bog
Lad et barnebarn være med ved komfuret og skrive opskrifterne ned, også dem, hvor der bare står lidt mel. Skriv dem rent, kopiér bogen, og giv alle i familien et eksemplar. Så bliver gaven til hende også en gave fra hende.
## Hvad skal man skrive på kortet eller plakaten?
- Til verdens bedste mormor, fra os, der spiser alle bollerne.
- Farmor, du har altid tid. Tak for det.
- Alt, hvad vi kan om kortspil, har vi lært af dig.
- Vi er mange, men hos dig er alle yndlinge.
## Ofte stillede spørgsmål
? Hvad giver man en mormor, der har alt? | Noget, der kun findes i ét eksemplar: børnebørnenes navne, hænder eller ord om hende. Eller en eftermiddag, hvor hun bestemmer.
? Hvad giver man til en, der lige er blevet mormor eller farmor? | En enkelt fødselsblomst med barnets navn eller [fødselsplakaten i naturlig størrelse](p:fodelsetavla-1-1), der viser, hvor lille den nyfødte var.
? Hvor mange navne er der plads til? | Række med navne har plads til seks, Buketten, Vasen og Kransen til otte og Herbarium til tolv. Med mange navne anbefaler vi 30×40 cm eller større.
? Hvornår er det mors dag i 2027? | Søndag den 9. maj i Danmark. I Sverige er det først den 30. maj.
>> c:mors-dag-present | Se alle gaver til mors dag
## Kilder
- [Radiopaedia: Ossification centres of the hand (på engelsk)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
"""),
    de=dict(
        titel="Geschenk für Oma – 8 persönliche Ideen mit den Enkeln",
        seo="Geschenk für Oma – 8 persönliche Ideen mit Enkeln | Arthena",
        meta="Geschenk für Oma? Acht Ideen mit den Enkeln: Geburtsblumen als Strauß, ihre Hände auf einem Poster, eure Worte über sie und gemeinsame Zeit.",
        ingress="Acht Geschenke, bei denen die Enkel dabei sind, von einer einzelnen Geburtsblume bis zur Collage mit sechzehn Fotos, und was auf die Karte kann.",
        text="""
Ein gutes Geschenk für Oma dreht sich um die Enkel. Das können ihre Geburtsblumen in einem Strauß sein, ihre Hände auf einem Poster oder ein Nachmittag, an dem sie Oma für sich haben. Hier sind acht Ideen, für ein Enkelkind oder sechzehn. Mehr Bilder für sie findest du unter [Muttertagsgeschenk](c:mors-dag-present).
## Kurz gefasst: Wie viele Enkel sind es?
- Eins: [das Baby in Originalgröße](p:fodelsetavla-1-1) oder eine einzelne Geburtsblume mit dem Namen.
- Zwei bis sechs: die Hände auf dem Röntgenbild-Poster oder für jedes Kind ein Vogel auf demselben Ast.
- Bis zu acht: ein Strauß mit den Geburtsblumen von allen.
- Mehr als acht: die botanische Tafel mit Platz für zwölf oder eine Collage mit bis zu 16 Fotos.
## 1. Omas Garten mit den Blumen der Enkel
Jeder Monat hat seine Blume: der Juni die Rose, der Mai das Maiglöckchen und der Januar das Schneeglöckchen. Auf dem [Geburtsblumen-Poster](p:fodelseblommor) trägst du die Namen und Monate der Enkel ein, und der Editor zeichnet die richtigen Blumen. Reihe mit Namen stellt sie nebeneinander, mit den Namen darunter, während Der Strauß und Die Vase sie zusammenbinden. Die Überschrift wählst du selbst, zum Beispiel Omas Garten.
!tradgard | Poster im Eichenrahmen mit der Überschrift Omas Garten: Schneeglöckchen, Osterglocke, Rose, Mohn und Aster mit Namen und Monat darunter
>> p:fodelseblommor | Omas Garten gestalten
## 2. Die Hände der Enkel
Kleine Hände wachsen schnell. Auf dem [Röntgenbild-Poster](p:rontgentavla) wird jede Hand nach dem Alter des Kindes gezeichnet, und bei den Jüngsten sind nur wenige Handwurzelknochen zu sehen, weil der Rest noch aus Knorpel besteht. Niemand muss geröntgt werden: Du trägst Name und Alter von bis zu sechs Enkeln ein.
!hander | Röntgenbild-Poster im Eichenrahmen mit der Überschrift Die Hände der Enkel: vier Hände in verschiedenem Alter mit Namen und Alter darunter
>> p:rontgentavla | Die Hände der Enkel gestalten
## 3. Omas Herz mit euren eigenen Worten
Bitte jedes Enkelkind um ein Wort über sie. Geduld, Apfelkuchen und Kartenspiele sagen mehr als eine lange Rede. Auf dem [Poster mit eigenen Worten](p:mammas-hjarta-pappas-hjarna) zeigen die Linien auf das Herz wie auf einer anatomischen Tafel, und rundherum ist Platz für neun Wörter. Die Überschrift änderst du zu Omas Herz.
!hjarta | Poster im weißen Rahmen mit der Überschrift Omas Herz: ein Herz mit den Worten Geduld, Kartenspiele, Apfelkuchen und Unendliche Liebe
>> p:mammas-hjarta-pappas-hjarna | Eure Worte schreiben
## 4. Ein Vogel für jedes Enkelkind
Im Stil Die Familie auf dem Ast bekommt auf dem [Vogelposter](p:fagelplansch) jede Person einen eigenen Vogel mit dem Namen darunter, und die Kinder bekommen kleinere Vögel. Lass die Enkel selbst wählen: den Gimpel, die Blaumeise oder das Rotkehlchen. Besonders gut passt es zu einer Oma, die vor dem Küchenfenster die Vögel füttert.
!grenen | Vogelposter im weißen Rahmen: eine Familie als Gimpel, Kohlmeise, Blaumeise und Rotkehlchen auf demselben Ast
>> p:fagelplansch | Vögel auswählen
## 5. Die Fotos, die sie noch nicht kennt
Die besten Fotos liegen oft noch auf irgendeinem Handy. Bitte alle Eltern um ihre Lieblingsbilder des Jahres und sammle sie in einer [Fotocollage](p:fotokollage) mit 4, 6, 9, 12 oder 16 Feldern. Bilder aus dem Alltag sind oft lustiger als gestellte: Gummistiefel, Frühstückstische und Zahnlücken.
## 6. Der Ort, an dem sie aufgewachsen ist
Eine [personalisierte Karte](p:karttavla) kann das Dorf, die Straße oder das Ferienhaus zeigen, in dem sie selbst Kind war. Schreib ihren Mädchennamen und die Jahreszahl dazu, dann haben die Enkel etwas zu fragen.
## 7. Ein Nachmittag im Monat
Leg zwölf Umschläge in eine Schachtel, einen für jeden Monat, mit einer Idee für einen gemeinsamen Nachmittag: ihren Kuchen backen, ins Museum gehen, Pflanzen umtopfen oder Karten spielen. Schreib dazu, welches Enkelkind kommt. Für viele ist die gemeinsame Zeit das schönste Geschenk.
## 8. Ihre Rezepte in einem Buch
Lass ein Enkelkind am Herd dabei sein und die Rezepte aufschreiben, auch die, in denen nur etwas Mehl steht. Schreibt sie ins Reine, kopiert das Buch und gebt allen in der Familie eins. So wird aus dem Geschenk für sie auch ein Geschenk von ihr.
## Was schreibt man auf die Karte oder das Poster?
- Für die beste Oma der Welt, von denen, die jeden Kuchen aufessen.
- Oma, du hast immer Zeit. Danke dafür.
- Alles, was wir über Kartenspiele wissen, haben wir von dir.
- Wir sind viele, aber bei dir sind alle Lieblingsenkel.
## Häufige Fragen
? Was schenkt man einer Oma, die schon alles hat? | Etwas, das es nur einmal gibt: die Namen der Enkel, ihre Hände oder ihre Worte über sie. Oder einen Nachmittag, an dem sie bestimmt.
? Was schenkt man einer frischgebackenen Oma? | Eine einzelne Geburtsblume mit dem Namen des Kindes oder [das Geburtsposter in Originalgröße](p:fodelsetavla-1-1), das zeigt, wie klein das Neugeborene war.
? Wie viele Namen passen auf das Poster? | Auf Reihe mit Namen passen sechs, auf Der Strauß, Die Vase und Der Kranz acht und auf Herbarium zwölf. Bei vielen Namen empfehlen wir 30×40 cm oder größer.
? Wann ist Muttertag 2027? | Am Sonntag, dem 9. Mai 2027.
>> c:mors-dag-present | Alle Geschenke zum Muttertag ansehen
## Quellen
- [Radiopaedia: Ossification centres of the hand (auf Englisch)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
"""),
    fr=dict(
        titel="Cadeau grand-mère – 8 idées personnelles avec ses petits-enfants",
        seo="Cadeau grand-mère – 8 idées avec ses petits-enfants",
        meta="Quel cadeau pour une grand-mère ? Huit idées avec ses petits-enfants : fleurs de naissance en bouquet, mains sur une affiche, vos mots et du temps ensemble.",
        ingress="Huit cadeaux où les petits-enfants sont présents, d'une seule fleur de naissance au collage de seize photos, et des idées de mots pour la carte.",
        text="""
Un bon cadeau pour une grand-mère parle de ses petits-enfants. Ce peut être leurs fleurs de naissance dans un bouquet, leurs mains sur une affiche ou un après-midi où ils l'ont pour eux seuls. Voici huit idées, pour un petit-enfant ou pour seize. D'autres affiches pour elle se trouvent dans [cadeau fête des mères](c:mors-dag-present).
## En bref : combien de petits-enfants ?
- Un seul : [le bébé grandeur nature](p:fodelsetavla-1-1) ou une seule fleur de naissance avec son prénom.
- De deux à six : leurs mains sur l'affiche radiographie, ou chacun son oiseau sur la même branche.
- Jusqu'à huit : un bouquet avec les fleurs de naissance de tous.
- Plus de huit : la planche botanique qui a la place pour douze, ou un collage de 16 photos au plus.
## 1. Le jardin de mamie avec les fleurs des petits-enfants
Chaque mois a sa fleur : juin a la rose, mai le muguet et janvier le perce-neige. Sur l'[affiche des fleurs de naissance](p:fodelseblommor), vous écrivez les prénoms et les mois des petits-enfants, et l'éditeur dessine les bonnes fleurs. Rangée de prénoms les aligne avec les prénoms en dessous, tandis que Le bouquet et Le vase les réunissent. Le titre est à vous, par exemple Le jardin de mamie.
!tradgard | Affiche dans un cadre en chêne intitulée Le jardin de mamie : perce-neige, jonquille, rose, coquelicot et aster avec prénom et mois
>> p:fodelseblommor | Créer le jardin de mamie
## 2. Les mains des petits-enfants
Les petites mains grandissent vite. Sur l'[affiche radiographie](p:rontgentavla), chaque main est dessinée selon l'âge de l'enfant, et chez les plus jeunes, on ne voit que quelques os du poignet, car les autres sont encore en cartilage. Personne n'a besoin de passer une radio : vous écrivez le prénom et l'âge de six petits-enfants au plus.
!hander | Affiche radiographie dans un cadre en chêne intitulée Les mains des petits-enfants : quatre mains d'âges différents avec prénoms et âges
>> p:rontgentavla | Créer les mains des petits-enfants
## 3. Le cœur de mamie avec vos propres mots
Demandez à chaque petit-enfant un mot sur elle. Patience, gâteau au yaourt et parties de cartes en disent plus qu'un long discours. Sur l'[affiche avec vos mots](p:mammas-hjarta-pappas-hjarna), les traits désignent le cœur comme sur une planche anatomique, et neuf mots trouvent leur place autour. Changez le titre en Le cœur de mamie.
!hjarta | Affiche dans un cadre blanc intitulée Le cœur de mamie : un cœur entouré des mots Patience, Les parties de cartes et Un amour infini
>> p:mammas-hjarta-pappas-hjarna | Écrire vos mots
## 4. Un oiseau pour chaque petit-enfant
Dans le style La famille sur la branche de l'[affiche oiseaux](p:fagelplansch), chacun a son oiseau avec son prénom en dessous, et les enfants ont des oiseaux plus petits. Laissez les petits-enfants choisir : le bouvreuil, la mésange bleue ou le rougegorge. L'idée convient très bien à une grand-mère qui nourrit les oiseaux devant la fenêtre de la cuisine.
!grenen | Affiche oiseaux dans un cadre blanc : une famille en bouvreuil, mésange charbonnière, mésange bleue et rougegorge sur la même branche
>> p:fagelplansch | Choisir les oiseaux
## 5. Les photos qu'elle n'a pas vues
Les meilleures photos dorment souvent dans un téléphone. Demandez à tous les parents leurs préférées de l'année et réunissez-les dans un [collage photo](p:fotokollage) de 4, 6, 9, 12 ou 16 cases. Les images du quotidien sont souvent plus drôles que les photos posées : bottes de pluie, petits déjeuners et dents de lait perdues.
## 6. L'endroit où elle a grandi
Une [carte personnalisée](p:karttavla) peut montrer le village, la rue ou la maison de vacances de son enfance. Ajoutez son nom de jeune fille et l'année, et les petits-enfants auront des questions à lui poser.
## 7. Un après-midi par mois
Glissez douze enveloppes dans une boîte, une par mois, avec quelque chose à faire ensemble : préparer son gâteau, aller au musée, rempoter des plantes ou jouer aux cartes. Notez quel petit-enfant viendra. Pour beaucoup, le temps passé ensemble est le plus beau des cadeaux.
## 8. Ses recettes dans un livre
Installez un petit-enfant à côté d'elle en cuisine pour noter les recettes, même celles où il est seulement écrit un peu de farine. Mettez-les au propre, copiez le livre et donnez-en un exemplaire à chacun dans la famille. Le cadeau pour elle devient alors aussi un cadeau d'elle.
## Que peut-on écrire sur la carte ou l'affiche ?
- Pour la meilleure mamie du monde, de la part de ceux qui finissent tous les gâteaux.
- Mamie, tu as toujours du temps pour nous. Merci.
- Tout ce que nous savons des jeux de cartes, nous l'avons appris avec toi.
- Nous sommes nombreux, mais chez toi, chacun est le préféré.
## Questions fréquentes
? Qu'offrir à une grand-mère qui a déjà tout ? | Quelque chose d'unique : les prénoms des petits-enfants, leurs mains ou leurs mots sur elle. Ou un après-midi où c'est elle qui décide.
? Qu'offrir à une femme qui vient d'être grand-mère ? | Une seule fleur de naissance avec le prénom du bébé, ou [l'affiche de naissance grandeur nature](p:fodelsetavla-1-1), qui montre comme il était petit.
? Combien de prénoms peut-on mettre sur l'affiche ? | Rangée de prénoms en accueille six, Le bouquet, Le vase et La couronne huit, et Herbier douze. Pour beaucoup de prénoms, nous recommandons le format 30×40 cm ou plus grand.
? Quand est la fête des grands-mères en 2027 ? | Le dimanche 7 mars 2027. La fête des mères tombe le dimanche 30 mai 2027.
>> c:mors-dag-present | Voir tous les cadeaux pour la fête des mères
## Sources
- [Radiopaedia : Ossification centres of the hand (en anglais)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
"""),
)
