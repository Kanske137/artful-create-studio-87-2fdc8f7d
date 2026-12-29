"""Scen 3: Petra bläddrar i butiken. Vänster hand håller mobilen, höger pekfinger rullar och trycker. Antal bilder och trycken står i tryck.json (skrivs av mobil.cjs)."""
from hander import *
import json
TR=json.load(open(D_+'tryck.json')); N=TR['ND']; TIP=TR['TIP']; s=scen(W,H,FPS,SPP,blur=.35); himmel(s,[(-1,'#B9A58F'),(0,'#F3EADF'),(1,'#DCE6F0')],.7)
rum('#BFDDD4',xw=-1.6); matta(-.5,0,.66,.92,'#F6B9A2','#FFF3E2'); fönsterljus(s,-1.6,4.4,us=(-.50,-.20,-.14,.16),vs=(1.0,1.36,1.42,1.78)); växt((-1.1,.66,.45),.9,kruka='#FC4C02',seed=3); växt((-1.15,-.76,.25),.8,kruka='#FFF6E8',seed=9)
R=nod('grepprot',None,(0,0,1.0)); MB=Mobil(R,glöd=.92); grepp(R,1); PE=pekare(R); utr=lambda q:1-(1-min(1,max(0,q)))**3
def topp(f):
    """fingertoppens läge på skärmen: x, y i sidans pixlar och hur långt från glaset"""
    if f<=TIP[0][0]: return TIP[0][1:]
    for a,b in zip(TIP,TIP[1:]):
        if a[0]<=f<=b[0]: u=(f-a[0])/(b[0]-a[0]); e=.5*u+.5*u*u*(3-2*u); return [a[i]*(1-e)+b[i]*e for i in (1,2,3)]
    return TIP[-1][1:]
for f in range(0,N+2):
    t=(f-1)/FPS; x,y,l=topp(f); ytan=1-min(1,l); Y=(x/390-.5)*MB.sw; Z=(.5-y/865)*MB.sh; ut=max(0,l-1)
    nyckel(PE,f,loc=(MB.BD/2+.0004+.0125*min(1,l)+.012*ut,Y+.012*min(1,l)*.4+.030*ut,Z-.006*min(1,l)-.040*ut),rot=(math.radians(-10*(x/390-.5)+6*ut),math.radians(3*min(1,l)),math.radians(-4*min(1,l))))
    inn=1-utr((t+.04)/.26); tryck=ytan*.0012; nyckel(R,f,loc=(-tryck+.0015*math.sin(t*2.1),.0018*math.sin(t*1.5),1.0+.0024*math.sin(t*2.2)-.060*inn),rot=(math.radians(.8*math.sin(t*1.7)-5*inn),math.radians(-1.2-.5*ytan),math.radians(1.6*math.sin(t*1.2)+.6*ytan)))
studioljus(s,1.0,(0,0,1.)); ljus(s,'AREA','nära',1.6,'#FFF3E4',(.42,-.30,1.25),(0,0,.98),storlek=.35); k=kamera(s,60,f=3.4); k.data.clip_start=.01
for f in range(0,N+2): t=(f-1)/FPS; D=.462-.020*st(t,2.8,4.6); sikta(k,(D,0,1.0255),(0,0,1.0215),f); k.data.dof.focus_distance=D-.004; k.data.dof.keyframe_insert('focus_distance',frame=f)
if __name__=='__main__': kör(s,N,'d',lambda f:MB.visa(D_+f'skarm/flode{min(N+1,max(0,f))}.jpg'))
