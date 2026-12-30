# Arthenas filmstudio

Verktyg för filmer och bilder till Instagram, Facebook och TikTok. Allt ritas med kod, inget är AI-genererat i en bildtjänst. Grenen är fristående från editorn och påverkar inte Lovable.

## Kom igång
```
bash setup.sh              # 3D-figuren, tecknat och januariserien
bash setup.sh realistisk   # även den realistiska stilen (hämtar kroppsmodell och löprörelser)
```
Skripten använder de fasta sökvägarna /home/claude/film3d och /home/claude/insta, som setup.sh skapar som länkar hit.

## Innehåll
| Mapp | Vad |
|---|---|
| film3d/a | 3D-figuren Göran i Blender. `figur3d.py` är själva figuren, `lopp.py` loppet, `hemma.py` scenen där han håller upp tavlan, `plan.cjs` texterna, `ljud.py` ljudet, `bib.cjs` nummerlappen |
| film3d/b | Tecknad stil. `figur.cjs` figurer, `tecknad.cjs` filmen, `ljud.py` ljudet |
| film3d/c | Realistisk stil. `manniska.py` kropp och rörelser, `loppet.py` och `tavlan.py` scenerna |
| film3d/tavla | Löpartavlan ritad med butikens egen kod (`race.cjs`). Tid, namn, titel och nummer ändras överst i `rita()` i `tavla.cjs` |
| film3d/b3.py, satt.cjs | Gemensamt: material, former, ljus, kamera, rendering, och text plus kodning |
| filmer | Hela filmen (goran-5km-under-20-hela.mp4, 15,5 s med loop), den första korta (goran-5km-under-20.mp4) och de två andra stildemorna |
| insta | Januariseriens filmer och bilder. `film.cjs` och `ljud.py` är grunden, `reel*.cjs` en film var, `konst*.cjs` bilderna. Prova med `node reel01.cjs prov 5.8`. Stjärnhimlen (`himmel.cjs`, `reel03.cjs`) behöver även huvudgrenen utcheckad i /home/claude/artful-create-studio-87-2fdc8f7d. De färdiga filerna ligger i grenen instagram-januari-2027 |

## Färdiga filmer
Mappen `filmer`: `goran-5km-under-20-hela.mp4`, `samma-himmel.mp4` och `dopet.mp4`, alla 1080×1920 med ljud och under 20 MB. De är inte publicerade förrän Akram säger till.

## Figurerna
- Göran (`film3d/a/figur3d.py`, klassen `Figur`) är en av Arthenas maskotar. Ändra inte hans utseende: mustasch, lockigt hår, pannband, orange linne, nummerlapp, randiga strumpor och gula skor. Bild: `figurer/goran.jpg`.
- Petra (`film3d/a/petra.py`) är den andra maskoten, godkänd 29 december 2026. Klassen `Mjuk` har fransar, bryn och fyra munnar som fler figurer kan använda.
- Sofia, barnet Alma och kaninen finns i `film3d/dop/figurer.py`.
- Figurblad: `bash blad.sh petra` eller `bash blad.sh goran` i `film3d/a` räknar fram helkropp och fyra miner till mappen `figur`.
- `film3d/a/varld.py` har den trötta Göran (`Trött`), pappan (`Pappa`), barnvagnen med det sovande barnet (`Vagn`), svetten, gång med fötterna i marken och armar som når en punkt (`arm`).

