"""Produktbilder för Örebro tavla. Bygger på tryckrenderarens bilder i
/tmp/places/seed-hi-30x40-*.jpg (zz-places-seed-render, SEED_HIRES=1)."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image

OUT = "/home/claude/platser-shop/img"
H = "orebro-tavla"
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
STYLES = ["Linjer", "Akvarell", "Natt", "Retro", "Tidskrift", "Ritning", "Faktaplansch", "Vykort"]


def src(style, place):
    return Image.open(f"/tmp/places/seed-hi-30x40-{style}-portrait-{place}.jpg").convert("RGB")


def P(name):
    return f"{OUT}/{H}-{name}.jpg"


def crop(im, x0, y0, side, out, px=2000):
    w, h = im.size
    s = int(w * side)
    x, y = int(w * x0), int(h * y0)
    im.crop((x, y, x + s, y + s)).resize((px, px), Image.LANCZOS).save(out, quality=90, optimize=False)


# Vartannat landmärke i stilarket, så att båda syns i alla storlekar.
MIX = dict(Linjer="slottet", Akvarell="slottet", Natt="svampen", Retro="slottet", Tidskrift="svampen", Ritning="svampen", Faktaplansch="slottet", Vykort="svampen")
m.hero(src("Retro", "svampen"), "ek", P("1-huvudbild"))
m.sheet([(s, src(s, MIX[s])) for s in STYLES], P("2-stilar"), 4, label_px=26, gap=70, margin=100)
m.sheet([("Svampen", src("Linjer", "svampen")), ("Örebro slott", src("Linjer", "slottet"))], P("3-platser"), 2, label_px=30, gap=110, margin=150)
m.hero(src("Akvarell", "slottet"), "ek", P("4-akvarell-slottet"))
m.hero(src("Faktaplansch", "svampen"), "vit", P("5-faktaplansch-svampen"))
m.hero(src("Ritning", "slottet"), "svart", P("6-ritning-slottet"))
m.hero(src("Tidskrift", "svampen"), "vit", P("7-tidskrift-svampen"))
m.hero(src("Vykort", "slottet"), "ek", P("8-vykort-slottet"))
m.hero(src("Natt", "slottet"), "svart", P("9-natt-slottet"))
crop(src("Akvarell", "slottet"), 0.04, 0.14, 0.52, P("10-detalj"))
for s in STYLES:
    m.flat(src(s, MIX[s]), P("stil-" + s.lower()))
print("klart")
