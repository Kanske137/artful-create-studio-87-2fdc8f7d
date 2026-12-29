"""Ljudet till hela filmen. Allt räknas fram, inga inspelningar."""
import json, subprocess
src=open('/home/claude/film3d/a/ljud.py').read(); huvud,rest=src.split("s=Spår(L_); b=60/150"); lopp,hemma=rest.split("# hemma\n"); lopp=lopp.split('# klockan tickar mot')[0]; exec(huvud)
TI=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('/home/claude/film3d/a/plan-film.cjs').tider))"])); FPS=24; T2,T3,T4,T5,T6=[TI[k]/FPS for k in ('S2','S3','S4','S5','S6')]; L_=TI['ALLT']/FPS
s=Spår(L_); b=60/150; exec(lopp)
# startskottet som knyter ihop slutet med början
N=int(.5*SR); t=np.arange(N)/SR; s.läg(0,(band(r.normal(0,1,N),300,6000)*np.exp(-t/.028)*1.5+np.sin(2*np.pi*(70*t+3*(1-np.exp(-t/.02))))*np.exp(-t/.07))*1.1,1,0,.6)
s.d[int((T2)*SR):]*=0; s.v[int((T2-.03)*SR):]*=.0; s.v[:int((T2)*SR)]*=np.minimum(1,np.maximum(0,(T2-.03-np.arange(int(T2*SR))/SR)/.25))[:,None]
# scen 2: tyst, fåglar, flås och tunga steg
def fågel(f0,n,v=1.): 
    y=np.zeros(int(.9*SR))
    for i in range(n): N=int(.075*SR); u=np.arange(N)/SR; f=f0*(1+.16*np.sin(np.pi*u/.075*1.0)+.05*(i%2)); k=int(i*.115*SR); y[k:k+N]+=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*u/.075)**2
    return y*v
N=int((T4-T2-.0)*SR); y=band(r.normal(0,1,N),150,700)*.05; y*=np.minimum(1,np.arange(N)/SR/.05)*np.where(np.arange(N)/SR<(T3-T2)+1.6,1,.0); s.läg(T2,y,1,0,0)
for t0,f,n,p in ((.18,3900,3,-.6),(1.15,4600,4,.7),(2.25,3700,3,-.4),(2.95,4300,2,.5)): s.läg(T2+t0,fågel(f,n,.12),1,p,.5)
def steg(v=1.): N=int(.22*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*(62*t+2.0*(1-np.exp(-t/.025))))*np.exp(-t/.05)+.35*band(r.normal(0,1,N),250,1600)*np.exp(-t/.03))*v
def flås(ut,v=1.):
    d=.24 if ut else .20; N=int(d*SR); t=np.arange(N)/SR; n=r.normal(0,1,N); y=(band(n,500,1100)*1.2+band(n,1500,2600)*.8) if ut else (band(n,1100,2200)*.9+band(n,2800,4600)*.5); f=(210 if ut else 330)*(1-.25*t/d); y=y+.20*np.sin(2*np.pi*np.cumsum(f)/SR)*(1+.5*np.sin(2*np.pi*31*t)); return y*np.sin(np.pi*(t/d)**(.6 if ut else 1.3))**1.4*v
CAD=1.5
for i in range(-1,12):
    t=(i*.5+.02-.05)/CAD
    if 0<=t<T3-T2-.05: s.läg(T2+t,steg(.85),1,-.25+.1*(i%2),.12)
    if 0<=t<T3-T2-.2: s.läg(T2+t+.03,flås(i%2==0,.62),1,-.2,.10)
for i in range(16):   # pappans lätta steg och en liten visslad trudelutt
    t=(i*.5-.3+.02)/1.62
    if .5<t<3.2: s.läg(T2+t,steg(.13*np.exp(-((t-1.9)/.9)**2)+.03),1,.5,.1)
def vissla(n,d,v=1.): N=int(d*SR); t=np.arange(N)/SR; f=hz(n)*(1+.008*np.sin(2*np.pi*6*t)*np.minimum(1,t/.1)-.06*np.exp(-t/.02)); return (np.sin(2*np.pi*np.cumsum(f)/SR)+.04*band(r.normal(0,1,N),1500,4000))*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.05)*v
for t0,n,d,v in ((.95,'G5',.13,.10),(1.10,'C6',.13,.13),(1.25,'E6',.13,.15),(1.40,'G6',.26,.17),(1.70,'E6',.13,.16),(1.85,'G6',.40,.16),(2.42,'E6',.12,.11),(2.56,'D6',.12,.09),(2.70,'C6',.30,.07)): s.läg(T2+t0,vissla(nr(n),d,v),1,.15+.25*t0/2,.35)
# scen 3: klockan, fallet, jublet
def pip(f,d,v=1.): N=int(d*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*f*t)+.25*np.sin(6*np.pi*f*t))*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.01)*v*.3
s.läg(T3+.0,pip(988,.06,.7),1,0,.2); s.läg(T3+.22,pip(988,.06,.8),1,0,.2)
for i,t in enumerate((.10,.42)): s.läg(T3+t,steg(.8),1,-.1,.12); s.läg(T3+t+.04,flås(i%2==0,.6),1,-.1,.1)
N=int(.36*SR); u=np.arange(N)/SR; f=900-560*(u/.36)**1.4; s.läg(T3+.60,np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*u/.36)**.5*.22,1,0,.25)
s.läg(T3+.82,pip(1319,.62,1.2),1,0,.35); s.läg(T3+.96,steg(2.4),1,0,.3); s.läg(T3+.96,band(r.normal(0,1,int(.3*SR)),200,1500)*np.exp(-np.arange(int(.3*SR))/SR/.06)*.7,1,0,.3)
for p in (-.7,.7): N=int(.25*SR); u=np.arange(N)/SR; s.läg(T3+.83+.03*(p>0),band(r.normal(0,1,N),500,5000)*np.exp(-u/.02)*1.1,1,p,.5)
N=int(1.9*SR); u=np.arange(N)/SR; j=np.zeros(N)
for i in range(38):
    f0=r.uniform(170,420); v=2*np.pi*np.cumsum(f0*(1+.10*np.sin(2*np.pi*r.uniform(2,5)*u+r.uniform(0,6))+.18*np.exp(-u/.3)))/SR; k=band(sum(np.sin(v*h)/h for h in (1,2,3,4,5,6)),*((600,1300) if i%2 else (900,2300))); j+=k*np.clip((u-r.uniform(0,.25))/.15,0,1)*r.uniform(.5,1)
