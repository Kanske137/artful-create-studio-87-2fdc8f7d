import numpy as np
from scipy.optimize import least_squares
from sem4 import Cam
p = np.load('sem5.npz')['p']; A, B = Cam(p[:10]), Cam(p[10:20])
cw = lambda X, Y: (590+X/2.2, 240+Y/2.2); cn = lambda X, Y: (870+X/2.2, 300+Y/2.2)
def tri(a, b):
    va, vb = A.ray(np.array([a]))[0], B.ray(np.array([b]))[0]; M = np.c_[va, -vb]; t = np.linalg.lstsq(M, B.C-A.C, rcond=None)[0]; Pa, Pb = A.C+va*t[0], B.C+vb*t[1]; return (Pa+Pb)/2, np.linalg.norm(Pa-Pb)
if __name__ == '__main__':
    PK = {'skorsten2 hö fot': ((431,114),(186,97)), 'skorsten3 hö fot': ((776,188),(490,207)), 'skorsten4 hö fot': ((1097,232),(748,288)), 'skorsten5 hö fot': ((1334,274),(932,347)), 'skorsten3 hö topp': ((777,123),(493,148)),
          'kupa1 spets': ((263,142),(105,101)), 'kupa2 spets': ((623,203),(418,202)), 'kupa3 spets': ((953,259),(691,287)), 'kupa4 spets': ((1232,306),(911,359)),
          'kupa2 nere v': ((588,341),(390,340)), 'kupa2 nere h': ((648,345),(440,346)), 'kupa3 nere v': ((919,388),(664,418)), 'kupa3 nere h': ((978,394),(711,424)), 'kupa4 nere v': ((1199,429),(887,480)), 'kupa4 nere h': ((1254,436),(930,487)),
          'kupa2 takfot h': ((654,273),(446,274)), 'kupa3 takfot h': ((982,325),(716,357)), 'kupa4 takfot h': ((1257,367),(932,423))}
    for k,(a,b) in PK.items(): P, m = tri(cw(*a), cn(*b)); print('%-20s x %6.2f y %6.2f z %6.2f  miss %.2f m' % (k, *P, m))
    rw = [cw(*q) for q in ((154,70),(600,146),(1000,214),(1418,288))]; rn = [cn(*q) for q in ((300,137),(490,201),(750,288),(935,350),(1010,374))]
    def f(q):
        y, z = q; o = []
        for c, L in ((A, rw), (B, rn)):
            v = c.ray(np.array(L)); t = (y-c.C[1])/v[:,1]; o.append((c.C[2]+v[:,2]*t-z))
        return np.concatenate(o)
    r = least_squares(f, [-6, 27]); print('nock y %.2f z %.2f rest' % tuple(r.x), f(r.x).round(2)); v = A.ray(np.array([rw[0], rw[-1]])); t = (r.x[0]-A.C[1])/v[:,1]; print('nock x', (A.C[0]+v[:,0]*t).round(2))
