"""Produktbilder för Fångsttavlan. Bygger på tryckrenderarens bilder i
/tmp/seed-faprod-30x40-Fangst-*.jpg (SEED_HIRES=1), karpen i Fångsten
(/tmp/seed-fakarp-...) och planschen med alla tretton fiskar (/tmp/catch/fish-chart.jpg)."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image

OUT = "/home/claude/fangst/img"
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
P = "fangsttavla"


def src(style, tag="faprod"):
    return Image.open(f"/tmp/seed-{tag}-30x40-Fangst-{style.replace(' ', '_')}-portrait.jpg").convert("RGB")


STYLES = [("Fångsten", "fangsten"), ("Måttbandet", "mattbandet"), ("Skolplansch", "skolplansch"),
          ("Säsongens fångster", "sasongens-fangster"), ("Linjeteckning", "linjeteckning")]

m.hero(src("Fångsten"), "ek", f"{OUT}/{P}-1-huvudbild.jpg")
m.sheet([(n, src(n)) for n, _ in STYLES], f"{OUT}/{P}-2-stilar.jpg", 3, label_px=30, gap=90, margin=120)
m.flat(Image.open("/tmp/catch/fish-chart.jpg").convert("RGB"), f"{OUT}/{P}-3-alla-fiskar.jpg")
m.hero(src("Måttbandet"), "vit", f"{OUT}/{P}-4-mattbandet.jpg")
m.hero(src("Skolplansch"), "ek", f"{OUT}/{P}-5-skolplansch.jpg")
m.hero(src("Säsongens fångster"), "svart", f"{OUT}/{P}-6-sasongens-fangster.jpg")
m.hero(src("Linjeteckning"), "svart", f"{OUT}/{P}-7-linjeteckning.jpg")
m.hero(src("Fångsten", "fakarp"), "vit", f"{OUT}/{P}-8-karp.jpg")
k = src("Skolplansch")
w, h = k.size
side = int(w * 0.5)
x0, y0 = int(w * 0.11), int(h * 0.212)
k.crop((x0, y0, x0 + side, y0 + side)).resize((2000, 2000), Image.LANCZOS).save(f"{OUT}/{P}-9-detalj.jpg", quality=90, optimize=False)
for n, s in STYLES:
    m.flat(src(n), f"{OUT}/{P}-stil-{s}.jpg")
print("klart")
