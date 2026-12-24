import sys; sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
S = lambda p: Image.open(p).convert("RGB")
U = "/home/claude/blogg/kropp/"
NAMN = dict(
 da=dict(examen="eksamensplakat-sygeplejerske", anatomi="anatomisk-plakat-sygeplejerske", natt="molekyleplakat-nattevagt", hjarta="mormors-hjerte-plakat", hander="boernebornenes-haender-plakat", blommor="mormors-have-foedselsblomster"),
 de=dict(examen="abschluss-poster-pflege", anatomi="anatomie-poster-pflege", natt="molekuel-poster-nachtdienst", hjarta="omas-herz-poster", hander="haende-der-enkel-poster", blommor="omas-garten-geburtsblumen"),
 fr=dict(examen="affiche-diplome-infirmiere", anatomi="planche-anatomique-infirmiere", natt="affiche-molecule-nuit", hjarta="coeur-de-mamie-affiche", hander="mains-des-petits-enfants-affiche", blommor="jardin-de-mamie-fleurs"))
F = dict(da=("Os_to", "Række_med_navne"), de=("Wir_zwei", "Reihe_mit_Namen"), fr=("Nous_deux", "Rangée_de_prénoms"))
for l, n in NAMN.items():
    kalla = dict(examen=f"tryck/examen-{l}.jpg", anatomi=f"tryck/anatomi-{l}.jpg", natt=f"/tmp/seed-natt{l}-30x40-Molekyl-{F[l][0]}-portrait.jpg",
                 hjarta=f"tryck/hjarta-{l}.jpg", hander=f"tryck/hander-{l}.jpg", blommor=f"/tmp/seed-prod{l}-30x40-Blommor-{F[l][1]}-portrait.jpg")
    for k, f in n.items():
        m.hero(S(kalla[k]), "vit" if k in ("natt", "hjarta") else "ek", U + f + ".jpg", S=1600)
W = Image.new("RGB", (6 * 400, 3 * 400), "white")
for r, l in enumerate(NAMN):
    for c, k in enumerate(("examen", "anatomi", "natt", "hjarta", "hander", "blommor")):
        im = Image.open(U + NAMN[l][k] + ".jpg"); im.thumbnail((396, 396)); W.paste(im, (c * 400, r * 400))
W.save("ark10.jpg", quality=90)
