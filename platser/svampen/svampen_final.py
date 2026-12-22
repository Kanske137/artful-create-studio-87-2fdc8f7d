"""Slutlig modell (32 ytor / 16 veck) + linjer för överlägg på fotona."""
import json
import numpy as np
from svampen_fit2 import unpack
from svampen_model import contour

F4 = json.load(open("fit4_32.json"))
x = np.array(F4["x"]); TC = F4["tc"]; NF = F4["Nf"]
p, ca, cb = unpack(x)

def mast_z(cam, yimg):
    zs = np.linspace(p.Z2, 90, 4000)
    uv = cam.project(np.stack([np.zeros_like(zs), np.zeros_like(zs), zs], -1))
    return zs[np.argmin(np.abs(uv[:, 1] - yimg))]

def model_lines(cam, mast_top):
    L = []
    for poly in contour(p, cam):
        L.append(("sil", poly))
    step = 360.0 / NF
    a = np.radians(TC + step * np.arange(NF))
    # kantbandets hörn (vertikala linjer) och under/överkant som polygon
    for zz in (p.Z1, p.Z2):
        P = np.stack([p.R * np.cos(np.append(a, a[0])), p.R * np.sin(np.append(a, a[0])), np.full(NF + 1, zz)], -1)
        L.append(("rim", cam.project(P)))
    # vecklinjer: från hörnen ned längs konen till skaftet och vidare längs skaftet
    zz = np.linspace(0.0, p.Z1, 260)
    rr = p.r(zz)
    for ak in a:
        P = np.stack([rr * np.cos(ak), rr * np.sin(ak), zz], -1)
        L.append(("fold", cam.project(P)))
    P = np.array([[0, 0, p.Z2], [0, 0, mast_top]])
    L.append(("mast", cam.project(P)))
    return L

if __name__ == "__main__":
    mtB = mast_z(cb, 299.0)
    print("mast topp enligt B: %.1f m" % mtB)
    print("profil: RS %.3f s %.4f zc %.3f w %.3f hf %.3f Z1 %.3f Z2 %.3f R %.1f" % (p.RS, p.s, p.zc, p.w, p.hf, p.Z1, p.Z2, p.R))
    print("B kamera: D %.2f hc %.2f phi %.3f psi %.4f k1 %.4f cx %.1f" % (cb.D, cb.hc, np.degrees(cb.phi), cb.psi, cb.k1, cb.cx))
    print("A kamera: F %.0f D %.1f hc %.1f cy %.1f cx %.1f" % (ca.F, ca.D, ca.hc, ca.cy, ca.cx))
    # vinkel: lutning på undersidan
    print("undersidans lutning %.1f grader från horisontalen" % np.degrees(np.arctan(1 / p.s)))
    for nm, cam in (("A", ca), ("B", cb)):
        L = model_lines(cam, mtB)
        out = [{"k": k, "pts": np.round(pl[np.isfinite(pl).all(1)], 1)[:: max(1, len(pl) // 300)].tolist()} for k, pl in L]
        json.dump(out, open(f"overlay_{nm}.json", "w"))
        print(nm, "linjer:", len(out), "bytes", len(json.dumps(out)))