## Hela filmen "5 km under 20" (15 sekunder, går runt i en loop)
| Scen | Fil | Bilder |
|---|---|---|
| 1. Loppet, plus 14 bilder före start till loopen | `lopp.py` | l-013 till l0070 |
| 2. Hur det ser ut | `verklighet.py` | v0001–v0084 |
| 3 och 4. Målet, eldspåret och kameran upp till tavlan | `mal.py` | m0001–m0096 |
| 5. Hemma med tavlan | `hemma.py` | h0001–h0094 |
```
cd /home/claude/film3d/tavla && node tavla.cjs
cd /home/claude/film3d/a && node bib.cjs && node klocka.cjs && node tavlor.cjs && . ../venv/bin/activate
W=720 H=1280 SPP=10 bash rakna.sh bilder            # cirka 95 minuter på 2 kärnor. Litet utkast: W=360 H=640 SPP=5 bash rakna.sh utkast (10 minuter)
python horn-hemma.py && python horn.py && deactivate && python3 skarp.py bilder skarpa && . ../venv/bin/activate
SKARP=skarpa UT=film-tyst.mp4 node ../satt.cjs plan-film.cjs && python ljud-film.py film-tyst.mp4 film.mp4
```
- `plan-film.cjs` har texterna, tiderna och övergångarna. Marken i `mal.py` är tavlan i skala 40 meter bred, så eldspåret ligger exakt på tavlans bana.
- Loopen: tavlan i sista scenen blir ett fönster in i loppet, som växer till hela bilden och möter filmens första bild.
- Ny tid eller ny distans: ändra tavlan (`tavla.cjs`), nummerlappen (`bib.cjs`), klockan (`klocka.cjs`) och texterna (`plan-film.cjs`).

## Dopfilmen "När du blir bjuden på dop" (klar i full kvalitet 30 december, 23,7 sekunder, loop)
| Scen | Fil | Bilder |
|---|---|---|
| 1. Inbjudan i mobilen (och slutets svep ner till den) | `barnrum.py` | g0073–g0140 |
| 2. Glädjen och insikten | `hem.py`, SCEN=b | b0001–b0072 |
| 3. Letar i lådan | `hem.py`, SCEN=c | c0001–c0054 |
| 4. Mobilen | `mobilen.py` | d0001–d0162 |
| 5. Vilken tavla? | `hem.py`, SCEN=e | e0001–e0056 |
| 6. Dopet, barnet bredvid tavlan i verklig storlek | `dopet.py` | f0001–f0084 |
| 7. Barnrummet | `barnrum.py` | g0001–g0072 |
```
cd /home/claude/film3d/dop && ln -s ../../node_modules node_modules
node tavlor.cjs && node mobil.cjs                    # tavlorna och mobilens skärm
W=360 H=640 SPP=5 bash rakna.sh utkast               # litet utkast, cirka 20 minuter
W=720 H=1280 SPP=10 bash rakna.sh bilder             # full kvalitet, cirka 3,5 timmar på 2 kärnor
. ../venv/bin/activate; BILD=utkast UT=utkast-tyst.mp4 node ../satt.cjs plan.cjs && python ljud.py utkast-tyst.mp4 utkast.mp4
```
- Full kvalitet: `horn.py e|f|g` räknar var tavlorna sitter och `python3 skarp.py bilder bilder-skarp e|f|g` lägger originalbilderna på plats, så att namnen går att läsa (kräver OpenCV). `plan.cjs` använder mappen `bilder-skarp` om den finns. Sedan `bash bygg-film.sh bilder "film.mp4" 6.2`, som ger cirka 19 MB.
- `film3d/alla.sh` räknar fram både stjärnfilmen och dopfilmen i full kvalitet, cirka 6 timmar. Den kan startas om, färdiga bilder hoppas över.
- Tavlorna ritas av butikens egen tryckrenderare. `barn.cjs` är byggd ur huvudgrenen med `bygg.sh`. Namn, datum, vikt och längd ändras i `ALMA` i `tavlor.cjs`, och samma uppgifter står i `mobil.cjs`.
- `plan.cjs` har texterna och tiderna, `rum.py` rum, saker och mobilen, `hander.py` händerna (`grepp` håller mobilen, `pekare` är pekfingret).
- Mobilens skärm är den riktiga butiken: `butik/kategori.html` följer kategorisidan med de riktiga produktbilderna, och `butik/e0–e4, f0–ft, n1` är skärmbilder av den riktiga editorn. `mobil.cjs` sätter ihop dem och bestämmer var fingret trycker (`TIP`).
- Nya skärmbilder av editorn: kör huvudgrenen lokalt med `vite --port 8099` (påhittade VITE_SUPABASE-värden räcker), `node editor-config.cjs`, sedan `VH=765 STEG=editor-steg.cjs node editor-skott.cjs fodelsetavla-1-1 butik/` och samma med `VAD=namn` och `namntavla-barn`. Leveransraden och priset göms i bilden.

