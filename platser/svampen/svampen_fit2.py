import json, sys
import numpy as np
from scipy.optimize import least_squares
from svampen_model import Profile, contour, row_extents, load_rows
from svampen_model2 import CameraK
from svampen_fit import A, B, BL, B_BASE, FB0

names = ["RS", "s", "zc", "w", "hf",
         "A_logF", "A_D", "A_hc", "A_cy", "A_cx", "A_psi",
         "B_k1", "B_D", "B_hc", "B_phi", "B_psi", "B_cx"]
x0 = np.array([5.38, 1.55, 34.2, 1.0, 1.4, np.log(3784), 233.0, -20.0, 1530.0, 750.6, 0.007,
               -0.03, 80.0, 8.0, 0.19, 0.0067, 943.4])
lo = np.array([3.5, 0.6, 10, 0.05, 0.5, np.log(1600), 30, -30, -3000, 600, -0.05, -0.3, 20, -15, -0.2, -0.05, 850])
hi = np.array([8.0, 4.0, 50, 8.0, 6.0, np.log(5812), 5000, 40, 8000, 900, 0.05, 0.3, 400, 40, 0.8, 0.05, 1050])

def unpack(x):
    p = Profile(*x[:5])
    ca = CameraK(np.exp(x[5]), x[6], x[7], 0.0, x[10], x[9], x[8], 0.0)
    cb = CameraK(FB0, x[12], x[13], x[14], x[15], x[16], 2888 / 2, x[11])
    return p, ca, cb

def resid(x):
    p, ca, cb = unpack(x)
    out = []
    for cam, rows in ((ca, A), (cb, B)):
        L, Rr = row_extents(contour(p, cam), rows[:, 0])
        out += [np.nan_to_num(L - rows[:, 1], nan=60.0), np.nan_to_num(Rr - rows[:, 2], nan=60.0)]
    L, _ = row_extents(contour(p, cb), BL[:, 0])
    out.append(np.nan_to_num(L - BL[:, 1], nan=60.0))
    base = cb.project(np.array([-p.RS, 0.0, 0.0]))
    out.append(3 * np.array([base[1] - B_BASE[1]]))
    return np.concatenate(out)

if __name__ == "__main__":
    r = least_squares(resid, x0, bounds=(lo, hi), loss="soft_l1", f_scale=2.0, x_scale="jac", max_nfev=4000)
    x = r.x; res = resid(x); nA = 2 * len(A); nB = 2 * len(B)
    print("rms A %.2f  B %.2f  BL %.2f  base %.2f" % (np.sqrt(np.mean(res[:nA]**2)), np.sqrt(np.mean(res[nA:nA+nB]**2)), np.sqrt(np.mean(res[nA+nB:nA+nB+len(BL)]**2)), res[-1]/3))
    for n, v in zip(names, x):
        print(f"{n:8s} {v:10.4f}" + (f"  (F={np.exp(v):.0f})" if n == "A_logF" else ""))
    p, ca, cb = unpack(x)
    print("Z1 %.2f  Z2 %.2f" % (p.Z1, p.Z2))
    json.dump({"x": x.tolist(), "names": names}, open("fit2.json", "w"))
