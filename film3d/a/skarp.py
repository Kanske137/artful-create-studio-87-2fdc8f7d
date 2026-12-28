"""Lägger tavlans riktiga bild ovanpå den renderade tavlan, med samma ljus, färg och rörelseoskärpa. Texten blir läsbar i full upplösning."""
import cv2, json, numpy as np, os, sys
IN,UT=sys.argv[1],sys.argv[2]; os.makedirs(UT,exist_ok=True); P=cv2.imread('/home/claude/film3d/tavla/goran.png').astype(np.float32); h,w=P.shape[:2]; H=json.load(open('/home/claude/film3d/a/horn.json')); S=3
src=np.float32([[0,0],[w,0],[w,h],[0,h]]); u=np.linspace(0,1,w)[None,:]; v=np.linspace(0,1,h)[:,None]; m=(np.minimum(np.minimum(u,1-u)*w,np.minimum(v,1-v)*h)>5).astype(np.float32); m[((u<.09)|(u>.91))&(v>.45)&(v<.69)]=0; m=cv2.GaussianBlur(m,(0,0),4)
for f in ([int(q) for q in sys.argv[3].split(',')] if len(sys.argv)>3 else sorted(int(k) for k in H)):
    fil=f'{IN}/h{f:04d}.jpg'
    if not os.path.exists(fil): continue
    R=cv2.resize(cv2.imread(fil),(1080,1920),interpolation=cv2.INTER_CUBIC).astype(np.float32); A=np.array(H[str(f)]); t_=np.linspace(0,4,25 if np.abs(A[4]-A[0]).max()>1.5 else 5); A=np.array([A[min(3,int(t))]*(1-(t-min(3,int(t))))+A[min(3,int(t))+1]*(t-min(3,int(t))) for t in t_]); x0,y0=np.floor(A.reshape(-1,2).min(0)).astype(int)-4; x1,y1=np.ceil(A.reshape(-1,2).max(0)).astype(int)+4; bw,bh=x1-x0,y1-y0; W=0;MM=0
    for q in A: d=np.float32([[(x-x0)*S,(y-y0)*S] for x,y in q]); G=cv2.getPerspectiveTransform(src,d); W=W+cv2.resize(cv2.warpPerspective(P,G,(bw*S,bh*S),flags=cv2.INTER_LINEAR),(bw,bh),interpolation=cv2.INTER_AREA)/len(A); MM=MM+cv2.resize(cv2.warpPerspective(m,G,(bw*S,bh*S),flags=cv2.INTER_LINEAR),(bw,bh),interpolation=cv2.INTER_AREA)/len(A)
    r=R[y0:y1,x0:x1]; k=MM>.98; M=np.empty_like(r)
    vit=k&(W.min(2)>236); marin=k&(W.max(2)<66); nav=np.median(r[marin],0)
    if vit.sum()>60 and len(A)==5: VITT=np.percentile(r[vit],70,0)
    vr=globals().get('VITT',np.array([238.,247.,252.])); np_=np.array(P[5,5]); M=(W-np_)*((vr-nav)/(255-np_))+nav
    g=lambda z:cv2.GaussianBlur(z,(0,0),26); L=g((r-M)*k[...,None].astype(np.float32))/np.maximum(g(k.astype(np.float32)),1e-3)[...,None]; mk=MM[...,None]; R[y0:y1,x0:x1]=r*(1-mk)+np.clip(M+L,0,255)*mk
    cv2.imwrite(f'{UT}/h{f:04d}.jpg',np.clip(R,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,97])
