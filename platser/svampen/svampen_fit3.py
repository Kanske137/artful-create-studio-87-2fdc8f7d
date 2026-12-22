"""Gemensam passning: silhuetter (A, B) + vecklinjernas azimut i B för en given
veckantal-hypotes. Jämför kostnaden mellan 16 och 17 veck (32 resp. 34 ytor)."""
import json, sys
import numpy as np
from scipy.optimize import least_squares
from svampen_fit2 import unpack, resid as sil_resid, names, lo, hi
from svampen_model2 import CameraK

E = json.load(open("edgesB.json"))
pts = [(float(xx) + 0.5, float(y), 1 if g > 0 else -1) for y, ed in E.items() for xx, g in ed]

def cone_hit(cam, p, u, v):
    o, d = cam.ray(u, v)
    a = p.RS - p.s * p.zc
    s = p.s
    A2 = d[0]**2 + d[1]**2 - s*s*d[2]**2
    B2 = 2*(o[0]*d[0] + o[1]*d[1] - s*(a + s*o[2])*d[2])
    C2 = o[0]**2 + o[1]**2 - (a + s*o[2])**2
    disc = B2*B2 - 4*A2*C2
    if disc < 0: return None
    for t in sorted([(-B2 - np.sqrt(disc))/(2*A2), (-B2 + np.sqrt(disc))/(2*A2)]):
        if t > 0:
            Q = o + t*d
            if p.zc + 2.5*p.w < Q[2] < p.Z1 - 0.3:
                return np.degrees(np.arctan2(Q[1], Q[0])) % 360, Q[2]
            return None
    return None

def make(Nr, x_init, sel):
    step = 360.0 / Nr
    def resid(xx):
        x = xx[:-2]; t0p, t0n = xx[-2], xx[-1]
        p, ca, cb = unpack(x)
        r1 = sil_resid(x)
        out = []
        for (u, v, sg) in sel:
            h = cone_hit(cb, p, u, v)
            if h is None: out.append(5.0); continue
            th = h[0] - (t0p if sg > 0 else t0n)
            k = np.round(th / step)
            out.append((th - k*step) * 5.0)   # ~5 px per grad nära kanten
        return np.concatenate([r1, np.array(out)])
    return resid

if __name__ == "__main__":
    x0 = np.array(json.load(open("fit2.json"))["x"])
    p, ca, cb = unpack(x0)
    sel = []
    for (u, v, sg) in pts:
        h = cone_hit(cb, p, u, v)
        if h and 120 < h[0] < 300: sel.append((u, v, sg))
    print("vecklinjepunkter:", len(sel))
    for Nr in (16, 17):
        step = 360.0 / Nr
        # startfas
        ths = [(cone_hit(cb, p, u, v)[0], sg) for (u, v, sg) in sel]
        ph = lambda s: np.degrees(np.angle(np.mean([np.exp(1j*2*np.pi*t/step) for t, g in ths if g == s]))) * step / 360
        xi = np.concatenate([x0, [ph(1) % step, ph(-1) % step]])
        lo2 = np.concatenate([lo, [-step, -step]]); hi2 = np.concatenate([hi, [2*step, 2*step]])
        xi = np.clip(xi, lo2 + 1e-9, hi2 - 1e-9)
        f = make(Nr, xi, sel)
        r = least_squares(f, xi, bounds=(lo2, hi2), loss="soft_l1", f_scale=2.0, x_scale="jac", max_nfev=3000)
        res = f(r.x); nf = len(sel)
        print("veck %d (%d ytor): kostnad %.1f  silhuett-rms %.2f  veck-rms %.2f grader" % (Nr, 2*Nr, r.cost, np.sqrt(np.mean(res[:-nf]**2)), np.sqrt(np.mean((res[-nf:]/5)**2))))
        pp, ca2, cb2 = unpack(r.x[:-2])
        print("   RS %.2f s %.3f zc %.2f w %.2f hf %.2f Z1 %.2f Z2 %.2f | B: D %.1f hc %.1f phi %.2f k1 %.3f" % (pp.RS, pp.s, pp.zc, pp.w, pp.hf, pp.Z1, pp.Z2, cb2.D, cb2.hc, np.degrees(cb2.phi), cb2.k1))
        json.dump({"x": r.x[:-2].tolist(), "t0": r.x[-2:].tolist(), "Nr": Nr}, open(f"fit3_{Nr}.json", "w"))
