"""Produktbilder för Tavla med landskapsblomma. Bygger på tryckrenderarens
bilder i /tmp/seed-lsprod-30x40-Landskap-*.jpg (SEED_HIRES=1), huvudbilden med
Skåne (/tmp/seed-lshero-...) och planschen med alla 25 (/tmp/landskap-chart.jpg)."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image

OUT = "/home/claude/landskap/img"
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
P = "landskapsblommor-tavla"


def src(style, tag="lsprod"):
    return Image.open(f"/tmp/seed-{tag}-30x40-Landskap-{style.replace(' ', '_')}-portrait.jpg").convert("RGB")


STYLES = [("Landskapsblomman", "landskapsblomman"), ("Skolplansch", "skolplansch"), ("Två landskap", "tva-landskap"),
          ("Linjeteckning", "linjeteckning"), ("Hembygden", "hembygden"), ("Våra rötter", "vara-rotter")]

m.hero(src("Landskapsblomman", "lshero"), "ek", f"{OUT}/{P}-1-huvudbild.jpg")
m.sheet([(n, src(n)) for n, _ in STYLES], f"{OUT}/{P}-2-stilar.jpg", 3, label_px=30, gap=90, margin=120)
m.flat(Image.open("/tmp/landskap-chart.jpg").convert("RGB"), f"{OUT}/{P}-3-alla-landskap.jpg")
m.hero(src("Skolplansch"), "ek", f"{OUT}/{P}-4-skolplansch.jpg")
m.hero(src("Två landskap"), "vit", f"{OUT}/{P}-5-tva-landskap.jpg")
m.hero(src("Linjeteckning"), "svart", f"{OUT}/{P}-6-linjeteckning.jpg")
m.hero(src("Våra rötter"), "ek", f"{OUT}/{P}-7-vara-rotter.jpg")
m.hero(src("Hembygden"), "vit", f"{OUT}/{P}-8-hembygden.jpg")
k = src("Skolplansch")
w, h = k.size
side = int(w * 0.66)
x0, y0 = int((w - side) / 2), int(h * 0.13)
k.crop((x0, y0, x0 + side, y0 + side)).resize((2000, 2000), Image.LANCZOS).save(f"{OUT}/{P}-9-detalj.jpg", quality=90, optimize=False)
for n, s in STYLES:
    m.flat(src(n), f"{OUT}/{P}-stil-{s}.jpg")
print("klart")
