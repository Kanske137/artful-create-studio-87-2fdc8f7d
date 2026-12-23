"""Två-vys rekonstruktion av västfasaden ur två foton (W, N) med kända brännvidder (Exif)."""
import numpy as np, cv2, json
from scipy.optimize import least_squares
from scipy.sparse import lil_matrix
W, H = 1898, 1265
d = np.load('match.npz'); pa, pb = d['pa'], d['pb']
fa0, fb0 = 28/36*W, 25/36*W
cx = W/2
def K(f, cy): return np.array([[f,0,cx],[0,f,cy],[0,0,1.0]])
ya = np.c_[(pa[:,0]-cx)/fa0, (pa[:,1]-H/2)/fa0]; yb = np.c_[(pb[:,0]-cx)/fb0, (pb[:,1]-H/2)/fb0]
E, m = cv2.findEssentialMat(ya, yb, np.eye(3), cv2.RANSAC, 0.9999, 1.5/fa0)
n, R, t, m2 = cv2.recoverPose(E, ya, yb, np.eye(3), mask=m)
ok = m2.ravel() > 0
print('essentiella inliers', int((m.ravel()>0).sum()), 'framför kamerorna', n)
print('R (grader)', np.degrees(cv2.Rodrigues(R)[0].ravel()).round(2), 't', t.ravel().round(3))
pa, pb = pa[ok], pb[ok]
rng = np.random.default_rng(0); sel = rng.permutation(len(pa))[:1400]; pa, pb = pa[sel], pb[sel]
def tri(fa, fb, cya, cyb, R, t):
    P1 = K(fa,cya) @ np.c_[np.eye(3), np.zeros(3)]; P2 = K(fb,cyb) @ np.c_[R, t]
    X = cv2.triangulatePoints(P1, P2, pa.T, pb.T); return (X[:3]/X[3]).T
X0 = tri(fa0, fb0, H/2, H/2, R, t.ravel())
n = len(X0)
def pack(fa, fb, cya, cyb, rv, t, X): return np.r_[fa, fb, cya, cyb, rv, t, X.ravel()]
def proj(X, f, cy): return np.c_[cx + f*X[:,0]/X[:,2], cy + f*X[:,1]/X[:,2]]
def fun(p):
    fa, fb, cya, cyb = p[:4]; rv, t = p[4:7], p[7:10]; X = p[10:].reshape(-1,3)
    Rm = cv2.Rodrigues(rv)[0]
    r1 = proj(X, fa, cya) - pa; r2 = proj(X @ Rm.T + t, fb, cyb) - pb
    pri = np.r_[(fa-fa0)/8, (fb-fb0)/8, (cya-H/2)/60, (cyb-H/2)/60, 200*(np.linalg.norm(t)-1)]
    return np.r_[r1.ravel(), r2.ravel(), pri]
S = lil_matrix((4*n+5, 10+3*n), dtype=int)
for i in range(n):
    for c in range(2):
        S[2*i+c, [0,2]] = 1; S[2*i+c, 10+3*i:13+3*i] = 1
        S[2*n+2*i+c, [1,3]] = 1; S[2*n+2*i+c, 4:10] = 1; S[2*n+2*i+c, 10+3*i:13+3*i] = 1
S[4*n:, :10] = 1
p0 = pack(fa0, fb0, H/2, H/2, cv2.Rodrigues(R)[0].ravel(), t.ravel(), X0)
r = least_squares(fun, p0, jac_sparsity=S, loss='soft_l1', f_scale=1.0, method='trf', x_scale='jac', max_nfev=100)
p = r.x; res = fun(p)[:4*n].reshape(-1,2); print('rms px', np.sqrt((res**2).mean()).round(3))
print('fa %.1f (Exif %.1f)  fb %.1f (Exif %.1f)  cya %.1f cyb %.1f (mitt %.1f)' % (p[0], fa0, p[1], fb0, p[2], p[3], H/2))
print('R grader', np.degrees(p[4:7]).round(3), 't', p[7:10].round(4))
np.savez('sfm.npz', p=p[:10], X=p[10:].reshape(-1,3), pa=pa, pb=pb)
