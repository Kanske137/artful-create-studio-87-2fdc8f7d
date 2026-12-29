"""Figurblad: samma figur i tre vinklar, eller ansiktet i fyra miner. python figurblad.py goran|petra helkropp|ansikte mapp"""
from petra import *
vem,typ,mapp=sys.argv[1:4]; W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',1600),('H',1100),('SPP',16)))
s=scen(W,H,24,SPP,blur=0); himmel(s,[(-1,'#EADFD2'),(0,'#FBF3E8'),(1,'#F4F6FA')],.75)
BG=mat('fond',{'goran':'#CFE3E1','petra':'#F8D9CC'}[vem],.95); V=[];F=[]
prof=[(6,0),(-1.2,0)]+[(-1.2-.9*math.sin(a),.9-.9*math.cos(a)) for a in np.linspace(.1,math.pi/2,10)]+[(-2.1,7)]
for x,z in prof: V+=[(x,-9,z),(x,9,z)]
for i in range(len(prof)-1): F.append((2*i,2*i+1,2*i+3,2*i+2))
obj('fond',V,F,BG)
FI=[]
def ny(): f=Petra() if vem=='petra' else Figur(); FI.append(f); return f
def stå(F,y,vink,bj=4,**k): F.håll(1,loc=(0,y,.02+.49*math.cos(math.radians(bj))+.047),rot=(0,0,vink),lår=((-3,-bj,0),(3,-bj,0)),knä=(2*bj,2*bj),fot=(-bj,-bj),**k); F.vind(1,0,0,55)
def hand(F,y,vink,q,sd,mål,hint=(-.25,1.,-.35)): arm(F,1,Matrix.Identity(4),q,sd,mål,hint)
if typ=='helkropp':
    a=ny(); stå(a,-.86,28,huv=(4,-4,4),bryn=((0,0,.012),(0,0,.012)),axel=((10,6,0),(-10,0,0)),armb=((0,-22,0),(0,-20,0)),lock=-64); hand(a,0,0,'h',-1,(.10,-.36,.56),(-.3,.9,-.6))
    b=ny(); stå(b,0,0,huv=(-3,-3,0),bryn=((0,0,.010),(0,0,.010)),lock=-64,axel=((0,0,0),)*2); hand(b,0,0,'v',1,(.075,.165,.055),(-.35,1.,.1)); hand(b,0,0,'h',-1,(.075,-.165,.055),(-.35,1.,.1))
    c=ny(); stå(c,.86,-118 if vem=='petra' else -112,huv=(0,-3,0),bryn=((0,0,.010),(0,0,.010)),lock=-62,axel=((8,14,0),(-8,-12,0)),armb=((0,-24,0),(0,-30,0)))
    k=kamera(s,58,sensor=24); sikta(k,(4.9,0,.95),(0,0,.70))
else:
    # en min i taget: MIN=0..3, sätts ihop av ark.py
    m,l,b,bl,h=[('glad',(-64,-64),((0,0,.012),(0,0,.012)),(0,0),(4,-3,14)),('oj',(-70,-70),((-6,0,.026),(6,0,.026)),(0,4),(0,-6,-8)),('orolig',(-46,-46),((-20,0,.012),(20,0,.012)),(-12,-4),(-6,4,8)),('glad',(-64,40),((0,0,.016),(0,0,-.004)),(4,0),(8,-3,-12))][int(os.environ.get('MIN',0))]
    a=ny(); stå(a,0,0,huv=h,lock=l,bryn=b,blick=bl,axel=((10,4,0),(-10,4,0)),armb=((0,-14,0),(0,-14,0))); vem=='petra' and a.visa(1,m)
    if l[1]>0: nyckel(a.ögon[1],1,skala=.66); obj('blund',*rör([(.0500*math.cos(math.radians(q)),.0540*math.sin(math.radians(q)),.0005-.004*math.cos(math.radians(q))) for q in range(-72,73,9)],[.0018]+[.0030]*15+[.0018],8),mat('hår','#4A2415',.75),a.lock[1])
    zc=1.19 if vem=='petra' else 1.12; k=kamera(s,85,sensor=24); sikta(k,(3.0,0,zc+.02),(0,0,zc))
ljus(s,'AREA','nyckel',150,'#FFF1DE',(3.4,-2.4,3.0),(0,0,.8),storlek=1.8); ljus(s,'AREA','fyll',60,'#E9F0FF',(3.2,2.8,1.8),(0,0,.8),storlek=2.4); ljus(s,'AREA','kant',50,'#FFD9B4',(-1.2,1.6,2.8),(0,0,1.),storlek=1.0); ljus(s,'AREA','kant2',36,'#FFE9D6',(-1.2,-1.8,2.6),(0,0,1.),storlek=1.0)
s.frame_start=s.frame_end=1; rendera(s,mapp,[1],f'{vem}-{typ}-')
