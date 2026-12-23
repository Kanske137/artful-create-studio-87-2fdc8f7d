import numpy as np, cv2
W, H = 1898, 1265; cx = W/2
z = np.load('sfm.npz'); p = z['p']; d = np.load('match.npz')
fa, fb, cya, cyb = p[:4]; R = cv2.Rodrigues(p[4:7])[0]; t = p[7:10]
pa, pb = d['pa'], d['pb']
P1 = np.array([[fa,0,cx],[0,fa,cya],[0,0,1.0]]) @ np.c_[np.eye(3), np.zeros(3)]
P2 = np.array([[fb,0,cx],[0,fb,cyb],[0,0,1.0]]) @ np.c_[R, t]
X = cv2.triangulatePoints(P1, P2, pa.T, pb.T); X = (X[:3]/X[3]).T
q = X @ R.T + t; e1 = np.c_[cx+fa*X[:,0]/X[:,2], cya+fa*X[:,1]/X[:,2]]-pa; e2 = np.c_[cx+fb*q[:,0]/q[:,2], cyb+fb*q[:,1]/q[:,2]]-pb
ok = (np.hypot(*e1.T)<1.2)&(np.hypot(*e2.T)<1.2)&(X[:,2]>0)&(X[:,2]<20); print('punkter', ok.sum())
rng = np.random.default_rng(1); best = (0,None)
Xo = X[ok]
for _ in range(4000):
    a,b,c = Xo[rng.choice(len(Xo),3,replace=False)]; n = np.cross(b-a,c-a); l = np.linalg.norm(n)
    if l < 1e-9: continue
    n /= l; dd = np.abs((Xo-a)@n); c_ = (dd < 0.004*np.median(Xo[:,2])).sum()
    if c_ > best[0]: best = (c_, (a,n))
a,n = best[1]; inl = np.abs((X-a)@n) < 0.006*np.median(Xo[:,2]); inl &= ok
c = X[inl].mean(0); u,s,vt = np.linalg.svd(X[inl]-c); n = vt[2]; print('plan inliers', inl.sum(), 'normal', n.round(3), 'djup', c.round(3))
# visa segmentering i W
im = cv2.imread('W.png')
for i in range(len(pa)):
    if not ok[i]: continue
    s_ = (X[i]-c)@n; col = (0,255,0) if inl[i] else ((0,0,255) if s_*np.sign(n[2])<0 else (255,120,0))
    cv2.circle(im, tuple(np.int32(pa[i])), 3, col, -1)
cv2.imwrite('seg.jpg', cv2.resize(im, None, fx=0.55, fy=0.55), [cv2.IMWRITE_JPEG_QUALITY, 80])
np.savez('seg.npz', X=X, ok=ok, plane=inl, n=n, c=c)
