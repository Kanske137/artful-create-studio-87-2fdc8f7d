"""Ljudet till dopfilmen. Allt räknas fram, inga inspelningar."""
import json, subprocess, os, sys
exec(open('/home/claude/film3d/a/ljud.py').read().split("s=Spår(L_); b=60/150")[0])
S_=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('/home/claude/film3d/dop/plan.cjs').S))"])); F_=24; A,B,C,D,E_,F,G,SL=[S_[k]/F_ for k in ('A','B','C','D','E','F','G','ALLT')]; s=Spår(SL)
def t_ar(n): return np.arange(int(n*SR))/SR
def pling(v=1.): 
    t=t_ar(1.1); y=0*t
    for f,a,t0 in ((1318.5,1,0),(1975.5,.9,.11)): u=np.maximum(0,t-t0); y=y+(t>=t0)*a*(np.sin(2*np.pi*f*u)+.35*np.sin(2*np.pi*2*f*u)*np.exp(-u/.08))*np.exp(-u/.24)*np.minimum(1,u/.002)
    return y*.42*v
def surr(d=.26,v=1.): t=t_ar(d); return band(np.sign(np.sin(2*np.pi*148*t))*.6+np.sin(2*np.pi*74*t),90,900)*np.minimum(1,t/.01)*np.minimum(1,(d-t)/.02)*.5*v
def plopp(f0=320,v=1.): t=t_ar(.16); f=f0+520*(1-np.exp(-t/.03)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.035)*v
def klick(v=1.): t=t_ar(.03); return band(r.normal(0,1,len(t)),1800,6000)*np.exp(-t/.004)*v
def klapp(v=1.): t=t_ar(.14); return band(r.normal(0,1,len(t)),900,4200)*(np.exp(-t/.014)+.5*np.exp(-np.maximum(0,t-.011)/.02)*(t>.011))*v
def steg(v=1.): t=t_ar(.22); return (np.sin(2*np.pi*(70*t+1.6*(1-np.exp(-t/.02))))*np.exp(-t/.05)+.3*band(r.normal(0,1,len(t)),250,1500)*np.exp(-t/.02))*v
def glid(f0,f1,d,v=1.,p=1.): t=t_ar(d); q=(t/d)**p; f=f0*(f1/f0)**q; ph=2*np.pi*np.cumsum(f)/SR; return (np.sin(ph)+.15*np.sin(2*ph))*np.sin(np.pi*np.minimum(1,t/d))**.5*v
def rispa(v=1.):
    t=t_ar(.34); f=900+1700*np.abs(np.sin(2*np.pi*3.4*t+.4))*np.exp(-t/.25); n=band(r.normal(0,1,len(t)),500,5200); return (n*.7+.6*np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.4)*np.minimum(1,t/.005)*np.exp(-t/.13)*v
def ankpip(v=1.): 
    t=t_ar(.22); f=820+520*np.sin(np.pi*t/.22)**.7; ph=2*np.pi*np.cumsum(f)/SR; return band(sum(np.sin(ph*h)/h for h in range(1,8)),700,4200)*np.sin(np.pi*t/.22)**.6*.5*v
def röst(f0,f1,d,form,v=1.,vib=0.):
    t=t_ar(d); f=f0*(f1/f0)**(t/d)*(1+vib*np.sin(2*np.pi*6*t)); ph=2*np.pi*np.cumsum(f)/SR; k=sum(np.sin(ph*h)/h**1.1 for h in range(1,16) if f0*h<7000); y=sum(a*band(k,max(80,c-bw),c+bw) for c,bw,a in form); return y*np.sin(np.pi*np.minimum(1,t/d))**.55*v
