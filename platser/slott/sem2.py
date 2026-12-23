"""Semantisk passning av Örebro slotts västsida: fasadplan y=0 (x åt höger = söderut, y mot betraktaren, z uppåt),
två torn som stympade koner med lodrät axel, två kameror. Skala: 54,9 m mellan tornens mitt (OpenStreetMap)."""
import numpy as np, cv2
from scipy.optimize import least_squares
W, H = 1898, 1265; cx0 = W/2; FA, FB = 28/36*W, 25/36*W; DT = 54.9
s = np.load('seg.npz'); d = np.load('match.npz'); pa, pb = d['pa'], d['pb']; ok, pl = s['ok'], s['plane']
def basis(yaw, pitch, roll):
    sy, cy, sp, cp = np.sin(yaw), np.cos(yaw), np.sin(pitch), np.cos(pitch)
    f = np.array([sy*cp, -cy*cp, sp]); r = np.array([cy, sy, 0.0]); u = np.array([-sy*sp, cy*sp, cp])
    cr, sr = np.cos(roll), np.sin(roll); return np.stack([cr*r+sr*u, -sr*r+cr*u, f])
class Cam:
    """q = x, y, z, yaw, pitch, roll, F, cx, cy"""
    def __init__(s, q): s.C = np.asarray(q[:3], float); s.B = basis(*q[3:6]); s.F, s.cx, s.cy = q[6:9]
    def pr(s, P):
        v = (np.asarray(P, float)-s.C) @ s.B.T; return np.stack([s.cx+s.F*v[...,0]/v[...,2], s.cy-s.F*v[...,1]/v[...,2]], -1)
    def ray(s, uv):
        uv = np.asarray(uv, float); v = np.stack([(uv[...,0]-s.cx)/s.F, -(uv[...,1]-s.cy)/s.F, np.ones(uv.shape[:-1])], -1) @ s.B; return v
def hit_plane(C, v, y=0.0): return C + v*((y-C[1])/v[...,1])[...,None]
def hit_cone(C, v, x0, y0, r0, k):
    ox, oy = C[0]-x0, C[1]-y0; a = r0+k*C[2]
    A = v[...,0]**2+v[...,1]**2-(k*v[...,2])**2; B = 2*(ox*v[...,0]+oy*v[...,1]-a*k*v[...,2]); D = ox*ox+oy*oy-a*a
    t = (-B-np.sqrt(np.maximum(B*B-4*A*D, 0)))/(2*A); return C+v*t[...,None]
if __name__ == '__main__':
    nw = ok & ~pl & (pa[:,0] < 690) & (pa[:,1] > 470) & (pa[:,1] < 930)
    sw = ok & ~pl & (pa[:,0] > 1312) & (pa[:,1] > 705) & (pa[:,1] < 930)
    tag = np.where(pl, 0, np.where(nw, 1, np.where(sw, 2, -1))); use = tag >= 0; tg, ua, ub = tag[use], pa[use], pb[use]
    def surf(p, C, v):
        P = np.zeros((len(v),3)); m = tg==0; P[m] = hit_plane(C, v[m])
        m = tg==1; P[m] = hit_cone(C, v[m], 0.0, *p[18:21]); m = tg==2; P[m] = hit_cone(C, v[m], *p[21:25]); return P
    def fun(p):
        a, b = Cam(p[:9]), Cam(p[9:18])
        r1 = b.pr(surf(p, a.C, a.ray(ua)))-ub; r2 = a.pr(surf(p, b.C, b.ray(ub)))-ua
        pri = [p[2]/0.01, p[5]/0.02, p[14]/0.02, (p[6]-FA)/12, (p[15]-FB)/12, (p[7]-cx0)/8, (p[16]-cx0)/8, (p[8]-H/2)/8, (p[17]-H/2)/8, (np.hypot(p[21],p[22]-p[18])-DT)/0.02]
        return np.r_[np.clip(np.nan_to_num(r1.ravel(), nan=200), -400, 400), np.clip(np.nan_to_num(r2.ravel(), nan=200), -400, 400), np.array(pri)*4]
    i = np.load('init2.npy'); best = None
    for pit in (0.0, 0.06, 0.12):
        p0 = np.r_[i[4], i[5], 0, i[6], pit, 0, FA, cx0, H/2, i[7], i[8], 0, i[9], pit, 0, FB, cx0, H/2, i[0], i[2], 0, 54.9, i[1], i[3], 0]
        r = least_squares(fun, p0, loss='cauchy', f_scale=3.0, x_scale='jac', max_nfev=600)
        r = least_squares(fun, r.x, loss='soft_l1', f_scale=1.0, x_scale='jac', max_nfev=600)
        print('start lutning %.2f -> kostnad %.0f' % (pit, r.cost))
        if best is None or r.cost < best.cost: best = r
    p = best.x; e = fun(p)[:-10].reshape(-1,2); m = len(tg)
    for k, nm in enumerate(('fasad','NV-torn','SV-torn')):
        q = np.hypot(*e[:m][tg==k].T); print('%-8s n %4d median %.2f px, 90%% %.2f px' % (nm, len(q), np.median(q), np.quantile(q,.9)))
    for nm, q in (('A (W)', p[:9]), ('B (N)', p[9:18])): print(nm, 'pos', q[:3].round(2), 'yaw %.2f pitch %.2f roll %.2f' % tuple(np.degrees(q[3:6])), 'F %.1f cx %.1f cy %.1f' % tuple(q[6:9]))
    print('NV: y %.2f r(z=0) %.2f k %.4f | SV: x %.2f y %.2f r(z=0) %.2f k %.4f' % tuple(p[18:]))
    np.savez('sem.npz', p=p, tg=tg, ua=ua, ub=ub)
