import numpy as np, cv2, sys
from sem4 import Cam, tors
p = np.load('sem5.npz')['p']; A, B = Cam(p[:10]), Cam(p[10:20]); T = tors(p)
IM = {'W': (cv2.imread('W.png'), A), 'N': (cv2.imread('N.png'), B)}
def plane(nm, x0, x1, z0, z1, s=30, y=0.0):
    im, c = IM[nm]; X, Z = np.meshgrid(np.arange(x0, x1, 1/s), np.arange(z1, z0, -1/s)); uv = c.pr(np.stack([X, np.full_like(X, y), Z], -1)).astype(np.float32)
    return cv2.remap(im, uv[...,0], uv[...,1], cv2.INTER_CUBIC)
def cyl(nm, k, a0, a1, z0, z1, s=30, r=None, x0y0=None):
    im, c = IM[nm]; x0, y0, r0, kk = T[k]; r = r0 if r is None else r; An, Z = np.meshgrid(np.arange(np.radians(a0), np.radians(a1), 1/(s*r)), np.arange(z1, z0, -1/s))
    uv = c.pr(np.stack([x0+r*np.sin(An), y0+r*np.cos(An), Z], -1)).astype(np.float32); return cv2.remap(im, uv[...,0], uv[...,1], cv2.INTER_CUBIC)
def grid(im, x0, z1, s, dx=5, dz=5, fx=None):
    h, w = im.shape[:2]; 
    for gx in np.arange(np.ceil(x0/dx)*dx, x0+w/s, dx): X = int((gx-x0)*s); cv2.line(im,(X,0),(X,h),(255,0,255),1); cv2.putText(im,'%g'%gx,(X+2,12),0,0.42,(255,0,255),1)
    for gz in np.arange(np.floor(z1/dz)*dz, z1-h/s, -dz): Y = int((z1-gz)*s); cv2.line(im,(0,Y),(w,Y),(255,255,0),1); cv2.putText(im,'%g'%gz,(2,Y-3),0,0.42,(0,255,255),1)
    return im
if __name__ == '__main__':
    o = plane('W', 7, 52, -8, 31, 24); cv2.imwrite('orto-fasad-W.png', o); cv2.imwrite('orto-fasad-W-g.jpg', grid(o.copy(), 7, 31, 24), [cv2.IMWRITE_JPEG_QUALITY, 85])
