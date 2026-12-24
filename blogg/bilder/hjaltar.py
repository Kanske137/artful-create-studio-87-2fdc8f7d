import sys; sys.path.insert(0, "/home/claude/kemi-shop")
import mockup as m
from PIL import Image
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
S = lambda p: Image.open(p).convert("RGB")
U = "/home/claude/blogg/kropp/"
import os; os.makedirs(U, exist_ok=True)
m.hero(S("tryck/ssk-examen.jpg"), "ek", U + "examenstavla-sjukskoterska.jpg", S=1600)
m.hero(S("tryck/mormors-hjarta.jpg"), "vit", U + "mormors-hjarta-tavla.jpg", S=1600)
m.hero(S("tryck/barnbarnens-hander.jpg"), "ek", U + "barnbarnens-hander-rontgentavla.jpg", S=1600)
m.hero(S("/tmp/seed-prod-30x40-Blommor-Rad_med_namn-portrait.jpg"), "ek", U + "mormors-tradgard-fodelseblommor.jpg", S=1600)
import glob
NAMN = dict(zip(range(1, 13), ["januari-snodroppe", "februari-viol", "mars-pasklilja", "april-tusenskona", "maj-liljekonvalj", "juni-ros", "juli-riddarsporre", "augusti-vallmo", "september-aster", "oktober-ringblomma", "november-krysantemum", "december-jarnek"]))
for f in sorted(glob.glob("tryck/manad-*.jpg")):
    n = int(f.split("manad-")[1][:2]); im = S(f)
    im.crop((120, 90, 880, 1130)).save(U + f"manadsblomma-{NAMN[n]}.jpg", quality=88)
F = dict(sv=dict(mesar="mesar-vid-fagelbordet", finkar="finkar-vid-fagelbordet", sparvar="sparvar-vid-fagelbordet", trastar="koltrast-rodhake-vid-fagelbordet"),
         fi=dict(mesar="tiaiset-lintulaudalla", finkar="peipot-lintulaudalla", sparvar="varpuset-lintulaudalla", trastar="mustarastas-punarinta-lintulaudalla"),
         da=dict(mesar="mejser-ved-foderbraettet", finkar="finker-ved-foderbraettet", sparvar="spurve-ved-foderbraettet", trastar="solsort-rodhals-ved-foderbraettet"))
for l, d in F.items():
    for k, n in d.items(): S(f"tryck/faglar-{k}-{l}.jpg").save(U + n + ".jpg", quality=88)