EH=((650,130,1),(1900,220,.55),(2900,300,.25)); OO=((420,110,1),(820,160,.6)); AA=((820,160,1),(1300,200,.7),(2800,300,.25)); II=((380,100,.9),(2400,300,.6),(3200,300,.3))
def skratt(n=5,bas_=430,v=1.):
    y=np.zeros(int((n*.125+.25)*SR))
    for i in range(n): q=röst(bas_*(1.18-.06*i)*(1+.04*(i%2)),bas_*(1.0-.05*i),.095,EH if i%2 else AA,v*(1-.09*i)); a=int(i*.125*SR); y[a:a+len(q)]+=q; h=band(r.normal(0,1,int(.03*SR)),1500,5000)*.08*v; y[a:a+len(h)]+=h
    return y
def ack(t,noter,v=1.,dur=.9,riv=.012,pan=0.): [s.läg(t+i*riv,pluck(nr(n),v,dur),.75,pan,.3) for i,n in enumerate(noter)]
def melodi(t0,steg_,noter,inst=marimba,v=.6,pan=.2): [s.läg(t0+i*steg_,inst(nr(n),v),1,pan*(-1)**i,.3) for i,n in enumerate(noter) if n]
CC,GG,AM,FF=('G3','C4','E4','C5'),('G3','B3','D4','G4'),('A3','C4','E4','A4'),('A3','C4','F4','A4')
# A: inbjudan plingar, läses, vecklas ut och får stå kvar
s.läg(A,pling(1.),1,.05,.5); s.läg(A+.02,surr(.24,.55),1,0,.05); in_(s,A+.56,pan_svep(sus(.36,.55),-.2,.2),.8); s.läg(A+.56,surr(.14,.3),1,0,.05)
for i,n in enumerate(('C5','E5','G5','C6','E6','G6')): s.läg(A+.64+i*.07,dosa(nr(n),.36),1,-.3+.1*i,.7)
s.läg(A+.98,plopp(360,.35),1,-.2,.2); s.läg(A+1.06,plopp(420,.35),1,.2,.2); s.läg(A+1.16,plopp(500,.45),1,0,.2)
for i,(n,d) in enumerate((('E5',1.36),('G5',1.58),('C6',1.80),('B5',2.02),('G5',2.24),('A5',2.46))): s.läg(A+d,dosa(nr(n),.34),1,-.2+.08*i,.8)
for q,h in ((1.36,'C3'),(2.02,'G2')): s.läg(A+q,bas(nr(h),.4,.7),1,0,.1)
# B: glädjedansen
s.läg(B+.02,röst(330,520,.30,OO,.55),1,-.05,.3); b=.26; t0=B+.46
for i,h in enumerate((CC,CC,FF,GG,CC,GG)): 
    if i*b<1.5: ack(t0+i*b,h,.85,.5,pan=-.2); s.läg(t0+i*b,bas(nr(h[0])-12,.75,.25),1,0,.05); s.läg(t0+i*b+b/2,klapp(.30),1,.25,.25)
