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
| filmer | Den senaste 3D-filmen (goran-5km-under-20.mp4) och de två andra stildemorna |
| insta | Januariseriens filmer och bilder. `film.cjs` och `ljud.py` är grunden, `reel*.cjs` en film var, `konst*.cjs` bilderna. Prova med `node reel01.cjs prov 5.8`. Stjärnhimlen (`himmel.cjs`, `reel03.cjs`) behöver även huvudgrenen utcheckad i /home/claude/artful-create-studio-87-2fdc8f7d. De färdiga filerna ligger i grenen instagram-januari-2027 |

## Göra om 3D-filmen "5 km under 20"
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
