import numpy as np, cv2
from sem4 import Cam, tors
from scipy.optimize import least_squares
p = np.load('sem5.npz')['p']; A, B = Cam(p[:10]), Cam(p[10:20]); T = tors(p); X1, X2 = (-0.25, 4.0), (55.0, 3.85)   # takens axlar ur spirornas kulor
# 1. trummans hörn (NV): månghörning
w = [(195,683),(312,645),(505,643),(700,667),(850,718),(900,777)]; n = [(183,722),(262,651),(431,614),(645,625),(825,680),(911,758)]
w = np.array([(200+x/2, 30+y/2) for x,y in w]); n = np.array([(440+x/1.9, 20+y/1.9) for x,y in n])
def poly(q, N): r, z, ph = q; a = np.radians(ph)+2*np.pi*np.arange(N)/N; return np.c_[X1[0]+r*np.sin(a), X1[1]+r*np.cos(a), np.full(N, z)]
def res(q, N):
    o = []
    for c, L in ((A, w), (B, n)): uv = c.pr(poly(q, N)); d = np.linalg.norm(L[:,None]-uv[None], axis=2); o.append((L-uv[d.argmin(1)]).ravel())
    return np.concatenate(o)
for N in ():
    b = min((least_squares(res, [8.5, 18, ph], args=(N,), loss='soft_l1', f_scale=2) for ph in np.linspace(0, 360/N, 10, endpoint=False)), key=lambda r: r.cost); e = res(b.x, N); print('N=%d rms %.1f px r %.2f z %.2f fas %.1f' % (N, np.sqrt((e**2).mean()), b.x[0], b.x[1], b.x[2] % (360/N)))
# 2. siluetter mot himlen
def sky(im, lo=95):
    b, g, r = [im[...,i].astype(int) for i in range(3)]; l = 0.114*b+0.587*g+0.299*r
    return ((b > r+10) & (b >= g-2) & (l > lo)) | ((l > 205) & (b >= r-6))
MW, MN = sky(cv2.imread('W.png'), 100), sky(cv2.imread('N.png'), 150)
def ext(M, x, y0, y1, side, lim, step=2):
    out = []
    for y in range(y0, y1, step):
        row = M[y]; q = x
        while 0 < q+side < M.shape[1]-1 and abs(q-x) < lim:
            q += side
            if row[q:q+6].all() if side > 0 else row[q-5:q+1].all(): break
        else: continue
        if abs(q-x) < lim-1: out.append((q-0.5*side, y))
    return np.array(out, float)
S1 = [(A, ext(MW, 480, 226, 372, -1, 260)), (A, ext(MW, 482, 226, 312, 1, 170)), (B, ext(MN, 735, 224, 398, -1, 260)), (B, ext(MN, 736, 224, 322, 1, 180))]
S2 = [(A, ext(MW, 1465, 284, 458, -1, 140)), (A, ext(MW, 1465, 284, 610, 1, 260)), (B, ext(MN, 1535, 396, 535, -1, 110)), (B, ext(MN, 1535, 396, 690, 1, 230))]
def hull(S, ax, zs, N=None, ph=0, one=None):
    r = np.full(len(zs), np.inf); who = np.zeros(len(zs), int)
    for i, (c, L) in enumerate(S):
        if one is not None and i not in one: continue
        V = c.ray(L)
        if N is None:
            t = (zs[None]-c.C[2])/V[:,2:3]; P = c.C[None,None]+V[:,None]*t[...,None]; rho = np.hypot(P[...,0]-ax[0], P[...,1]-ax[1])
        else:
            a = np.radians(ph)+2*np.pi*np.arange(N)/N; rho = np.full((len(L), len(zs)), np.inf)
            nx, ny = np.cos(a), -np.sin(a)          # normal till planet genom axeln i riktning a (dx=sin a, dy=cos a)
            den = V[:,0:1]*nx+V[:,1:2]*ny; t = -((c.C[0]-ax[0])*nx+(c.C[1]-ax[1])*ny)/den; P = c.C[None,None]+V[:,None]*t[...,None]
            rk = (P[...,0]-ax[0])*np.sin(a)+(P[...,1]-ax[1])*np.cos(a); zk = P[...,2]; rk = np.where(rk > 0.05, rk, np.inf); k = rk.argmin(1); R_, Z_ = rk[np.arange(len(L)),k], zk[np.arange(len(L)),k]
            for j in range(len(L)): m = np.abs(zs-Z_[j]) < 0.11; rho[j, m] = R_[j]
        m = rho.min(0); r = np.minimum(r, m)
    return r
if __name__ == '__main__':
    zs = np.arange(19.0, 28.6, 0.4); print('NV-kupolen (hörnradie): z | W vä | W hö | N vä | N hö')
    H = [hull(S1, X1, zs, 12, 16.2, [i]) for i in range(4)]
    for i, z in enumerate(zs): print('%5.1f ' % z + ' '.join('%6.2f' % h[i] for h in H))
    zs = np.arange(14.5, 34.5, 0.5); print('SV-tornets tak: z | W vä | W hö | N vä | N hö')
    H = [hull(S2, X2, zs, None, 0, [i]) for i in range(4)]
    for i, z in enumerate(zs): print('%5.1f ' % z + ' '.join('%6.2f' % h[i] for h in H))
