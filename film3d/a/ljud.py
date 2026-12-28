import sys, runpy; sys.path.insert(0,'/home/claude/insta')
src=open('/home/claude/film3d/b/ljud.py').read().split("s=Spår(7.4)")[0]; exec(src)
T1=70/24; L_=T1+(94+8)/24
def taiko(v=1.): N=int(.6*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*(74*t+60*.045*(1-np.exp(-t/.045))))*np.exp(-t/.19)+.3*band(r.normal(0,1,N),200,1400)*np.exp(-t/.03))*v
def pluck(n,v=1.,dur=.9):
    f=hz(n); N=int(dur*SR); D=int(SR/f); b=r.uniform(-1,1,D); b=np.convolve(np.r_[b,b],np.ones(4)/4,'same')[:D]; y=np.empty(N); y[:D]=b
    for i in range(D,N,D): m=min(D,N-i); prev=y[i-D:i]; q=.5*(prev+np.roll(prev,1)); y[i:i+m]=.985*q[:m]
    return y*np.exp(-np.arange(N)/SR/.45)*v
def tok(f=900,v=1.): N=int(.09*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.6*t))*np.exp(-t/.013)*v
def boing(v=1.): N=int(.3*SR); t=np.arange(N)/SR; f=190+170*np.sin(np.pi*t/.3); ph=2*np.pi*np.cumsum(f)/SR; return (np.sin(ph)+.3*np.sin(2*ph))*np.sin(np.pi*t/.3)**.6*v*.35
s=Spår(L_); b=60/150
k=0
while k*b/2<T1-.05:
    t=k*b/2; s.läg(t,taiko(.95 if k%4==0 else .5 if k%2==0 else .28),1,-.15 if k%2 else .1,.18); s.läg(t,hatt(.4),1,.3,.1)
    if k%4==2: s.läg(t,virvel(.7),1,0,.3)
    k+=1
for k in range(int(T1/(1/16))): s.läg(k/16,bongo((240,310)[k%2],.35),.7,(-.35,.35)[k%2],.12)
for i,(t,ac,d) in enumerate(((0,('D3','A3','D4','F4'),.30),(.6*2/3+.0,('D3','A3','D4','F4'),.16),(.8,('Bb2','F3','Bb3','D4'),.55),(1.6,('C3','G3','C4','E4'),.30),(2.0,('C3','G3','C4','E4'),.16),(2.4,('D3','A3','D4','F#4','A4'),.52))):
    if t<T1: s.läg(t,brass([nr(q) for q in ac],d,1.25),1,-.1+.05*i,.4); s.läg(t,bas(nr(ac[0])-12,1.,d+.1),1,0,.05)
in_(s,.42,pan_svep(tuta(.8),.8,-.9),1.); in_(s,.40,pan_svep(sus(.85,1.),.8,-.9),.8); in_(s,1.42,pan_svep(raketljud(1.05),.8,-.9),2.0)
N=int((T1+.02)*SR); t=np.arange(N)/SR; el=band(r.normal(0,1,N),120,900)*(1+.5*np.interp(t,np.arange(0,T1+.1,.03),r.uniform(-1,1,len(np.arange(0,T1+.1,.03)))))*.28; el[-1200:]*=np.linspace(1,0,1200); s.läg(0,el,1,-.35,.05)
# klockan tickar mot 19:56 och piper
for n in range(1,7): s.läg(.3+n*.3397,tok(1500,.30),1,.25,.1)
for q in (0,.11):
    N=int(.075*SR); t=np.arange(N)/SR; s.läg(2.678+q,(np.sin(2*np.pi*2093*t)+.3*np.sin(2*np.pi*4186*t))*np.minimum(1,t/.004)*np.minimum(1,(.075-t)/.01)*.34,1,.2,.3)
# hemma
s.läg(T1,tok(1500,.5),1,0,.2); s.läg(T1+.03,tok(1100,.5),1,0,.2); in_(s,T1+.06,pan_svep(sus(.46,1.),0,0),1.); 
for n,v in (('C4',.8),('E4',.8),('G4',.8),('C5',.9),('E5',.7)): s.läg(T1+.46+.012*('CEGCE'.index(n[0])),pluck(nr(n),v,1.4),.8,.1,.5)
s.läg(T1+.46,taiko(.8),1,0,.2); s.läg(T1+.46,brass([nr(q) for q in ('C4','G4','C5')],.14,1.),1,-.1,.5); s.läg(T1+.66,brass([nr(q) for q in ('C4','E4','G4','C5')],.62,1.1),1,.1,.6); s.läg(T1+.66,taiko(.6),1,0,.2)
for i in range(8): s.läg(T1+1.02+i*.1208,tok((760,1010)[i%2],.55),1,(-.3,.3)[i%2],.35)
for t0 in (1.12,1.52): s.läg(T1+t0,boing(.9),1,0,.2)
for i,n in enumerate(('G4','C5','E5','G5','E5','C5','D5','C5')): s.läg(T1+1.28+i*.2,pluck(nr(n),.75,.9),.8,-.3+.08*i,.45); (i%2==0) and s.läg(T1+1.28+i*.2,bas(nr(('C3','G2','F2','C3')[i//2]),.55,.35),1,0,.1)
for i in range(5): t=T1+.9+i*.42+r.uniform(0,.1); N=int(.12*SR); u=np.arange(N)/SR; f=3600+700*np.sin(2*np.pi*(14+3*i)*u); s.läg(t,np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*u/.12)**2*.05,1,.7,.6)
# uppmaningen och blinkningen
def plopp(v=1.): N=int(.16*SR); t=np.arange(N)/SR; f=320+520*(1-np.exp(-t/.03)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.035)*v
s.läg(T1+2.36,plopp(.8),1,-.1,.25); s.läg(T1+2.52,plopp(.9),1,.1,.25); s.läg(T1+2.36,boing(.7),1,0,.2)
for n,g in (('G5',.5),('C6',.6),('E6',.5)): s.läg(T1+2.56+.05*('GCE'.index(n[0])),dosa(nr(n),g),1,.15,.8)
s.läg(T1+3.23,dosa(nr('C7'),.7),1,.3,.9); s.läg(T1+3.23,tok(1900,.35),1,.2,.3)
for i,n in enumerate(('E5','G5','C6')): s.läg(T1+2.92+i*.15,pluck(nr(n),.7,.8),.8,-.2+.2*i,.45)
for n in ('C4','E4','G4','C5'): s.läg(T1+3.44,pluck(nr(n),.75,1.2),.8,.0,.5)
s.läg(T1+3.44,bas(nr('C2'),.8,.8),1,0,.1); s.läg(T1+3.44,taiko(.45),1,0,.2)
import os; klart(s,'ljud.wav','tyst.mp4' if os.path.exists('tyst.mp4') else None,'Demo 3D-figur.mp4',1.0,.4,.5)
