import sys, glob; sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image
S = lambda p: Image.open(p).convert("RGB")
U = "/home/claude/blogg/kropp/"
N = dict(da="abc-plakat-med-navn", de="abc-poster-mit-namen", fr="affiche-alphabet-prenom")
W = Image.new("RGB", (4 * 600, 600), "white")
import subprocess
o = subprocess.run('find /tmp /home/claude -name "abc-tavla-1-huvudbild.jpg" 2>/dev/null | head -1', shell=True, capture_output=True, text=True).stdout.strip()
im = S(o); im.thumbnail((596, 596)); W.paste(im, (0, 0))
for i, (l, n) in enumerate(N.items()):
    f = [x for x in sorted(glob.glob(f"/tmp/seed-abc{l}-30x40-ABC-*-landscape.jpg")) if "ABC-ABC" in x or "avec_les_amis" in x or "amis" in x][0]
    print(l, f)
    m.hero(S(f), "ek", U + n + ".jpg", S=1600)
    im = Image.open(U + n + ".jpg"); im.thumbnail((596, 596)); W.paste(im, ((i + 1) * 600, 0))
W.save("ark11.jpg", quality=90)