## Stjärnfilmen "Samma himmel" (klar i full kvalitet 30 december, 23 sekunder, loop)
Göran och Petra är ett par. De kysser varandra på gräset, kameran vänds upp mot stjärnorna, himlen zoomas ut och blir tavlan. Ett år senare ger Göran tavlan till Petra. Allt ligger i `film3d/stjarna`.

| Scen | Kod | Bilder |
|---|---|---|
| 1. Gräset, kyssen, kameran upp (och ner igen på slutet) | `kvall.py` | k0001–k0160 (PNG utan himmel) |
| 2. Himlen, stjärnbilderna, utzoomningen till tavlan | `himmel.cjs`, `komp.cjs` | a0000–a0251, n0000–n0045 |
| 3. Vardagsrummet, Göran ger tavlan | `hemma.py` med SCEN=d | d0001–d0132 |
| 4. Tavlan över soffan, in i himlen | `hemma.py` med SCEN=e | e0001–e0122 |
```
cd /home/claude/film3d/stjarna && node tavla.cjs     # tavlan, ritad av butikens egen kod
W=360 H=640 SPP=6 bash rakna.sh utkast               # litet utkast, cirka 25 minuter
W=720 H=1280 SPP=10 bash rakna.sh bilder             # full kvalitet
BILD=utkast node komp.cjs                            # lägger himlen bakom paret
bash skarpa.sh utkast utkast-skarp                   # tavlans originalbild på plats i full skärpa (kräver OpenCV)
bash bygg-film.sh utkast "Stjarnfilmen utkast.mp4" 5 # text, ljud och kodning, 5 Mbit/s blir cirka 16 MB
```
- Ändras kameran eller tavlans rörelse i `hemma.py` räknas `horn-d.json` och `horn-e.json` om när skriptet körs.
- Himlen är den riktiga över Visby den 23 augusti 2025 kl. 22.47: samma stjärnor, klockslag och räkning som på tavlan. Datum, klockslag och plats ändras i `tid.cjs`, namnen i `tavla.cjs`. Vintergatan, stjärnfallen och de svagaste stjärnorna är dekoration och tonas bort innan himlen blir tavla.
- Himlens kamera är samma som 3D-kamerans (`kvall.json`). Blender tittar mot -x, som är söder på himlen, så norr hamnar uppåt på tavlan när kameran pekar rakt upp.
- Tavlan är "Natten vi träffades" i standardstilen. `mall.json` är mallens layout.
- `par.py` har Görans långbyxor och årsdagsskjorta med rosett, händerna som håller i varandra, pussmunnarna och hjärtana.
- `horn-d.json` och `horn-e.json` säger var tavlan sitter i bild.

## Nyårsfilmen "2026 blir 2027" (utkast 1, 20,6 sekunder, loop)
Petra bläddrar bland djurtavlorna, hunden och katten smiter ut, Göran och Petra springer efter. Hunden Buddy är kung och katten Blixt-Findus superhjälte, som på tavlorna. Katten flyger in i skylten 2026 och sexan blir en sjua. Allt ligger i `film3d/nyar`.