melodi(t0,b/2,('G5','C6','E6','G6','E6','C6','D6','E6','F6','D6','G5','B5'),v=.62); s.läg(B+.44,glid(300,760,.24,.30),1,-.1,.2); s.läg(B+.96,glid(330,840,.24,.30),1,.1,.2); s.läg(B+.62,skratt(4,470,.42),1,0,.35); [s.läg(B+q,steg(.9),1,0,.1) for q in (.88,1.40)]
# insikten: skivrispan och tystnad
s.d[int((B+2.02)*SR):]*=0; s.v[int((B+2.02)*SR):]*=.0; s.läg(B+2.02,rispa(1.0),1,0,.25); s.läg(B+2.50,tok(520,.35),1,.2,.4); s.läg(B+2.62,röst(300,235,.30,OO,.40),1,0,.3)
# C: letar i lådan
for i in range(17): s.läg(C+.02+i*.056+r.uniform(0,.02),band(r.normal(0,1,int(.07*SR)),300,2600)*np.exp(-np.arange(int(.07*SR))/SR/.02)*r.uniform(.25,.6),1,r.uniform(-.5,.5),.12)
for i,(f0,p) in enumerate(((2,-.5),(6,.5),(10,.2),(14,-.6),(18,.7))): t=C+(f0-1)/24; s.läg(t,glid(420+60*i,900+80*i,.22,.22),1,p,.2); s.läg(t+.80,steg(.35),1,p,.15)
s.läg(C+.09,ankpip(.9),1,-.4,.3); s.läg(C+.44,ankpip(.75),1,.3,.3); s.läg(C+.90,boing(1.),1,0,.25); s.läg(C+1.10,plopp(300,.6),1,0,.2)
s.läg(C+1.34,tok(760,.5),1,-.4,.35); s.läg(C+1.66,tok(980,.5),1,.4,.35)
for i,(n,d) in enumerate((('G3',.17),('F#3',.17),('F3',.17))): pass
for q,n,d in ((1.90,'Bb3',.16),(2.04,'A3',.30)): s.läg(C+q,brass([nr(n),nr(n)-12],d,1.0),1,0,.35)
# D: butiken i mobilen. svep, tryck och skrivljud ligger på samma bilder som fingret
b=.25; k_=lambda f:D+(f-1)/24
for i in range(26):
    t=D+.05+i*b; h=(CC,CC,AM,AM,FF,FF,GG,GG)[i%8]; v=.34+.013*i; s.läg(t,pluck(nr(h[1+i%3]),v,.35),.8,-.25,.2); s.läg(t+b/2,pluck(nr(h[1+(i+1)%3])+12,v*.7,.3),.7,.25,.2)
    if i%2==0: s.läg(t,bas(nr(h[0])-12,.5,.35),1,0,.05); s.läg(t,kick(.42),1,0,.05)
    if i>=8: s.läg(t+b/2,hatt(.24),1,.3,.1)
