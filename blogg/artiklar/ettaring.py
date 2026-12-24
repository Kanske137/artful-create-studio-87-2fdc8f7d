# Present till 1-åring. Går ut 28 december 2026 när Akram har läst den.
import json, os
B = json.load(open(os.path.join(os.path.dirname(__file__), "..", "bilder.json")))
A = dict(
    handle="present-till-1-aring", datum="2026-12-28T07:00:00+01:00", sprak=["sv", "fi", "da", "de", "fr"],
    taggar=["Barnrum", "Födelsedagspresent", "Namntavla", "Present till barn", "Presenttips"],
    top="namntavla-barn", relaterade=["namntavla-barn", "bokstavsposter", "fodelsetavla-1-1", "abc-tavla"],
    bild={"namn": B["namntavla-barn-1-huvudbild.jpg"], "bokstav": B["bokstavsposter-2-stilar.jpg"], "liten": B["fodelsetavla-1-1-1-huvudbild.jpg"],
          "hander": B["rontgentavla-6-benalder.jpg"], "abc": B["abc-tavla-1-huvudbild.jpg"]},
    bild_da={"abc": B["abc-plakat-med-navn.jpg"]}, bild_de={"abc": B["abc-poster-mit-namen.jpg"]}, bild_fr={"abc": B["affiche-alphabet-prenom.jpg"]},
    omslag=dict(fil="present-till-1-aring.jpg",
                sv="Tre tavlor på en hylla under en vimpelrad: barnet i verklig storlek, namnet Elsa med djur och bokstaven S",
                fi="Kolme taulua hyllyllä viirinauhan alla: vauva luonnollisessa koossa, nimi Elsa eläimineen ja kirjain S",
                da="Tre plakater på en hylde under en flagranke: barnet i naturlig størrelse, navnet Elsa med dyr og bogstavet S",
                de="Drei Bilder auf einem Regal unter einer Wimpelkette: das Baby in Originalgröße, der Name Elsa mit Tieren und der Buchstabe S",
                fr="Trois affiches sur une étagère sous une guirlande : le bébé grandeur nature, le prénom Elsa avec des animaux et la lettre S"),
    sv=dict(
        titel="Present till 1-åring – 9 idéer som håller längre än kalaset",
        seo="Present till 1-åring – 9 idéer som blir kvar | Arthena",
        meta="Present till 1-åring? Nio idéer till första födelsedagen: namntavla med djur, barnet i verklig storlek, pekböcker, lära-gå-vagn och vad du ska undvika.",
        ingress="Nio presenter till första födelsedagen, från pekboken till tavlan som hänger kvar, och vad du ska undvika till ett barn under tre år.",
        text="""
En bra present till en 1-åring är antingen något barnet vill göra om och om igen, som att bläddra i en pekbok eller riva ett torn, eller något som sparar den här tiden till senare. Många leksaker har barnet vuxit ur redan till nästa kalas, men en tavla med namnet hänger kvar. Här är nio idéer, från den lilla presenten till den som släkten går ihop om. Alla tavlor till de yngsta finns under [barnrumstavlor](c:barnrumstavlor).
## Snabbguide: vilken present passar?
- Från mor- och farföräldrar eller faddrar: något att spara, som en namntavla eller barnet i verklig storlek.
- Till kalaset, från vänner och grannar: en pekbok, klossar eller en bokstavsposter.
- Till barnet som har allt: något med namnet på, eller en stund tillsammans.
- När flera går ihop: en lära-gå-vagn eller en större tavla med ram.
## 1. En namntavla med djur
På [namntavlan](p:namntavla-barn) står barnets namn i illustrerade bokstäver under en regnbåge, med djur som sitter och kikar runt omkring. Du väljer bland nio djur, från nalle och kanin till dinosaurie, och sex mjuka färgtoner. I stilen Namnet med egenskaper får varje bokstav ett eget ord, så att Nils blir Nyfiken, Idérik, Lekfull och Snäll.
Mellan ett och två år börjar barn känna igen sig själva på bild, och några år senare är det roligt att leta efter bokstäverna i sitt eget namn.
!namn | Namntavla med djur i ekram: namnet Elsa i mönstrade bokstäver under en regnbåge
>> p:namntavla-barn | Designa en namntavla
## 2. Barnets första bokstav
En [bokstavsposter](p:bokstavsposter) passar när du vill ge något personligt men inte känner familjen så väl, eftersom förnamnet räcker. Bokstaven ritas stort, med ett djur bredvid och namnet under. I stilen Morgonsolen finns en rad för födelsedag, vikt och längd, och i Syskon får upp till fyra barn varsin bokstav på samma tavla.
!bokstav | Bokstavsposter med djur i sex stilar: Ängen, Morgonsolen, Regnbågen, Ballongerna, Urtiden och Syskon
>> p:bokstavsposter | Designa en bokstavsposter
## 3. Så liten var du: barnet i verklig storlek
Ett nyfött barn är omkring 50 cm långt, och på ettårsdagen har det ofta blivit 75–80 cm. Det glömmer man fort. På [födelsetavlan i skala 1:1](p:fodelsetavla-1-1) ritas barnet i exakt den längd det hade när det föddes, med namn, datum, klockslag och vikt.
Häng tavlan lågt och ta ett foto av barnet bredvid den varje födelsedag, så får familjen en tradition på köpet. Det enda du måste ta reda på är längden vid födseln.
!liten | Födelsetavla i skala 1:1: Alva, 51 cm, ritad i verklig storlek med namn, datum, vikt och längd
>> p:fodelsetavla-1-1 | Designa en födelsetavla i verklig storlek
## 4. Pekböcker och klossar
I ettårsåldern lär sig barn genom att göra samma sak om och om igen. Därför är enkla saker ofta roligast: böcker med korta texter och bilder att prata om, klossar att bygga torn av och en boll att rulla mot tornet. Välj hellre en bok med tjocka sidor som tål att tuggas på än tre tunna.
## 5. En lära-gå-vagn
Många barn tar sina första steg runt ettårsdagen, och då är en vagn att skjuta framför sig både stöd och leksak. Den är en bra present att gå ihop om. Fråga föräldrarna först, eftersom den tar plats och fler kan ha tänkt på samma sak.
## 6. Familjens händer
När ett barn föds syns inget av handlovens åtta ben på en röntgenbild, eftersom de fortfarande är brosk. Kring ettårsdagen syns vanligtvis två, och det tredje kommer vid två till tre års ålder. Därför ser en ettårings hand helt annorlunda ut än mammas och pappas.
[Röntgentavlan](p:rontgentavla) visar det. Varje hand ritas efter namn, ålder och kön, och ingen behöver röntgas. Välj stilen Familjens händer för upp till sex händer på samma tavla.
!hander | Röntgentavla med fem händer i växande ålder, från sex månader och ett år till vuxen, i vit ram
>> p:rontgentavla | Designa familjens händer
## 7. Första året i bilder
Ett [fotokollage](p:fotokollage) med tolv rutor räcker till en bild från varje månad, från BB till tårtan. Be föräldrarna, syskonen och mor- och farföräldrarna om varsin bild, så blir det en present även till dem som har varit med hela året.
## 8. En ABC-tavla att växa in i
På [ABC-tavlan](p:abc-tavla) är bokstäverna i barnets namn markerade i alfabetet, med Å, Ä och Ö sist. Nu är den en färgglad tavla med djur, och om några år hjälper den barnet att hitta sina egna bokstäver.
!abc | ABC-tavla i ekram: hela alfabetet med bokstäverna i namnet Maja markerade
>> p:abc-tavla | Designa en ABC-tavla
## 9. Ett brev till 18-årsdagen
Skriv ner hur barnet är just nu: vad som får det att skratta, vilka ord det kan och vem som var på kalaset. Lägg brevet i ett kuvert med datumet då det får öppnas och låt gästerna skriva varsin rad. Det kostar ingenting, och kuvertet går att fästa på baksidan av en inramad tavla.
## Vad ska man undvika?
Små barn undersöker det mesta med munnen. Köp inte leksaker med små lösa delar till barn under tre år, och lämna kvar allt med symbolen för 0–3 år överstruken. CE-märket ska finnas på leksaken eller förpackningen. Kontrollera också att batteriluckan är hel och sitter fast, för knappcellsbatterier kan ge svåra skador om de sväljs.
## Vanliga frågor
? Vad ger man en 1-åring som har allt? | Något som inte går att få dubbletter av: namnet på en tavla, familjens händer eller ett brev att öppna på 18-årsdagen.
? Hur stor tavla passar i barnrummet? | 30×40 cm räcker för en bokstav eller ett kort namn. Långa namn och hela alfabetet syns bättre i 50×70 cm. Våra ramar har plexiglas i stället för glas.
? Vad behöver jag veta om barnet? | Till en bokstavsposter räcker förnamnet. Till födelsetavlan i verklig storlek behöver du längden vid födseln, och till familjens händer namn och ålder.
? Kan tavlan skickas direkt till familjen? | Ja. Ange familjens namn och adress som leveransadress i kassan. Leveranstiden för ditt material står på produktsidan.
>> c:barnrumstavlor | Se alla tavlor till barnrummet
## Källor
- [1177: Barnets utveckling 1–2 år](https://www.1177.se/barn--gravid/sa-vaxer-och-utvecklas-barn/barnets-utveckling/barnets-utveckling-1-2-ar/)
- [Region Halland: Tillväxt, baskurs i barnhälsovård](https://vardgivare.regionhalland.se/app/uploads/2021/06/5.-Tillvaxt-BHV-baskurs-2020.pdf)
- [Radiopaedia: Ossification centres of the hand](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
- [EU-kommissionen: Tips om säkra leksaker](https://ec.europa.eu/docsroom/documents/6791/attachments/1/translations/sv/renditions/pdf)
- [Kemikalieinspektionen: Knappcellsbatterier](https://www.kemi.se/rad-till-privatpersoner/kemikalier-i-hemmet-och-pa-fritiden/knappcellsbatterier)
"""),
    fi=dict(
        titel="Lahja 1-vuotiaalle – 9 ideaa, jotka kestävät juhlia pidempään",
        seo="Lahja 1-vuotiaalle – 9 ideaa, jotka säilyvät | Arthena",
        meta="Lahja 1-vuotiaalle? Yhdeksän ideaa ensimmäiseen syntymäpäivään: nimijuliste eläimillä, vauva luonnollisessa koossa, taaperokärry ja mitä välttää.",
        ingress="Yhdeksän lahjaa ensimmäiseen syntymäpäivään, katselukirjasta tauluun, joka pysyy seinällä, ja mitä alle kolmivuotiaalle ei kannata ostaa.",
        text="""
Hyvä lahja 1-vuotiaalle on joko jotain, mitä lapsi haluaa tehdä yhä uudelleen, kuten katselukirjan selaaminen tai tornin kaataminen, tai jotain, mikä säilyttää tämän ajan myöhempää varten. Moni lelu käy liian helpoksi jo ennen seuraavia juhlia, mutta taulu, jossa on lapsen nimi, pysyy seinällä. Tässä on yhdeksän ideaa, pienestä lahjasta siihen, jonka suku hankkii yhdessä. Kaikki pienimpien taulut löytyvät sivulta [lastenhuoneen julisteet](c:barnrumstavlor).
## Pikaopas: mikä lahja sopii?
- Isovanhemmilta tai kummeilta: jotain säilytettävää, kuten nimijuliste tai vauva luonnollisessa koossa.
- Juhliin ystäviltä ja naapureilta: katselukirja, palikoita tai kirjainjuliste.
- Lapselle, jolla on jo kaikkea: jotain, missä on hänen nimensä, tai yhteistä aikaa.
- Kun lahjan antaa useampi: taaperokärry tai isompi taulu kehyksellä.
## 1. Nimijuliste eläimillä
[Nimijulisteessa](p:namntavla-barn) lapsen nimi on kuvitetuin kirjaimin sateenkaaren alla, ja eläimet istuvat ja kurkistelevat sen ympärillä. Valitset yhdeksästä eläimestä, nallesta ja pupusta dinosaurukseen, ja kuudesta pehmeästä sävystä. Tyylissä Nimi ja ominaisuudet jokainen kirjain saa oman sanan, jolloin Nils on Nokkela, Iloinen, Leikkisä ja Suloinen.
Yhden ja kahden vuoden iässä lapsi alkaa tunnistaa itsensä kuvasta, ja muutamaa vuotta myöhemmin on hauskaa etsiä oman nimen kirjaimia.
!namn | Nimijuliste eläimillä tammikehyksessä: nimi Elsa kuvioiduin kirjaimin sateenkaaren alla
>> p:namntavla-barn | Suunnittele nimijuliste
## 2. Lapsen etukirjain
[Kirjainjuliste](p:bokstavsposter) sopii, kun haluat antaa jotain henkilökohtaista mutta et tunne perhettä kovin hyvin, sillä etunimi riittää. Kirjain piirretään isona, vieressä on eläin ja alla nimi. Aamuaurinko-tyylissä on rivi syntymäpäivälle, painolle ja pituudelle, ja Sisarukset-tyylissä jopa neljä lasta saa oman kirjaimensa samaan julisteeseen.
!bokstav | Kirjainjulisteen kuusi tyyliä: eri kirjaimia, eläimiä ja värejä
>> p:bokstavsposter | Suunnittele kirjainjuliste
## 3. Näin pieni olit: vauva luonnollisessa koossa
Vastasyntynyt on noin 50 cm pitkä, ja ensimmäisenä syntymäpäivänään lapsi on usein jo 75–80 cm. Sen unohtaa nopeasti. [Syntymätaulussa mittakaavassa 1:1](p:fodelsetavla-1-1) vauva piirretään täsmälleen yhtä pitkäksi kuin hän oli syntyessään, ja mukana ovat nimi, päivämäärä, kellonaika ja paino.
Ripusta taulu matalalle ja ota lapsesta kuva sen vieressä joka syntymäpäivänä, niin perhe saa samalla perinteen. Ainoa asia, joka sinun pitää selvittää, on syntymäpituus.
!liten | Syntymätaulu mittakaavassa 1:1: Alva, 51 cm, luonnollisessa koossa nimen, päivämäärän, painon ja pituuden kanssa
>> p:fodelsetavla-1-1 | Suunnittele syntymätaulu luonnollisessa koossa
## 4. Katselukirjat ja palikat
Yksivuotias oppii tekemällä samaa asiaa yhä uudelleen. Siksi yksinkertaiset asiat ovat usein hauskimpia: kirjat, joissa on lyhyet tekstit ja kuvia juteltavaksi, palikat, joista rakentaa torni, ja pallo, jonka voi vierittää tornia päin. Valitse mieluummin yksi paksusivuinen kirja, joka kestää pureskelun, kuin kolme ohutta.
## 5. Taaperokärry
Moni lapsi ottaa ensiaskeleensa ensimmäisen syntymäpäivän tienoilla, ja silloin työnnettävä kärry on sekä tuki että lelu. Se sopii hyvin yhteiseksi lahjaksi. Kysy ensin vanhemmilta, sillä kärry vie tilaa ja joku muu on voinut ajatella samaa.
## 6. Perheen kädet
Kun lapsi syntyy, yksikään ranteen kahdeksasta luusta ei näy röntgenkuvassa, sillä ne ovat vielä rustoa. Ensimmäisen syntymäpäivän tienoilla niistä näkyy yleensä kaksi, ja kolmas ilmestyy kahden–kolmen vuoden iässä. Siksi yksivuotiaan käsi näyttää aivan erilaiselta kuin äidin ja isän.
[Röntgenjuliste](p:rontgentavla) näyttää eron. Jokainen käsi piirretään nimen, iän ja sukupuolen mukaan, eikä ketään tarvitse röntgenkuvata. Perheen kädet -tyylissä samaan julisteeseen mahtuu kuusi kättä.
!hander | Röntgenjuliste, jossa on viisi eri-ikäistä kättä puolen vuoden ja vuoden ikäisestä aikuiseen, valkoisessa kehyksessä
>> p:rontgentavla | Suunnittele perheen kädet
## 7. Ensimmäinen vuosi kuvina
Kahdentoista ruudun [valokuvakollaasiin](p:fotokollage) mahtuu kuva jokaiselta kuukaudelta, synnytyssairaalasta syntymäpäiväkakkuun. Pyydä vanhemmilta, sisaruksilta ja isovanhemmilta kultakin yksi kuva, niin lahja on myös niille, jotka ovat olleet mukana koko vuoden.
## 8. ABC-juliste, johon lapsi kasvaa
[ABC-julisteessa](p:abc-tavla) lapsen nimen kirjaimet on korostettu aakkosissa, ja Å, Ä ja Ö ovat lopussa. Nyt se on värikäs juliste eläimineen, ja muutaman vuoden kuluttua se auttaa lasta löytämään omat kirjaimensa.
!abc | ABC-juliste tammikehyksessä: koko aakkosto, jossa nimen Maja kirjaimet on korostettu
>> p:abc-tavla | Suunnittele ABC-juliste
## 9. Kirje 18-vuotispäivään
Kirjoita ylös, millainen lapsi on juuri nyt: mikä häntä naurattaa, mitä sanoja hän osaa ja ketkä olivat juhlissa. Laita kirje kuoreen, johon merkitset avauspäivän, ja anna vieraiden kirjoittaa kukin oma rivinsä. Se ei maksa mitään, ja kuoren voi kiinnittää kehystetyn taulun taakse.
## Mitä kannattaa välttää?
Pienet lapset tutkivat lähes kaikkea suullaan. Älä osta alle kolmivuotiaalle leluja, joissa on pieniä irtoavia osia, ja jätä kauppaan kaikki, missä on yliviivattu 0–3 vuoden merkki. CE-merkin pitää olla lelussa tai pakkauksessa. Tarkista myös, että paristokotelon kansi on ehjä ja tiukasti kiinni, sillä nappiparistot voivat nieltyinä aiheuttaa vakavia vammoja.
## Usein kysyttyä
? Mitä antaa 1-vuotiaalle, jolla on jo kaikkea? | Jotain, mitä ei voi saada tuplana: nimi taulussa, perheen kädet tai kirje, jonka saa avata 18-vuotispäivänä.
? Minkä kokoinen taulu sopii lastenhuoneeseen? | 30×40 cm riittää yhdelle kirjaimelle tai lyhyelle nimelle. Pitkät nimet ja koko aakkosto näkyvät paremmin koossa 50×70 cm. Kehyksissämme on lasin sijaan pleksilasi.
? Mitä lapsesta pitää tietää? | Kirjainjulisteeseen riittää etunimi. Luonnollisen kokoiseen syntymätauluun tarvitset syntymäpituuden ja perheen käsiin nimet ja iät.
? Voiko taulun lähettää suoraan perheelle? | Kyllä. Anna kassalla toimitusosoitteeksi perheen nimi ja osoite. Valitsemasi materiaalin toimitusaika näkyy tuotesivulla.
>> c:barnrumstavlor | Katso kaikki lastenhuoneen taulut
## Lähteet
- [1177: Barnets utveckling 1–2 år (ruotsiksi)](https://www.1177.se/barn--gravid/sa-vaxer-och-utvecklas-barn/barnets-utveckling/barnets-utveckling-1-2-ar/)
- [Region Halland: Tillväxt (ruotsiksi)](https://vardgivare.regionhalland.se/app/uploads/2021/06/5.-Tillvaxt-BHV-baskurs-2020.pdf)
- [Radiopaedia: Ossification centres of the hand (englanniksi)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
- [Euroopan komissio: Vinkkejä lelujen turvallisuudesta](https://ec.europa.eu/docsroom/documents/6791/attachments/1/translations/fi/renditions/pdf)
- [Ruotsin kemikaalivirasto: Button cell batteries (englanniksi)](https://kemi.se/4.7729c777174435792102e98.html)
"""),
    da=dict(
        titel="Gave til 1-årig – 9 idéer, der holder længere end fødselsdagen",
        seo="Gave til 1-årig – 9 idéer, der bliver | Arthena",
        meta="Gave til 1-årig? Ni idéer til den første fødselsdag: navneplakat med dyr, barnet i naturlig størrelse, pegebøger, gåvogn og hvad du skal undgå.",
        ingress="Ni gaver til den første fødselsdag, fra pegebogen til plakaten, der bliver hængende, og hvad du skal undgå til et barn under tre år.",
        text="""
En god gave til en 1-årig er enten noget, barnet vil gøre igen og igen, som at bladre i en pegebog eller vælte et tårn, eller noget, der gemmer denne tid til senere. Meget legetøj er barnet vokset fra allerede til næste fødselsdag, men en plakat med navnet bliver hængende. Her er ni idéer, fra den lille gave til den, familien går sammen om. Alle plakater til de mindste finder du under [plakater til børneværelset](c:barnrumstavlor).
## Hurtig guide: hvilken gave passer?
- Fra bedsteforældre eller faddere: noget at gemme, som en navneplakat eller barnet i naturlig størrelse.
- Til festen, fra venner og naboer: en pegebog, klodser eller en bogstavplakat.
- Til barnet, der har alt: noget med navnet på eller tid sammen.
- Når flere går sammen: en gåvogn eller en større plakat med ramme.
## 1. En navneplakat med dyr
På [navneplakaten](p:namntavla-barn) står barnets navn med illustrerede bogstaver under en regnbue, med dyr, der sidder og kigger frem omkring det. Du vælger mellem ni dyr, fra bamse og kanin til dinosaur, og seks bløde farvetoner. I stilen Navnet med egenskaber får hvert bogstav sit eget ord, så Nils bliver Nysgerrig, Idérig, Legesyg og Sød.
Mellem et og to år begynder børn at genkende sig selv på billeder, og nogle år senere er det sjovt at lede efter bogstaverne i sit eget navn.
!namn | Navneplakat med dyr i egetræsramme: navnet Elsa med mønstrede bogstaver under en regnbue
>> p:namntavla-barn | Design en navneplakat
## 2. Barnets forbogstav
En [bogstavplakat](p:bokstavsposter) passer, når du vil give noget personligt, men ikke kender familien så godt, for fornavnet er nok. Bogstavet tegnes stort, med et dyr ved siden af og navnet under. I stilen Morgensolen er der en linje til fødselsdag, vægt og længde, og i Søskende får op til fire børn hvert sit bogstav på samme plakat.
!bokstav | Bogstavplakatens seks stilarter med forskellige bogstaver, dyr og farver
>> p:bokstavsposter | Design en bogstavplakat
## 3. Så lille var du: barnet i naturlig størrelse
Et nyfødt barn er omkring 50 cm langt, og på etårsdagen er det ofte blevet 75–80 cm. Det glemmer man hurtigt. På [fødselsplakaten i 1:1](p:fodelsetavla-1-1) tegnes barnet i præcis den længde, det havde, da det blev født, med navn, dato, klokkeslæt og vægt.
Hæng plakaten lavt, og tag et billede af barnet ved siden af den hver fødselsdag, så får familien en tradition med i købet. Det eneste, du skal finde ud af, er længden ved fødslen.
!liten | Fødselsplakat i 1:1: Alva, 51 cm, tegnet i naturlig størrelse med navn, dato, vægt og længde
>> p:fodelsetavla-1-1 | Design en fødselsplakat i naturlig størrelse
## 4. Pegebøger og klodser
I etårsalderen lærer børn ved at gøre det samme igen og igen. Derfor er enkle ting ofte de sjoveste: bøger med korte tekster og billeder at snakke om, klodser at bygge tårne af og en bold at trille mod tårnet. Vælg hellere én bog med tykke sider, der kan holde til at blive tygget på, end tre tynde.
## 5. En gåvogn
Mange børn tager deres første skridt omkring etårsdagen, og så er en vogn at skubbe foran sig både støtte og legetøj. Den er en god gave at gå sammen om. Spørg forældrene først, for den fylder, og andre kan have fået samme idé.
## 6. Familiens hænder
Når et barn bliver født, kan man ikke se nogen af håndleddets otte knogler på et røntgenbillede, fordi de stadig er brusk. Omkring etårsdagen ses normalt to, og den tredje kommer i to- til treårsalderen. Derfor ser en etårigs hånd helt anderledes ud end mors og fars.
[Røntgenplakaten](p:rontgentavla) viser det. Hver hånd tegnes efter navn, alder og køn, og ingen skal røntgenfotograferes. Vælg stilen Familiens hænder til op til seks hænder på samme plakat.
!hander | Røntgenplakat med fem hænder i voksende alder, fra et halvt år og et år til voksen, i hvid ramme
>> p:rontgentavla | Design familiens hænder
## 7. Det første år i billeder
En [fotocollage](p:fotokollage) med tolv felter har plads til et billede fra hver måned, fra fødegangen til lagkagen. Bed forældrene, søskende og bedsteforældrene om et billede hver, så er det også en gave til dem, der har været med hele året.
## 8. En ABC-plakat at vokse med
På [ABC-plakaten](p:abc-tavla) er bogstaverne i barnets navn fremhævet i alfabetet, med Æ, Ø og Å til sidst. Nu er den en farverig plakat med dyr, og om nogle år hjælper den barnet med at finde sine egne bogstaver.
!abc | ABC-plakat i egetræsramme: hele alfabetet med bogstaverne i navnet Clara fremhævet
>> p:abc-tavla | Design en ABC-plakat
## 9. Et brev til 18-årsdagen
Skriv ned, hvordan barnet er lige nu: hvad der får det til at grine, hvilke ord det kan, og hvem der var med til festen. Læg brevet i en kuvert med datoen for, hvornår det må åbnes, og lad gæsterne skrive hver sin linje. Det koster ikke noget, og kuverten kan sættes fast bag på en indrammet plakat.
## Hvad skal man undgå?
Små børn undersøger det meste med munden. Køb ikke legetøj med små løse dele til børn under tre år, og lad alt med symbolet for 0–3 år med en streg over blive i butikken. CE-mærket skal være på legetøjet eller emballagen. Tjek også, at batterilåget er helt og sidder fast, for knapcellebatterier kan give alvorlige skader, hvis de sluges.
## Ofte stillede spørgsmål
? Hvad giver man en 1-årig, der har alt? | Noget, man ikke kan få to af: navnet på en plakat, familiens hænder eller et brev, der må åbnes på 18-årsdagen.
? Hvor stor en plakat passer på børneværelset? | 30×40 cm er nok til ét bogstav eller et kort navn. Lange navne og hele alfabetet ses bedre i 50×70 cm. Vores rammer har plexiglas i stedet for glas.
? Hvad skal jeg vide om barnet? | Til en bogstavplakat er fornavnet nok. Til fødselsplakaten i naturlig størrelse skal du bruge længden ved fødslen, og til familiens hænder navne og alder.
? Kan plakaten sendes direkte til familien? | Ja. Angiv familiens navn og adresse som leveringsadresse ved betaling. Leveringstiden for dit materiale står på produktsiden.
>> c:barnrumstavlor | Se alle plakater til børneværelset
## Kilder
- [1177: Barnets utveckling 1–2 år (på svensk)](https://www.1177.se/barn--gravid/sa-vaxer-och-utvecklas-barn/barnets-utveckling/barnets-utveckling-1-2-ar/)
- [Region Halland: Tillväxt (på svensk)](https://vardgivare.regionhalland.se/app/uploads/2021/06/5.-Tillvaxt-BHV-baskurs-2020.pdf)
- [Radiopaedia: Ossification centres of the hand (på engelsk)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
- [Forbrugerrådet Tænk: Sikkert legetøj](https://taenk.dk/test-og-forbrugerliv/boern/legetoej-saadan-traeffer-du-det-sikre-valg)
- [Kemikalieinspektionen: Button cell batteries (på engelsk)](https://kemi.se/4.7729c777174435792102e98.html)
"""),
    de=dict(
        titel="Geschenk zum 1. Geburtstag – 9 Ideen, die länger halten als die Feier",
        seo="Geschenk zum 1. Geburtstag – 9 Ideen, die bleiben | Arthena",
        meta="Geschenk zum 1. Geburtstag? Neun Ideen: Namensposter mit Tieren, das Baby in Originalgröße, Pappbilderbücher, Lauflernwagen und was du vermeiden solltest.",
        ingress="Neun Geschenke zum ersten Geburtstag, vom Pappbilderbuch bis zum Bild, das hängen bleibt, und was du für Kinder unter drei Jahren vermeiden solltest.",
        text="""
Ein gutes Geschenk zum 1. Geburtstag ist entweder etwas, das das Kind immer wieder tun möchte, wie in einem Bilderbuch blättern oder einen Turm umwerfen, oder etwas, das diese Zeit für später bewahrt. Vielem Spielzeug ist das Kind schon bis zur nächsten Feier entwachsen, aber ein Bild mit dem Namen bleibt hängen. Hier sind neun Ideen, vom kleinen Mitbringsel bis zum Geschenk, für das die Familie zusammenlegt. Alle Bilder für die Jüngsten findest du unter [Bilder fürs Kinderzimmer](c:barnrumstavlor).
## Kurz gefasst: Welches Geschenk passt?
- Von Großeltern oder Paten: etwas zum Aufheben, wie ein Namensposter oder das Baby in Originalgröße.
- Zur Feier, von Freunden und Nachbarn: ein Pappbilderbuch, Bauklötze oder ein Buchstabenposter.
- Für das Kind, das schon alles hat: etwas mit seinem Namen oder gemeinsame Zeit.
- Wenn mehrere zusammenlegen: ein Lauflernwagen oder ein größeres Bild mit Rahmen.
## 1. Ein Namensposter mit Tieren
Auf dem [Namensposter](p:namntavla-barn) steht der Name des Kindes in illustrierten Buchstaben unter einem Regenbogen, und rundherum sitzen Tiere und schauen hervor. Du wählst aus neun Tieren, vom Teddy über den Hasen bis zum Dinosaurier, und aus sechs sanften Farbtönen. Im Stil Name mit Eigenschaften bekommt jeder Buchstabe ein eigenes Wort, dann ist Nils Neugierig, Ideenreich, Lustig und Süß.
Zwischen einem und zwei Jahren beginnen Kinder, sich selbst auf Bildern zu erkennen, und ein paar Jahre später macht es Spaß, die Buchstaben des eigenen Namens zu suchen.
!namn | Namensposter mit Tieren im Eichenrahmen: der Name Elsa in gemusterten Buchstaben unter einem Regenbogen
>> p:namntavla-barn | Namensposter gestalten
## 2. Der Anfangsbuchstabe
Ein [Buchstabenposter](p:bokstavsposter) passt, wenn du etwas Persönliches schenken möchtest, die Familie aber nicht so gut kennst, denn der Vorname genügt. Der Buchstabe wird groß gezeichnet, mit einem Tier daneben und dem Namen darunter. Im Stil Morgensonne gibt es eine Zeile für Geburtstag, Gewicht und Größe, und im Stil Geschwister bekommen bis zu vier Kinder je einen Buchstaben auf demselben Poster.
!bokstav | Die sechs Stile des Buchstabenposters mit verschiedenen Buchstaben, Tieren und Farben
>> p:bokstavsposter | Buchstabenposter gestalten
## 3. So klein warst du: das Baby in Originalgröße
Ein Neugeborenes ist etwa 50 cm groß, und am ersten Geburtstag sind es oft schon 75–80 cm. Das vergisst man schnell. Auf dem [Geburtsposter im Maßstab 1:1](p:fodelsetavla-1-1) wird das Baby genau so groß gezeichnet, wie es bei der Geburt war, mit Name, Datum, Uhrzeit und Gewicht.
Häng das Poster niedrig auf und mach an jedem Geburtstag ein Foto vom Kind daneben, dann bekommt die Familie gleich eine Tradition dazu. Das Einzige, was du herausfinden musst, ist die Größe bei der Geburt.
!liten | Geburtsposter im Maßstab 1:1: Alva, 51 cm, in Originalgröße gezeichnet, mit Name, Datum, Gewicht und Größe
>> p:fodelsetavla-1-1 | Geburtsposter in Originalgröße gestalten
## 4. Pappbilderbücher und Bauklötze
Mit etwa einem Jahr lernen Kinder, indem sie dasselbe immer wieder tun. Deshalb machen einfache Dinge oft am meisten Spaß: Bücher mit kurzen Texten und Bildern, über die man reden kann, Bauklötze für Türme und ein Ball, der gegen den Turm rollt. Nimm lieber ein Buch mit dicken Seiten, das auch kleine Zähne aushält, als drei dünne.
## 5. Ein Lauflernwagen
Viele Kinder machen ihre ersten Schritte rund um den ersten Geburtstag, und dann ist ein Wagen zum Schieben Stütze und Spielzeug zugleich. Er ist ein gutes Gemeinschaftsgeschenk. Frag vorher die Eltern, denn er braucht Platz, und andere hatten vielleicht dieselbe Idee.
## 6. Die Hände der Familie
Bei der Geburt ist auf einem Röntgenbild keiner der acht Handwurzelknochen zu sehen, weil sie noch aus Knorpel bestehen. Rund um den ersten Geburtstag sind es meist zwei, und der dritte kommt mit zwei bis drei Jahren dazu. Deshalb sieht die Hand eines einjährigen Kindes ganz anders aus als die von Mama und Papa.
Das [Röntgenbild-Poster](p:rontgentavla) zeigt den Unterschied. Jede Hand wird nach Name, Alter und Geschlecht gezeichnet, und niemand muss geröntgt werden. Im Stil Die Hände der Familie passen bis zu sechs Hände auf ein Poster.
!hander | Röntgenbild-Poster mit fünf Händen, vom halben Jahr und einem Jahr bis zum Erwachsenen, im weißen Rahmen
>> p:rontgentavla | Die Hände der Familie gestalten
## 7. Das erste Jahr in Bildern
Eine [Fotocollage](p:fotokollage) mit zwölf Feldern hat Platz für ein Bild aus jedem Monat, vom Kreißsaal bis zur Geburtstagstorte. Bitte Eltern, Geschwister und Großeltern um je ein Bild, dann ist es auch ein Geschenk für alle, die das ganze Jahr dabei waren.
## 8. Ein ABC-Poster zum Hineinwachsen
Auf dem [ABC-Poster](p:abc-tavla) sind die Buchstaben des Namens im Alphabet hervorgehoben, mit Ä, Ö und Ü am Ende. Jetzt ist es ein buntes Poster mit Tieren, und in ein paar Jahren hilft es dem Kind, seine eigenen Buchstaben zu finden.
!abc | ABC-Poster im Eichenrahmen: das ganze Alphabet mit den hervorgehobenen Buchstaben des Namens Lea
>> p:abc-tavla | ABC-Poster gestalten
## 9. Ein Brief zum 18. Geburtstag
Schreib auf, wie das Kind gerade ist: worüber es lacht, welche Wörter es kann und wer bei der Feier dabei war. Steck den Brief in einen Umschlag mit dem Datum, an dem er geöffnet werden darf, und lass jeden Gast eine Zeile dazuschreiben. Das kostet nichts, und der Umschlag lässt sich auf der Rückseite eines gerahmten Bildes befestigen.
## Was sollte man vermeiden?
Kleine Kinder erkunden fast alles mit dem Mund. Kauf für Kinder unter drei Jahren kein Spielzeug mit kleinen losen Teilen, und lass alles liegen, auf dem das durchgestrichene Zeichen für 0–3 Jahre steht. Das CE-Zeichen gehört auf das Spielzeug oder die Verpackung. Prüf auch, ob das Batteriefach heil und fest verschlossen ist, denn verschluckte Knopfzellen können schwere Verletzungen verursachen.
## Häufige Fragen
? Was schenkt man einem einjährigen Kind, das schon alles hat? | Etwas, das es nicht doppelt geben kann: den Namen auf einem Bild, die Hände der Familie oder einen Brief, der am 18. Geburtstag geöffnet werden darf.
? Wie groß sollte ein Bild fürs Kinderzimmer sein? | 30×40 cm reichen für einen Buchstaben oder einen kurzen Namen. Lange Namen und das ganze Alphabet wirken in 50×70 cm besser. Unsere Rahmen haben Plexiglas statt Glas.
? Was muss ich über das Kind wissen? | Für ein Buchstabenposter genügt der Vorname. Für das Geburtsposter in Originalgröße brauchst du die Größe bei der Geburt und für die Hände der Familie Namen und Alter.
? Kann das Bild direkt an die Familie geschickt werden? | Ja. Gib an der Kasse Name und Adresse der Familie als Lieferadresse an. Die Lieferzeit für dein Material steht auf der Produktseite.
>> c:barnrumstavlor | Alle Bilder fürs Kinderzimmer ansehen
## Quellen
- [1177: Barnets utveckling 1–2 år (auf Schwedisch)](https://www.1177.se/barn--gravid/sa-vaxer-och-utvecklas-barn/barnets-utveckling/barnets-utveckling-1-2-ar/)
- [Region Halland: Tillväxt (auf Schwedisch)](https://vardgivare.regionhalland.se/app/uploads/2021/06/5.-Tillvaxt-BHV-baskurs-2020.pdf)
- [Radiopaedia: Ossification centres of the hand (auf Englisch)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
- [Verbraucherzentrale: Schadstoffarmes Spielzeug kaufen](https://www.verbraucherzentrale.de/wissen/umwelt-haushalt/spielzeug/plastikspielzeug-6911)
- [Bundesumweltministerium: Sicheres Spielzeug](https://www.bundesumweltministerium.de/pressemitteilung/sicheres-spielzeug-spielzeug-in-der-weihnachtszeit-verantwortungsvoll-verschenken)
"""),
    fr=dict(
        titel="Cadeau 1 an – 9 idées qui durent plus longtemps que la fête",
        seo="Cadeau 1 an – 9 idées pour un premier anniversaire | Arthena",
        meta="Quel cadeau pour un enfant de 1 an ? Neuf idées : affiche prénom avec animaux, bébé grandeur nature, imagier, chariot de marche et ce qu'il faut éviter.",
        ingress="Neuf cadeaux pour un premier anniversaire, de l'imagier à l'affiche qui reste au mur, et ce qu'il faut éviter pour un enfant de moins de trois ans.",
        text="""
Un bon cadeau pour un enfant de 1 an est soit quelque chose qu'il voudra refaire encore et encore, comme feuilleter un imagier ou renverser une tour, soit quelque chose qui garde ce moment pour plus tard. Beaucoup de jouets sont déjà dépassés à l'anniversaire suivant, mais une affiche avec le prénom reste au mur. Voici neuf idées, du petit cadeau à celui que la famille offre à plusieurs. Toutes les affiches pour les plus petits sont réunies dans [affiches pour chambre d'enfant](c:barnrumstavlor).
## En bref : quel cadeau choisir ?
- De la part des grands-parents, de la marraine ou du parrain : quelque chose à garder, comme une affiche prénom ou le bébé grandeur nature.
- Pour la fête, de la part des amis et des voisins : un imagier, des cubes ou une affiche initiale.
- Pour l'enfant qui a déjà tout : quelque chose à son prénom ou un moment ensemble.
- Pour un cadeau à plusieurs : un chariot de marche ou une grande affiche encadrée.
## 1. Une affiche prénom avec animaux
Sur l'[affiche prénom](p:namntavla-barn), le prénom s'écrit en lettres illustrées sous un arc-en-ciel, avec des animaux assis ou cachés tout autour. Vous choisissez parmi neuf animaux, du nounours et du lapin au dinosaure, et six tons doux. Dans le style Prénom et qualités, chaque lettre reçoit son propre mot : Nils devient Noble, Inoubliable, Libre et Sage.
Entre un et deux ans, les enfants commencent à se reconnaître en photo, et quelques années plus tard, il est amusant de chercher les lettres de son prénom.
!namn | Affiche prénom avec animaux dans un cadre en chêne : le prénom Elsa en lettres à motifs sous un arc-en-ciel
>> p:namntavla-barn | Créer une affiche prénom
## 2. L'initiale de l'enfant
Une [affiche initiale](p:bokstavsposter) convient quand vous voulez offrir quelque chose de personnel sans bien connaître la famille, car le prénom suffit. La lettre est dessinée en grand, avec un animal à côté et le prénom en dessous. Le style Soleil du matin a une ligne pour la date de naissance, le poids et la taille, et dans Frères et sœurs, jusqu'à quatre enfants ont chacun leur lettre sur la même affiche.
!bokstav | Les six styles de l'affiche initiale, avec des lettres, des animaux et des couleurs différents
>> p:bokstavsposter | Créer une affiche initiale
## 3. Tu étais si petit : le bébé grandeur nature
Un nouveau-né mesure environ 50 cm, et à son premier anniversaire, souvent déjà 75 à 80 cm. On l'oublie vite. Sur l'[affiche de naissance à l'échelle 1:1](p:fodelsetavla-1-1), le bébé est dessiné exactement à la taille qu'il avait à la naissance, avec le prénom, la date, l'heure et le poids.
Accrochez l'affiche assez bas et prenez une photo de l'enfant à côté à chaque anniversaire : la famille y gagne une tradition. La seule chose à demander est la taille à la naissance.
!liten | Affiche de naissance à l'échelle 1:1 : Alva, 51 cm, dessinée grandeur nature avec prénom, date, poids et taille
>> p:fodelsetavla-1-1 | Créer une affiche de naissance grandeur nature
## 4. Des imagiers et des cubes
Vers un an, les enfants apprennent en refaisant la même chose encore et encore. C'est pourquoi les objets simples amusent souvent le plus : des livres aux textes courts avec des images à commenter, des cubes pour construire des tours et une balle à faire rouler contre la tour. Mieux vaut un livre aux pages épaisses qui résiste aux petites dents que trois livres fins.
## 5. Un chariot de marche
Beaucoup d'enfants font leurs premiers pas autour de leur premier anniversaire, et un chariot à pousser est alors à la fois un appui et un jouet. C'est un bon cadeau à offrir à plusieurs. Demandez d'abord aux parents, car il prend de la place et d'autres ont pu avoir la même idée.
## 6. Les mains de la famille
À la naissance, aucun des huit os du poignet n'est visible sur une radiographie, car ils sont encore en cartilage. Vers le premier anniversaire, on en voit généralement deux, et le troisième apparaît entre deux et trois ans. La main d'un enfant de 1 an est donc très différente de celle de ses parents.
L'[affiche radiographie](p:rontgentavla) le montre. Chaque main est dessinée selon le prénom, l'âge et le sexe, et personne n'a besoin de passer une radio. Le style Les mains de la famille réunit jusqu'à six mains sur la même affiche.
!hander | Affiche radiographie avec cinq mains, de six mois et un an à l'âge adulte, dans un cadre blanc
>> p:rontgentavla | Créer les mains de la famille
## 7. La première année en images
Un [collage photo](p:fotokollage) de douze cases a la place pour une image de chaque mois, de la maternité au gâteau. Demandez une photo aux parents, aux frères et sœurs et aux grands-parents, et ce sera aussi un cadeau pour ceux qui ont suivi toute l'année.
## 8. Une affiche alphabet qui grandit avec l'enfant
Sur l'[affiche alphabet](p:abc-tavla), les lettres du prénom ressortent parmi les autres. Aujourd'hui, c'est une affiche colorée avec des animaux, et dans quelques années, elle aidera l'enfant à retrouver ses lettres.
!abc | Affiche alphabet dans un cadre en chêne : toutes les lettres, avec celles du prénom Chloé mises en valeur
>> p:abc-tavla | Créer une affiche alphabet
## 9. Une lettre pour ses 18 ans
Écrivez comment est l'enfant en ce moment : ce qui le fait rire, les mots qu'il connaît et qui était à la fête. Glissez la lettre dans une enveloppe avec la date d'ouverture et demandez à chaque invité d'ajouter une ligne. Cela ne coûte rien, et l'enveloppe peut se fixer au dos d'une affiche encadrée.
## Que faut-il éviter ?
Les jeunes enfants explorent presque tout avec la bouche. N'achetez pas de jouets avec de petits éléments détachables pour un enfant de moins de trois ans, et laissez en magasin tout ce qui porte le symbole 0–3 ans barré. Le marquage CE doit figurer sur le jouet ou l'emballage. Vérifiez aussi que le compartiment à piles est intact et bien fermé, car les piles boutons peuvent causer de graves blessures si elles sont avalées.
## Questions fréquentes
? Quel cadeau offrir à un enfant de 1 an qui a déjà tout ? | Quelque chose qu'il ne peut pas recevoir en double : son prénom sur une affiche, les mains de la famille ou une lettre à ouvrir à ses 18 ans.
? Quel format pour une chambre d'enfant ? | Le format 30×40 cm suffit pour une lettre ou un prénom court. Les prénoms longs et l'alphabet complet ressortent mieux en 50×70 cm. Nos cadres sont en plexiglas et non en verre.
? Que faut-il savoir sur l'enfant ? | Pour une affiche initiale, le prénom suffit. Pour l'affiche de naissance grandeur nature, il faut la taille à la naissance, et pour les mains de la famille, les prénoms et les âges.
? L'affiche peut-elle être envoyée directement à la famille ? | Oui. Indiquez le nom et l'adresse de la famille comme adresse de livraison au moment du paiement. Le délai de livraison de votre support est indiqué sur la page du produit.
>> c:barnrumstavlor | Voir toutes les affiches pour chambre d'enfant
## Sources
- [1177 : Barnets utveckling 1–2 år (en suédois)](https://www.1177.se/barn--gravid/sa-vaxer-och-utvecklas-barn/barnets-utveckling/barnets-utveckling-1-2-ar/)
- [Region Halland : Tillväxt (en suédois)](https://vardgivare.regionhalland.se/app/uploads/2021/06/5.-Tillvaxt-BHV-baskurs-2020.pdf)
- [Radiopaedia : Ossification centres of the hand (en anglais)](https://radiopaedia.org/articles/ossification-centres-of-the-hand)
- [DGCCRF : Sécurité des jouets](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques-et-les-faq/securite-des-jouets-optez-pour-un-produit-adapte-lage-de)
- [DGCCRF : Jouets électriques, pensez d'abord à la sécurité](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/jouets-electriques-pensez-dabord-la-securite)
"""),
)
