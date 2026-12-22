"""Kalibrera kameran i foto A (Svampen1) med profilen fast, med kantbandets
underkant (närsidan) som extra data, och mät paviljongen och masten."""
import json
import numpy as np
from scipy.optimize import least_squares
from svampen_final import p, x as X0
from svampen_model import contour, row_extents, load_rows
from svampen_model2 import CameraK

A = load_rows("svampen1.json", 436, 820)
FB = np.array([(400,421),(415,418),(430,412),(445,406),(460,399),(475,396),(490,392),(505,389),(520,391),(535,388),(550,386),(565,384),(580,378),
               (640,374.5),(745,372.7),(860,378),
               (910,380),(925,382),(940,384),(955,386),(970,392),(985,396),(1000,399),(1015,403),(1030,403),(1045,407),(1060,412),(1075,423)], float)
NF = 32

def cam(v):
    return CameraK(np.exp(v[0]), v[1], v[2], v[3], v[4], v[5], v[6], 0.0)

def fascia_y(c, xs, tc):
    a = np.radians(tc + 360.0 / NF * np.arange(NF * 8) / 8)  # tät polygon (nära cirkel)
    a = np.radians(tc) + np.linspace(0, 2 * np.pi, NF + 1)
    P = np.stack([p.R * np.cos(a), p.R * np.sin(a), np.full_like(a, p.Z1)], -1)
    uv = c.project(P)
    near = np.cos(a) < 0
    q = uv[near]; o = np.argsort(q[:, 0]); q = q[o]
    return np.interp(xs, q[:, 0], q[:, 1])

def resid(v, tc=6.25):
    c = cam(v)
    L, R = row_extents(contour(p, c), A[:, 0])
    r1 = np.nan_to_num(np.concatenate([L - A[:, 1], R - A[:, 2]]), nan=60)
    r2 = fascia_y(c, FB[:, 0], tc) - FB[:, 1]
    return np.concatenate([r1, 1.5 * r2])

v0 = np.array([np.log(3700), 226.0, 10.0, 0.0, 0.007, 751.8, 900.0])
lo = np.array([np.log(1600), 40, -40, -0.3, -0.05, 650, -3000])
hi = np.array([np.log(5812), 3000, 120, 0.3, 0.05, 850, 5000])
best = None
for hc0 in (-20, 0, 15, 30, 45):
    for F0 in (2000, 3700, 5500):
        v = v0.copy(); v[2] = hc0; v[0] = np.log(F0); v[1] = 226 * F0 / 3700
        r = least_squares(resid, v, bounds=(lo, hi), loss="soft_l1", f_scale=2.0, x_scale="jac", max_nfev=2000)
        if best is None or r.cost < best.cost: best = r
v = best.x; c = cam(v); res = resid(v)
nA = 2 * len(A)
print("kostnad %.1f  silhuett-rms %.2f  kantband-rms %.2f" % (best.cost, np.sqrt(np.mean(res[:nA]**2)), np.sqrt(np.mean((res[nA:]/1.5)**2))))
print("A: F %.0f D %.1f hc %.1f phi %.2f psi %.4f cx %.1f cy %.1f" % (c.F, c.D, c.hc, np.degrees(c.phi), c.psi, c.cx, c.cy))
print("elevation till kantens närsida: %.2f grader" % np.degrees(np.arctan((p.Z1 - c.hc) / (c.D - p.R))))
def zat(yimg, r=0.0):
    zs = np.linspace(40, 95, 11000)
    uv = c.project(np.stack([np.full_like(zs, -r), np.zeros_like(zs), zs], -1))
    return zs[np.argmin(np.abs(uv[:, 1] - yimg))]
for nm, yy in (("masttopp (A, y=?)", None),):
    pass
for nm, yy in (("paviljong kupoltopp", 296.0), ("fönsterband överkant", 300.9), ("fönsterband underkant", 312.4), ("synlig paviljongfot", 326.3), ("räcke överkant (närsida)", 330.0)):
    print("%-26s y=%6.1f  -> z=%.2f m (vid axeln)" % (nm, yy, zat(yy)))
json.dump({"v": v.tolist()}, open("fitA.json", "w"))
# skala vid axeln: px per meter horisontellt
u1 = c.project(np.array([[0, -1.0, 50.0]]))[0]; u0 = c.project(np.array([[0, 0.0, 50.0]]))[0]
print("px/m vid axeln (z=50): %.2f" % abs(u1[0] - u0[0]))
