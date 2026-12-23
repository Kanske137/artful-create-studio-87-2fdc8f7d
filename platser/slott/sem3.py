"""Som sem2 men med tornens siluetter som krav, delat NV-torn (nedre/övre mur) och radiell distorsion."""
import numpy as np, json
from scipy.optimize import least_squares
from sem2 import basis, hit_plane, hit_cone, W, H, cx0, FA, FB, DT
s = np.load('seg.npz'); d = np.load('match.npz'); pa, pb = d['pa'], d['pb']; ok, pl = s['ok'], s['plane']
class Cam:
    """q = x,y,z,yaw,pitch,roll,F,cx,cy,k1"""
    def __init__(s, q): s.C = np.asarray(q[:3], float); s.B = basis(*q[3:6]); s.F, s.cx, s.cy, s.k = q[6:10]
    def pr(s, P):
        v = (np.asarray(P, float)-s.C) @ s.B.T; a, b = v[...,0]/v[...,2], v[...,1]/v[...,2]; g = 1+s.k*(a*a+b*b)
        return np.stack([s.cx+s.F*a*g, s.cy-s.F*b*g], -1)
    def ray(s, uv):
        uv = np.asarray(uv, float); a, b = (uv[...,0]-s.cx)/s.F, -(uv[...,1]-s.cy)/s.F; a0, b0 = a, b
        for _ in range(6): g = 1+s.k*(a*a+b*b); a, b = a0/g, b0/g
        return np.stack([a, b, np.ones_like(a)], -1) @ s.B
E = json.load(open('edges.json')); g = lambda nm, k, lo=10: [(q[1], q[0]) for q in E[nm][k] if q[1] and q[2] > lo]
SIL = [('A',1,-1,[q for q in g('W','nv_v') if q[1] < 690],1.5), ('A',3,-1,[q for q in g('W','nv_v') if q[1] > 725],1.5), ('A',1,1,[(694.8,530),(692.5,640)],2.5), ('A',3,1,[(692.8,760),(690,850)],3),
       ('A',2,1,g('W','sv_h',30),1.5), ('A',2,-1,[(1318,760)],4), ('B',1,-1,[(478,560),(477,650),(475.5,720)],2.0), ('B',3,-1,[(471,820),(468,900),(466,1000)],2.0), ('B',1,1,[(976,624)],2.5), ('B',3,1,[(987,915)],2.5),
       ('B',2,1,g('N','sv_h',30),1.5), ('B',2,-1,[(1415,760)],4)]
nwu = ok & ~pl & (pa[:,0] < 690) & (pa[:,1] > 480) & (pa[:,1] < 690); nwl = ok & ~pl & (pa[:,0] < 690) & (pa[:,1] > 725) & (pa[:,1] < 930)
sw = ok & ~pl & (pa[:,0] > 1322) & (pa[:,1] > 705) & (pa[:,1] < 930)
tag = np.where(pl, 0, np.where(nwu, 1, np.where(nwl, 3, np.where(sw, 2, -1)))); use = tag >= 0; tg, ua, ub = tag[use], pa[use], pb[use]
NQ = 10
def tors(p): return {1: (0.0, p[20], p[21], p[22]), 3: (0.0, p[20], p[23], p[24]), 2: (p[25], p[26], p[27], p[28])}
def surf(p, C, v):
    P = np.zeros((len(v),3)); m = tg==0; P[m] = hit_plane(C, v[m])
    for k, t in tors(p).items(): m = tg==k; P[m] = hit_cone(C, v[m], *t)
    return P
def silres(p, a, b):
    T = tors(p); out = []
    for nm, k, sgn, pts, sg in SIL:
        c = a if nm=='A' else b; x0,y0,r0,kk = T[k]; v = c.ray(np.array(pts)); n = np.hypot(v[:,0], v[:,1]); dx, dy = x0-c.C[0], y0-c.C[1]
        rho = np.abs(dx*v[:,1]-dy*v[:,0])/n; t = (dx*v[:,0]+dy*v[:,1])/n**2; z = c.C[2]+v[:,2]*t; dist = t*n
        out.append((rho-(r0+kk*z))/dist*c.F/sg)
    return np.concatenate(out)
def fun(p, w=1.0):
    a, b = Cam(p[:10]), Cam(p[10:20]); r1 = b.pr(surf(p, a.C, a.ray(ua)))-ub; r2 = a.pr(surf(p, b.C, b.ray(ub)))-ua
    pri = [p[2]/0.001, p[5]/0.03, p[15]/0.03, (p[6]-FA)/10, (p[16]-FB)/10, (p[7]-cx0)/4, (p[17]-cx0)/4, (p[8]-H/2)/6, (p[18]-H/2)/6, p[9]/0.01, p[19]/0.01, (np.hypot(p[25],p[26]-p[20])-DT)/0.01]
    return np.r_[np.clip(np.nan_to_num(np.r_[r1.ravel(), r2.ravel()], nan=200), -400, 400), 6*silres(p,a,b), np.array(pri)*12]
if __name__ == '__main__':
    q = np.load('sem.npz')['p']; i = np.load('init2.npy'); best = None
    for pit in (0.0, 0.05, 0.1):
        p0 = np.r_[i[4], i[5], 0, i[6], pit, 0, FA, cx0, H/2, 0, i[7], i[8], 0, i[9], pit, 0, FB, cx0, H/2, 0, i[0], i[2], 0, i[2], 0, 54.9, i[1], i[3], 0]
        r = least_squares(fun, p0, loss='cauchy', f_scale=3.0, x_scale='jac', max_nfev=800); r = least_squares(fun, r.x, loss='soft_l1', f_scale=1.0, x_scale='jac', max_nfev=800); print('start %.2f kostnad %.0f' % (pit, r.cost))
        if best is None or r.cost < best.cost: best = r
    p = best.x; n = len(tg); f = fun(p); e = f[:4*n].reshape(-1,2)
    for k, nm in ((0,'fasad'),(1,'NV övre'),(3,'NV nedre'),(2,'SV')): qq = np.hypot(*e[:n][tg==k].T); print('%-8s n %4d median %.2f px  90%% %.2f' % (nm, len(qq), np.median(qq), np.quantile(qq,.9)))
    a, b = Cam(p[:10]), Cam(p[10:20]); sr = silres(p, a, b); j = 0
    for nm, k, sgn, pts, sg in SIL: print('siluett', nm, k, sgn, (sr[j:j+len(pts)]*sg).round(1)[:12]); j += len(pts)
    for nm, q in (('A (W)', p[:10]), ('B (N)', p[10:20])): print(nm, 'pos', q[:3].round(2), 'yaw %.2f pitch %.2f roll %.2f' % tuple(np.degrees(q[3:6])), 'F %.1f cx %.1f cy %.1f k1 %.4f' % tuple(q[6:10]))
    print('NV: y %.2f övre r %.2f k %.4f nedre r %.2f k %.4f | SV: x %.2f y %.2f r %.2f k %.4f' % tuple(p[20:])); np.savez('sem3.npz', p=p)
