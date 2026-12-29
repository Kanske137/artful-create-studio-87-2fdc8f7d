"""Scen 3: mobilen i Petras händer. 96 bilder."""
from rum import *
N=96; s=scen(W,H,FPS,SPP,blur=.35); himmel(s,[(-1,'#B9A58F'),(0,'#F3EADF'),(1,'#DCE6F0')],.7)
rum('#BFDDD4',xw=-1.6); matta(-.5,0,.66,.92,'#F6B9A2','#FFF3E2'); fönsterljus(s,-1.6,4.6,us=(-.50,-.20,-.14,.16),vs=(1.0,1.36,1.42,1.78)); växt((-1.1,.62,.45),.9,kruka='#FC4C02',seed=3); växt((-1.15,-.72,.25),.8,kruka='#FFF6E8',seed=9)
R=nod('grepp',None,(0,0,1.0)); MB=Mobil(R,glöd=.92); HU=mat('hud','#F3B28A',.5,sss=.12); TR=mat('ptr','#FFF3E0',.8); RA=mat('prand','#FC4C02',.8); w,h=MB.BW,MB.BH; NA=mat('nagel','#FFC9AE',.35,coat=.5)
tum={}; hander={}
for sd in (1,-1):
    # handflata bakom, fyra fingrar runt kanten, handled och randig ärm
    A=nod('hand',R,(0,sd*(w/2),-.046)); hander[sd]=A; obj('hf',*klot(.017,.026,.040,24,16,2.3),HU,A,(-.017,sd*.006,-.010))
    for i in range(4): z=.026-i*.0165; obj('fi',*rör([(-.018,sd*.010,z),(-.012,sd*.0165,z),(.000,sd*.0125,z+.001),(.0062,sd*.0045,z+.002),(.0070,-sd*.0035,z+.0025)],[.0086,.0088,.0084,.0078,.0070],14),HU,A)
    P0=Vector((-.020,sd*.010,-.040)); P1=Vector((-.030,sd*.060,-.175)); obj('hl',*rör([P0,P0.lerp(P1,.4),P1],[.019,.0185,.021],18),HU,A); V=P1-P0
    for i in range(9): a=P0.lerp(P1,.36+.12*i); b=P0.lerp(P1,.36+.12*(i+1)); obj('är',*rör([a,b],[.0245,.0250],20),RA if i%2==0 else TR,A)
    B=nod('tumbas',A,(.0075,-sd*.001,-.036)); tum[sd]=B; obj('tu',*rör([(-.012,sd*.010,-.012),(.002,sd*.002,-.002),(.0085,-sd*.004,.014),(.0095,-sd*.006,.032)],[.0125,.0120,.0108,.0092],16),HU,B); obj('na',*klot(.0016,.0056,.0072,14,10),NA,B,(.0178,-sd*.0060,.031))
for f in range(0,N+2):
    t=(f-1)/FPS; 
    # höger tumme: tre svep, ett tryck på tavlan, ett tryck på Klart, svep åt sidan, ett tryck
    sv=sum(math.sin(math.pi*min(1,max(0,(f-a)/9))) for a in (2,10,18)); ner=sum(st(f,a,a+3)*(1-st(f,a+3,a+6)) for a in (2,10,18)); tr1=st(f,31,35)*(1-st(f,38,42)); tr2=st(f,66,70)*(1-st(f,72,76)); sida=st(f,75,78)*(1-st(f,84,88)); tr3=st(f,84,88)*(1-st(f,91,95))
    vrid=-14*sv+20*tr1+54*tr2+(40-34*st(f,77,83))*sida+40*tr3; lyft=8*(1-min(1,tr1+tr2+tr3+min(1,sv)))
    nyckel(tum[1],f,rot=(math.radians(vrid),math.radians(-lyft),0),loc=(.0075+.0015*lyft/8,-.001,-.036+.018*tr1-.012*tr2+.008*tr3+.010*sv)); nyckel(tum[-1],f,rot=(math.radians(4*math.sin(t*3)),0,0)); nyckel(hander[1],f,loc=(0,w/2,-.046+.034*tr1-.006*tr2))
    ph=.0018*(tr1+tr2+tr3); nyckel(R,f,loc=(-ph+.002*math.sin(t*2.1),.0025*math.sin(t*1.7),1.0+.0035*math.sin(t*2.6)-.045*(1-utr(t/.22))),rot=(math.radians(1.2*math.sin(t*1.9)-3.5*(1-st(t,0,.35))),math.radians(-1.5),math.radians(2.2*math.sin(t*1.3)))) if (utr:=lambda q:1-(1-min(1,max(0,q)))**3) else 0
studioljus(s,1.0,(0,0,1.)); ljus(s,'AREA','nära',1.6,'#FFF3E4',(.42,-.30,1.25),(0,0,.98),storlek=.35); k=kamera(s,60,f=3.2); k.data.clip_start=.01
for f in range(0,N+2): t=(f-1)/FPS; D=.470-.022*st(t,1.4,2.4); sikta(k,(D,0,1.026),(0,0,1.0225),f); k.data.dof.focus_distance=D-.004; k.data.dof.keyframe_insert('focus_distance',frame=f)
kör(s,N,'d',lambda f:MB.visa(D_+f'skarm/flode{min(97,max(0,f))}.jpg'))
