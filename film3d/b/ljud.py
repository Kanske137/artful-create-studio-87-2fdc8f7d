import sys; sys.path.insert(0,'/home/claude/insta')
from ljud import *
import numpy as np
r=np.random.default_rng(3)
def bongo(f,v=1.,d=.075): N=int(.35*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*(f*t+f*.35*.012*(1-np.exp(-t/.012))))*np.exp(-t/d)+.25*band(r.normal(0,1,N),1200,5000)*np.exp(-t/.006))*v
def kick(v=1.): N=int(.3*SR); t=np.arange(N)/SR; return np.sin(2*np.pi*(52*t+95*.03*(1-np.exp(-t/.03))))*np.exp(-t/.11)*v
def hatt(v=1.,d=.02): N=int(.12*SR); return band(r.normal(0,1,N),7000,14000)*np.exp(-np.arange(N)/SR/d)*v
def virvel(v=1.): N=int(.25*SR); t=np.arange(N)/SR; return (band(r.normal(0,1,N),900,7000)*np.exp(-t/.06)+.5*np.sin(2*np.pi*190*t)*np.exp(-t/.05))*v
def pan_svep(y,a,b): N=len(y); p=np.linspace(a,b,N); return np.stack([y*np.cos((p+1)*np.pi/4),y*np.sin((p+1)*np.pi/4)],1)
def in_(s,t,y2,g=1.,eft=.2): i=int(t*SR); y2=y2[:len(s.d)-i]; s.d[i:i+len(y2)]+=y2*g; s.v[i:i+len(y2)]+=y2*g*eft
def tuta(dur=.62):
    N=int(dur*SR); t=np.arange(N)/SR; k=1.06-.16/(1+np.exp(-(t-dur*.45)/.05)); y=0
    for f in (392,494): ph=2*np.pi*np.cumsum(f*k)/SR; y=y+sum(np.sin(ph*h)/h**1.2 for h in (1,2,3,4,5))
    e=np.minimum(1,t/.02)*np.minimum(1,(dur-t)/.12)*(.35+.65*np.exp(-((t-dur*.42)/.2)**2)); return y*e*.16
def morr(dur=.7):
    N=int(dur*SR); t=np.arange(N)/SR; f=96-34*t/dur; ph=2*np.pi*np.cumsum(f)/SR; y=sum(np.sin(ph*h)/h for h in range(1,16)); y=band(y,180,1500)*(1+.7*np.sign(np.sin(2*np.pi*27*t))); return y*np.sin(np.pi*np.minimum(1,t/dur))**.7*.22
def raketljud(dur=1.0):
    N=int(dur*SR); t=np.arange(N)/SR; y=band(r.normal(0,1,N),60,700)*1.6+band(r.normal(0,1,N),900,4200)*.35; return y*np.exp(-((t-dur*.47)/.24)**2)*(1+.3*np.sin(2*np.pi*33*t))
def visselpipa(dur=.42):
    N=int(dur*SR); t=np.arange(N)/SR; f=420*2**(2.3*(t/dur)**1.3); ph=2*np.pi*np.cumsum(f*(1+.012*np.sin(2*np.pi*22*t)))/SR; return (np.sin(ph)+.18*np.sin(2*ph))*np.minimum(1,t/.02)*np.minimum(1,(dur-t)/.03)*.42
def brass(noter,dur,v=1.):
    N=int(dur*SR); t=np.arange(N)/SR; y=np.zeros(N)
    for n in noter:
        f=hz(n)
        for det in (-.25,.22,.05):
            ph=2*np.pi*f*(1+det/100)*t; y+=sum(np.sin(ph*h)/h**(1.15) for h in range(1,12) if f*h<9000)
    y=sosfilt(butter(2,3400,'low',fs=SR,output='sos'),y); return y*np.minimum(1,t/.025)*np.where(t<dur-.18,1-.25*t/dur,np.maximum(0,(dur-t)/.18)*.75)*v*.07
s=Spår(7.4); st=1/15.
for k in range(int(3.25/st)): t=k*st; s.läg(t,bongo((250,335,250,300)[k%4],.5+.2*(k%4==0)),.75,(-.3,.3)[k%2],.12)
b=60/172
for k in range(int(3.3/b)):
    s.läg(k*b,kick(.95),1,0,.03); s.läg((k+.5)*b,hatt(.5),1,.2,.1)
    if k%2: s.läg(k*b,virvel(.42),1,-.05,.15)
rif=['E4','E4','G4','E4','A4','G4','E4','B4','E4','E4','G4','E4','D5','B4','A4','G4','E4','E4','G4']
for k,n in enumerate(rif):
    if k*b/2*1.0<3.2: s.läg(k*b*.5,marimba(nr(n),.62),1,.25,.25)
for k in range(int(3.2/b)): s.läg(k*b,bas(nr(('E2','E2','G2','A2')[k%4]),.8,.35),1,0,.05)
in_(s,.42,pan_svep(tuta(),.9,-.9),1.); in_(s,.35,pan_svep(sus(.85,1.),.9,-.9),.55); in_(s,1.4,pan_svep(morr(),.9,-.9),1.1); in_(s,1.3,pan_svep(sus(.85,1.),.9,-.9),.45); in_(s,2.12,pan_svep(raketljud(),.9,-.9),1.5)
s.läg(3.22,visselpipa(),.8,.3,.3); in_(s,3.3,pan_svep(sus(.42,1.),-.4,1),1.1)
for k in range(40):
    u=k/40; t=3.64+1.12*u; s.läg(t,marimba(int(64+24*u),.30+.2*u,.4),1,.4*np.sin(k),.3); s.läg(t,hatt(.35,.01),1,-.3,.1)
s.läg(3.64,pennljud(3.64,4.76,9.,4),.35,0,.1)
for n,g in (('E6',.8),('B6',.6),('E7',.4)): s.läg(4.78,dosa(nr(n),g),1,.1,.9)
s.läg(4.78,kick(1.),1,0,.05); in_(s,4.88,pan_svep(sus(.42,1.,False),0,0),.9)
s.läg(5.34,kick(1.2),1,0,.1); s.läg(5.34,virvel(.9),1,0,.4); s.läg(5.34,knaster(.6),1,.2,.5)
s.läg(5.34,brass([nr(q) for q in ('C4','G4','C5')],.16),1,-.1,.5); s.läg(5.56,brass([nr(q) for q in ('C4','G4','C5')],.16),1,.1,.5); s.läg(5.78,kick(1.),1,0,.1); s.läg(5.78,virvel(.6),1,0,.3); s.läg(5.78,brass([nr(q) for q in ('C4','E4','G4','C5','E5')],1.2),1,0,.6); s.läg(5.78,bas(nr('C2'),1.,1.4),1,0,.1)
for k,n in enumerate(('G5','C6','E6','G6','E6','G6','C7')): s.läg(5.9+k*.115,dosa(nr(n),.5),1,-.4+.13*k,.8)
klart(s,'ljud.wav','tyst.mp4','Demo tecknad.mp4',1.1,.4,.5)
