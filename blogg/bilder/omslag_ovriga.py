from omslag import *
S = lambda p: Image.open(p).convert("RGB")
T = "/tmp/anat/prod/"
BL = "/tmp/seed-prod-30x40-Blommor-"
FG = "/tmp/seed-fgprod-30x40-Fagel-"
import sys
vad = sys.argv[1:] or ["faglar", "ssk", "manad", "mormor"]
if "faglar" in vad:
    scen("omslag/faglar-vid-fagelbordet.jpg",
         [(S(FG + "Skolplansch-portrait.jpg"), "ek", 690, 400), (S(FG + "Familjen_på_grenen-portrait.jpg"), "vit", 600, 1505), (S(FG + "Fåglarna_vid_vårt_hus-portrait.jpg"), "svart", 770, 962)],
         top=(222, 228, 224), bottom=(206, 214, 209), hyll_y=960)
if "ssk" in vad:
    scen("omslag/examenspresent-sjukskoterska.jpg",
         [(S(T + "ap-Äkta färger.jpg"), "ek", 700, 392), (S(T + "ap-Medaljong.jpg"), "vit", 600, 1507), (S("tryck/ssk-examen.jpg"), "ek", 780, 962)],
         top=(232, 236, 238), bottom=(217, 223, 226), hyll_y=960)
if "manad" in vad:
    scen("omslag/manadsblommor.jpg",
         [(S(BL + "En_blomma-portrait.jpg"), "vit", 610, 420), (S(BL + "Buketten-portrait.jpg"), "vit", 670, 1520), (S("/tmp/seed-months-30x40-Blommor-Herbarium-portrait.jpg"), "ek", 810, 962)],
         top=(244, 234, 228), bottom=(233, 220, 212), hyll_y=970)
if "mormor" in vad:
    scen("omslag/present-till-mormor-och-farmor.jpg",
         [(S("tryck/barnbarnens-hander.jpg"), "ek", 690, 396), (S(BL + "Pressade_blommor-portrait.jpg"), "vit", 610, 1508), (S(BL + "Rad_med_namn-portrait.jpg"), "ek", 780, 962)],
         top=(240, 236, 226), bottom=(227, 221, 208), hyll_y=960)
