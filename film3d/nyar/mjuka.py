"""Tar bort bruset i de genomskinliga kanterna (ljusslingor och annat i rörelse). python3 mjuka.py <mapp> <ut> [prefix]. Skarpa kanter rörs inte."""
import cv2, numpy as np, os, sys, glob
IN,UT=sys.argv[1:3]; os.makedirs(UT,exist_ok=True); pre=sys.argv[3] if len(sys.argv)>3 else ''
for fil in sorted(glob.glob(f'{IN}/{pre}*.png')):
    ut=f'{UT}/{os.path.basename(fil)}'
    if os.path.exists(ut) and os.path.getmtime(ut)>os.path.getmtime(fil) and not os.environ.get('OM'): continue
    P=cv2.imread(fil,cv2.IMREAD_UNCHANGED).astype(np.float32)/255; a=P[...,3:]; k=P.shape[1]/720; Q=np.concatenate([P[...,:3]*a,a],2); al=a[...,0]
    med=cv2.medianBlur((al*255).astype(np.uint8),5).astype(np.float32)/255; brus=cv2.GaussianBlur(np.abs(al-med),(0,0),2.4*k); w=np.clip((brus-.035)/.07,0,1)[...,None]   # hög bara där kornigheten är utspridd
    G=cv2.GaussianBlur(Q,(0,0),2.0*k); R=Q*(1-w)+G*w; A=R[...,3:]; rgb=np.where(A>1e-3,R[...,:3]/np.maximum(A,1e-3),0); cv2.imwrite(ut,(np.clip(np.concatenate([rgb,A],2),0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,3])
