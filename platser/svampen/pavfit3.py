import numpy as np
from scipy.optimize import least_squares
from pavfit import B, T, R, Z1, Z2, pts
from pavfit2 import cam
# fast: roll = 0, huvudpunkt fri i x, svag prior på y
def full(k,eye=1.7): f,D,pitch,yaw,ph,cx,cy=k; return np.array([f,D,eye,pitch,yaw,0.0,ph,cx,cy])
def res(k,eye=1.7):
    q=full(k,eye); pr=cam(q); ax=pr(np.array([[0,0,55.3],[0,0,57.2],[0,0,58.0]]))
    return np.r_[(pr(pts(q[6],Z1))-B).ravel(),(pr(pts(q[6],Z2))-T).ravel(),(ax[:,0]-np.array([723.5,722,723])),(k[5]-662)/200,(k[6]-462)/200]
def fit(eye=1.7): return full(least_squares(res,[6000,187,0.2,0,0,662,462],x_scale=[1000,50,.1,.1,.1,100,100],loss='soft_l1',args=(eye,)).x,eye)
# synlig silhuett av innertaket och paviljongen: (x,y) i utsnittet
LEFT=np.array([(641,110),(646,100),(652,90),(659,80),(661,70),(664,63),(620,115.5),(600,123),(575,131),(545,138),(505,147)],float)
RIGHT=np.array([(806,111),(799,100),(793,90),(788,80),(785,70),(783,63),(822,115.5),(850,121.5),(880,129),(920,139),(960,150.5)],float)
def outline(pr,q,prof,n=400):
    D,eye=q[1],q[2]; z=np.linspace(prof[0][1],prof[-1][1],n); r=np.interp(z,[p[1] for p in prof],[p[0] for p in prof]); dr=np.gradient(r,z)
    ct=(dr*(z-eye)-r)/D; ok=np.abs(ct)<1; th=np.arccos(ct[ok]); r=r[ok]; z=z[ok]
    P=np.c_[r*np.sin(th),-r*np.cos(th),z]; return pr(P), pr(P*[-1,1,1])
if __name__=='__main__':
    for eye in (1.7,8):
        q=fit(eye); pr=cam(q); print('eye',eye,'f %.0f D %.1f pitch %.2f yaw %.2f fas %.2f pp %.0f %.0f'%(q[0],q[1],*np.degrees(q[3:5]),np.degrees(q[6]),q[7],q[8]),'rms %.2f'%np.sqrt((np.r_[(pr(pts(q[6],Z1))-B).ravel(),(pr(pts(q[6],Z2))-T).ravel()]**2).mean()))
        rr=[11.0,9.0,7.2,5.6,4.4,3.5,2.9,2.5,2.2,2.05,1.95,1.85]
        def prof(k): return list(zip(rr,np.cumsum(np.r_[k[0],np.exp(k[1:])])))
        def f(k):
            o=[]
            Rr,Lr=outline(pr,q,prof(k))
            for pts_,O in ((RIGHT,Rr),(LEFT,Lr)):
                for p in pts_: d=np.hypot(*(O-p).T); o.append(d.min())
            return np.r_[o,0.05*np.diff(k[1:],2)]
        k0=np.r_[51.2,np.log([.5,.5,.5,.5,.4,.4,.4,.4,.4,.3,.3])]
        s=least_squares(f,k0,loss='soft_l1'); print('  rms %.2f'%np.sqrt((s.fun[:22]**2).mean()),[(a,round(b,2)) for a,b in prof(s.x)])
        zs=np.linspace(44,80,7201)
        def z_at(y,rad): P=pr(np.c_[0*zs,0*zs+rad,zs]); return round(float(zs[np.abs(P[:,1]-y).argmin()]),2)
        sc=np.linalg.norm(pr([[.5,0,50]])-pr([[-.5,0,50]])); rg=347/sc; print('  springan r %.2f'%rg,'ytter',z_at(153,rg),'inner',z_at(140,rg),'räcke r %.2f topp'%(561/sc),z_at(110,561/sc),'tak topp y=52',z_at(52,0),'fönster',z_at(61,1.8),z_at(77,2.0))
