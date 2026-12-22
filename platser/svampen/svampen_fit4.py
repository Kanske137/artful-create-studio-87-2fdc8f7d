"""Som fit3 men även med kantbandets hörn i B (11 st, vid Z1, omskriven radie R)."""
import json
import numpy as np
from scipy.optimize import least_squares
from svampen_fit2 import unpack, resid as sil_resid, lo, hi
from svampen_fit3 import cone_hit, pts

CORN = np.array([444, 533, 647, 781, 925, 1068, 1202, 1321, 1415, 1480, 1514], float)

def make(Nf, sel):
    step = 360.0 / Nf          # grader per yta
    def resid(xx):
        x = xx[:-2]; t0, tc = xx[-2], xx[-1]
        p, ca, cb = unpack(x)
        out = [sil_resid(x)]
        fr = []
        for (u, v, sg) in sel:
            h = cone_hit(cb, p, u, v)
            if h is None: fr.append(5.0); continue
            th = h[0] - t0
            k = np.round(th / step)
            fr.append((th - k * step) * 5.0)
        out.append(np.array(fr))
        # hörn: projicera alla hörn på närsidan, matcha närmaste
        a = np.radians(tc + step * np.arange(Nf))
        P = np.stack([p.R * np.cos(a), p.R * np.sin(a), np.full(Nf, p.Z1)], -1)
        uv = cb.project(P)
        vis = np.cos(a) < 0.2
        xs = uv[vis, 0]
        d = CORN[:, None] - xs[None, :]
        out.append(2.0 * d[np.arange(len(CORN)), np.abs(d).argmin(1)])
        return np.concatenate(out)
    return resid

if __name__ == "__main__":
    x0 = np.array(json.load(open("fit2.json"))["x"])
    p, ca, cb = unpack(x0)
    sel = [(u, v, sg) for (u, v, sg) in pts if (lambda h: h and 120 < h[0] < 300)(cone_hit(cb, p, u, v))]
    ths = np.array([cone_hit(cb, p, u, v)[0] for (u, v, sg) in sel])
    for Nf in (32, 33, 34):
        step = 360.0 / Nf
        t0 = (np.degrees(np.angle(np.mean(np.exp(1j * 2 * np.pi * ths / step)))) * step / 360) % step
        best = None
        for tc in np.linspace(0, step, 24, endpoint=False):
            f = make(Nf, sel)
            xi = np.concatenate([x0, [t0, tc]])
            c = np.sum(f(xi) ** 2)
            if best is None or c < best[0]: best = (c, tc)
        xi = np.concatenate([x0, [t0, best[1]]])
        lo2 = np.concatenate([lo, [-step, -step]]); hi2 = np.concatenate([hi, [2 * step, 2 * step]])
        f = make(Nf, sel)
        r = least_squares(f, np.clip(xi, lo2 + 1e-9, hi2 - 1e-9), bounds=(lo2, hi2), loss="soft_l1", f_scale=2.0, x_scale="jac", max_nfev=3000)
        res = f(r.x); nf = len(sel); nc = len(CORN)
        pp, ca2, cb2 = unpack(r.x[:-2])
        print("%d ytor: kostnad %.1f | silhuett %.2f px | veck %.2f grader | hörn %.2f px | D %.1f hc %.1f phi %.2f k1 %.3f | RS %.2f s %.3f zc %.2f hf %.2f" % (
            Nf, r.cost, np.sqrt(np.mean(res[:-(nf + nc)] ** 2)), np.sqrt(np.mean((res[-(nf + nc):-nc] / 5) ** 2)), np.sqrt(np.mean((res[-nc:] / 2) ** 2)),
            cb2.D, cb2.hc, np.degrees(cb2.phi), cb2.k1, pp.RS, pp.s, pp.zc, pp.hf))
        json.dump({"x": r.x[:-2].tolist(), "t0": r.x[-2], "tc": r.x[-1], "Nf": Nf}, open(f"fit4_{Nf}.json", "w"))
