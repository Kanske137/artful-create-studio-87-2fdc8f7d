from omslag import *
B = "/home/claude/barn-shop/img/"
# Födelsetavlan med linjeteckningen (24 dec 2026)
fodelse = Image.open("/home/claude/fodelse-nytt/bilder/huvud.jpg").convert("RGB")
VIMP = [(224, 160, 150), (240, 205, 140), (159, 190, 160), (160, 184, 208), (205, 150, 165)]
scen("omslag/present-till-1-aring-linje.jpg",
     [(fodelse, "ek", 690, 430),
      (B + "bokstavsposter-stil-regnbagen.jpg", "vit", 580, 1470),
      (B + "namntavla-barn-stil-namnet-med-djur.jpg", "ek", 660, 958)],
     top=(247, 243, 236), bottom=(238, 232, 222), vimpel=VIMP, hyll_y=950)
