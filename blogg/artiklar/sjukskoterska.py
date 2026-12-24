# Examenspresent till sjuksköterska. Bokad till 11 januari 2027.
import json, os
B = json.load(open(os.path.join(os.path.dirname(__file__), "..", "bilder.json")))
A = dict(
    handle="examenspresent-sjukskoterska", datum="2027-01-11T07:00:00+01:00", sprak=["sv", "da", "de", "fr"],
    taggar=["Examen", "Examenspresent", "Presenttips", "Sjuksköterska", "Vården"],
    top="examenstavla", relaterade=["examenstavla", "anatomisk-plansch", "molekyltavla", "karttavla"],
    bild={"examen": B["examenstavla-sjukskoterska.jpg"], "anatomi": B["anatomisk-plansch-1-huvudbild.jpg"], "natt": B["molekyltavla-nattpasset.jpg"]},
    bild_da={"examen": B["eksamensplakat-sygeplejerske.jpg"], "anatomi": B["anatomisk-plakat-sygeplejerske.jpg"], "natt": B["molekyleplakat-nattevagt.jpg"]},
    bild_de={"examen": B["abschluss-poster-pflege.jpg"], "anatomi": B["anatomie-poster-pflege.jpg"], "natt": B["molekuel-poster-nachtdienst.jpg"]},
    bild_fr={"examen": B["affiche-diplome-infirmiere.jpg"], "anatomi": B["planche-anatomique-infirmiere.jpg"], "natt": B["affiche-molecule-nuit.jpg"]},
    omslag=dict(fil="examenspresent-sjukskoterska.jpg",
                sv="Examenstavla med lagerkrans för en sjuksköterska bredvid en anatomisk plansch och en molekyltavla",
                da="Eksamensplakat med laurbærkrans til en sygeplejerske ved siden af en anatomisk plakat og en molekyleplakat",
                de="Abschluss-Poster mit Lorbeerkranz für eine Krankenschwester neben einem Anatomie-Poster und einem Molekül-Poster",
                fr="Affiche de diplôme avec couronne de laurier pour une infirmière, à côté d'une planche anatomique et d'une affiche molécule"),
    sv=dict(
        titel="Examenspresent till sjuksköterska – 8 personliga idéer",
        seo="Examenspresent till sjuksköterska – 8 idéer | Arthena",
        meta="Examenspresent till sjuksköterska? Åtta idéer: examenstavla med namn, anatomisk plansch, brosch, fickur och korttexter. Och varför du skippar armbandsuret.",
        ingress="Åtta presenter till sjuksköterskeexamen, från tavlan med lagerkrans till fickuret, och vad du kan skriva på kortet.",
        text="""
En bra examenspresent till en sjuksköterska är antingen något som sparar dagen, som en tavla med namn, examen och datum, eller något som gör de första nattpassen lättare. Låt bli armbandsuret: i vården ska händer och underarmar vara fria från klockor och smycken. Här är åtta idéer och några rader till kortet. Alla tavlor för vårdens yrken finns under [present till sjuksköterska och läkare](c:present-till-sjukskoterska).
## Snabbguide: vem ger vad?
- Från föräldrar eller partner: en examenstavla, broschen eller en upplevelse.
- Från vänner och kurskamrater: nattpassets molekyler, ett fickur eller sköna strumpor.
- Från hela släkten: ordentliga arbetsskor eller en större tavla med ram.
- Från handledaren eller avdelningen: en anatomisk plansch med namn och år.
## 1. En examenstavla med lagerkrans
På [examenstavlan](p:examenstavla) står namnet och examen under en krans i guld. I mitten väljer du ett hjärta, en hjärna, en hand eller inget motiv alls, och längst ner finns plats för en egen rad, till exempel Med hjärtat på rätt ställe.
Skriv Sjuksköterskeexamen med ort och månad. Legitimationen söker man hos Socialstyrelsen efter examen, så vänta med titeln legitimerad sjuksköterska tills beskedet har kommit.
!examen | Examenstavla i ekram: lagerkrans i guld runt ett hjärta, namnet Elsa Berg och texten Sjuksköterskeexamen, Örebro januari 2027
>> p:examenstavla | Designa en examenstavla
## 2. En anatomisk plansch med namn
Den som nyss har tenterat anatomi vet att Ventriculus sinister är vänster hjärtkammare. På den [anatomiska planschen](p:anatomisk-plansch) pekar tunna streck ut delarna, med namnen på latin eller svenska. Välj motiv efter arbetsplatsen: hjärtat till hjärtavdelningen, lungorna till lungmottagningen och handen till ortopeden. Under motivet skriver du namnet och en egen rad.
!anatomi | Anatomisk plansch i ekram: hjärtat framifrån med svenska namn på delarna och texten Anna Lindgren, Sjuksköterska, Örebro 2027
>> p:anatomisk-plansch | Designa en anatomisk plansch
## 3. Sjuksköterskebroschen
Flera lärosäten har en egen brosch för sina sjuksköterskor, och den beställer sjuksköterskan själv. I Uppsala krävs kopior av både examensbevis och legitimation, och en ny brosch kostar 500–800 kr. Ge därför ett kuvert med löftet att du betalar när det är dags.
## 4. Nattpassets molekyler
Koffein när passet börjar och melatonin när det är slut. I stilen Vi två på [molekyltavlan](p:molekyltavla) ställer du två molekyler bredvid varandra och skriver en egen rad under var och en. Vill du göra det enkelt räcker koffeinet och raden Men först kaffe.
!natt | Molekyltavla i vit ram med rubriken Nattpasset: koffein klockan 21 och melatonin klockan 08
>> p:molekyltavla | Välj molekyler
## 5. Studiestaden som karta eller stjärnhimmel
Efter tre år har studiestaden blivit hemma för många. På en [karttavla](p:karttavla) märker du ut campus, studentrummet eller sjukhuset där den första praktiken var. På [stjärnhimmelspostern](p:stjarnhimmelsposter) ritas himlen som den såg ut över staden på examensdagen.
## 6. Ett fickur i stället för armbandsur
Enligt reglerna om basala hygienrutiner ska händer och underarmar vara fria från armbandsur och smycken. Ett ur som fästs på bröstfickan fungerar däremot bra när pulsen ska räknas. Välj ett med sekundvisare och en yta som går att torka av.
## 7. Skor och strumpor för långa pass
Ett pass är många timmar på fötterna. Ge ett presentkort på ordentliga arbetsskor, eftersom de måste provas, och lägg till ett par sköna strumpor så att det finns något att öppna.
## 8. Något att se fram emot
Boka en middag, en konsert eller en helg bort. Skriv ett öppet datum på kortet, för nya sjuksköterskor arbetar ofta kvällar, nätter och helger.
## Vad ska man skriva på kortet?
- Grattis, sjuksköterska! Nu börjar det på riktigt.
- Tre år, många tentor och en examen. Vi är så stolta över dig.
- Du har alltid tagit hand om oss. Nu får fler samma tur.
- Må nattpassen vara lugna och kaffet varmt.
## Vanliga frågor
? Vad ska det stå på tavlan före legitimationen? | Sjuksköterskeexamen med ort och år stämmer från första dagen. Titeln legitimerad sjuksköterska passar när Socialstyrelsen har gett legitimationen.
? När tar sjuksköterskor examen? | Oftast i januari eller juni. Höstterminen slutar den 17 januari 2027 och vårterminen den 6 juni 2027.
? Passar presenterna andra i vården? | Ja. Examenstavlan finns med hjärta, hjärna, lungor, hand, tänder eller öga och passar även läkare, tandläkare och fysioterapeuter. Fler idéer finns under [examenspresent](c:examenspresent).
? Vad ger man en sjuksköterska som har jobbat länge? | En anatomisk plansch i stilen Samling med sex motiv och raden Tack för alla år, eller nattpassets molekyler till personalrummet.
>> c:present-till-sjukskoterska | Se alla tavlor till vården
## Källor
- [Socialstyrelsen: Basala hygienrutiner](https://www.socialstyrelsen.se/sv/kunskapsstod-och-regler/omraden/vardhygien/basala-hygienrutiner/)
- [Uppsala sjuksköterskehem: Beställ brosch](https://www.uu.se/institution/folkhalso-och-vardvetenskap/utbildning/uppsala-sjukskoterskehem/foreningen-uppsala-sjukskoterskehem/bestall-brosch)
- [Göteborgs universitet: Nationell klinisk slutexamination för sjuksköterskeexamen](https://www.gu.se/vardvetenskap-halsa/nationell-klinisk-slutexamination-for-sjukskoterskeexamen)
"""),
    da=dict(
        titel="Gave til sygeplejerske – 8 personlige idéer til den nyuddannede",
        seo="Gave til sygeplejerske – 8 idéer til dimissionen | Arthena",
        meta="Gave til en nyuddannet sygeplejerske? Otte idéer: eksamensplakat med navn, anatomisk plakat, broche, lommeur og korttekster. Og drop armbåndsuret.",
        ingress="Otte gaver til den nyuddannede sygeplejerske, fra plakaten med laurbærkrans til lommeuret, og hvad du kan skrive på kortet.",
        text="""
En god gave til en nyuddannet sygeplejerske er enten noget, der gemmer dagen, som en plakat med navn, uddannelse og dato, eller noget, der gør de første nattevagter lettere. Lad armbåndsuret ligge: på arbejdet skal hænder og underarme være fri for ure og smykker. Her er otte idéer og et par linjer til kortet. Alle plakater til sundhedsfagene finder du under [gave til sygeplejerske og læge](c:present-till-sjukskoterska).
## Hurtig guide: hvem giver hvad?
- Fra forældre eller partner: en eksamensplakat, en broche eller en oplevelse.
- Fra venner og medstuderende: nattevagtens molekyler, et lommeur eller gode strømper.
- Fra hele familien: ordentlige arbejdssko eller en større plakat med ramme.
- Fra vejlederen eller afdelingen: en anatomisk plakat med navn og årstal.
## 1. En eksamensplakat med laurbærkrans
På [eksamensplakaten](p:examenstavla) står navnet og uddannelsen under en krans i guld. I midten vælger du et hjerte, en hjerne, en hånd eller slet intet motiv, og nederst er der plads til din egen linje, for eksempel Med hjertet på rette sted.
Skriv Professionsbachelor i sygepleje med sted og måned. Autorisationen kommer først bagefter, så vent med titlen autoriseret sygeplejerske, til den er på plads.
!examen | Eksamensplakat i egetræsramme: laurbærkrans i guld om et hjerte, navnet Emma Berg og Professionsbachelor i sygepleje, Aarhus januar 2027
>> p:examenstavla | Design en eksamensplakat
## 2. En anatomisk plakat med navn
Den, der lige har været til eksamen i anatomi, ved, at Ventriculus sinister er venstre hjertekammer. På den [anatomiske plakat](p:anatomisk-plansch) peger tynde streger delene ud med navne på latin eller dansk. Vælg motiv efter arbejdspladsen: hjertet til hjerteafdelingen, lungerne til lungeambulatoriet og hånden til ortopædkirurgisk afdeling. Under motivet skriver du navnet og din egen linje.
!anatomi | Anatomisk plakat i egetræsramme: hjertet forfra med danske navne på delene og Emma Berg, Sygeplejerske, Aarhus 2027
>> p:anatomisk-plansch | Design en anatomisk plakat
## 3. En broche fra uddannelsen
Nogle uddannelsessteder har deres egen broche til sygeplejersker. Som regel bestiller sygeplejersken den selv og kan blive bedt om at vise sit bevis. I svenske Uppsala skal man for eksempel sende kopier af både eksamensbevis og autorisation. Giv derfor en kuvert med et løfte om, at du betaler, når det er tid.
## 4. Nattevagtens molekyler
Koffein, når vagten begynder, og melatonin, når den er slut. I stilarten Os to på [molekyleplakaten](p:molekyltavla) sætter du to molekyler side om side og skriver din egen linje under hvert af dem. Vil du gøre det enkelt, er koffein og linjen Men først kaffe nok.
!natt | Molekyleplakat i hvid ramme med overskriften Nattevagten: koffein klokken 23 og melatonin klokken 7
>> p:molekyltavla | Vælg molekyler
## 5. Studiebyen som kort eller stjernehimmel
Efter tre et halvt år er studiebyen blevet hjemme for mange. På en [kortplakat](p:karttavla) markerer du skolen, værelset eller hospitalet, hvor den første klinikperiode var. På [stjernehimmel-plakaten](p:stjarnhimmelsposter) tegnes himlen, som den så ud over byen på dimissionsdagen.
## 6. Et lommeur i stedet for et armbåndsur
Af hensyn til hygiejnen skal hænder og underarme være fri for armbåndsure og smykker. Et ur, der sættes fast på brystlommen, fungerer derimod fint, når pulsen skal tælles. Vælg et med sekundviser og en overflade, der kan tørres af.
## 7. Sko og strømper til lange vagter
En vagt er mange timer på benene. Giv et gavekort til ordentlige arbejdssko, for de skal prøves, og læg et par gode strømper ved, så der er noget at pakke op.
## 8. Noget at glæde sig til
Bestil en middag, en koncert eller en weekend væk. Skriv en åben dato på kortet, for nye sygeplejersker har ofte aften-, natte- og weekendvagter.
## Hvad skal man skrive på kortet?
- Tillykke, sygeplejerske! Nu begynder det for alvor.
- Tre et halvt år, mange eksaminer og ét mål nået. Vi er så stolte af dig.
- Du har altid passet på os. Nu får flere den samme glæde.
- Må nattevagterne være rolige og kaffen varm.
## Ofte stillede spørgsmål
? Hvad skal der stå på plakaten før autorisationen? | Professionsbachelor i sygepleje med sted og år passer fra første dag. Titlen autoriseret sygeplejerske hører til, når autorisationen er givet.
? Hvornår bliver sygeplejersker færdige? | De fleste hold dimitterer i januar eller juni.
? Passer gaverne også til andre i sundhedsvæsenet? | Ja. Eksamensplakaten fås med hjerte, hjerne, lunger, hånd, tænder eller øje og passer også til læger, tandlæger og fysioterapeuter. Flere idéer finder du under [eksamensgave](c:examenspresent).
? Hvad giver man en sygeplejerske, der har arbejdet længe? | En anatomisk plakat i stilarten Samling med seks motiver og linjen Tak for alle årene, eller nattevagtens molekyler til personalestuen.
>> c:present-till-sjukskoterska | Se alle plakater til sundhedsfagene
## Kilder
- [Socialstyrelsen i Sverige: Basala hygienrutiner (på svensk)](https://www.socialstyrelsen.se/sv/kunskapsstod-och-regler/omraden/vardhygien/basala-hygienrutiner/)
- [Uppsala sjuksköterskehem: Beställ brosch (på svensk)](https://www.uu.se/institution/folkhalso-och-vardvetenskap/utbildning/uppsala-sjukskoterskehem/foreningen-uppsala-sjukskoterskehem/bestall-brosch)
"""),
    de=dict(
        titel="Geschenk für eine Krankenschwester zum Examen – 8 persönliche Ideen",
        seo="Geschenk für Krankenschwester – 8 Ideen zum Examen | Arthena",
        meta="Geschenk für eine Krankenschwester zum Examen? Acht Ideen: Abschluss-Poster mit Namen, Anatomie-Poster, Brosche, Ansteckuhr und Texte für die Karte.",
        ingress="Acht Geschenke zum Pflegeexamen, vom Poster mit Lorbeerkranz bis zur Ansteckuhr, und was du auf die Karte schreiben kannst.",
        text="""
Ein gutes Geschenk für eine frisch examinierte Krankenschwester oder Pflegefachfrau hält entweder den Tag fest, wie ein Poster mit Name, Abschluss und Datum, oder es macht die ersten Nachtdienste leichter. Lass die Armbanduhr weg: In der Pflege sollen Hände und Unterarme frei von Uhren und Schmuck sein. Hier sind acht Ideen und ein paar Zeilen für die Karte. Alle Poster für Pflege und Medizin findest du unter [Geschenke für Krankenschwestern und Ärzte](c:present-till-sjukskoterska).
## Kurz gefasst: Wer schenkt was?
- Von Eltern oder Partner: ein Abschluss-Poster, die Brosche oder ein Erlebnis.
- Von Freunden und aus dem Kurs: die Moleküle der Nachtschicht, eine Ansteckuhr oder gute Socken.
- Von der ganzen Familie: ordentliche Arbeitsschuhe oder ein größeres Poster mit Rahmen.
- Von der Praxisanleitung oder der Station: ein Anatomie-Poster mit Name und Jahr.
## 1. Ein Abschluss-Poster mit Lorbeerkranz
Auf dem [Abschluss-Poster](p:examenstavla) stehen Name und Abschluss unter einem goldenen Kranz. In die Mitte setzt du ein Herz, ein Gehirn, eine Hand oder gar kein Motiv, und unten ist Platz für eine eigene Zeile, zum Beispiel Das Herz am rechten Fleck.
Schreib Pflegeexamen mit Ort und Monat. Die Berufsbezeichnung Pflegefachfrau oder Pflegefachmann darf man erst mit der Urkunde führen, also warte mit dem Titel, bis sie da ist.
!examen | Abschluss-Poster im Eichenrahmen: goldener Lorbeerkranz um ein Herz, der Name Hanna Berg und Pflegeexamen, Hamburg April 2027
>> p:examenstavla | Abschluss-Poster gestalten
## 2. Ein Anatomie-Poster mit Namen
Wer gerade für Anatomie gelernt hat, weiß, dass Ventriculus sinister die linke Herzkammer ist. Auf dem [Anatomie-Poster](p:anatomisk-plansch) zeigen feine Linien auf die einzelnen Teile, mit lateinischen oder deutschen Namen. Wähle das Motiv nach dem Arbeitsplatz: das Herz für die Kardiologie, die Lunge für die Pneumologie und die Hand für die Orthopädie. Unter das Motiv schreibst du den Namen und eine eigene Zeile.
!anatomi | Anatomie-Poster im Eichenrahmen: das Herz von vorn mit deutschen Namen und Hanna Berg, Pflegefachfrau, Hamburg 2027
>> p:anatomisk-plansch | Anatomie-Poster gestalten
## 3. Die Brosche der Schule
Manche Pflegeschulen und Schwesternschaften haben eine eigene Brosche. Meist bestellt man sie selbst und muss dafür das Zeugnis zeigen. Im schwedischen Uppsala sind zum Beispiel Kopien von Zeugnis und Berufszulassung nötig. Schenk deshalb einen Umschlag mit dem Versprechen, die Brosche zu bezahlen, wenn es so weit ist.
## 4. Die Moleküle der Nachtschicht
Koffein, wenn der Dienst beginnt, und Melatonin, wenn er vorbei ist. Im Stil Wir zwei stellst du auf dem [Molekül-Poster](p:molekyltavla) zwei Moleküle nebeneinander und schreibst unter jedes eine eigene Zeile. Einfacher geht es mit Koffein und der Zeile Aber zuerst Kaffee.
!natt | Molekül-Poster im weißen Rahmen mit der Überschrift Nachtdienst: Koffein um 21 Uhr und Melatonin um 7 Uhr
>> p:molekyltavla | Moleküle auswählen
## 5. Die Stadt der Ausbildung als Karte oder Sternenhimmel
Nach drei Jahren ist die Stadt der Ausbildung für viele ein Zuhause geworden. Auf einer [personalisierten Karte](p:karttavla) markierst du die Schule, das erste Zimmer oder das Krankenhaus des ersten Einsatzes. Die [Sternenkarte](p:stjarnhimmelsposter) zeigt den Himmel, wie er am Tag des Examens über der Stadt stand.
## 6. Eine Ansteckuhr statt einer Armbanduhr
Aus Hygienegründen sollen Hände und Unterarme frei von Armbanduhren und Schmuck sein. Eine Uhr zum Anstecken an den Kasack funktioniert dagegen gut, wenn der Puls gezählt werden soll. Achte auf einen Sekundenzeiger und eine Oberfläche, die sich abwischen lässt.
## 7. Schuhe und Socken für lange Dienste
Ein Dienst bedeutet viele Stunden auf den Beinen. Schenk einen Gutschein für gute Arbeitsschuhe, denn die müssen anprobiert werden, und leg ein Paar schöne Socken dazu, damit es etwas zum Auspacken gibt.
## 8. Etwas, worauf man sich freuen kann
Ein Abendessen, ein Konzert oder ein Wochenende außerhalb. Lass das Datum auf der Karte offen, denn neue Pflegekräfte arbeiten oft abends, nachts und am Wochenende.
## Was schreibt man auf die Karte?
- Glückwunsch zum Examen! Jetzt geht es richtig los.
- Drei Jahre, viele Prüfungen und ein Examen. Wir sind so stolz auf dich.
- Du hast dich immer um uns gekümmert. Jetzt haben noch mehr Menschen dieses Glück.
- Mögen die Nachtdienste ruhig sein und der Kaffee heiß.
## Häufige Fragen
? Was steht auf dem Poster, bevor die Urkunde da ist? | Pflegeexamen mit Ort und Jahr stimmt vom ersten Tag an. Die Berufsbezeichnung passt, sobald die Urkunde ausgestellt ist.
? Wann ist das Pflegeexamen? | Das hängt von der Schule ab. Viele Kurse enden im Frühjahr oder im Spätsommer.
? Passen die Geschenke auch zu anderen Berufen in der Medizin? | Ja. Das Abschluss-Poster gibt es mit Herz, Gehirn, Lunge, Hand, Zähnen oder Auge, also auch für Medizin, Zahnmedizin und Physiotherapie. Mehr Ideen findest du unter [Geschenke zum Studienabschluss](c:examenspresent).
? Was schenkt man einer Krankenschwester mit vielen Dienstjahren? | Ein Anatomie-Poster im Stil Sammlung mit sechs Motiven und der Zeile Danke für all die Jahre, oder die Moleküle der Nachtschicht für den Pausenraum.
>> c:present-till-sjukskoterska | Alle Poster für Pflege und Medizin ansehen
## Quellen
- [Socialstyrelsen in Schweden: Basala hygienrutiner (auf Schwedisch)](https://www.socialstyrelsen.se/sv/kunskapsstod-och-regler/omraden/vardhygien/basala-hygienrutiner/)
- [Uppsala sjuksköterskehem: Beställ brosch (auf Schwedisch)](https://www.uu.se/institution/folkhalso-och-vardvetenskap/utbildning/uppsala-sjukskoterskehem/foreningen-uppsala-sjukskoterskehem/bestall-brosch)
"""),
    fr=dict(
        titel="Cadeau infirmière – 8 idées personnelles pour fêter le diplôme",
        seo="Cadeau infirmière – 8 idées pour fêter le diplôme | Arthena",
        meta="Quel cadeau pour une infirmière diplômée ? Huit idées : affiche de diplôme à son nom, planche anatomique, broche, montre à épingler et mots pour la carte.",
        ingress="Huit cadeaux pour un diplôme d'infirmière, de l'affiche à couronne de laurier à la montre à épingler, et des idées de mots pour la carte.",
        text="""
Un bon cadeau pour une infirmière ou un infirmier qui vient d'être diplômé garde le souvenir du jour, comme une affiche avec le nom, le diplôme et la date, ou rend les premières nuits de travail plus douces. Évitez la montre-bracelet : dans les soins, les mains et les avant-bras doivent rester sans montre ni bijou. Voici huit idées et quelques lignes pour la carte. Toutes les affiches pour les métiers de la santé sont réunies dans [cadeau pour infirmière et médecin](c:present-till-sjukskoterska).
## En bref : qui offre quoi ?
- Les parents ou le conjoint : une affiche de diplôme, la broche ou une expérience à vivre.
- Les amis et la promotion : les molécules du service de nuit, une montre à épingler ou de bonnes chaussettes.
- Toute la famille : de vraies chaussures de travail ou une grande affiche encadrée.
- Le tuteur ou le service : une planche anatomique avec le nom et l'année.
## 1. Une affiche de diplôme avec couronne de laurier
Sur l'[affiche de diplôme](p:examenstavla), le nom et le diplôme s'inscrivent sous une couronne dorée. Au centre, vous placez un cœur, un cerveau, une main ou aucun motif, et en bas, une ligne vous attend, par exemple Le cœur à la bonne place.
Écrivez Diplôme d'État d'infirmière, ou d'infirmier, avec la ville et le mois. Attendez les résultats officiels avant de commander, pour que l'intitulé et la date soient exacts.
!examen | Affiche de diplôme dans un cadre en chêne : couronne de laurier dorée autour d'un cœur, Léa Martin, Diplôme d'État d'infirmière, Lyon juillet 2027
>> p:examenstavla | Créer une affiche de diplôme
## 2. Une planche anatomique à son nom
Après les examens d'anatomie, on sait que Ventriculus sinister est le ventricule gauche. Sur la [planche anatomique](p:anatomisk-plansch), de fins traits désignent chaque partie, avec les noms en latin ou en français. Choisissez le motif selon le service : le cœur pour la cardiologie, les poumons pour la pneumologie et la main pour l'orthopédie. Sous le motif, vous écrivez le nom et une ligne à vous.
!anatomi | Planche anatomique dans un cadre en chêne : le cœur de face légendé en français et Léa Martin, Infirmière, Lyon 2027
>> p:anatomisk-plansch | Créer une planche anatomique
## 3. La broche de l'école
Certaines écoles d'infirmières ont leur propre broche ou insigne. En général, la personne diplômée la commande elle-même et peut devoir présenter son diplôme. À Uppsala, en Suède, il faut par exemple envoyer une copie du diplôme et de l'autorisation d'exercer. Offrez donc une enveloppe avec la promesse de payer la broche le moment venu.
## 4. Les molécules du service de nuit
La caféine quand le service commence, la mélatonine quand il se termine. Dans le style Nous deux de l'[affiche molécule](p:molekyltavla), vous placez deux molécules côte à côte et écrivez une ligne sous chacune. Pour faire simple, la caféine et la ligne D'abord un café suffisent.
!natt | Affiche molécule dans un cadre blanc intitulée Service de nuit : la caféine à 21 heures et la mélatonine à 7 heures
>> p:molekyltavla | Choisir des molécules
## 5. La ville des études en carte ou en ciel étoilé
Après trois ans, la ville des études est devenue un chez-soi pour beaucoup. Sur une [carte personnalisée](p:karttavla), vous marquez l'école, la première chambre ou l'hôpital du premier stage. La [carte du ciel](p:stjarnhimmelsposter) montre le ciel tel qu'il était au-dessus de la ville le jour du diplôme.
## 6. Une montre à épingler plutôt qu'une montre-bracelet
Pour des raisons d'hygiène, les mains et les avant-bras doivent rester sans montre ni bijou. Une montre qui s'épingle à la blouse est en revanche pratique pour compter le pouls. Choisissez un modèle avec une trotteuse et une surface facile à essuyer.
## 7. Des chaussures et des chaussettes pour les longues journées
Un service, ce sont de longues heures debout. Offrez une carte cadeau pour de bonnes chaussures de travail, car elles s'essaient, et ajoutez une paire de belles chaussettes pour qu'il y ait quelque chose à ouvrir.
## 8. Quelque chose à attendre avec plaisir
Un dîner, un concert ou un week-end ailleurs. Laissez la date ouverte sur la carte, car les jeunes diplômés travaillent souvent le soir, la nuit et le week-end.
## Que peut-on écrire sur la carte ?
- Félicitations ! Maintenant, ça commence pour de vrai.
- Trois ans, beaucoup d'examens et un diplôme. Nous sommes si fiers de toi.
- Tu as toujours pris soin de nous. D'autres auront maintenant cette chance.
- Que tes nuits soient calmes et ton café bien chaud.
## Questions fréquentes
? Que faut-il écrire sur l'affiche ? | Diplôme d'État d'infirmière ou d'infirmier, avec la ville et l'année. Pour un cadeau plus personnel, remplacez la dernière ligne par une phrase à vous.
? Quand les infirmières reçoivent-elles leur diplôme ? | Pour la plupart des promotions, en juillet. Demandez la date des résultats avant de commander.
? Ces cadeaux conviennent-ils à d'autres métiers de la santé ? | Oui. L'affiche de diplôme existe avec un cœur, un cerveau, des poumons, une main, des dents ou un œil, et convient aussi aux médecins, aux dentistes et aux kinésithérapeutes. D'autres idées se trouvent dans [cadeau de fin d'études](c:examenspresent).
? Qu'offrir à une infirmière qui travaille depuis longtemps ? | Une planche anatomique dans le style Collection avec six motifs et la ligne Merci pour toutes ces années, ou les molécules du service de nuit pour la salle de pause.
>> c:present-till-sjukskoterska | Voir toutes les affiches pour les soignants
## Sources
- [Socialstyrelsen, Suède : Basala hygienrutiner (en suédois)](https://www.socialstyrelsen.se/sv/kunskapsstod-och-regler/omraden/vardhygien/basala-hygienrutiner/)
- [Uppsala sjuksköterskehem : Beställ brosch (en suédois)](https://www.uu.se/institution/folkhalso-och-vardvetenskap/utbildning/uppsala-sjukskoterskehem/foreningen-uppsala-sjukskoterskehem/bestall-brosch)
"""),
)
