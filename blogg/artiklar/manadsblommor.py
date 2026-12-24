# Månadsblommor. Bokad till 25 januari 2027.
import json, os
B = json.load(open(os.path.join(os.path.dirname(__file__), "..", "bilder.json")))
M = ["januari-snodroppe", "februari-viol", "mars-pasklilja", "april-tusenskona", "maj-liljekonvalj", "juni-ros", "juli-riddarsporre", "augusti-vallmo",
     "september-aster", "oktober-ringblomma", "november-krysantemum", "december-jarnek"]
A = dict(
    handle="manadsblommor", datum="2027-01-25T07:00:00+01:00", sprak=["sv", "fi", "da"],
    taggar=["Blommor", "Familj", "Födelseblommor", "Mors dag", "Natur"],
    top="fodelseblommor", relaterade=["fodelseblommor", "landskapsblommor-tavla", "faktaplansch", "namntavla-barn"],
    bild={**{f"m{i + 1}": B[f"manadsblomma-{n}.jpg"] for i, n in enumerate(M)}, "bukett": B["fodelseblommor-1-huvudbild.jpg"]},
    omslag=dict(fil="manadsblommor.jpg",
                sv="Tavlor med månadsblommor: Mormors trädgård, familjens bukett och en botanisk plansch med alla tolv",
                fi="Tauluja kuukauden kukista: Mummon puutarha, perheen kimppu ja kasvitaulu, jossa on kaikki kaksitoista",
                da="Plakater med månedens blomster: Mormors have, familiens buket og en botanisk planche med alle tolv"),
    sv=dict(
        titel="Månadsblommor – blomman för varje månad och vad den betyder",
        seo="Månadsblommor – blomman för varje månad | Arthena",
        meta="Månadsblommor från januari till december med bild. Se vilken blomma som hör till din födelsemånad, vad den betyder och varför listorna skiljer sig åt.",
        ingress="Tolv månadsblommor med bild, från snödroppen i januari till järneken i december, vad de betyder och varför listorna ser olika ut.",
        text="""
Månadsblomman är den blomma som hör till månaden du är född i. Januari har snödroppen, maj liljekonvaljen, juni rosen och december järneken, och alla tolv finns med bild här nedanför. Har ni flera månader i familjen kan de bli en bukett på en [tavla med födelseblommor](p:fodelseblommor).
## Alla månadsblommor i korthet
- Januari: snödroppe
- Februari: viol
- Mars: påsklilja
- April: tusensköna
- Maj: liljekonvalj
- Juni: ros
- Juli: riddarsporre
- Augusti: vallmo
- September: aster
- Oktober: ringblomma
- November: krysantemum
- December: järnek
## Månad för månad
# m1 | Snödroppe, ritad i akvarell | Januari: snödroppe | En vit klocka på kort stjälk, ofta det första som blommar i trädgården. Det latinska namnet Galanthus kommer från grekiskan och betyder mjölkblomma. I blomsterspråket står den för hopp.
# m2 | Viol, ritad i akvarell | Februari: viol | Luktviolen är låg, lila och doftar starkt. Hos oss blommar den på våren, i Medelhavsländerna redan i februari. Den står för trohet och blygsamhet.
# m3 | Påsklilja, ritad i akvarell | Mars: påsklilja | En gul trumpet i en krans av gula blad. Den hör påsken till och står för en ny början.
# m4 | Tusensköna, ritad i akvarell | April: tusensköna | Vita strålar runt en gul mitt, ofta mitt i gräsmattan. Blomman sluter sig på kvällen och öppnar sig på morgonen, och därför heter den daisy på engelska, av day's eye. Den står för oskuld.
# m5 | Liljekonvalj, ritad i akvarell | Maj: liljekonvalj | Små vita klockor på rad och en doft som många förknippar med försommaren. Den är Finlands nationalblomma och står för lyckan som kommer tillbaka. Vacker, men giftig.
# m6 | Ros, ritad i akvarell | Juni: ros | Kärlekens blomma. I juni blommar också de vilda rosorna i skogsbryn och längs stränderna.
# m7 | Riddarsporre, ritad i akvarell | Juli: riddarsporre | Höga spiror i blått, lila eller vitt. Namnet kommer av sporren på blommans baksida, som liknar den ryttare hade på stöveln. Den står för ett lätt sinne.
# m8 | Vallmo, ritad i akvarell | Augusti: vallmo | Tunna röda kronblad som ser ut som skrynkligt silkespapper. Kornvallmon var förr vanlig i sädesfälten. Den står för tröst, och i Storbritannien bärs den till minne av stupade soldater.
# m9 | Aster, ritad i akvarell | September: aster | Smala strålar i lila, rosa eller vitt. Namnet betyder stjärna. När det mesta har blommat över håller den färgen långt in på hösten. Den står för tålamod.
# m10 | Ringblomma, ritad i akvarell | Oktober: ringblomma | Orange eller gul och lätt att så själv. Den kan blomma från sommaren till frosten, och fröna är böjda som små ringar.
# m11 | Krysantemum, ritad i akvarell | November: krysantemum | Täta bollar eller blommor som liknar prästkragar, i höstens alla färger. Namnet betyder guldblomma på grekiska, och i Japan är den kejsarens märke. Den står för vänskap.
# m12 | Järnek, ritad i akvarell | December: järnek | Egentligen en buske och ingen blomma, med taggiga vintergröna blad och röda bär. Den har funnits i julens dekorationer i århundraden och står för lycka i hemmet.
## Varför skiljer sig listorna åt?
Det finns ingen officiell lista. Den vanligaste kommer från engelskspråkiga länder och har två blommor för nästan varje månad. Andrablommorna är nejlika i januari, primula i februari, jonquille i mars, luktärt i april, hagtorn i maj, kaprifol i juni, näckros i juli, gladiolus i augusti, blomman för dagen i september, rosenskära i oktober och narciss i december. Säger någon att din blomma är nejlika och inte snödroppe har ni alltså bara läst olika listor.
Betydelserna kommer från 1800-talets blomsterspråk, då en bukett kunde säga det som var svårt att säga rakt ut. Också de skiftar från bok till bok.
## Familjens månader i en bukett
På [tavlan med födelseblommor](p:fodelseblommor) skriver du ett namn och en månad för var och en, och editorn ritar rätt blomma. Buketten, Vasen och Kransen rymmer upp till åtta personer, och Herbarium har plats för alla tolv månader. Till ett nyfött barn passar En blomma, med ett enda namn. Fler tavlor med växter och djur finns under [natur och vetenskap](c:natur-och-vetenskap).
!bukett | Tavla med födelseblommor i ekram: ros, vallmo, tusensköna, viol och snödroppe i en bukett över namnet Familjen Lind
>> p:fodelseblommor | Designa er bukett
## Vanliga frågor
? Vilken är min månadsblomma? | Det avgörs av månaden du är född i, inte av datumet. Är du född i juni är den ros, och i oktober ringblomma.
? Är månadsblomma och födelseblomma samma sak? | Ja. Födelseblomma är namnet på blomman för den månad du är född i, och månadsblommorna är hela listan.
? Vilka månadsblommor är giftiga? | Flera av dem. Hela liljekonvaljen är giftig och påverkar hjärtat, och även påsklilja, riddarsporre, snödroppe och järnek ska hållas borta från små barn och husdjur. Har någon fått i sig en giftig växt, ring Giftinformationscentralen på 010-456 67 00, och 112 om det är akut.
? Vad händer om två i familjen är födda samma månad? | De får samma blomma, och båda namnen står med på tavlan.
## Källor
- [The Old Farmer's Almanac: Birth month flowers and their meanings (på engelska)](https://www.almanac.com/content/birth-month-flowers-and-their-meanings)
- [NHI: Giftige planter (på norska)](https://nhi.no/familie/barn/giftige-planter/?page=3)
"""),
    fi=dict(
        titel="Kuukauden kukka – syntymäkukat tammikuusta joulukuuhun",
        seo="Kuukauden kukka – 12 syntymäkukkaa kuvineen | Arthena",
        meta="Kuukauden kukka tammikuusta joulukuuhun kuvineen. Katso, mikä kukka kuuluu syntymäkuukauteesi, mitä se merkitsee ja miksi listat eroavat toisistaan.",
        ingress="Kaksitoista kuukauden kukkaa kuvineen, tammikuun lumikellosta joulukuun piikkipaatsamaan, mitä ne merkitsevät ja miksi listat eroavat.",
        text="""
Kuukauden kukka on se kukka, joka kuuluu syntymäkuukauteesi. Tammikuulla on lumikello, toukokuulla kielo, kesäkuulla ruusu ja joulukuulla piikkipaatsama, ja kaikki kaksitoista löydät kuvineen alta. Jos perheessä on monta kuukautta, niistä syntyy kimppu [syntymäkukkajulisteeseen](p:fodelseblommor).
## Kaikki kuukauden kukat lyhyesti
- Tammikuu: lumikello
- Helmikuu: tuoksuorvokki
- Maaliskuu: keltanarsissi
- Huhtikuu: kaunokainen
- Toukokuu: kielo
- Kesäkuu: ruusu
- Heinäkuu: kukonkannus
- Elokuu: unikko
- Syyskuu: asteri
- Lokakuu: kehäkukka
- Marraskuu: krysanteemi
- Joulukuu: piikkipaatsama
## Kuukausi kuukaudelta
# m1 | Lumikello vesivärein piirrettynä | Tammikuu: lumikello | Valkoinen kello lyhyessä varressa, usein puutarhan ensimmäinen kukka. Tieteellinen nimi Galanthus tulee kreikasta ja tarkoittaa maitokukkaa. Kukkien kielessä se merkitsee toivoa.
# m2 | Tuoksuorvokki vesivärein piirrettynä | Helmikuu: tuoksuorvokki | Matala, violetti ja voimakkaasti tuoksuva. Meillä se kukkii keväällä, Välimeren maissa jo helmikuussa. Se merkitsee uskollisuutta ja vaatimattomuutta.
# m3 | Keltanarsissi vesivärein piirrettynä | Maaliskuu: keltanarsissi | Keltainen torvi keltaisten terälehtien keskellä. Se kuuluu pääsiäiseen ja merkitsee uutta alkua.
# m4 | Kaunokainen vesivärein piirrettynä | Huhtikuu: kaunokainen | Valkoiset laitakukat keltaisen keskustan ympärillä, usein keskellä nurmikkoa. Kukka sulkeutuu illalla ja avautuu aamulla, ja siksi se on englanniksi daisy, sanoista day's eye. Se merkitsee viattomuutta.
# m5 | Kielo vesivärein piirrettynä | Toukokuu: kielo | Pieniä valkoisia kelloja rivissä ja alkukesän tuoksu. Se on Suomen kansalliskukka ja merkitsee onnen paluuta. Kaunis, mutta myrkyllinen.
# m6 | Ruusu vesivärein piirrettynä | Kesäkuu: ruusu | Rakkauden kukka. Kesäkuussa kukkivat myös villit ruusut metsänreunoissa ja rannoilla.
# m7 | Kukonkannus vesivärein piirrettynä | Heinäkuu: kukonkannus | Korkeita kukintoja sinisenä, violettina tai valkoisena. Nimi tulee kannuksesta, joka on kukan takana. Se merkitsee keveää mieltä.
# m8 | Unikko vesivärein piirrettynä | Elokuu: unikko | Ohuet punaiset terälehdet näyttävät rypistyneeltä silkkipaperilta. Silkkiunikko oli ennen tavallinen viljapelloilla. Se merkitsee lohtua, ja Britanniassa sitä kannetaan kaatuneiden sotilaiden muistoksi.
# m9 | Asteri vesivärein piirrettynä | Syyskuu: asteri | Kapeat laitakukat violettina, vaaleanpunaisena tai valkoisena. Nimi tarkoittaa tähteä. Kun useimmat kukat ovat jo kukkineet, asteri pitää värinsä pitkälle syksyyn. Se merkitsee kärsivällisyyttä.
# m10 | Kehäkukka vesivärein piirrettynä | Lokakuu: kehäkukka | Oranssi tai keltainen ja helppo kylvää itse. Se voi kukkia kesästä pakkasiin asti, ja siemenet ovat kaarevia kuin pienet renkaat.
# m11 | Krysanteemi vesivärein piirrettynä | Marraskuu: krysanteemi | Tiheitä palloja tai päivänkakkaran näköisiä kukkia syksyn kaikissa väreissä. Nimi tarkoittaa kreikaksi kultakukkaa, ja Japanissa se on keisarin tunnus. Se merkitsee ystävyyttä.
# m12 | Piikkipaatsama vesivärein piirrettynä | Joulukuu: piikkipaatsama | Oikeastaan pensas eikä kukka. Lehdet ovat piikkisiä ja ikivihreitä ja marjat punaisia. Se on kuulunut joulukoristeisiin satoja vuosia ja merkitsee kodin onnea.
## Miksi listat eroavat toisistaan?
Virallista listaa ei ole. Yleisin on peräisin englanninkielisistä maista, ja siinä on lähes joka kuukaudelle kaksi kukkaa. Toiset kukat ovat neilikka tammikuussa, esikko helmikuussa, jonkilli maaliskuussa, tuoksuherne huhtikuussa, orapihlaja toukokuussa, kuusama kesäkuussa, lumme heinäkuussa, miekkalilja elokuussa, päivänsini syyskuussa, kosmoskukka lokakuussa ja narsissi joulukuussa. Jos joku sanoo, että kukkasi on neilikka eikä lumikello, olette siis vain lukeneet eri listaa.
Merkitykset ovat 1800-luvun kukkien kielestä, jolloin kimppu saattoi kertoa sen, mitä oli vaikea sanoa suoraan. Nekin vaihtelevat kirjasta toiseen.
## Perheen kuukaudet yhdessä kimpussa
[Syntymäkukkajulisteeseen](p:fodelseblommor) kirjoitat jokaiselle nimen ja kuukauden, ja editori piirtää oikean kukan. Kimppuun, Maljakkoon ja Seppeleeseen mahtuu enintään kahdeksan henkilöä, ja Kasviossa on tilaa kaikille kahdelletoista kuukaudelle. Vastasyntyneelle sopii Yksi kukka, jossa on vain yksi nimi. Lisää kasvi- ja eläintauluja löydät sivulta [luonto ja tiede](c:natur-och-vetenskap).
!bukett | Syntymäkukkajuliste tammikehyksessä: ruusu, unikko, kaunokainen, tuoksuorvokki ja lumikello kimpussa perheen nimien yllä
>> p:fodelseblommor | Suunnittele perheenne kimppu
## Usein kysyttyä
? Mikä on minun kuukauteni kukka? | Sen ratkaisee syntymäkuukausi, ei päivämäärä. Kesäkuussa syntyneen kukka on ruusu ja lokakuussa syntyneen kehäkukka.
? Ovatko kuukauden kukka ja syntymäkukka sama asia? | Kyllä. Syntymäkukka on oman syntymäkuukautesi kukka, ja kuukauden kukat ovat koko lista.
? Mitkä kuukauden kukista ovat myrkyllisiä? | Useat. Kielo on kokonaan myrkyllinen ja vaikuttaa sydämeen, ja myös keltanarsissi, kukonkannus, lumikello ja piikkipaatsama on pidettävä poissa pienten lasten ja lemmikkien ulottuvilta. Jos joku on syönyt myrkyllistä kasvia, soita Myrkytystietokeskukseen numeroon 0800 147 111 ja hätätilanteessa numeroon 112.
? Entä jos kaksi perheenjäsentä on syntynyt samassa kuussa? | He saavat saman kukan, ja molempien nimet ovat taulussa.
## Lähteet
- [The Old Farmer's Almanac: Birth month flowers and their meanings (englanniksi)](https://www.almanac.com/content/birth-month-flowers-and-their-meanings)
- [NHI: Giftige planter (norjaksi)](https://nhi.no/familie/barn/giftige-planter/?page=3)
"""),
    da=dict(
        titel="Månedens blomst – fødselsblomster fra januar til december",
        seo="Månedens blomst – 12 fødselsblomster med billeder | Arthena",
        meta="Månedens blomst fra januar til december med billeder. Se, hvilken fødselsblomst der er din, hvad den betyder, og hvorfor listerne ikke er ens.",
        ingress="Tolv fødselsblomster med billeder, fra vintergækken i januar til kristtornen i december, hvad de betyder, og hvorfor listerne ikke er ens.",
        text="""
Din fødselsblomst er den blomst, der hører til måneden, du er født i. Januar har vintergækken, maj liljekonvallen, juni rosen og december kristtornen, og alle tolv finder du med billeder herunder. Har I flere måneder i familien, kan de blive til en buket på en [plakat med fødselsblomster](p:fodelseblommor).
## Alle månedens blomster kort
- Januar: vintergæk
- Februar: viol
- Marts: påskelilje
- April: tusindfryd
- Maj: liljekonval
- Juni: rose
- Juli: ridderspore
- August: valmue
- September: asters
- Oktober: morgenfrue
- November: krysantemum
- December: kristtorn
## Måned for måned
# m1 | Vintergæk tegnet i akvarel | Januar: vintergæk | En hvid klokke på en kort stilk, ofte havens første blomst, og hos os hører den til i gækkebrevet. Det latinske navn Galanthus kommer fra græsk og betyder mælkeblomst. I blomstersproget står den for håb.
# m2 | Viol tegnet i akvarel | Februar: viol | Martsviolen er lav, lilla og dufter stærkt. Hos os blomstrer den om foråret, i Middelhavslandene allerede i februar. Den står for trofasthed og beskedenhed.
# m3 | Påskelilje tegnet i akvarel | Marts: påskelilje | En gul trompet i en krans af gule blade. Den hører påsken til og står for en ny begyndelse.
# m4 | Tusindfryd tegnet i akvarel | April: tusindfryd | Hvide stråler om en gul midte, ofte midt i græsplænen. Blomsten lukker sig om aftenen og åbner sig om morgenen, og derfor hedder den daisy på engelsk, af day's eye. Den står for uskyld.
# m5 | Liljekonval tegnet i akvarel | Maj: liljekonval | Små hvide klokker på række og en duft, som mange forbinder med forsommeren. Den er Finlands nationalblomst og står for lykken, der vender tilbage. Smuk, men giftig.
# m6 | Rose tegnet i akvarel | Juni: rose | Kærlighedens blomst. I juni blomstrer også de vilde roser i skovbryn og ved kysten.
# m7 | Ridderspore tegnet i akvarel | Juli: ridderspore | Høje spir i blåt, lilla eller hvidt. Navnet kommer af sporen bag på blomsten, der ligner den, ryttere havde på støvlen. Den står for et let sind.
# m8 | Valmue tegnet i akvarel | August: valmue | Tynde røde kronblade, der ligner krøllet silkepapir. Kornvalmuen var før almindelig i kornmarkerne. Den står for trøst, og i Storbritannien bæres den til minde om faldne soldater.
# m9 | Asters tegnet i akvarel | September: asters | Smalle stråler i lilla, rosa eller hvidt. Navnet betyder stjerne. Når det meste er afblomstret, holder den farven langt ind i efteråret. Den står for tålmodighed.
# m10 | Morgenfrue tegnet i akvarel | Oktober: morgenfrue | Orange eller gul og nem at så selv. Den kan blomstre fra sommer til frost, og frøene er krumme som små ringe.
# m11 | Krysantemum tegnet i akvarel | November: krysantemum | Tætte kugler eller blomster, der ligner margeritter, i alle efterårets farver. Navnet betyder guldblomst på græsk, og i Japan er den kejserens mærke. Den står for venskab.
# m12 | Kristtorn tegnet i akvarel | December: kristtorn | Egentlig en busk og ikke en blomst, med stikkende stedsegrønne blade og røde bær. Den har været en del af julepynten i århundreder og står for lykke i hjemmet.
## Hvorfor er listerne ikke ens?
Der findes ingen officiel liste. Den mest udbredte kommer fra engelsktalende lande og har to blomster til næsten hver måned. De andre blomster er nellike i januar, primula i februar, jonquille i marts, ærteblomst i april, hvidtjørn i maj, kaprifolie i juni, åkande i juli, gladiolus i august, pragtsnerle i september, stolt kavaler i oktober og narcis i december. Siger nogen, at din blomst er nellike og ikke vintergæk, har I altså bare læst hver sin liste.
Betydningerne stammer fra 1800-tallets blomstersprog, da en buket kunne sige det, der var svært at sige ligeud. De skifter også fra bog til bog.
## Familiens måneder i én buket
På [plakaten med fødselsblomster](p:fodelseblommor) skriver du et navn og en måned for hver person, og editoren tegner den rigtige blomst. Buketten, Vasen og Kransen har plads til op til otte personer, og Herbarium har plads til alle tolv måneder. Til et nyfødt barn passer Én blomst med et enkelt navn. Flere plakater med planter og dyr finder du under [natur og videnskab](c:natur-och-vetenskap).
!bukett | Plakat med fødselsblomster i egetræsramme: rose, valmue, tusindfryd, viol og vintergæk i en buket over familiens navne
>> p:fodelseblommor | Design jeres buket
## Ofte stillede spørgsmål
? Hvad er min fødselsblomst? | Det afgøres af måneden, du er født i, ikke af datoen. Er du født i juni, er den en rose, og i oktober en morgenfrue.
? Er månedens blomst og fødselsblomst det samme? | Ja. Fødselsblomsten er blomsten for den måned, du er født i, og månedens blomster er hele listen.
? Hvilke af blomsterne er giftige? | Flere af dem. Hele liljekonvallen er giftig og påvirker hjertet, og også påskelilje, ridderspore, vintergæk og kristtorn skal holdes væk fra små børn og kæledyr. Har nogen spist en giftig plante, så ring til Giftlinjen på 82 12 12 12, og 112, hvis det er akut.
? Hvad hvis to i familien er født i samme måned? | De får samme blomst, og begge navne står på plakaten.
## Kilder
- [The Old Farmer's Almanac: Birth month flowers and their meanings (på engelsk)](https://www.almanac.com/content/birth-month-flowers-and-their-meanings)
- [NHI: Giftige planter (på norsk)](https://nhi.no/familie/barn/giftige-planter/?page=3)
"""),
)
