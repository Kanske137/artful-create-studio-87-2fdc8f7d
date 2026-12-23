import numpy as np
from tang import tang, a1, a2
from takprofil import A, B
d = np.load('match.npz'); pa, pb = d['pa'], d['pb']
def triM(ua, ub):
    va, vb = A.ray(ua), B.ray(ub); w = B.C-A.C; out = []
    for x, y in zip(va, vb): M = np.c_[x, -y]; t = np.linalg.lstsq(M, w, rcond=None)[0]; Pa, Pb = A.C+x*t[0], B.C+y*t[1]; out.append(np.r_[(Pa+Pb)/2, np.linalg.norm(Pa-Pb)])
    return np.array(out)
P = triM(pa, pb); ok = P[:,3] < 0.25
m = ok & (pa[:,0] > 700) & (pa[:,0] < 1560) & (pa[:,1] > 925); Q = P[m]; print('terrassmur', m.sum(), 'y median %.2f (%.2f..%.2f) z %.2f..%.2f' % (np.median(Q[:,1]), *np.quantile(Q[:,1],[.1,.9]), Q[:,2].min(), Q[:,2].max()))
c = np.polyfit(Q[:,0], Q[:,1], 1); print('  y = %.3f x + %.2f' % tuple(c), 'x', Q[:,0].min().round(1), Q[:,0].max().round(1))
m = ok & (pa[:,0] < 700) & (pa[:,1] > 962) & (pa[:,1] < 1025); Q = P[m]; print('NV-kaj', m.sum(), 'avstånd till axeln', np.quantile(np.hypot(Q[:,0]-a1[0], Q[:,1]-a1[1]), [.1,.5,.9]).round(2), 'z', np.quantile(Q[:,2],[0,.5,1]).round(2))
print('NV-kaj vä kant W', tang(A, (150.5,975), a1), tang(A, (152,953), a1), ' N hö/vä', tang(B, (403.5,1060), a1), tang(B, (405,1035), a1))
def on_cyl(c, px, ax, r):
    v = c.ray(np.array([px]))[0]; o = c.C-np.array([*ax,0]); a = v[0]**2+v[1]**2; b = 2*(o[0]*v[0]+o[1]*v[1]); k = o[0]**2+o[1]**2-r*r; t = (-b-np.sqrt(b*b-4*a*k))/(2*a); return (c.C+v*t).round(2)
for nm, c, px in (('vattenlinje W', A, (430,1018)), ('överkant kaj W', A, (430,966)), ('vattenlinje N', B, (700,1098)), ('överkant kaj N', B, (700,1036))): print(nm, on_cyl(c, px, a1, 11.75))
def on_y(c, px, y): v = c.ray(np.array([px]))[0]; return (c.C+v*(y-c.C[1])/v[1]).round(2)
for px in ((1000,985),(1200,990),(1000,937),(1200,932),(1400,932)): print('terrassmur W px', px, on_y(A, px, np.polyval(c, 25)))