j=j/38*3.2+band(r.normal(0,1,N),900,3800)*.16; j*=np.minimum(1,u/.12)*np.exp(-np.maximum(0,u-.75)/.45); s.läg(T3+.86,j*.95,1,0,.5)
for i in range(9): t=.86+i*np.pi/15; N=int(.09*SR); u=np.arange(N)/SR; s.läg(T3+t,band(r.normal(0,1,N),900,4200)*np.exp(-u/.012)*.55,1,.5,.35)
for i,(n,d) in enumerate((('C5',.12),('E5',.12),('G5',.34))): s.läg(T3+1.02+(0,.13,.26)[i],brass([nr(n)-12,nr(n)],d+.18,1.1),1,-.1,.4)
# scen 4: elden tänds, springer runt varvet, tavlan
N=int(.5*SR); u=np.arange(N)/SR; s.läg(T3+1.70,band(r.normal(0,1,N),120,1800)*np.minimum(1,u/.05)*np.exp(-u/.16)*1.3,1,0,.3)
in_(s,T3+1.80,pan_svep(sus(1.75,1.),-.6,.6),1.15); N=int(1.55*SR); u=np.arange(N)/SR; s.läg(T3+1.72,band(r.normal(0,1,N),120,900)*(1+.6*np.interp(u,np.arange(0,1.6,.03),r.uniform(-1,1,len(np.arange(0,1.6,.03)))))*np.sin(np.pi*np.minimum(1,u/1.5))**.6*.42,1,0,.1)
SK_=('C4','D4','E4','G4','A4','C5','D5','E5','G5','A5','C6','D6','E6','G6','A6','C7'); 
for i in range(26): q=i/25; t=1.80+1.42*q**.82; k=min(15,int(q*15.9)); s.läg(T3+t,marimba(nr(SK_[k]),.34+.30*q,.6),1,.6*np.sin(q*6.28),.4)
for i,n in enumerate(('C4','G4','C5','E5')): N=int(1.6*SR); u=np.arange(N)/SR; s.läg(T3+1.75,np.sin(2*np.pi*hz(nr(n))*u)*np.minimum(1,u/1.4)**2*np.minimum(1,(1.6-u)/.12)*.07,1,(-.4,.4)[i%2],.6)
for n,g in (('C6',.8),('E6',.7),('G6',.7),('C7',.6)): s.läg(T3+3.24+.03*'CEGC'.index(n[0]),dosa(nr(n),g),1,.1,.9)
for k,n in enumerate(('E6','G6','C7')): s.läg(T3+3.68+.07*k,dosa(nr(n),.45),1,-.2+.2*k,.8)
s.läg(T3+3.86,tok(1100,.7),1,0,.25); s.läg(T3+3.90,tok(700,.8),1,0,.25); s.läg(T3+3.86,taiko(.5),1,0,.2)
in_(s,T5-.02,pan_svep(sus(.42,1.),0,0),1.)
T1=T6-(TI['H0']-1)/FPS; hemma=hemma.split("s.läg(T1+.46+.012",1); hemma="for n,v in (('C4',.8),('E4',.8),('G4',.8),('C5',.9),('E5',.7)): s.läg(T1+.46+.012"+hemma[1]; hemma=hemma.split("import os; klart(")[0]; exec(hemma)
# loopen: suget genom tavlan tillbaka in i loppet, sedan startskottet i filmens första bild
T7=TI['S7']/FPS; in_(s,T7-.12,pan_svep(sus(.80,1.),0,0),1.5)
for i in range(9): s.läg(T7+.05+i*.055,taiko(.16+.07*i),1,0,.05)
import sys; V=sys.argv[1] if len(sys.argv)>1 else 'film-tyst.mp4'; klart(s,'ljud-film.wav',V if os.path.exists(V) else None,sys.argv[2] if len(sys.argv)>2 else 'film.mp4',1.1,.42,.12) if (os:=__import__('os')) else 0
