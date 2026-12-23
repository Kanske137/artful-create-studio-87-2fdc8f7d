import numpy as np
from scipy.optimize import least_squares
from tang import w1, w2, n1, n2, a1, a2
from takprofil import A, B
W8 = [w2(*q) for q in ((243,437),(276,418),(328,407),(381,404),(413,415),(424,431))]; N8 = [n2(*q) for q in ((1243,437),(1294,405),(1345,401),(1397,403),(1417,413))]
def poly(q, N): x,y,r,z,ph = q; a = np.radians(ph)+2*np.pi*np.arange(N)/N; return np.c_[x+r*np.sin(a), y+r*np.cos(a), np.full(N, z)]
def res(q, N):
    o = []
    for c, L in ((A, np.array(W8)), (B, np.array(N8))): uv = c.pr(poly(q, N)); d = np.linalg.norm(L[:,None]-uv[None], axis=2); o.append((L-uv[d.argmin(1)]).ravel())
    return np.concatenate(o)
for N in (6,8,10,12):
    b = min((least_squares(res, [54.9,3.85,2.6,27.8,ph], args=(N,), loss='soft_l1') for ph in np.linspace(0,360/N,8,endpoint=False)), key=lambda r: r.cost); print('lanternin N=%d rms %.2f' % (N, np.sqrt((res(b.x,N)**2).mean())), b.x.round(2))
def ang(c, px, ax, r):
    v = c.ray(np.array([px]))[0]; o = c.C-np.array([*ax,0]); a = v[0]**2+v[1]**2; b = 2*(o[0]*v[0]+o[1]*v[1]); k = o[0]**2+o[1]**2-r*r; t = (-b-np.sqrt(max(b*b-4*a*k,0)))/(2*a); P = c.C+v*t; return np.degrees(np.arctan2(P[0]-ax[0], P[1]-ax[1])).round(1), P[2].round(2)
for nm, q in (('SV bågfönster vä', (949+375,842)), ('SV bågfönster hö', (949+387,803))): print(nm, ang(A, q, a2, 9.0))
def on_y(c, px, y): v = c.ray(np.array([px]))[0]; return (c.C+v*(y-c.C[1])/v[1]).round(2)
for px in ((1000,985),(1200,990),(1000,937),(1200,932),(1400,932)): print('terrassmur W', px, on_y(A, px, 10.74))
for px in ((720,843),(900,843),(1000,845),(1160,850),(1480,850)): print('häck överkant W', px, 'om y=8.5', on_y(A, px, 8.5))
print('fasadens marklinje dörr', on_y(A, (949+68,897), 0.0), 'valmfot', [on_y(A, w1(*q), y) for q, y in (((805,570),-4.48),((805,570),0.4),((855,525),-4.48))])
