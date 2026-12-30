"""Vardagsrummet hos Göran och Petra på nyårsafton. Samma väggar, soffa och stjärntavla som i stjärnfilmen, plus fönster, girlander och ballonger."""
from djur import *
import json; from by import png, kamut, partyhatt
XW=-1.12; TE='#2F7072'
def vägg(xw,hål,bredd=6,höjd=6,m=None):
    """vägg i planet x=xw med rektangulära hål (y0,y1,z0,z1)"""
    m=m or mat('vägg',TE,.92); ys=sorted({-bredd,bredd,*[a for h in hål for a in h[:2]]}); zs=sorted({-.1,höjd,*[a for h in hål for a in h[2:]]})
    for a,b in zip(ys,ys[1:]):
        for c,d in zip(zs,zs[1:]):
            if any(h[0]<=a and b<=h[1] and h[2]<=c and d<=h[3] for h in hål): continue
            obj('vägg',[(xw,a,c),(xw,b,c),(xw,b,d),(xw,a,d)],[(0,3,2,1)],m,slät=False)
def karm(xw,h,m,b=.045,dj=.12,ut=.02):
    y0,y1,z0,z1=h; cx=xw-dj/2+ut
    for y in (y0,y1): obj('karm',*låda(dj,b,z1-z0-.004,.006,2),m,None,(cx,y,(z0+z1)/2-.004),slät=False)
    obj('karm',*låda(dj+.016,y1-y0+b+.05,b+.012,.006,2),m,None,(cx,(y0+y1)/2,z1+.010),slät=False); return cx
def golv(x0,x1,bredd=6):
    GO=mat('golvträ','#C98F5E',.55,coat=.15); FO=mat('fog','#A06C3F',.7); obj('golv',[(x0,-bredd,0),(x1,-bredd,0),(x1,bredd,0),(x0,bredd,0)],[(0,1,2,3)],GO,slät=False)
    for i in range(-22,23): obj('fog',*låda(x1-x0,.006,.002,0),FO,None,((x0+x1)/2,i*.19+.05,.0005),slät=False)
def list_(xw,delar):
    LI=mat('list','#F3E9DA',.6)
    for a,b in delar: obj('list',*låda(.03,b-a,.13,.006),LI,None,(xw+.015,(a+b)/2,.065),slät=False)
def girland(P0,P1,sag,xw,färger=('#F5B52E','#FC4C02','#FFF3DC','#F5B52E')):
    """glittriga stjärnor på tråd"""
    P0,P1=Vector(P0),Vector(P1); pts=[P0.lerp(P1,u)+Vector((0,0,-sag*(1-(2*u-1)**2))) for u in np.linspace(0,1,25)]; obj('tråd',*rör(pts,[.0025]*25,6),mat('snöre','#FFFFFF',.8))
    for i in range(1,24,2):
        V=[];n=5
        for sx in (-.006,.006):
            for j in range(10): a=math.pi/2+j*math.pi/5; r=.040 if j%2==0 else .017; V.append((sx,r*math.cos(a),r*math.sin(a)))
        F=[tuple(range(9,-1,-1)),tuple(range(10,20))]+[(j,(j+1)%10,10+(j+1)%10,10+j) for j in range(10)]; c=färger[(i//2)%len(färger)]; o=obj('stj',V,F,mat('stj'+c,c,.35,metall=.3 if c=='#F5B52E' else 0,coat=.4),None,pts[i]+Vector((.012,0,-.042)),(math.sin(i*2.3)*.25,0,math.sin(i*1.7)*.35),slät=False)
def ballong(p,c,k=1.):
    B_=nod('ballong',None,p); B_.scale=(k,)*3; obj('ba',*klot(.125,.125,.150,26,18),mat('ba'+c,c,.22,coat=.7,metall=.35 if c=='#F5B52E' else 0),B_); obj('bk',*ringar([((0,0,-.150),.012,.012,2),((0,0,-.168),.020,.020,2)],12),mat('ba'+c,c),B_); obj('bs',*rör([(0,0,-.165),(.01,.015,-.45),(-.005,-.01,-.75)],[.0022]*3,6),mat('snöre','#FFFFFF'),B_); return B_
def smyg(D,f,fas,x,y,vrid,k=1.,huv=(0,0,0),lock=-60,blick=(0,0),svans=None,käke=4,lut=-3,skala=1.):
    """smygande gång: ett ben i taget, högt lyft, låg kropp"""
    ben={}
    for q,d in (('vb',0.),('vf',.25),('hb',.5),('hf',.75)):
        u=(fas-d)%1; bk=q[1]=='b'
        if u<.70: a=22-40*u/.70; b=(-52 if bk else -26); c=-(a+b)
        else: w=(u-.70)/.30; e=w*w*(3-2*w); a=-18+40*e+(16 if not bk else 10)*math.sin(math.pi*w); b=(-52 if bk else -26)-(52 if bk else 74)*math.sin(math.pi*w); c=-(a+b)*(1-.5*math.sin(math.pi*w))
        base=(26 if bk else 13); ben[q]=((a*k+base),b,(-(a*k+base+b)) if u<.70 else c-base)
    D.ställ(f,x,y,vrid,0,lut,2*math.sin(fas*12.57),-2*math.sin(fas*12.57),ben,hals=-14,huv=huv,käke=käke,öron=(8,4+6*math.sin(fas*12.57)),svans=svans or (16*math.sin(fas*6.28),26 if not D.KATT else 62,8 if not D.KATT else -12),lock=lock,blick=blick,skala=skala)
