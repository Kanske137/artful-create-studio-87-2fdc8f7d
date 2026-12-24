"""Omslagsbilder till bloggartiklarna: inramade tavlor på en tavelhylla, 1920x1080."""
import sys
sys.path.insert(0, "/home/claude/kemi-shop")
import numpy as np, cv2, math
from PIL import Image, ImageDraw
import mockup as m

m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
m.FRAMES["valnot"] = dict(base=(112, 78, 54), contrast=1.0)
W, H = 1920, 1080


def vagg(top, bottom, seed=3):
    bg = m.wall((W, H), top, bottom).astype(np.float32)
    rng = np.random.default_rng(seed)
    n = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2)
    n2 = cv2.GaussianBlur(rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32), (0, 0), 6)
    n2 = cv2.resize(n2 / np.abs(n2).max(), (W, H))
    bg *= (1 + 0.006 * n + 0.012 * n2)[..., None]
    # Mjukt fönsterljus snett in från vänster.
    mask = np.zeros((H, W), np.uint8)
    for k in range(2):
        x = 150 + k * 520
        cv2.fillConvexPoly(mask, np.array([[x, -40], [x + 430, -40], [x + 900, 900], [x + 470, 900]], np.int32), 255)
    ljus = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 38)
    bg *= (1 + 0.035 * ljus)[..., None]
    return np.clip(bg, 0, 255)


def skugga(bg, x, y, w, h, dx=26, dy=18, s=30, a=0.20):
    mask = np.zeros((H, W), np.float32)
    mask[max(0, y + dy):min(H, y + h + 4), max(0, x + dx):min(W, x + w + dx)] = 1
    big = cv2.GaussianBlur(mask, (0, 0), s)
    tight = np.zeros((H, W), np.float32)
    tight[max(0, y + 4):min(H, y + h + 2), max(0, x + 5):min(W, x + w + 7)] = 1
    tight = cv2.GaussianBlur(tight, (0, 0), 7)
    return bg * (1 - a * big - 0.16 * tight)[..., None]


def hylla(bg, y, farg=(222, 201, 168)):
    d = 16  # hyllans ovansida
    f = 30  # framkant
    x0, x1 = 90, W - 90
    mask = np.zeros((H, W), np.float32)
    mask[y + d + f - 6:y + d + f + 46, x0 + 14:x1 + 14] = 1
    bg = bg * (1 - 0.30 * cv2.GaussianBlur(mask, (0, 0), 20))[..., None]
    top = m.wood(x1 - x0, d, farg, 11, 0.8) * 1.06
    fram = m.wood(x1 - x0, f, farg, 12, 1.0) * 0.93
    fram[:2] *= 1.08
    fram[-3:] *= 0.86
    bg[y:y + d, x0:x1] = np.clip(top, 0, 255)
    bg[y + d:y + d + f, x0:x1] = np.clip(fram, 0, 255)
    return bg


def vimplar(bg, farger, y0=66, svaj=70, n=17):
    """Vimpelrad över väggen, ritad i 2x och nedskalad."""
    S = 2
    im = Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).resize((W * S, H * S), Image.BICUBIC)
    d = ImageDraw.Draw(im)
    yf = lambda x: (y0 + svaj * 4 * (x / W) * (1 - x / W)) * S
    pts = [(x * S, yf(x)) for x in range(-20, W + 21, 8)]
    # skugga
    sk = np.zeros((H * S, W * S), np.float32)
    flaggor = []
    bw = (W + 40) / n
    for i in range(n):
        xa = -20 + i * bw + 9; xb = xa + bw - 18
        a = (xa * S, yf(xa)); b = (xb * S, yf(xb))
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        L = 104 * S
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        spets = (mx - math.sin(ang) * L, my + math.cos(ang) * L)
        flaggor.append((a, b, spets, farger[i % len(farger)]))
        cv2.fillConvexPoly(sk, np.array([a, b, spets], np.int32) + np.array([16, 18]), 1.0)
    sk = cv2.GaussianBlur(sk, (0, 0), 14)
    arr = np.asarray(im, np.float32) * (1 - 0.16 * sk)[..., None]
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for i, (a, b, s, f) in enumerate(flaggor):
        d.polygon([a, b, s], fill=f)
        ljus = tuple(min(255, int(c + (255 - c) * 0.42)) for c in f)
        if i % 3 == 1:  # prickar
            for r in range(5):
                for c in range(5):
                    t = (r + 0.7) / 5.6; u = (c + 0.5 + 0.5 * (r % 2)) / 5
                    x = a[0] + (b[0] - a[0]) * u; y = a[1] + (b[1] - a[1]) * u
                    x += (s[0] - (a[0] + b[0]) / 2) * t; y += (s[1] - (a[1] + b[1]) / 2) * t
                    if abs(u - 0.5) < 0.5 * (1 - t) - 0.06:
                        d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=ljus)
        elif i % 3 == 2:  # ränder
            for r in range(1, 6):
                t = r / 6.2
                l = (1 - t) * 0.5
                p = [(a[0] + (b[0] - a[0]) * (0.5 - l) + (s[0] - (a[0] + b[0]) / 2) * t, a[1] + (b[1] - a[1]) * (0.5 - l) + (s[1] - (a[1] + b[1]) / 2) * t),
                     (a[0] + (b[0] - a[0]) * (0.5 + l) + (s[0] - (a[0] + b[0]) / 2) * t, a[1] + (b[1] - a[1]) * (0.5 + l) + (s[1] - (a[1] + b[1]) / 2) * t)]
                d.line(p, fill=ljus, width=9)
    d.line(pts, fill=(236, 230, 220), width=9, joint="curve")
    return np.asarray(im.resize((W, H), Image.LANCZOS), np.float32)


def scen(ut, tavlor, top=(246, 242, 235), bottom=(236, 230, 221), hyll_y=930, vimpel=None, hyllfarg=(222, 201, 168), ram=0.036):
    """tavlor: (bild, ram, höjd i px, x-mitt). Ritas i ordning, sist hamnar främst."""
    bg = vagg(top, bottom)
    if vimpel:
        bg = vimplar(bg, vimpel)
    bg = hylla(bg, hyll_y, hyllfarg)
    for bild, kind, h, xm in tavlor:
        im = bild if isinstance(bild, Image.Image) else Image.open(bild).convert("RGB")
        f = m.framed(im, kind, ram) if kind else im
        w = round(f.width * h / f.height)
        f = f.resize((w, h), Image.LANCZOS)
        x, y = round(xm - w / 2), hyll_y + 9 - h
        bg = skugga(bg, x, y, w, h)
        bg[y:y + h, x:x + w] = np.asarray(f, np.float32)
        # kontaktskugga på hyllan
        k = np.zeros((H, W), np.float32); k[hyll_y + 6:hyll_y + 12, x:x + w] = 1
        k = cv2.GaussianBlur(k, (0, 0), 4); k[:hyll_y + 9] = 0
        bg = bg * (1 - 0.35 * k)[..., None]
    Image.fromarray(np.clip(bg, 0, 255).astype(np.uint8)).save(ut, quality=90, optimize=False)


if __name__ == "__main__":
    B = "/home/claude/barn-shop/img/"
    F11 = "/home/claude/artful-create-studio-87-2fdc8f7d/docs/product-images/fodelsetavla-1-1/fodelsetavla-1-1-1-huvudbild.jpg"
    fb = Image.open(F11).convert("RGB")
    print(fb.size)
