"""Lägger tavlornas originalbilder ovanpå de renderade, med samma färg, ljus och rörelseoskärpa, så att namn och text blir skarpa.
python3 skarp.py <in> <ut> e|f|g [bilder]. Det som står framför tavlan (händer, hår) hittas av sig självt och lämnas orört."""
import cv2, json, numpy as np, os, sys
IN,UT,Q=sys.argv[1:4]; os.makedirs(UT,exist_ok=True); A_='/home/claude/film3d/dop/'; H=json.load(open(A_+f'horn-{Q}.json')); G_=lambda z,s:cv2.GaussianBlur(z,(0,0),s); BI={n:cv2.imread(A_+f'tavlor/{n}.png').astype(np.float32) for n in ('fodelse','namn')}
lin=lambda v:(np.clip(v,0,255)/255)**2.2
srgb=lambda v:np.clip(v,0,1)**(1/2.2)*255
def lager(P,q,bw,bh,x0,y0,S=2):
    h,w=P.shape[:2]; return cv2.resize(cv2.warpPerspective(P,cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32([[(x-x0)*S,(y-y0)*S] for x,y in q])),(bw*S,bh*S),flags=cv2.INTER_LINEAR),(bw,bh),interpolation=cv2.INTER_AREA)
for f in ([int(q) for q in sys.argv[4].split(',')] if len(sys.argv)>4 else sorted(map(int,H))):
    fil=f'{IN}/{Q}{f:04d}.jpg'
    if not os.path.exists(fil): continue
    R=cv2.resize(cv2.imread(fil),(1080,1920),interpolation=cv2.INTER_CUBIC).astype(np.float32)
    for n,(a,b) in H[str(f)].items():
        a,b=np.array(a),np.array(b); rör=np.abs(a-b).max(); bredd=np.linalg.norm(a[1]-a[0]); P0=BI[n]
        if rör>18 or bredd<120 or a[:,0].max()<20 or a[:,0].min()>1060 or a[:,1].max()<20 or a[:,1].min()>1900: continue
        k=max(1,min(4,int(P0.shape[1]/bredd/1.5))); P=cv2.resize(P0,(P0.shape[1]//k,P0.shape[0]//k),interpolation=cv2.INTER_AREA) if k>1 else P0; h,w=P.shape[:2]; u=np.linspace(0,1,w)[None,:]; v=np.linspace(0,1,h)[:,None]; m=G_(((np.minimum(u,1-u)>.014)&(np.minimum(v,1-v)>.010)).astype(np.float32),w*.004)
        T=[a+(b-a)*t for t in (np.linspace(0,1,11) if rör>1.2 else (.5,))]; al=np.array(T).reshape(-1,2); x0,y0=np.floor(al.min(0)).astype(int)-4; x1,y1=np.ceil(al.max(0)).astype(int)+4; bw,bh=x1-x0,y1-y0; W=sum(lager(P,q,bw,bh,x0,y0) for q in T)/len(T); MM=sum(lager(m,q,bw,bh,x0,y0) for q in T)/len(T)
        c0,r0,c1,r1=max(0,x0),max(0,y0),min(1080,x1),min(1920,y1); W=W[r0-y0:r1-y0,c0-x0:c1-x0]; MM=MM[r0-y0:r1-y0,c0-x0:c1-x0]; r=R[r0:r1,c0:c1]; ok=MM>.97
        if ok.sum()<2000: continue
        rl,Wl=lin(r),lin(W)
        for _ in range(3):   # ljuset i rummet som en mjuk faktor för varje kanal, så att svart förblir svart
            o=ok.astype(np.float32); s2=max(10,bredd*.055); M=srgb(Wl*G_(rl*o[...,None],s2)/np.maximum(G_(Wl*o[...,None],s2),1e-4)+.004); s3=max(2.,bredd*.009); fel=np.abs(G_(r,s3)-G_(M,s3)).max(2); ok=(MM>.97)&(fel<20)
        nn,la,st_,_=cv2.connectedComponentsWithStats(((MM>.97)&~ok).astype(np.uint8)); kant=(cv2.dilate((MM<=.97).astype(np.uint8),np.ones((7,7)))>0); rör_=set(np.unique(la[kant]))-{0}; äkta=np.isin(la,[c for c in rör_ if st_[c,4]>bredd*.12])   # det som skymmer kommer alltid in från kanten
        hinder=cv2.dilate(äkta.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))).astype(np.float32); mk=np.minimum(MM,G_(1-hinder,2.)*(1-hinder*.999))[...,None]; R[r0:r1,c0:c1]=r*(1-mk)+np.clip(M,0,255)*mk
    cv2.imwrite(f'{UT}/{Q}{f:04d}.jpg',np.clip(R,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,97])