| Scen | Kod | Bilder |
|---|---|---|
| 1. In genom fönstret, Petra i soffan, djuren smyger iväg | `soffa.py` med SCEN=r | r0001–r0072 (r0029 är filmens första) |
| 2. Petras egen vy med mobilen, djuren smiter ut | `vy.py` | v0001–v0066 |
| 3. Hon ropar på Göran | `soffa.py` med SCEN=b | b0001–b0060 |
| 4. Jakten med namnskyltarna | `jakt.py` | j0001–j0112 |
| 5. Porten med 2026 som blir 2027 | `skylt.py` | s0001–s0130 |
| 6. Himlen med uppmaningen | `komp.cjs` | h0001–h0054 |
```
cd /home/claude/film3d/nyar && python3 tyg.py && node sida.cjs && node mobil.cjs
W=360 H=640 SPP=6 bash rakna.sh utkast               # litet utkast, cirka 40 minuter
W=720 H=1280 SPP=10 bash rakna.sh bilder             # full kvalitet
bash bygg-film.sh utkast "Nyarsfilmen utkast.mp4" 5
```
- `djur.py` har hunden och katten med galopp, sittställning och kläder (`klä(False)` ger vanliga husdjur). `rummet.py` har rummet och den smygande gången, `by.py` vinterbyn.
- Kattens dräkt och tassmärke är egna. Produktbilden på Blixt-Findus i butiken har ett skyddat märke och får inte ritas av.
- Tiderna för alla scener står i `tider.cjs`. Himlen, stjärnorna, fyrverkerierna och snön ritas i `himmel.cjs` genom samma kamera som 3D-bilderna (`kam-*.json`).
- Melodin efter tolvslaget är Auld Lang Syne, en fri folkmelodi.
- Mobilens sida byggs av `butik/kategori.html` med de riktiga produktbilderna. Superhjälteprodukten visas med sin tredje bild.

## Göra om den första korta 3D-filmen "5 km under 20"
```
cd /home/claude/film3d/tavla && node tavla.cjs
cd /home/claude/film3d/a && node bib.cjs && . ../venv/bin/activate
W=720 H=1280 SPP=10 python lopp.py film bilder      # 70 bilder, cirka 14 s per bild på 2 kärnor
W=720 H=1280 SPP=8 python hemma.py film bilder      # 94 bilder
python horn.py && deactivate && python3 skarp.py bilder skarpa   # lägger tavlans riktiga bild på plats i full skärpa
node ../satt.cjs plan.cjs && . ../venv/bin/activate && python3 ljud.py   # text, kodning, ljud -> "Demo 3D-figur.mp4"
```
- Prova först några bilder i liten storlek: `W=405 H=720 SPP=6 python hemma.py 40,66 prov`.
- Renderingen kan avbrytas och startas om. Bilder som redan finns hoppas över (sätt `OM=1` för att räkna om dem).
- Kör långa renderingar i bakgrunden och en i taget, datorn har två kärnor.
- `skarp.py` behövs för att tid, tempo och namn på tavlan ska gå att läsa. Den använder tavlans originalbild och räknar hörnen med `horn.py`. Kräver OpenCV (finns i arbetsytans vanliga python3).
- Klockan i filmen (tid och tempo) ritas i `plan.cjs`.
- 24 bilder per sekund. Bilderna räknas i 720×1280 och skalas upp till 1080×1920, texten läggs på i full storlek.

## Regler
- Text och uppmaning ska ligga mellan y 220 och 1480 av 1920. Resten täcks av Instagram och TikTok.
- Tavlan på bild ska alltid vara ritad av butikens egen kod, aldrig omritad.
- Inga kända figurer, loggor eller riktiga loppnamn. Göran, Elin och banan är påhittade.
- Realistisk film märks som AI-innehåll när den läggs upp. Tecknat och 3D-figur behöver inte märkas.

## Källor och licenser
- MakeHumans kroppsmodell: CC0. Hämtas av setup.sh, ligger inte här.
- Löprörelser: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), fri att använda. Hämtas av setup.sh.
- Typsnitten Poppins, Inter och Cormorant Garamond: SIL Open Font License.
