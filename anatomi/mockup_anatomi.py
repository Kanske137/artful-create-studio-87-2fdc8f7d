"""Produktbilder för anatomiprodukterna. Bygger på tryckrenderarens bilder i
/tmp/anat/prod/*.jpg (zz-anatomy-prod-render.test.ts, jobs.json)."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image

SRC = "/tmp/anat/prod"
OUT = "/home/claude/anatomi-shop/img"
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)


def src(tag):
    return Image.open(f"{SRC}/{tag}.jpg").convert("RGB")


def crop(tag, x0, y0, side, out, px=2000):
    im = src(tag)
    w, h = im.size
    s = int(w * side)
    x, y = int(w * x0), int(h * y0)
    im.crop((x, y, x + s, y + s)).resize((px, px), Image.LANCZOS).save(out, quality=90, optimize=False)


def P(h, name):
    return f"{OUT}/{h}-{name}.jpg"


only = sys.argv[1:] or None


def want(h):
    return only is None or h in only


# ---------------------------------------------------------------- Anatomisk plansch
h = "anatomisk-plansch"
if want(h):
    m.hero(src("ap-Äkta färger"), "ek", P(h, "1-huvudbild"))
    m.sheet([(n, src("ap-" + n)) for n in ["Äkta färger", "Skolplansch", "Anatomibok", "Ritning", "Medaljong", "Tandkarta", "Samling"]], P(h, "2-stilar"), 4, label_px=26, gap=70, margin=100)
    m.sheet([("Hjärtat", src("ap-Äkta färger")), ("Hjärnan", src("ap-motiv-brain")), ("Lungorna", src("ap-motiv-lungs")), ("Handen", src("ap-motiv-hand")), ("Tänderna", src("ap-motiv-teeth"))], P(h, "3-motiv"), 3, label_px=28, gap=80, margin=110)
    m.hero(src("ap-Skolplansch"), "svart", P(h, "4-skolplansch"))
    m.hero(src("ap-Anatomibok"), "ek", P(h, "5-anatomibok"))
    m.hero(src("ap-Ritning"), "vit", P(h, "6-ritning"))
    m.hero(src("ap-Medaljong"), "vit", P(h, "7-medaljong"))
    m.hero(src("ap-Tandkarta"), "ek", P(h, "8-tandkarta"))
    m.hero(src("ap-Samling"), "svart", P(h, "9-samling"))
    crop("ap-Äkta färger", 0.04, 0.17, 0.5, P(h, "10-detalj"))
    for n, s in [("Äkta färger", "akta-farger"), ("Skolplansch", "skolplansch"), ("Anatomibok", "anatomibok"), ("Ritning", "ritning"), ("Medaljong", "medaljong"), ("Tandkarta", "tandkarta"), ("Samling", "samling")]:
        m.flat(src("ap-" + n), P(h, "stil-" + s))

# ---------------------------------------------------------------- Röntgentavla
h = "rontgentavla"
if want(h):
    m.hero(src("x-Familjens händer-portrait"), "ek", P(h, "1-huvudbild"))
    m.sheet([(n, src(f"x-{n}-portrait")) for n in ["Handen", "Familjens händer", "Hej, lilla du", "Liggande med text"]], P(h, "2-stilar"), 4, label_px=26, gap=70, margin=100)
    m.hero(src("x-Handen-portrait"), "vit", P(h, "3-handen"))
    m.hero(src("x-Hej, lilla du-landscape"), "ek", P(h, "4-hej-lilla-du"))
    m.hero(src("x-Liggande med text-landscape"), "svart", P(h, "5-liggande-med-text"))
    m.hero(src("x-benalder"), "vit", P(h, "6-benalder"))
    crop("x-Handen-portrait", 0.27, 0.42, 0.46, P(h, "7-detalj"))
    for n, s, o in [("Handen", "handen", "portrait"), ("Familjens händer", "familjens-hander", "portrait"), ("Hej, lilla du", "hej-lilla-du", "landscape"), ("Liggande med text", "liggande-med-text", "landscape")]:
        m.flat(src(f"x-{n}-{o}"), P(h, "stil-" + s))

# ---------------------------------------------------------------- Iristavla
h = "iristavla"
if want(h):
    m.hero(src("i-Två blickar"), "ek", P(h, "1-huvudbild"))
    m.sheet([(n, src("i-" + n)) for n in ["Ett öga", "Två blickar", "Familjens ögon"]], P(h, "2-stilar"), 3, label_px=30, gap=90, margin=120)
    m.sheet([("Blå", src("i-Ett öga")), ("Gröna", src("i-farg-green")), ("Bruna", src("i-farg-brown")), ("Nötbruna", src("i-farg-hazel")), ("Grå", src("i-farg-gray"))], P(h, "3-ogonfarger"), 3, label_px=28, gap=80, margin=110)
    m.hero(src("i-Familjens ögon"), "vit", P(h, "4-familjens-ogon"))
    m.hero(src("i-Ett öga"), "ek", P(h, "5-ett-oga"))
    crop("i-Ett öga", 0.18, 0.2, 0.64, P(h, "6-detalj"))
    for n, s in [("Ett öga", "ett-oga"), ("Två blickar", "tva-blickar"), ("Familjens ögon", "familjens-ogon")]:
        m.flat(src("i-" + n), P(h, "stil-" + s))

# ---------------------------------------------------------------- Hjärtslag
h = "hjartslag-tavla"
if want(h):
    m.hero(src("h-Hjärtslag"), "ek", P(h, "1-huvudbild"))
    m.sheet([(n, src("h-" + n)) for n in ["Hjärtslag", "Första hjärtslaget"]], P(h, "2-stilar"), 2, label_px=30, gap=110, margin=150)
    m.hero(src("h-Första hjärtslaget"), "vit", P(h, "3-forsta-hjartslaget"))
    crop("h-Första hjärtslaget", 0.055, 0.30, 0.37, P(h, "4-detalj"))
    for n, s in [("Hjärtslag", "hjartslag"), ("Första hjärtslaget", "forsta-hjartslaget")]:
        m.flat(src("h-" + n), P(h, "stil-" + s))

# ---------------------------------------------------------------- Mammas hjärta och pappas hjärna
h = "mammas-hjarta-pappas-hjarna"
if want(h):
    m.hero(src("e-Mammas hjärta"), "ek", P(h, "1-huvudbild"))
    m.sheet([(n, src("e-" + n)) for n in ["Mammas hjärta", "Pappas hjärna"]], P(h, "2-stilar"), 2, label_px=30, gap=110, margin=150)
    m.hero(src("e-Pappas hjärna"), "svart", P(h, "3-pappas-hjarna"))
    crop("e-Mammas hjärta", 0.05, 0.2, 0.5, P(h, "4-detalj"))
    for n, s in [("Mammas hjärta", "mammas-hjarta"), ("Pappas hjärna", "pappas-hjarna")]:
        m.flat(src("e-" + n), P(h, "stil-" + s))

# ---------------------------------------------------------------- Examenstavla och Disputationstavla
h = "examenstavla"
if want(h):
    m.hero(src("ex-Examen"), "ek", P(h, "1-huvudbild"))
    m.sheet([(n, src("ex-" + n)) for n in ["Examen", "Spikbladet", "Doktorshatten"]], P(h, "2-stilar"), 3, label_px=30, gap=90, margin=120)
    m.sheet([("Hjärtat", src("ex-Examen")), ("Hjärnan", src("ex-motiv-brain")), ("Tänderna", src("ex-motiv-teeth")), ("Ögat", src("ex-motiv-iris")), ("Handen", src("ex-motiv-hand")), ("Bara kransen", src("ex-motiv-ingen"))], P(h, "3-motiv"), 3, label_px=28, gap=80, margin=110)
    m.hero(src("ex-Spikbladet"), "vit", P(h, "4-spikbladet"))
    m.hero(src("ex-Doktorshatten"), "ek", P(h, "5-doktorshatten"))
    crop("ex-Examen", 0.14, 0.06, 0.72, P(h, "6-detalj"))
    for n, s in [("Examen", "examen"), ("Spikbladet", "spikbladet"), ("Doktorshatten", "doktorshatten")]:
        m.flat(src("ex-" + n), P(h, "stil-" + s))
h = "disputationstavla"
if want(h):
    m.hero(src("ex-Spikbladet"), "ek", P(h, "1-huvudbild"))
    m.sheet([(n, src("ex-" + n)) for n in ["Spikbladet", "Doktorshatten", "Examen"]], P(h, "2-stilar"), 3, label_px=30, gap=90, margin=120)
    m.hero(src("ex-Doktorshatten"), "vit", P(h, "3-doktorshatten"))
    crop("ex-Spikbladet", 0.22, 0.12, 0.56, P(h, "4-detalj"))
print("klart")
