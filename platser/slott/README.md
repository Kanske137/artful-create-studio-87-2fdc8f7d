# Örebro slott: uppmätt 3D-modell från väster

Ritningen av slottet (src/lib/places/draw/slott.ts) bygger på en 3D-modell som är passad mot
fotografier, inte gissad. Fotona används bara för att mäta och finns inte i arkivet.

Foton (Liberaler Humanist, 2018, CC BY-SA 3.0, Wikimedia Commons):
- W: "Örebro slott in the evening, Örebro.jpg" (28 mm, från Storbron)
- N: "Örebro slott seen from northwest in the evening.jpg" (25 mm)

Gång:
1. 2 886 gemensamma punkter mellan bilderna (SIFT med epipolär kontroll i OpenCV); sfm.py läser dem ur match.npz.
2. sfm.py och sem2.py till sem5.py: kamerorna, fasadplanet, takets nock och de två tornens cylindrar
   passas samtidigt. Raka linjer i fasaden och fria lodräta huvudpunkter (fotona är
   perspektivkorrigerade i Lightroom). Resultat i sem5.npz. Medianfel 0,34 till 0,49 px,
   fasadens linjer 3 cm, brännvidden för W är samma som i Exif.
3. orto.py: fasaden uträtad och tornens murar utrullade; fönster, gluggar, konsoler och
   trappgavel avlästa där.
4. tri.py, takprofil.py, axlar.py, tang.py, trumma.py, lant.py, kaj.py: takkupor, skorstenar, kupolernas
   profiler, koppartrumman (tolvhörning), lanterninen (tiohörning), terrassmuren och kajen.
5. overlagg.py: ritningen läggs ovanpå båda fotona som kontroll.

Skala: 54,9 m mellan tornens mittpunkter (OpenStreetMap). Höjder över Svartåns yta:
takfot 27,6 m, nock 35,1 m, trappgavel 37,3 m, nordvästra spiran cirka 40 m, sydvästra cirka 46 m.
Tornen är cirka 18,5 m i diameter.
