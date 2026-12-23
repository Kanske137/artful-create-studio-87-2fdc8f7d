import numpy as np
from scipy.optimize import least_squares
import takprofil as t
from takprofil import A, B, w, n
def tri(a, b):
    va, vb = A.ray(np.array([a]))[0], B.ray(np.array([b]))[0]; M = np.c_[va, -vb]; s = np.linalg.lstsq(M, B.C-A.C, rcond=None)[0]; Pa, Pb = A.C+va*s[0], B.C+vb*s[1]; return (Pa+Pb)/2, np.linalg.norm(Pa-Pb)
for nm, a, b in (('NV kula stor', (481.5,123.5), (735.8,111.6)), ('NV kula topp', (483.2,59.3), (736.6,41.3)), ('NV krage', (481.0,179.5), (735.3,173.7)), ('SV kula', (1465.5,219.5), (1534.7,336.3)), ('SV topp', (1465.3,175.5), (1534.7,295)), ('SV krage', (1465.3,311), (1534.8,422))):
    P, m = tri(a, b); print('%-14s x %6.2f y %6.2f z %6.2f miss %.2f' % (nm, *P, m))
def poly(q, N=12): x,y,r,z,ph = q; a = np.radians(ph)+2*np.pi*np.arange(N)/N; return np.c_[x+r*np.sin(a), y+r*np.cos(a), np.full(N, z)]
def res(q):
    o = []
    for c, L in ((A, w), (B, n)): uv = c.pr(poly(q)); d = np.linalg.norm(L[:,None]-uv[None], axis=2); o.append((L-uv[d.argmin(1)]).ravel())
    return np.concatenate(o)
r = least_squares(res, [0,3.7,7.2,19,15.4], loss='soft_l1'); print('12-hörning fri axel', r.x.round(3), 'rms', np.sqrt((res(r.x)**2).mean()).round(2), 'px', res(r.x).round(1))
