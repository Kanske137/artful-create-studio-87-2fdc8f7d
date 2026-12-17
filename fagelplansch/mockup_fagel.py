"""Produktbilder för Fågelplanschen. Bygger på tryckrenderarens bilder i
/tmp/seed-fgprod-30x40-Fagel-*.jpg (SEED_HIRES=1), sex fåglar vid
sommarstugan (/tmp/seed-fgsex-...), familjen med fem (/tmp/seed-fgfem-...)
och planschen med alla tjugo fåglar (/tmp/birds/bird-chart.jpg)."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image

OUT = "/home/claude/fagel/img"
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
P = "fagelplansch"


def src(style, tag="fgprod"):
    return Image.open(f"/tmp/seed-{tag}-30x40-Fagel-{style.replace(' ', '_')}-portrait.jpg").convert("RGB")


STYLES = [("Fåglarna vid vårt hus", "faglarna-vid-vart-hus"), ("Familjen på grenen", "familjen-pa-grenen"), ("Skolplansch", "skolplansch")]

m.hero(src("Fåglarna vid vårt hus"), "ek", f"{OUT}/{P}-1-huvudbild.jpg")
m.sheet([(n, src(n)) for n, _ in STYLES], f"{OUT}/{P}-2-stilar.jpg", 3, label_px=30, gap=90, margin=120)
m.flat(Image.open("/tmp/birds/bird-chart.jpg").convert("RGB"), f"{OUT}/{P}-3-alla-faglar.jpg")
m.hero(src("Familjen på grenen"), "vit", f"{OUT}/{P}-4-familjen-pa-grenen.jpg")
m.hero(src("Skolplansch"), "ek", f"{OUT}/{P}-5-skolplansch.jpg")
m.hero(src("Fåglarna vid vårt hus", "fgsex"), "svart", f"{OUT}/{P}-6-sex-faglar.jpg")
m.hero(src("Familjen på grenen", "fgfem"), "vit", f"{OUT}/{P}-7-familj-med-fem.jpg")
k = src("Skolplansch")
w, h = k.size
side = int(w * float(sys.argv[3]) if len(sys.argv) > 3 else w * 0.36)
x0 = int(w * (float(sys.argv[1]) if len(sys.argv) > 1 else 0.14))
y0 = int(h * (float(sys.argv[2]) if len(sys.argv) > 2 else 0.255))
k.crop((x0, y0, x0 + side, y0 + side)).resize((2000, 2000), Image.LANCZOS).save(f"{OUT}/{P}-8-detalj.jpg", quality=90, optimize=False)
for n, s in STYLES:
    m.flat(src(n), f"{OUT}/{P}-stil-{s}.jpg")
print("klart")
