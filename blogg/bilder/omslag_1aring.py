from omslag import *
B = "/home/claude/barn-shop/img/"
F11 = "/home/claude/artful-create-studio-87-2fdc8f7d/docs/product-images/fodelsetavla-1-1/fodelsetavla-1-1-1-huvudbild.jpg"
fodelse = Image.open(F11).convert("RGB").crop((446, 224, 1554, 1767))
VIMP = [(224, 160, 150), (240, 205, 140), (159, 190, 160), (160, 184, 208), (205, 150, 165)]
scen("omslag/present-till-1-aring.jpg",
     [(fodelse, "ek", 690, 430),
      (B + "bokstavsposter-stil-regnbagen.jpg", "vit", 580, 1470),
      (B + "namntavla-barn-stil-namnet-med-djur.jpg", "ek", 660, 958)],
     top=(247, 243, 236), bottom=(238, 232, 222), vimpel=VIMP, hyll_y=950)
