import numpy as np, cv2
from takprofil import A, B
IM = {'W': (cv2.imread('W.png'), A), 'N': (cv2.imread('N.png'), B)}
def cyl(nm, ax, r, a0, a1, z0, z1, s, N=0, ph=0):
    im, c = IM[nm]; an, Z = np.meshgrid(np.arange(np.radians(a0), np.radians(a1), 1/(s*r)), np.arange(z1, z0, -1/s)); R_ = np.full_like(an, r)
    if N: st = 2*np.pi/N; d = (an-np.radians(ph)) % st - st/2; R_ = r*np.cos(st/2)/np.cos(d)
    uv = c.pr(np.stack([ax[0]+R_*np.sin(an), ax[1]+R_*np.cos(an), Z], -1)).astype(np.float32); return cv2.remap(im, uv[...,0], uv[...,1], cv2.INTER_CUBIC)
def g2(im, a0, z1, r, s, da=10, dz=1):
    h, w = im.shape[:2]
    for a in range(int(np.ceil(a0/da)*da), 180, da):
        X = int(np.radians(a-a0)*r*s)
        if X >= w: break
        cv2.line(im,(X,0),(X,h),(255,0,255),1); cv2.putText(im,str(a),(X+2,12),0,0.42,(255,0,255),1)
    for gz in np.arange(np.floor(z1/dz)*dz, z1-h/s, -dz): Y=int((z1-gz)*s); cv2.line(im,(0,Y),(w,Y),(230,230,0),1); cv2.putText(im,'%g'%gz,(2,Y-3),0,0.42,(0,255,255),1)
    return im
a = g2(cyl('W', (-0.12,3.87), 6.85, -75, 78, 16.6, 19.6, 50, 12, 16.2), -75, 19.6, 6.85, 50); b = g2(cyl('N', (-0.12,3.87), 6.85, -88, 62, 16.6, 19.6, 50, 12, 16.2), -88, 19.6, 6.85, 50)
c = g2(cyl('W', (54.85,3.85), 7.0, -85, 40, 16.6, 19.4, 50), -85, 19.4, 7.0, 50); d = g2(cyl('W', (54.85,3.85), 9.15, -85, 36, 9.4, 15.4, 36), -85, 15.4, 9.15, 36, 10, 1)
w = max(i.shape[1] for i in (a,b,c,d)); cv2.imwrite('trummor.jpg', np.vstack([np.pad(i, ((0,6),(0,w-i.shape[1]),(0,0))) for i in (a,b,c,d)]), [cv2.IMWRITE_JPEG_QUALITY, 84]); print(w)
