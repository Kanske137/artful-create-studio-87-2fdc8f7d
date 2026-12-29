"""Lägger den ritade tavlan ovanpå den renderade, med samma ljus och rörelseoskärpa, så att namnen och stjärnorna blir skarpa. python3 skarp.py <in> <ut> d|e [bilder]"""
import cv2, json, numpy as np, os, sys
IN,UT,Q=sys.argv[1:4]; os.makedirs(UT,exist_ok=True); A_='/home/claude/film3d/stjarna/'; P0=cv2.imread(A_+'tavlor/tavla.png').astype(np.float32); H=json.load(open(A_+f'horn-{Q}.json')); G_=lambda z,s:cv2.GaussianBlur(z,(0,0),s)
def kanten(f,inne,bredd):
    """bara fläckar som kommer in från tavlans kant räknas som något som skymmer"""
    n,la,st,_=cv2.connectedComponentsWithStats(f.astype(np.uint8)); k=cv2.dilate((~inne).astype(np.uint8),np.ones((7,7)))>0; return np.isin(la,[c for c in set(np.unique(la[k]))-{0} if st[c,4]>bredd*.12]).astype(np.float32)
def lager(P,q,bw,bh,x0,y0,S):
    h,w=P.shape[:2]; src=np.float32([[0,0],[w,0],[w,h],[0,h]]); d=np.float32([[(x-x0)*S,(y-y0)*S] for x,y in q]); return cv2.resize(cv2.warpPerspective(P,cv2.getPerspectiveTransform(src,d),(bw*S,bh*S),flags=cv2.INTER_LINEAR),(bw,bh),interpolation=cv2.INTER_AREA)
for f in ([int(q) for q in sys.argv[4].split(',')] if len(sys.argv)>4 else sorted(map(int,H))):
    fil=f'{IN}/{Q}{f:04d}.jpg'
    if not os.path.exists(fil): continue
    R=cv2.resize(cv2.imread(fil),(1080,1920),interpolation=cv2.INTER_CUBIC).astype(np.float32); a,b=np.array(H[str(f)][0]),np.array(H[str(f)][1]); rör=np.abs(a-b).max(); bredd=np.linalg.norm(a[1]-a[0]); ut=f'{UT}/{Q}{f:04d}.jpg'
    if rör>26 or bredd<120: cv2.imwrite(ut,R.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,97]); continue
    k=max(1,min(4,int(P0.shape[1]/bredd/1.6))); P=cv2.resize(P0,(P0.shape[1]//k,P0.shape[0]//k),interpolation=cv2.INTER_AREA) if k>1 else P0; h,w=P.shape[:2]; u=np.linspace(0,1,w)[None,:]; v=np.linspace(0,1,h)[:,None]; m=((np.minimum(u,1-u)>.012)&(np.minimum(v,1-v)>.009)).astype(np.float32); 
    if Q=='d': m[((u<.10)|(u>.90))&(v>.42)&(v<.71)]=0; m[(u>.76)&(v<.15)]=0   # händerna och rosetten
    m=G_(m,w*.004); T=[a+(b-a)*t for t in (np.linspace(0,1,13) if rör>1.2 else (.5,))]; al=np.array(T).reshape(-1,2); x0,y0=np.maximum(np.floor(al.min(0)).astype(int)-4,-400); x1,y1=np.minimum(np.ceil(al.max(0)).astype(int)+4,(1480,2320)); bw,bh=x1-x0,y1-y0; S=2; W=sum(lager(P,q,bw,bh,x0,y0,S) for q in T)/len(T); MM=sum(lager(m,q,bw,bh,x0,y0,S) for q in T)/len(T)
    cx0,cy0,cx1,cy1=max(0,x0),max(0,y0),min(1080,x1),min(1920,y1); W=W[cy0-y0:cy1-y0,cx0-x0:cx1-x0]; MM=MM[cy0-y0:cy1-y0,cx0-x0:cx1-x0]; r=R[cy0:cy1,cx0:cx1]; inne=MM>.95; g=W.mean(2); vit=inne&(g>250); nav=inne&(g<40)
    if vit.sum()<200 or nav.sum()<100: cv2.imwrite(ut,R.astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,97]); continue
    V,N=np.median(r[vit],0),np.median(r[nav],0); n0=np.array([48.,24.,11.]); M=(W-n0)*((V-N)/(255-n0))+N; s_=max(10,bredd*.05); ok=inne.astype(np.float32); D=r-M
    for _ in range(2): L=G_(D*ok[...,None],s_)/np.maximum(G_(ok,s_),1e-3)[...,None]; fel=np.abs(G_(D-L,max(2,bredd*.008))).max(2); fel=fel*kanten(inne&(fel>=26),inne,bredd)+np.minimum(fel,25)*(1-kanten(inne&(fel>=26),inne,bredd)); ok=(inne&(fel<26)).astype(np.float32); ok=1-cv2.dilate(1-ok,np.ones((5,5))) if (ok<1).any() else ok
    mk=(MM*G_(np.minimum(ok+(1-inne.astype(np.float32)),1),2.))[...,None]; mk=np.where(ok[...,None]>0,mk,mk*.0) if (fel>=26).any() else mk; mk=G_(mk[...,0].astype(np.float32),1.5)[...,None]; R[cy0:cy1,cx0:cx1]=r*(1-mk)+np.clip(M+L,0,255)*mk; cv2.imwrite(ut,np.clip(R,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,97])
