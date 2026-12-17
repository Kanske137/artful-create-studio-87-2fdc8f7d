"""Produktbilder för Tavla med födelseblommor. Bygger på tryckrenderarens
bilder i /tmp/seed-prod-30x40-Blommor-*.jpg och /tmp/seed-months-... (SEED_HIRES=1)."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image

OUT = "/home/claude/blommor-shop/img"
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
P = "fodelseblommor"


def src(style, tag="prod"):
    return Image.open(f"/tmp/seed-{tag}-30x40-Blommor-{style.replace(' ', '_')}-portrait.jpg").convert("RGB")


STYLES = [("Buketten", "buketten"), ("Rad med namn", "rad-med-namn"), ("Kransen", "kransen"), ("En blomma", "en-blomma"),
          ("Vasen", "vasen"), ("Herbarium", "herbarium"), ("Linjeteckning", "linjeteckning"), ("Pressade blommor", "pressade-blommor")]

m.hero(src("Buketten"), "ek", f"{OUT}/{P}-1-huvudbild.jpg")
m.sheet([(n, src(n)) for n, _ in STYLES], f"{OUT}/{P}-2-stilar.jpg", 4, label_px=26, gap=70, margin=100)
m.hero(src("Herbarium", "months"), "ek", f"{OUT}/{P}-3-manader.jpg")
m.hero(src("Vasen"), "vit", f"{OUT}/{P}-4-vasen.jpg")
m.hero(src("Kransen"), "svart", f"{OUT}/{P}-5-kransen.jpg")
m.hero(src("En blomma"), "vit", f"{OUT}/{P}-6-en-blomma.jpg")
m.hero(src("Pressade blommor"), "ek", f"{OUT}/{P}-7-pressade-blommor.jpg")
k = src("Buketten")
w, h = k.size
side = int(w * 0.56)
x0, y0 = int((w - side) / 2), int(h * 0.07)
k.crop((x0, y0, x0 + side, y0 + side)).resize((2000, 2000), Image.LANCZOS).save(f"{OUT}/{P}-8-detalj.jpg", quality=90, optimize=False)
for n, s in STYLES:
    m.flat(src(n), f"{OUT}/{P}-stil-{s}.jpg")
print("klart")
