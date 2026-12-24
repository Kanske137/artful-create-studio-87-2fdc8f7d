"""Startsidans nyhetsbild: tavelvägg på mörk vägg, dator 2400x1500 och mobil 1200x1600."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop"); sys.path.insert(0, "/home/claude/fakta-shop")
import numpy as np, cv2
from PIL import Image
import mockup as m
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
H = "/home/claude/"
SRC = dict(
    rav="/tmp/seed-a-rav-30x40-Fakta-Faktaplansch-portrait.jpg",
    bokstav=H + "barn-shop/img/bokstavsposter-stil-angen.jpg",
    hjarta=H + "anatomi-shop/img/anatomisk-plansch-stil-akta-farger.jpg",
    fagel=H + "fagel/img/fagelplansch-stil-faglarna-vid-vart-hus.jpg",
    period=H + "kemi-shop/img/periodiska-systemet-tavla-stil-klassisk.jpg",
    abc=H + "barn-shop/img/abc-tavla-stil-havet.jpg",
    kemi=H + "kemi-shop/img/vi-har-kemi-stil-par.jpg",
)
def vagg(w, h, farg=(60, 78, 80)):
    g = cv2.imread(H + "artful-create-studio-87-2fdc8f7d/src/assets/mockups/poster-wall.jpg", 0)[:740]
    g = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 14)
    g = cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); g = g / g.mean(); g = 1 + (g - 1) * 1.5
    n = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (h, w)).astype(np.float32), (0, 0), 1.2) * 0.012
    return np.clip(np.array(farg, np.float32)[None, None] * (g + n)[..., None], 0, 255)
def tavla(k, hojd, ram):
    f = m.framed(Image.open(SRC[k]).convert("RGB"), ram); s = hojd / f.height
    return f.resize((round(f.width * s), round(hojd)), Image.LANCZOS)
def satt(bg, f, cx, cy):
    H_, W_ = bg.shape[:2]; h, w = f.height, f.width; x, y = round(cx - w / 2), round(cy - h / 2)
    mask = np.zeros((H_, W_), np.float32); mask[y:y + h, x:x + w] = 1
    big = cv2.GaussianBlur(np.roll(np.roll(mask, 22, 0), 12, 1), (0, 0), 26); tight = cv2.GaussianBlur(np.roll(mask, 5, 0), (0, 0), 5)
    bg = bg * (1 - 0.42 * big - 0.3 * tight)[..., None]; bg[y:y + h, x:x + w] = np.asarray(f, np.float32); return bg
def spara(bg, p): Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(p, quality=88, optimize=False); print(p, bg.shape)
if __name__ == "__main__":
    bg = vagg(2400, 1500)
    rad = [("fagel", 430, "ek"), ("rav", 600, "ek"), ("hjarta", 760, "ek"), ("bokstav", 600, "vit"), ("abc", 430, "ek")]
    f = [tavla(*r) for r in rad]; gap = 48; x = (2400 - sum(t.width for t in f) - gap * 4) / 2
    for t in f:
        bg = satt(bg, t, x + t.width / 2, 560); x += t.width + gap
    spara(bg, "/home/claude/tema/bild/startsida-nya-tavlor.jpg")
    # Mobil: bildrutan är 0,42 till 0,53 i proportion, så sex hela tavlor i två spalter inom den säkra ytan.
    bg = vagg(1200, 2400); h = 520; gx = 44; gy = 44; y = 96
    for rad in [("rav", "ek", "bokstav", "vit"), ("hjarta", "ek", "fagel", "ek"), ("kemi", "ek", "abc", "vit")]:
        a, b = tavla(rad[0], h, rad[1]), tavla(rad[2], h, rad[3])
        x = (1200 - a.width - b.width - gx) / 2
        bg = satt(bg, a, x + a.width / 2, y + h / 2); bg = satt(bg, b, x + a.width + gx + b.width / 2, y + h / 2); y += h + gy
    spara(bg, "/home/claude/tema/bild/startsida-nya-tavlor-mobil.jpg")
