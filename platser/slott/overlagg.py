import numpy as np, cv2, json, sys
from sem4 import Cam
p = np.load('sem5.npz')['p']; A, B = Cam(p[:10]), Cam(p[10:20])
def warp(name, cam, photo, out, col=(60,0,255), dim=0.0):
    ref = json.load(open(f'/tmp/places/{name}.json')); dr = cv2.imread(f'/tmp/places/{name}.png', cv2.IMREAD_UNCHANGED); im = cv2.imread(photo)
    P = np.array([[q[0], q[1], q[2]-5.4] for q,_ in ref]); src = np.float32([d for _,d in ref]); dst = np.float32(cam.pr(P)); Hm, _ = cv2.findHomography(src, dst); e = cv2.perspectiveTransform(src[None], Hm)[0]-dst; print(name, 'homografifel px', np.abs(e).max().round(2))
    s = 2; M = np.diag([s,s,1.0]) @ Hm; w = cv2.warpPerspective(dr, M, (im.shape[1]*s, im.shape[0]*s), flags=cv2.INTER_AREA); im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC)
    a = w[...,3:]/255.0; lum = w[...,:3].mean(2, keepdims=True)/np.maximum(a*255,1)*255; ink = a*np.clip((205-w[...,:3].mean(2, keepdims=True))/120, 0, 1)
    r = im*(1-dim)+255*dim; r = r*(1-ink)+np.array(col)*ink; cv2.imwrite(out, r.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 85]); return r
if __name__ == '__main__': warp('sl-foto', A, 'W.png', 'overlagg-W.png'); im = cv2.imread('overlagg-W.png'); cv2.imwrite('ow.jpg', cv2.resize(im[60:2100, 200:3400], None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 84])
