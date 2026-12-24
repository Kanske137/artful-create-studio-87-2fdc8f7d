import sys, glob; sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
S = lambda p: Image.open(p).convert("RGB")
U = "/home/claude/blogg/kropp/"
N = dict(en=("we-have-chemistry-poster", "heartbeat-print-names", "iris-print-couple"), da=("vi-har-kemi-plakat", "hjerteslag-plakat-navne", "irisplakat-to-blikke"),
         fi=("meilla-on-kemiaa-juliste", "sydamenlyonti-juliste-nimet", "iirisjuliste-kaksi-katsetta"), de=("die-chemie-stimmt-poster", "herzschlag-poster-namen", "iris-poster-zwei-blicke"),
         fr=("une-belle-alchimie-affiche", "affiche-battement-de-coeur", "affiche-iris-deux-regards"))
W = Image.new("RGB", (6 * 400, 3 * 400), "white")
sv = [S("/home/claude/kemi-shop/img/vi-har-kemi-1-huvudbild.jpg"), S("/home/claude/anatomi-shop/img/hjartslag-tavla-1-huvudbild.jpg"), S("/home/claude/anatomi-shop/img/iristavla-1-huvudbild.jpg")]
for r, im in enumerate(sv):
    im = im.copy(); im.thumbnail((396, 396)); W.paste(im, (0, r * 400))
for c, (l, n) in enumerate(N.items()):
    k = sorted(glob.glob(f"/tmp/seed-kemi{l}-30x40-Kemi-*-portrait.jpg"))
    print(l, [x.split("Kemi-")[1] for x in k])
    STD = [x for x in k if not any(s in x for s in ("ilver", "old", "Gulds", "Sølv", "Guld", "ulta", "opea", "or-", "argent", "Noces", "wedding", "häät"))]
    f = STD[0]
    for r, (src, ram) in enumerate(((f, "ek"), (f"tryck/hjartslag-{l}.jpg", "ek"), (f"tryck/iris-{l}.jpg", "ek"))):
        m.hero(S(src), ram, U + n[r] + ".jpg", S=1600)
        im = Image.open(U + n[r] + ".jpg"); im.thumbnail((396, 396)); W.paste(im, ((c + 1) * 400, r * 400))
W.save("ark12.jpg", quality=90)
