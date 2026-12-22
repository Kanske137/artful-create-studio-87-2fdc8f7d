import json, numpy as np
from svampen_fit import unpack
x = np.array(json.load(open("fit1.json"))["x"])
p, ca, cb = unpack(x)
meas = np.array([444, 533, 647, 781, 925, 1068, 1202, 1321, 1415, 1480, 1514], float)
best = []
for N in range(14, 44):
    for ph in np.linspace(0, 2*np.pi/N, 120, endpoint=False):
        a = ph + 2*np.pi*np.arange(N)/N
        Rc = p.R  # omskriven radie
        P = np.stack([Rc*np.cos(a), Rc*np.sin(a), np.full(N, p.Z1)], -1)
        # synliga hörn: närsidan (x<0 mot kameran)
        uv = cb.project(P)
        vis = np.cos(a) < 0.15
        xs = np.sort(uv[vis, 0])
        # matcha varje uppmätt hörn mot närmaste projicerade hörn
        d = np.abs(meas[:, None] - xs[None, :]).min(1)
        best.append((np.sqrt(np.mean(d**2)), N, ph))
best.sort()
for b in best[:8]:
    print("rms %.1f px  N=%d  fas %.3f rad" % b)
for N in (18, 20, 24, 36):
    bb = min(b for b in best if b[1] == N)
    print("bästa för N=%d: rms %.1f" % (N, bb[0]))
print()
for N in range(28, 40):
    bb = min(b for b in best if b[1] == N)
    print("N=%d: rms %.1f" % (N, bb[0]))
