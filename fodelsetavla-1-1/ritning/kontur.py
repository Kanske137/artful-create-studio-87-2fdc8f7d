# Slår ihop delarnas polygoner till en yttre kontur per pose
import json, sys, cv2, numpy as np
data = json.load(open('polys.json'))
out = {}
K = 4  # px per enhet
for name, polys in data.items():
    im = np.zeros((1300*K, 900*K), np.uint8)
    for p in polys:
        a = (np.array(p) + [450, 150]) * K
        cv2.fillPoly(im, [a.astype(np.int32)], 255)
    im = cv2.morphologyEx(im, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cs, h = cv2.findContours(im, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    res = []
    for c, hh in zip(cs, h[0]):
        A = cv2.contourArea(c)
        if A < 800 * K * K: continue
        pts = c[:, 0, :].astype(float) / K - [450, 150]
        res.append(dict(hole=bool(hh[3] >= 0), pts=pts))
    out[name] = []
    for r in res:
        p = r['pts']; d = np.r_[0, np.cumsum(np.hypot(*(np.diff(np.r_[p, p[:1]], axis=0).T)))]
        n = max(8, int(round(d[-1] / 8)))
        t = np.linspace(0, d[-1], n, endpoint=False)
        q = np.r_[p, p[:1]]
        xs = np.interp(t, d, q[:, 0]); ys = np.interp(t, d, q[:, 1])
        out[name].append(dict(hole=r["hole"], pts=[[round(float(x), 1), round(float(y), 1)] for x, y in zip(xs, ys)]))
json.dump(out, open('konturer.json', 'w'))
print({k: [(r['hole'], len(r['pts'])) for r in v] for k, v in out.items()})