melodi(D+2.05,b,('E5','G5','A5','G5','C6','A5','G5','E5','G5','A5','C6','D6','E6','D6','C6'),v=.34)
for f in (4,17): in_(s,k_(f),pan_svep(sus(.32,.42),.3,0),.9)
for i in range(16): s.läg(k_(4)+.95*(1-(1-i/15)**.6),klick(.16),1,.1,.05)
def tryck(f,f0=520): s.läg(k_(f),plopp(f0,.5),1,.2,.2); s.läg(k_(f),klick(.5),1,.2,.1)
tryck(35); in_(s,k_(37),pan_svep(sus(.34,.5),.6,0),.9); tryck(49,560); in_(s,k_(51),pan_svep(sus(.26,.35),0,0),.8); tryck(62,640); [s.läg(k_(63)+.05*i,dosa(nr(n),.42),1,.1*i,.7) for i,n in enumerate(('E6','A6'))]; in_(s,k_(69),pan_svep(sus(.26,.35),0,0),.8)
tryck(82,560); in_(s,k_(84),pan_svep(sus(.26,.35),0,0),.8)
for f0,fs,n in ((91,(93,94,95,96),'C6'),(97,(99,100),'D6'),(102,(104,105,106,107),'E6'),(108,(110,112),'G6')): tryck(f0,480); [s.läg(k_(f),klick(.5),1,-.1,.05) for f in fs]; s.läg(k_(fs[-1])+.05,dosa(nr(n),.55),1,.1,.6)
in_(s,k_(118),pan_svep(sus(.28,.4),0,0),.8); tryck(134,520); [s.läg(k_(136)+.05*i,dosa(nr(n),.6),1,.1,.7) for i,n in enumerate(('C6','E6','G6','C7'))]; in_(s,k_(141),pan_svep(sus(.36,.6),.5,-.5),1.); s.läg(k_(149),plopp(420,.4),1,0,.2)
# E: hit och dit, sedan båda
for q,f,p in ((.22,700,-.5),(.62,930,.5),(1.02,700,-.5),(1.26,930,.5)): s.läg(E_+q,tok(f,.75),1,p,.35); s.läg(E_+q,bas(nr('G2' if p<0 else 'C3'),.55,.3),1,p*.3,.1)
s.läg(E_+1.44,röst(260,430,.16,II,.30),1,0,.25); tb=E_+1.60
for i,n in enumerate(('C4','E4','G4','C5','E5')): s.läg(tb+.014*i,pluck(nr(n),.95,1.4),.9,-.2+.1*i,.5)
s.läg(tb,taiko(.75),1,0,.2); s.läg(tb,brass([nr(q) for q in ('C4','E4','G4')],.14,1.05),1,-.1,.45); s.läg(tb+.17,brass([nr(q) for q in ('C4','E4','G4','C5')],.50,1.15),1,.1,.5); s.läg(tb+.17,taiko(.5),1,0,.2); [s.läg(tb+.2+.06*i,dosa(nr(n),.5),1,.3,.8) for i,n in enumerate(('G5','C6','E6','G6'))]
# F: dopet, mjukt med speldosa
m_=matta([nr(q) for q in ('C4','E4','G4','B4')],3.0,.9,.5,.6); i0=int(F*SR); s.d[i0:i0+len(m_)]+=m_*.9; s.v[i0:i0+len(m_)]+=m_*.4
for i,n in enumerate(('E5','G5','C6','B5','G5','A5','F5','G5','E5','C6','D6','E6','G6')): s.läg(F+.10+i*.265,dosa(nr(n),.52),1,-.25+.5*(i%2),.8)
for i,h in enumerate((('C3','G3'),('A2','E3'),('F2','C3'),('G2','D3'))): s.läg(F+.10+i*.85,bas(nr(h[0]),.5,.9),1,0,.1); s.läg(F+.52+i*.85,pluck(nr(h[1])+12,.5,.8),.7,-.2,.4)
in_(s,F+.08,pan_svep(sus(.38,.7),.3,.3),.9); s.läg(F+.46,tok(1100,.4),1,.3,.3); s.läg(F+.42,röst(310,480,.42,OO,.42,.01),1,-.35,.4)
in_(s,F+1.36,pan_svep(glid(500,1500,.30,.22),-.4,.4),1.); s.läg(F+1.62,glid(900,1300,.18,.16),1,.1,.3); s.läg(F+1.84,plopp(460,.6),1,.05,.3); [s.läg(F+1.86+.04*i,dosa(nr(n),.6),1,.1,.8) for i,n in enumerate(('C6','G6','C7'))]
s.läg(F+1.62,skratt(5,560,.50),1,-.25,.35); s.läg(F+2.62,skratt(4,600,.42),1,-.25,.35); s.läg(F+2.38,dosa(nr('E7'),.4),1,.4,.8)
# G: barnrummet, vaggvisan, blinkningen, plinget och svepet ner
for i,(n,d) in enumerate((('G4',0),('G4',.22),('A4',.44),('G4',.77),('C5',1.10),('B4',1.43))): s.läg(G+.04+d,dosa(nr(n)+12,.62),1,-.1+.06*i,.9)
m2=matta([nr(q) for q in ('F3','C4','E4','A4')],1.6,.8,.3,.5); i0=int(G*SR); s.d[i0:i0+len(m2)]+=m2*.8; s.v[i0:i0+len(m2)]+=m2*.4
s.läg(G+.24,plopp(380,.45),1,-.1,.2); s.läg(G+.42,plopp(460,.5),1,.1,.2); s.läg(G+1.25,dosa(nr('C7'),.55),1,.5,.9); s.läg(G+1.25,tok(1900,.3),1,.4,.3)
s.läg(G+1.98,surr(.22,.45),1,.4,.05); s.läg(G+2.02,röst(330,500,.22,OO,.42),1,.35,.3); in_(s,G+2.16,pan_svep(sus(.80,1.),.4,0),1.25); s.läg(G+2.20,glid(900,260,.62,.12,.7),1,.1,.2)
V=sys.argv[1] if len(sys.argv)>1 else 'film-tyst.mp4'; klart(s,'ljud-film.wav',V if os.path.exists(V) else None,sys.argv[2] if len(sys.argv)>2 else 'film.mp4',1.2,.42,.06)
