# Svampen: uppmätt 3D-modell

Ritningen av Svampen (src/lib/places/draw/orebro.ts på grenen design/platser) bygger på
en 3D-modell som är passad mot fotografier, inte gissad.

Gång:
1. Silhuetten mättes radvis i två foton från Wikimedia Commons med olika avstånd och höjd:
   Svampen1.JPG (Einarspetz 2014, CC BY-SA 3.0, långt håll) och
   Svampen from Bergkällebacken (DimiTalen 2022, CC0, nära, nerifrån). Data: svampen1.json, svampenB.json.
2. svampen_fit2.py passar profilen (skaft, avrundning, kon, kantband) och båda kamerorna samtidigt,
   med objektivets brännvidd från Exif och tornets fot i foto 2. Skala: hattens diameter 46 m (Structurae).
3. svampen_fit4.py lägger till vecklinjernas riktning (edgesB.json) och kantbandets elva hörn och
   jämför 32, 33 och 34 ytor runt om. 32 ytor ger klart lägst fel (hörnen 2,2 px).
4. fitA.py kalibrerar kameran i foto 1 med profilen fast och kantbandets underkant som extra data.
5. Överlägg i webbläsaren visar modellens kontur, vecklinjer och kantband ovanpå båda fotona.

Resultat (meter): skaftets radie 5,29, konens lutning dr/dz 1,499 (33,7 grader från horisontalen),
avrundningens mitt 34,25 och bredd 1,04, kantbandet 46,07-47,06, 32 ytor, antennens topp cirka 76,5.
Från marken nära tornet döljs paviljongen av kantbandet, precis som på fotona.

Taket och paviljongen (23 dec): pavfit.py till pavfit3.py passar kameran i Svampen1.JPG mot
kantbandets 13 synliga hörn och läser av yttertaket (r 23 till 11 m), springan, innertaket och
paviljongen med 20 fönster. Paviljongens topp hamnar på 57 m; officiell höjd är 58 m.
På fotot sitter paviljongen ungefär en halv meter vid sidan av hattens mitt; ritningen har den i mitten.
