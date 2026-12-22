import json
import sys
import numpy as np
from scipy.optimize import least_squares
from svampen_model import Profile, Camera, contour, row_extents, load_rows

A = load_rows("svampen1.json", 436, 820)
B = load_rows("svampenB.json", 650, 1444)
# Nedre skaftet i B: bara vänsterkanten är tydlig (mot träden)
BL = np.array([[y, 802.0] for y in range(1560, 2031, 20)])
BL[:, 1] = np.interp(BL[:, 0], [1450, 2100], [804.5, 800.0])
B_BASE = (943.0, 2132.0)  # foten (närmaste punkten mot kameran) i B
FB0 = 18 / 23.2 * 2888  # Nikon D3200, 18 mm, porträtt 1920x2888

names = ["RS", "s", "zc", "w", "hf",
         "A_logF", "A_D", "A_hc", "A_cy", "A_cx", "A_psi",
         "B_F", "B_D", "B_hc", "B_phi", "B_psi", "B_cx"]
x0 = np.array([5.35, 1.6, 31.0, 1.5, 2.6,
               np.log(6500), 400.0, 30.0, 703.0, 745.0, 0.0,
               FB0, 80.0, 1.5, np.radians(15), 0.0, 943.0])
lo = np.array([3.5, 0.6, 10, 0.05, 0.5,
               np.log(800), 30, -20, -3000, 600, -0.05,
               FB0 * 0.9, 20, -15, -0.2, -0.05, 850])
hi = np.array([8.0, 4.0, 50, 8.0, 6.0,
               np.log(40000), 5000, 120, 5000, 900, 0.05,
               FB0 * 1.1, 400, 30, 0.8, 0.05, 1050])


def unpack(x):
    p = Profile(*x[:5])
    ca = Camera(np.exp(x[5]), x[6], x[7], 0.0, x[10], x[9], x[8])
    cb = Camera(x[11], x[12], x[13], x[14], x[15], x[16], 2888 / 2)
    return p, ca, cb


def resid(x):
    p, ca, cb = unpack(x)
    out = []
    for cam, rows in ((ca, A), (cb, B)):
        L, Rr = row_extents(contour(p, cam), rows[:, 0])
        rl = np.nan_to_num(L - rows[:, 1], nan=60.0)
        rr = np.nan_to_num(Rr - rows[:, 2], nan=60.0)
        out += [rl, rr]
    L, _ = row_extents(contour(p, cb), BL[:, 0])
    out.append(np.nan_to_num(L - BL[:, 1], nan=60.0))
    base = cb.project(np.array([-p.RS, 0.0, 0.0]))
    out.append(3 * np.array([base[1] - B_BASE[1]]))
    out.append(np.array([(x[11] - FB0) / 40.0]))
    return np.concatenate(out)


if __name__ == "__main__":
    r = least_squares(resid, x0, bounds=(lo, hi), loss="soft_l1", f_scale=2.0, x_scale="jac", max_nfev=4000)
    x = r.x
    res = resid(x)
    nA = 2 * len(A)
    nB = 2 * len(B)
    print("cost", r.cost, "status", r.status, r.message)
    print("rms A %.2f  B %.2f  BL %.2f  base %.2f" % (
        np.sqrt(np.mean(res[:nA] ** 2)), np.sqrt(np.mean(res[nA:nA + nB] ** 2)),
        np.sqrt(np.mean(res[nA + nB:nA + nB + len(BL)] ** 2)), res[-2] / 3))
    for n, v in zip(names, x):
        print(f"{n:8s} {v:10.4f}" + (f"  (F={np.exp(v):.0f})" if n == "A_logF" else "") + (f"  ({np.degrees(v):.2f} deg)" if n in ("B_phi", "A_psi", "B_psi") else ""))
    p, ca, cb = unpack(x)
    print("Z1 %.2f  Z2 %.2f  Z1-zc %.2f" % (p.Z1, p.Z2, p.Z1 - p.zc))
    json.dump({"x": x.tolist(), "names": names}, open("fit1.json", "w"))
