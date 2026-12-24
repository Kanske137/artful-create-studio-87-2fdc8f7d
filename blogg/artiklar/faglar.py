# Fåglar vid fågelbordet. Bokad till 4 januari 2027.
import json, os
B = json.load(open(os.path.join(os.path.dirname(__file__), "..", "bilder.json")))
G = "fagelplansch?fagel="
A = dict(
    handle="faglar-vid-fagelbordet", datum="2027-01-04T07:00:00+01:00", sprak=["sv", "fi", "da"],
    taggar=["Djur och natur", "Fågelplansch", "Fåglar", "Vinter"],
    top="fagelplansch", relaterade=["fagelplansch", "faktaplansch", "uggla-tavla", "ekorre-tavla"],
    bild={"mesar": B["mesar-vid-fagelbordet.jpg"], "finkar": B["finkar-vid-fagelbordet.jpg"], "sparvar": B["sparvar-vid-fagelbordet.jpg"],
          "trastar": B["koltrast-rodhake-vid-fagelbordet.jpg"], "tavla": B["fagelplansch-1-huvudbild.jpg"], "_breda": ["mesar", "finkar", "sparvar", "trastar"]},
    bild_fi={"mesar": B["tiaiset-lintulaudalla.jpg"], "finkar": B["peipot-lintulaudalla.jpg"], "sparvar": B["varpuset-lintulaudalla.jpg"], "trastar": B["mustarastas-punarinta-lintulaudalla.jpg"]},
    bild_da={"mesar": B["mejser-ved-foderbraettet.jpg"], "finkar": B["finker-ved-foderbraettet.jpg"], "sparvar": B["spurve-ved-foderbraettet.jpg"], "trastar": B["solsort-rodhals-ved-foderbraettet.jpg"]},
    omslag=dict(fil="faglar-vid-fagelbordet.jpg",
                sv="Tre fågelplanscher i ram: Svenska fåglar, Fåglarna vid Lindgården och familjen Lind på en gren",
                fi="Kolme kehystettyä lintujulistetta: koulutaulu, kotipihan linnut ja perhe oksalla",
                da="Tre fugleplakater i ramme: skoleplanche, fuglene ved huset og familien på grenen"),
    sv=dict(
        titel="Fåglar vid fågelbordet – 18 vanliga vinterfåglar med bild",
        seo="Fåglar vid fågelbordet – 18 vinterfåglar med bild | Arthena",
        meta="Vilka fåglar kommer till fågelbordet? 18 småfåglar med bild och kännetecken, från talgoxe till sidensvans, vad de äter och när du räknar dem 2027.",
        ingress="Arton småfåglar med bild och kännetecken, vad de äter, när du ska mata och hur du räknar dem i januari.",
        text=f"""
Vanligast vid fågelbordet är talgoxe, blåmes, pilfink, koltrast och domherre. De flesta känner du igen på huvudet: svart huvud, vita kinder och gul mage är en talgoxe, blå hjässa en blåmes och brun hjässa en pilfink. Här är 18 småfåglar med bild, vad de äter och när du ska mata. Fåglarna vid ert eget hus kan du samla på en [fågelplansch](p:fagelplansch).
## Vilka fåglar är vanligast vid fågelbordet?
Varje vinter räknar svenskarna fåglarna utanför fönstret i Vinterfåglar inpå knuten. I januari 2026 kom 19 400 rapporter in, och ordningen blev talgoxe, blåmes, pilfink, koltrast, domherre, gulsparv, skata, grönfink, kaja och gråsparv. Talgoxen har varit etta alla 21 år. Koltrasten hade sitt högsta snitt någonsin, medan grönfinken har minskat kraftigt.
## Mesar och nötväcka
!mesar | Talgoxe, blåmes, svartmes, tofsmes, stjärtmes och nötväcka, ritade med namn på svenska och latin
- Talgoxe: störst av mesarna, med svart huvud, vita kinder och en svart rand längs den gula magen.
- Blåmes: blå hjässa, vitt ansikte med ett svart streck genom ögat och gul mage.
- Svartmes: mindre än talgoxen, utan gult och med en vit fläck i nacken.
- Tofsmes: spräcklig tofs på huvudet. Den bor i barrskog och syns mest vid fågelbord nära skogen.
- Stjärtmes: en liten rund kropp med en stjärt som är längre än kroppen. Den kommer ofta i flock.
- Nötväcka: blågrå rygg och svart ögonstreck. Den klättrar gärna nedför stammen med huvudet först.
## Domherre och andra finkar
!finkar | Domherre, grönfink, bofink och steglits, ritade med namn på svenska och latin
- Domherre: svart hätta och kraftig näbb. Hanen har rött bröst, honans är gråbrunt.
- Grönfink: grön med gula kanter på vingar och stjärt.
- Bofink: två vita vingband. Hanen har blågrå hjässa och rödbrunt bröst. De flesta flyttar söderut, men några stannar.
- Steglits: rött ansikte och ett brett gult band på svarta vingar. Den har blivit vanligare vid fågelborden.
## Pilfink, gråsparv och gulsparv
!sparvar | Pilfink, gråsparv och gulsparv, ritade med namn på svenska och latin
- Pilfink: brun hjässa och en svart fläck på den vita kinden. Hane och hona ser likadana ut.
- Gråsparv: hanen har grå hjässa och svart haklapp, honan är brunspräcklig utan svart.
- Gulsparv: gult huvud och längre stjärt än de andra två. Den letar helst mat på marken.
## Koltrast, rödhake, gärdsmyg, sidensvans och skata
!trastar | Koltrast, rödhake, gärdsmyg, sidensvans och skata, ritade med namn på svenska och latin
- Koltrast: hanen är svart med gul näbb, honan mörkbrun.
- Rödhake: orange ansikte och bröst. Den kommer oftast ensam och äter på marken.
- Gärdsmyg: liten och brun med stjärten rakt upp. Den letar insekter i rishögar och kommer sällan fram till fröna.
- Sidensvans: tofs och gul stjärtspets. Flockarna drar efter rönnbär och äpplen.
- Skata: svartvit med lång, glänsande stjärt.
## Vad äter fåglarna?
- Mesar och nötväcka: talgbollar, solrosfrön, hampfrön och osaltade jordnötter.
- Finkar och sparvar: solrosfrön. Gulsparven tar gärna havre, men domherren är inte så förtjust i det.
- Rödhake: hackade jordnötter, fett och skalade solrosfrön på marken.
- Koltrast och sidensvans: äpplen.
- Lägg inte ut avokado, saffran eller vitt bröd.
## När ska man mata småfåglar?
BirdLife Sverige gav nya råd i november 2026. Mata med frön, jordnötter, talg och äpplen från november till april, och gör uppehåll med frön och nötter under den varma delen av året. Lägg ut så mycket som går åt på en till två dagar. En fröautomat är bättre än ett öppet fågelbord, och det ska hållas rent så att sjukdomar inte sprids.
## Räkna fåglarna 29 januari–1 februari
Nästa Vinterfåglar inpå knuten är 29 januari–1 februari 2027. Titta på fågelbordet en stund och skriv upp det högsta antalet du ser samtidigt av varje art, så räknas ingen fågel två gånger. Rapportera på vinterfaglar.se eller i appen Vinterfåglar.
## Fåglarna vid ert hus på en tavla
På [fågelplanschen](p:fagelplansch) väljer du bland 20 fåglar, och alla arton ovan finns med. Stilen Fåglarna vid vårt hus visar upp till sex fåglar med namn och latin under en egen rubrik, till exempel Våra vintergäster. I Familjen på grenen får var och en i familjen en egen fågel med sitt namn under, och barnen får mindre fåglar.
Börja med din favorit, till exempel [domherren](p:{G}domherre), [rödhaken](p:{G}rodhake) eller [talgoxen](p:{G}talgoxe). Vill du ha en enda art med fakta finns [faktaplanschen](p:faktaplansch), och fler djur hittar du under [djurtavlor](c:djurtavlor).
!tavla | Fågelplansch i ram med talgoxe, blåmes, domherre och rödhake under rubriken Fåglarna vid Lindgården
>> p:fagelplansch | Välj era fåglar
## Vanliga frågor
? Vilken fågel är vanligast vid fågelbordet? | Talgoxen. Den har legat etta alla 21 år i Vinterfåglar inpå knuten, följd av blåmes och pilfink 2026.
? Hur ser man skillnad på pilfink och gråsparv? | Titta på huvudet. Pilfinken har brun hjässa och en svart fläck på kinden. Gråsparvens hane har grå hjässa, och honan saknar både fläck och svart haklapp.
? Hur skiljer man på talgoxe och blåmes? | Talgoxen är större och har svart huvud och en svart rand på magen. Blåmesen har blå hjässa och ett svart streck genom ögat.
? Kan man ge fåglar bröd? | Inte vitt bröd. Frön, osaltade jordnötter, talg och äpplen är bättre.
## Källor
- [BirdLife Sverige: Vinterns fåglar är här, snart är det dags att räkna dem](https://via.tt.se/pressmeddelande/4699114/vinterns-faglar-ar-har-snart-ar-det-dags-att-rakna-dem?publisherId=3237235)
- [BirdLife Sverige: Rapport om Vinterfåglar inpå knuten 2026](https://cdn.birdlife.se/wp-content/uploads/2026/02/VIKrapport2026.pdf)
- [BirdLife Sverige: Nya råd om fågelmatning, mata med omtanke](https://via.tt.se/pressmeddelande/4627411/nya-rad-om-fagelmatning-mata-med-omtanke?publisherId=3237235)
- [TV4: Så hjälper du småfåglarna genom vintern](https://www.tv4.se/artikel/55Zmlv0zci0NrCfmMmM000/sa-hjaelper-du-smafaglarna-genom-vintern-genom-raett-mat)
- [Sveriges Radio: artikel om mat till småfåglar](https://sverigesradio.se/artikel/6621947)
"""),
    fi=dict(
        titel="Lintulaudan linnut – 18 yleistä talvilintua kuvineen",
        seo="Lintulaudan linnut – 18 talvilintua kuvineen | Arthena",
        meta="Mitä lintuja lintulaudalla käy? 18 pikkulintua kuvineen ja tuntomerkkeineen talitiaisesta tilheen, mitä ne syövät ja miten linnut lasketaan tammikuussa.",
        ingress="Kahdeksantoista pikkulintua kuvineen ja tuntomerkkeineen, mitä ne syövät, milloin niitä kannattaa ruokkia ja miten ne lasketaan tammikuussa.",
        text=f"""
Lintulaudan yleisimmät linnut ovat talitiainen ja sinitiainen. Useimmat vieraat tunnistat päästä: musta pää, valkoiset posket ja keltainen vatsa kuuluvat talitiaiselle, sininen päälaki sinitiaiselle ja ruskea päälaki pikkuvarpuselle. Tässä on 18 pikkulintua kuvineen, mitä ne syövät ja milloin niitä kannattaa ruokkia. Oman pihan linnut voit koota [lintujulisteeseen](p:fagelplansch).
## Mitkä linnut ovat lintulaudalla yleisimpiä?
Suomalaiset laskevat pihojensa linnut joka tammikuu Pihabongauksessa. Sen tuloksissa talitiainen on ollut 94 prosentissa pihoista, sinitiainen 88 prosentissa ja harakka 62 prosentissa. Ruotsin vastaavassa laskennassa tammikuussa 2026 järjestys oli talitiainen, sinitiainen, pikkuvarpunen, mustarastas ja punatulkku, ja talitiainen on ollut siellä ykkönen kaikkina 21 vuotena.
## Tiaiset ja pähkinänakkeli
!mesar | Talitiainen, sinitiainen, kuusitiainen, töyhtötiainen, pyrstötiainen ja pähkinänakkeli piirrettyinä, nimet suomeksi ja latinaksi
- Talitiainen: tiaisista suurin, pää on musta, posket valkoiset ja keltaisella vatsalla on musta juova.
- Sinitiainen: sininen päälaki, valkoinen naama, musta juova silmän kohdalla ja keltainen vatsa.
- Kuusitiainen: talitiaista pienempi, ei lainkaan keltaista, ja niskassa on valkoinen laikku.
- Töyhtötiainen: kirjava töyhtö päässä. Se elää havumetsässä ja käy eniten metsän lähellä olevilla ruokintapaikoilla.
- Pyrstötiainen: pieni pyöreä vartalo ja pyrstö, joka on vartaloa pidempi. Se liikkuu usein parvessa.
- Pähkinänakkeli: siniharmaa selkä ja musta silmäjuova. Se kiipeää puunrunkoa alaspäin pää edellä.
## Punatulkku ja muut peipot
!finkar | Punatulkku, viherpeippo, peippo ja tikli piirrettyinä, nimet suomeksi ja latinaksi
- Punatulkku: musta päälaki ja tukeva nokka. Koiraan rinta on punainen, naaraan harmaanruskea.
- Viherpeippo: vihreä, ja siipien ja pyrstön reunat ovat keltaiset.
- Peippo: kaksi valkoista siipijuovaa. Koiraalla on siniharmaa päälaki ja punaruskea rinta. Useimmat muuttavat etelään, mutta muutama jää.
- Tikli: punainen naama ja leveä keltainen juova mustissa siivissä. Ruotsin laskennassa se on yleistynyt.
## Pikkuvarpunen, varpunen ja keltasirkku
!sparvar | Pikkuvarpunen, varpunen ja keltasirkku piirrettyinä, nimet suomeksi ja latinaksi
- Pikkuvarpunen: ruskea päälaki ja musta laikku valkoisella poskella. Koiras ja naaras ovat samannäköisiä.
- Varpunen: koiraalla on harmaa päälaki ja musta kurkkulappu, naaras on ruskeankirjava ilman mustaa.
- Keltasirkku: keltainen pää ja pidempi pyrstö kuin kahdella muulla. Se etsii ruokansa mieluiten maasta.
## Mustarastas, punarinta, peukaloinen, tilhi ja harakka
!trastar | Mustarastas, punarinta, peukaloinen, tilhi ja harakka piirrettyinä, nimet suomeksi ja latinaksi
- Mustarastas: koiras on musta ja keltanokkainen, naaras tummanruskea.
- Punarinta: oranssi naama ja rinta. Se tulee yleensä yksin ja syö maassa.
- Peukaloinen: pieni ja ruskea, pyrstö pystyssä. Se etsii hyönteisiä risukasoista ja käy harvoin siemenillä.
- Tilhi: töyhtö ja keltainen pyrstön kärki. Parvet liikkuvat pihlajanmarjojen ja omenoiden perässä.
- Harakka: mustavalkoinen, ja pyrstö on pitkä ja kiiltävä.
## Mitä linnut syövät?
- Tiaiset ja pähkinänakkeli: talipalloja, auringonkukansiemeniä, hampunsiemeniä ja suolaamattomia maapähkinöitä.
- Peipot ja varpuset: auringonkukansiemeniä. Keltasirkku syö mielellään kauraa, mutta punatulkku ei siitä juuri välitä.
- Punarinta: maapähkinärouhetta, rasvaa ja kuorittuja auringonkukansiemeniä maasta.
- Mustarastas ja tilhi: omenoita.
- Älä tarjoa avokadoa, sahramia tai valkoista leipää.
## Milloin pikkulintuja kannattaa ruokkia?
Ruotsin BirdLife uudisti ohjeensa marraskuussa 2026. Niiden mukaan siemeniä, maapähkinöitä, talia ja omenoita tarjotaan marraskuusta huhtikuuhun, ja lämpimään aikaan siemenistä ja pähkinöistä pidetään taukoa. Laita esille sen verran kuin kuluu yhdessä tai kahdessa päivässä. Siemenautomaatti on parempi kuin avoin lintulauta, ja ruokintapaikka pidetään puhtaana, jotta taudit eivät leviä.
## Laske linnut tammikuun viimeisenä viikonloppuna
Pihabongaus järjestetään tammikuun viimeisenä viikonloppuna. Katsele pihaa jonkin aikaa ja merkitse muistiin kunkin lajin suurin määrä, jonka näet yhtä aikaa, niin yhtäkään lintua ei lasketa kahdesti. Päivät, ohjeet ja ilmoituslomake löytyvät osoitteesta pihabongaus.fi.
## Oman pihan linnut tauluksi
[Lintujulisteeseen](p:fagelplansch) valitset linnut 20 lajista, ja kaikki yllä olevat 18 ovat mukana. Kotipihan linnut -tyyli näyttää enintään kuusi lintua nimineen ja tieteellisine nimineen oman otsikon alla, esimerkiksi Talvivieraamme. Perhe oksalla -tyylissä jokainen saa oman lintunsa, jonka alla on nimi, ja lapset saavat pienemmät linnut.
Aloita suosikistasi, esimerkiksi [punatulkusta](p:{G}domherre), [punarinnasta](p:{G}rodhake) tai [talitiaisesta](p:{G}talgoxe). Yhdestä lajista faktoineen saat [faktajulisteen](p:faktaplansch), ja lisää eläimiä löydät sivulta [eläinjulisteet](c:djurtavlor).
!tavla | Kehystetty lintujuliste, jossa talitiainen, sinitiainen, punatulkku ja punarinta oman otsikon alla
>> p:fagelplansch | Valitse linnut
## Usein kysyttyä
? Mikä on lintulaudan yleisin lintu? | Talitiainen. Pihabongauksessa se on nähty 94 prosentissa pihoista, ja Ruotsin laskennassa se on ollut ykkönen 21 vuotta.
? Miten pikkuvarpusen erottaa varpusesta? | Katso päätä. Pikkuvarpusella on ruskea päälaki ja musta laikku poskella. Varpuskoiraalla on harmaa päälaki, ja naaraalta puuttuvat sekä laikku että musta kurkkulappu.
? Miten talitiaisen erottaa sinitiaisesta? | Talitiainen on suurempi, sen pää on musta ja vatsalla on musta juova. Sinitiaisella on sininen päälaki ja musta juova silmän kohdalla.
? Voiko linnuille antaa leipää? | Ei valkoista leipää. Siemenet, suolaamattomat maapähkinät, tali ja omenat ovat parempia.
## Lähteet
- [Pihabongaus](https://pihabongaus.fi)
- [Kansan Uutiset: Pihabongauksessa havaittiin vähän marjalintuja](https://ku.fi/artikkeli/3110158-pihabongauksessa-havaittiin-vahan-marjalintuja)
- [BirdLife Sverige: Vinterfåglar inpå knuten 2026 (ruotsiksi)](https://cdn.birdlife.se/wp-content/uploads/2026/02/VIKrapport2026.pdf)
- [BirdLife Sverige: Nya råd om fågelmatning (ruotsiksi)](https://via.tt.se/pressmeddelande/4627411/nya-rad-om-fagelmatning-mata-med-omtanke?publisherId=3237235)
- [TV4: Så hjälper du småfåglarna genom vintern (ruotsiksi)](https://www.tv4.se/artikel/55Zmlv0zci0NrCfmMmM000/sa-hjaelper-du-smafaglarna-genom-vintern-genom-raett-mat)
"""),
    da=dict(
        titel="Fugle ved foderbrættet – 18 almindelige vinterfugle med billeder",
        seo="Fugle ved foderbrættet – 18 fugle med billeder | Arthena",
        meta="Hvilke fugle kommer til foderbrættet? 18 småfugle med billeder og kendetegn, fra solsort og musvit til silkehale, hvad de spiser, og hvornår du fodrer.",
        ingress="Atten småfugle med billeder og kendetegn, hvad de spiser, hvornår du skal fodre, og hvordan du tæller dem.",
        text=f"""
Ved danske foderbrætter ser man oftest solsort, musvit, blåmejse og skovspurv om vinteren. De fleste fugle kender du på hovedet: sort hoved, hvide kinder og gul bug er en musvit, blå isse en blåmejse og brun isse en skovspurv. Her er 18 småfugle med billeder, hvad de spiser, og hvornår du skal fodre. Fuglene ved jeres eget hus kan du samle på en [fugleplakat](p:fagelplansch).
## Hvilke fugle er mest almindelige ved foderbrættet?
Dansk Ornitologisk Forening talte fuglene i omkring 16.900 haver i fem vintre fra 2007 til 2011. Der var solsort i 90 procent af haverne, musvit i 86, blåmejse i 72 og skovspurv i 69, og derefter kom bogfinke, rødhals, grønirisk, ringdue, husskade og gråspurv. Skovspurven var den, der kom flest af ad gangen. I den svenske vintertælling har musvitten ligget nummer ét alle 21 år.
## Mejser og spætmejse
!mesar | Musvit, blåmejse, sortmejse, topmejse, halemejse og spætmejse, tegnet med navne på dansk og latin
- Musvit: den største af mejserne, med sort hoved, hvide kinder og en sort stribe ned ad den gule bug.
- Blåmejse: blå isse, hvidt ansigt med en sort streg gennem øjet og gul bug.
- Sortmejse: mindre end musvitten, uden gult og med en hvid plet i nakken.
- Topmejse: spraglet top på hovedet. Den lever i nåleskov og ses mest ved foderbrætter tæt på skoven.
- Halemejse: en lille rund krop med en hale, der er længere end kroppen. Den kommer ofte i flok.
- Spætmejse: blågrå ryg og sort øjenstribe. Den klatrer gerne ned ad stammen med hovedet først.
## Dompap og andre finker
!finkar | Dompap, grønirisk, bogfinke og stillits, tegnet med navne på dansk og latin
- Dompap: sort hætte og kraftigt næb. Hannen har rødt bryst, hunnens er gråbrunt.
- Grønirisk: grøn med gule kanter på vinger og hale.
- Bogfinke: to hvide vingebånd. Hannen har blågrå isse og rødbrunt bryst. Den var i mere end hver anden have i tællingerne.
- Stillits: rødt ansigt og et bredt gult bånd på de sorte vinger. I Sverige er den blevet mere almindelig ved foderbrætterne.
## Skovspurv, gråspurv og gulspurv
!sparvar | Skovspurv, gråspurv og gulspurv, tegnet med navne på dansk og latin
- Skovspurv: brun isse og en sort plet på den hvide kind. Han og hun ser ens ud.
- Gråspurv: hannen har grå isse og sort hagesmæk, hunnen er brunspættet uden sort.
- Gulspurv: gult hoved og længere hale end de to andre. Den finder helst føden på jorden.
## Solsort, rødhals, gærdesmutte, silkehale og husskade
!trastar | Solsort, rødhals, gærdesmutte, silkehale og husskade, tegnet med navne på dansk og latin
- Solsort: hannen er sort med gult næb, hunnen mørkebrun.
- Rødhals: orange ansigt og bryst. Den kommer som regel alene og spiser på jorden.
- Gærdesmutte: lille og brun med halen lige op. Den leder efter insekter i kvasbunker og kommer sjældent til frøene.
- Silkehale: top og gul halespids. Flokkene følger rønnebær og æbler.
- Husskade: sort og hvid med lang, skinnende hale.
## Hvad spiser fuglene?
- Mejser og spætmejse: mejsekugler, solsikkefrø, hampefrø og usaltede jordnødder.
- Finker og spurve: solsikkefrø. Gulspurven tager gerne havre, men dompappen er ikke så glad for det.
- Rødhals: hakkede jordnødder, fedt og afskallede solsikkefrø på jorden.
- Solsort og silkehale: æbler.
- Læg ikke avocado, safran eller hvidt brød ud.
## Hvornår skal man fodre småfugle?
Den svenske fugleforening, BirdLife Sverige, kom med nye råd i november 2026. Fodr med frø, jordnødder, talg og æbler fra november til april, og hold pause med frø og nødder i den varme del af året. Læg så meget ud, som bliver spist på en til to dage. En foderautomat er bedre end et åbent foderbræt, og det skal holdes rent, så sygdomme ikke spredes.
## Sådan tæller du fuglene
Kig på foderbrættet et stykke tid, og skriv for hver art det højeste antal ned, som du ser på samme tid. Så bliver ingen fugl talt to gange. Skriv også dato og vejr, så kan du sammenligne fra vinter til vinter. I Sverige tæller de på den måde 29. januar–1. februar 2027.
## Fuglene ved jeres hus på en plakat
På [fugleplakaten](p:fagelplansch) vælger du mellem 20 fugle, og alle atten ovenfor er med. Stilarten Fuglene ved vores hus viser op til seks fugle med navne og latin under jeres egen overskrift, for eksempel Vores vintergæster. I Familien på grenen får hver person i familien sin egen fugl med navnet under, og børnene får mindre fugle.
Begynd med din yndlingsfugl, for eksempel [dompappen](p:{G}domherre), [rødhalsen](p:{G}rodhake) eller [musvitten](p:{G}talgoxe). Vil du have en enkelt art med fakta, er der [faktaplakaten](p:faktaplansch), og flere dyr finder du under [dyreplakater](c:djurtavlor).
!tavla | Fugleplakat i ramme med musvit, blåmejse, dompap og rødhals under en overskrift
>> p:fagelplansch | Vælg jeres fugle
## Ofte stillede spørgsmål
? Hvilken fugl er mest almindelig ved foderbrættet? | I danske haver var det solsorten, som var i 90 procent af haverne i vintertællingerne. Musvitten kom lige efter med 86 procent.
? Hvordan ser man forskel på skovspurv og gråspurv? | Se på hovedet. Skovspurven har brun isse og en sort plet på kinden. Gråspurvens han har grå isse, og hunnen mangler både plet og sort hagesmæk.
? Hvordan kender man musvit og blåmejse fra hinanden? | Musvitten er større og har sort hoved og en sort stribe på bugen. Blåmejsen har blå isse og en sort streg gennem øjet.
? Må man give fugle brød? | Ikke hvidt brød. Frø, usaltede jordnødder, talg og æbler er bedre.
## Kilder
- [Dansk Ornitologisk Forenings Tidsskrift: Vinterfugle i danske haver](https://pub.dof.dk/artikler/105/download/doft-109-2015-167-178-vinterfugle-i-danske-haver-hans-meltofte-og-joern-dyhrberg-larsen)
- [BirdLife Sverige: Vinterns fåglar är här, snart är det dags att räkna dem (på svensk)](https://via.tt.se/pressmeddelande/4699114/vinterns-faglar-ar-har-snart-ar-det-dags-att-rakna-dem?publisherId=3237235)
- [BirdLife Sverige: Nya råd om fågelmatning (på svensk)](https://via.tt.se/pressmeddelande/4627411/nya-rad-om-fagelmatning-mata-med-omtanke?publisherId=3237235)
- [TV4: Så hjälper du småfåglarna genom vintern (på svensk)](https://www.tv4.se/artikel/55Zmlv0zci0NrCfmMmM000/sa-hjaelper-du-smafaglarna-genom-vintern-genom-raett-mat)
- [Sveriges Radio: artikel om mad til småfugle (på svensk)](https://sverigesradio.se/artikel/6621947)
"""),
)
