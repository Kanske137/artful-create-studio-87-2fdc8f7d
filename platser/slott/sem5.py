"""Slutlig passning: sem4 + fasadens lodräta och vågräta linjer (stuprör, fönsterrader, fönsteraxlar, gavelns trappsteg)."""
import numpy as np
from scipy.optimize import least_squares
import sem4
from sem4 import Cam, hit_plane, silres, surf, tors, tg, ua, ub, SIL, cx0, H, FA, FB, DT
q0 = np.load('sem4.npz')['p']; A0, B0 = Cam(q0[:10]), Cam(q0[10:20])
o2w = lambda P: np.array([[7+x/24, 0.0, 31-y/24] for x, y in P])
VL = [[(569,310),(550.5,825)], [(254.5,366),(253.5,484),(250.5,626),(248.5,752)], [(344,368),(343,485),(340,627)], [(506,374),(505,490),(500.5,632)], [(620,376),(617,494),(613.5,636),(610,762)], [(715.5,361),(713.5,462),(711,567),(706.5,687)], [(929.5,111),(928,147.5),(927,184),(926,219.5)]]
HL = [[(100,291),(440,303),(780,315)], [(254,340),(344,343),(506,348),(620,351)], [(254,391),(344,395),(505,401),(620,404)], [(253,451),(342,454),(505,459),(617,462)], [(253,516),(342,519),(505,525),(617,529)], [(250,591),(340,594),(500,599),(613,602.5)], [(250,661),(340,664),(500,670),(613,675)], [(248,727),(610,739)]]
VA, HA = [A0.pr(o2w(l)) for l in VL], [A0.pr(o2w(l)) for l in HL]; VB, HB = [B0.pr(o2w(l)) for l in VL], [B0.pr(o2w(l)) for l in HL]
def lines(a, b):
    out = []
    for c, V, Hh in ((a, VA, HA), (b, VB, HB)):
        for l in V: P = hit_plane(c.C, c.ray(l)); out.append((P[:,0]-P[:,0].mean())/0.03)
        for l in Hh: P = hit_plane(c.C, c.ray(l)); out.append((P[:,2]-P[:,2].mean())/0.03)
    return np.concatenate(out)
def fun(p):
    a, b = Cam(p[:10]), Cam(p[10:20]); r1 = b.pr(surf(p, a.C, a.ray(ua)))-ub; r2 = a.pr(surf(p, b.C, b.ray(ub)))-ua
    pri = [p[2]/0.001, p[5]/0.1, p[15]/0.1, (p[6]-FA)/12, (p[16]-FB)/14, (p[7]-cx0)/4, (p[17]-cx0)/4, (p[8]-H/2)/150, (p[18]-H/2)/150, p[9]/0.01, p[19]/0.01, (np.hypot(p[25],p[26]-p[20])-DT)/0.01]
    return np.r_[np.clip(np.nan_to_num(np.r_[r1.ravel(), r2.ravel()], nan=200), -400, 400), 6*silres(p,a,b), 8*lines(a,b), np.array(pri)*12]
if __name__ == '__main__':
    r = least_squares(fun, q0, loss='soft_l1', f_scale=1.0, x_scale='jac', max_nfev=2000); p = r.x; n = len(tg); f = fun(p); e = f[:4*n].reshape(-1,2); print('kostnad', round(r.cost), r.status)
    for k, nm in ((0,'fasad'),(1,'NV övre'),(3,'NV nedre'),(2,'SV')): qq = np.hypot(*e[:n][tg==k].T); print('%-8s median %.2f px  90%% %.2f' % (nm, np.median(qq), np.quantile(qq,.9)))
    a, b = Cam(p[:10]), Cam(p[10:20]); sr = silres(p, a, b); j = 0
    for nm, k, sgn, pts, sg in SIL: print('siluett', nm, k, sgn, 'median %.1f px' % np.median(sr[j:j+len(pts)]*sg)); j += len(pts)
    print('linjer rms cm', (np.sqrt((lines(a,b)**2).mean())*3).round(2))
    for nm, q in (('A (W)', p[:10]), ('B (N)', p[10:20])): print(nm, 'pos', q[:3].round(2), 'yaw %.2f pitch %.2f roll %.2f' % tuple(np.degrees(q[3:6])), 'F %.1f cx %.1f cy %.1f k1 %.4f' % tuple(q[6:10]))
    print('NV: y %.2f övre r %.2f k %.4f nedre r %.2f k %.4f | SV: x %.2f y %.2f r %.2f k %.4f' % tuple(p[20:])); np.savez('sem5.npz', p=p)
