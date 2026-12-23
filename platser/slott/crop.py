import cv2, sys, numpy as np
def crop(nm, x0, y0, x1, y1, f, out, st=50):
    im = cv2.imread(nm+'.png')[y0:y1, x0:x1]; im = cv2.resize(im, None, fx=f, fy=f, interpolation=cv2.INTER_CUBIC)
    for x in range((x0//st+1)*st, x1, st): X=int((x-x0)*f); cv2.line(im,(X,0),(X,im.shape[0]),(255,0,255),1); cv2.putText(im,str(x),(X+2,12),0,0.45,(255,0,255),1)
    for y in range((y0//st+1)*st, y1, st): Y=int((y-y0)*f); cv2.line(im,(0,Y),(im.shape[1],Y),(0,220,220),1); cv2.putText(im,str(y),(2,Y-3),0,0.45,(0,255,255),1)
    cv2.imwrite(out, im, [cv2.IMWRITE_JPEG_QUALITY, 88]); print(out, im.shape)
if __name__ == '__main__': a = sys.argv; crop(a[1], *map(int, a[2:6]), float(a[6]), a[7])
