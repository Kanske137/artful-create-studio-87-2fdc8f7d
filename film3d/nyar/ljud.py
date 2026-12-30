"""Ljudet till nyårsfilmen. Allt räknas fram, inga inspelningar. Efter tolvslaget: Auld Lang Syne, en fri folkmelodi.  python3 ljud.py <tyst.mp4> <film.mp4>"""
import json, subprocess, os, sys
exec(open('/home/claude/film3d/a/ljud.py').read().split("s=Spår(L_); b=60/150")[0])
_=open('/home/claude/film3d/dop/ljud.py').read(); exec(_[_.index("def t_ar"):_.index("CC,GG,AM,FF")])
T_=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('/home/claude/film3d/nyar/tider.cjs')))"])); P_=T_['P']; V_,B_,J_,S__,H_,R_,SL=[P_[k]/24 for k in ('V','B','J','S','H','R','ALLT')]; HIT=T_['HIT']; s=Spår(SL)
def boom(v=1.,l=1.): N=int(1.5*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*(46*t+70*.05*(1-np.exp(-t/.05))))*np.exp(-t/(.30*l))+.55*band(r.normal(0,1,N),60,900)*np.exp(-t/(.22*l))+.16*band(r.normal(0,1,N),900,4200)*np.exp(-t/.07))*v
def knattra(v=1.,d=.9):
    N=int(d*SR); y=np.zeros(N)
    for _ in range(70): i=int(r.beta(1.3,2.)*(N-400)); m=300; y[i:i+m]+=r.normal(0,1,m)*np.exp(-np.arange(m)/45)*r.uniform(.2,1)
    return band(y,1800,9000)*v
def vissel(v=1.,d=.72): t=t_ar(d); f=700+1500*(t/d)**.7; return (np.sin(2*np.pi*np.cumsum(f)/SR)*.5+band(r.normal(0,1,len(t)),1500,5000)*.5)*(t/d)**1.5*np.minimum(1,(d-t)/.04)*v
def skall(v=1.,k=1.): t=t_ar(.17); f=(300+260*np.exp(-t/.03))*k*(1-.35*t/.17); ph=2*np.pi*np.cumsum(f)/SR; y=sum(np.sin(ph*h)/h**.8 for h in range(1,12)); y=1.*band(y,350,1100)+.7*band(y,1200,2600)+.35*band(r.normal(0,1,len(t)),600,3000); return y*np.minimum(1,t/.006)*np.exp(-t/.055)*v
def jam(v=1.,d=.55,a=560,b=820): t=t_ar(d); u=t/d; f=a+(b-a)*np.sin(np.pi*u**.8)**1.2; ph=2*np.pi*np.cumsum(f*(1+.008*np.sin(2*np.pi*7*t)))/SR; k=sum(np.sin(ph*h)/h**1.05 for h in range(1,14)); c=900+1500*np.sin(np.pi*u); y=.8*band(k,700,1500)+.7*band(k,1500,2900)*np.sin(np.pi*u)+.2*band(k,3000,5200); return y*np.sin(np.pi*np.minimum(1,u))**.5*v
def snarr(d,v=1.): t=t_ar(d); return band(r.normal(0,1,len(t)),1200,7000)*(.55+.45*np.sin(2*np.pi*26*t))*np.minimum(1,t/d+.15)*v
ÖÖ=((420,110,1),(1500,190,.6),(2300,260,.35))
def ropa(v=1.): # "GÖ-RAN!"
    a=röst(430,560,.24,ÖÖ,1.,.01); b=röst(620,470,.62,AA,1.15,.02); y=np.zeros(int(1.0*SR)); y[:len(a)]+=a; i=int(.23*SR); y[i:i+len(b)]+=b; h=band(r.normal(0,1,int(.05*SR)),1200,4000)*.10; y[:len(h)]+=h; return y*v
def ack(t,noter,v=1.,dur=.9,riv=.012,pan=0.): [s.läg(t+i*riv,pluck(nr(n),v,dur),.75,pan,.3) for i,n in enumerate(noter)]
# ---------- smygmusiken: plockade toner på tå, klockan tickar
b=.305; bs=('D3','A2','D3','F3','G2','D3','A2','C#3'); me=('D5',None,'F5',None,'E5','D5','C#5',None,'D5',None,'A5',None,'G5','F5','E5',None)
i=0
while i*b/2<B_+.06:
    t=i*b/2
    if i%2==0: s.läg(t,pluck(nr(bs[(i//2)%8]),.72,.32),.9,-.15,.16); s.läg(t,bas(nr(bs[(i//2)%8]),.34,.18),1,0,.05)
    n=me[i%16]; 
    if n: s.läg(t,marimba(nr(n),.40),1,.22,.22); s.läg(t,pluck(nr(n)-12,.30,.22),.8,-.3,.15)
    if i%4==2: s.läg(t,hatt(.12),1,.35,.1)
    i+=1
for k in range(int(B_/.5)+1): s.läg(k*.5+.02,tok((1750,1320)[k%2],.13),1,.5,.3)
for t0,v,p in ((.35,.16,.6),(1.25,.12,.3),(2.3,.14,-.2),(3.3,.12,.5)): s.läg(t0,boom(v,.8),1,p,.7); s.läg(t0+.12,knattra(v*.22,.6),1,p,.7)
s.läg(.55,röst(210,300,.12,OO,.16),1,-.5,.3); [s.läg(.98+.105*j,tok(520+60*(j%2),.13),1,-.55+.1*j,.15) for j in range(7)]
# telefonen: svep och tryck. djuren tassar, dörren knarrar
for f in (4,32): in_(s,V_+f/24,pan_svep(sus(.32,.34),.2,0),.9); [s.läg(V_+f/24+.30*(1-(1-j/7)**.6),klick(.12),1,.1,.05) for j in range(8)]
t=t_ar(.62); kn=band(np.sign(np.sin(2*np.pi*np.cumsum(62+34*np.sin(2*np.pi*1.4*t)+8*r.normal(0,1,len(t)).cumsum()/900)/SR)),300,2600)*np.sin(np.pi*t/.62)**.7*.16; s.läg(V_+.02,kn,1,.15,.45)
[s.läg(V_+.10+.17*j,tok(430+50*(j%3),.16),1,.5-.05*j,.2) for j in range(9)]; [s.läg(V_+.62+.115*j,tok(760+70*(j%2),.10),1,-.5+.05*j,.2) for j in range(13)]; s.läg(V_+.95,skall(.20,1.3),1,.2,.4); s.läg(V_+1.42,jam(.20,.30,620,760),1,-.1,.4)
# ---------- hon upptäcker det
s.d[int((B_+.08)*SR):]*=0; s.v[int((B_+.08)*SR):]*=0; in_(s,B_+.05,pan_svep(band(r.normal(0,1,int(.18*SR)),900,3800)*np.linspace(0,1,int(.18*SR))**1.6*.24,0,0),1.); s.läg(B_+.16,röst(520,880,.24,OO,.52),1,0,.3); s.läg(B_+.36,boing(.7),1,0,.2); s.läg(B_+.62,steg(.6),1,0,.1)
s.läg(B_+.68,ropa(.95),1,0,.45); s.läg(B_+.68,brass([nr(q) for q in ('D4','F4','A4')],.18,.9),1,-.2,.4); s.läg(B_+.90,brass([nr(q) for q in ('D4','F#4','A4','D5')],.42,1.05),1,.2,.5); s.läg(B_+.68,taiko(.7),1,0,.2); s.läg(B_+.90,taiko(.9),1,0,.2)
[s.läg(B_+.98+.11*j,steg(.45),1,-.7+.12*j,.1) for j in range(5)]; [s.läg(B_+1.30+.05*j,dosa(nr(n),.20),1,-.4,.4) for j,n in enumerate(('E7','G7','B6'))]; s.läg(B_+1.46,röst(190,280,.20,EH,.42),1,-.3,.3); in_(s,B_+1.62,pan_svep(sus(.6,.8),-.2,.7),1.)
[s.läg(B_+1.52+.09*j,taiko(.32+.07*j),1,(-.2,.2)[j%2],.15) for j in range(10)]; [s.läg(B_+1.70+.085*j,steg(.5),1,.05*j,.1) for j in range(9)]
# ---------- jakten. 168 slag i minuten, tyngre när namnen visas
b=60/168; n_=int((S__-J_)/(b/2)); AC=(('D3','A3','D4','F#4'),('D3','A3','D4','F#4'),('G2','D3','G3','B3'),('A2','E3','A3','C#4'))
sak=lambda t:(J_+9/24<t<J_+31/24) or (J_+45/24<t<J_+67/24)
for i in range(n_):
    t=J_+i*b/2; h=AC[(i//4)%4]; tyst=sak(t); v=.45 if tyst else 1.
    s.läg(t,taiko((.75 if i%4==0 else .42 if i%2==0 else .20)*v),1,-.15 if i%2 else .1,.15); s.läg(t,hatt(.32*v),1,.3,.1); (i%4==2) and s.läg(t,virvel(.55*v),1,0,.25)
    s.läg(t,pluck(nr(h[1+i%3]),.42*v,.3),.8,-.3,.2); (i%2==0) and s.läg(t,bas(nr(h[0])-(12 if nr(h[0])>47 else 0),.62*v,.26),1,0,.05)
# kungens fanfar
for d,ns,l,v in ((0,('D4','A4'),.13,1.),(.15,('D4','A4'),.10,.9),(.27,('D4','A4'),.10,.9),(.39,('F#4','A4','D5'),.50,1.15)): s.läg(J_+9/24+d,brass([nr(q) for q in ns],l,v),1,-.15,.5)
[s.läg(J_+10/24+.05*j,dosa(nr(n),.30),1,.2+.05*j,.8) for j,n in enumerate(('D6','F#6','A6','D7'))]; [s.läg(J_+.10+d,skall(.62),1,-.1,.3) for d in (0,.21)]; s.läg(J_+30/24,skall(.6,1.05),1,-.3,.3)
in_(s,J_+31/24,pan_svep(sus(.42,.9),-.1,-.9),1.)
# hjältens signatur
for d,ns,l,v in ((0,('G3','D4','G4'),.12,1.),(.14,('A3','E4','A4'),.12,1.),(.28,('B3','D4','G4','B4'),.20,1.1),(.52,('D4','G4','B4','D5'),.42,1.2)): s.läg(J_+45/24+d,brass([nr(q) for q in ns],l,v),1,.15,.5)
s.läg(J_+46/24,jam(.55,.42,600,900),1,.1,.4); in_(s,J_+43/24,pan_svep(glid(300,2400,.30,.22),-.6,.4),1.); in_(s,J_+67/24,pan_svep(sus(.42,.9),.1,.9),1.)
# Göran och Petra flåsar
for j in range(5): s.läg(J_+.02+82/24+.20*j,röst((190,330)[j%2],(150,280)[j%2],.12,EH,.30),1,(-.35,.35)[j%2],.2); s.läg(J_+82/24+.20*j,steg(.45),1,(-.3,.3)[j%2],.1)
for d,n,l in ((0,'D3',.14),(.36,'A2',.14),(.72,'D3',.14)): s.läg(J_+84/24+d,brass([nr(n),nr(n)-12],l,.9),1,-.1,.25)
# ---------- nedräkningen
for q,n in ((1,'A3'),(13,'A3'),(25,'A3')): t=S__+q/24; s.läg(t,kyrka(nr(n),.75,2.2),1,0,.5); s.läg(t,taiko(.85),1,0,.25); s.läg(t,brass([nr('A3'),nr('E4')],.16,.8),1,0,.3)
in_(s,S__+.55,pan_svep(snarr(HIT-S__-.58,.32),-.3,.3),1.); [s.läg(S__+.06*j,steg(.35),1,.0,.1) for j in range(14)]; in_(s,HIT-.62,pan_svep(glid(260,2600,.60,.34,1.6),-.8,.6),1.); s.läg(HIT-.55,jam(.5,.5,500,1000),1,.1,.3)
# ---------- smällen: sexan blir sjuan
s.läg(HIT,boom(1.35,1.3),1,.2,.5); s.läg(HIT,tok(620,.9),1,.4,.3); s.läg(HIT,brass([nr(q) for q in ('F3','C4','F4','A4','C5')],.9,1.35),1,0,.6)
for j in range(12): s.läg(HIT+.04+.88*(1-(1-j/11)**1.9),tok(1500-60*j,.26*(1-j/16)),1,.5,.2)
s.läg(HIT+.95,plopp(520,.6),1,.45,.3); [s.läg(HIT+.95+.04*j,dosa(nr(n),.5),1,.4,.8) for j,n in enumerate(('C6','F6','A6','C7'))]
# Auld Lang Syne på klockspel, med plock och bas under
q=.262; t=HIT+.60; ME=(('C5',1),('F5',1.5),('F5',.5),('F5',1),('A5',1),('G5',1.5),('F5',.5),('G5',1),('A5',1),('F5',1.5),('F5',.5),('A5',1),('C6',1),('D6',3),('D6',1),('C6',1.5),('A5',.5),('A5',1),('F5',1),('G5',1.5),('F5',.5),('G5',1)); tm=t
for n,l in ME:
    if tm<SL-.4: g=.78*np.interp(tm,[H_+.2,SL-.4],[1,.42]); s.läg(tm,dosa(nr(n)+12,.62*g),1,.1,.7); s.läg(tm,pluck(nr(n),.55*g,.9),.8,-.2,.35); s.läg(tm,brass([nr(n),nr(n)-12],min(.9,l*q*.95),.55*g),1,.05,.4) if tm<H_+.6 else None
    tm+=l*q
CH=(('F3','A3','C4'),('C3','E3','Bb3'),('F3','A3','C4'),('Bb2','F3','D4'),('F3','A3','C4'),('C3','E3','Bb3'))
for i in range(24):
    tt=t+q+i*q; h=CH[min(5,i//4)]
    if tt>SL-.35: break
    g=np.interp(tt,[H_,SL-.3],[1,.3]); (i%2==0) and s.läg(tt,bas(nr(h[0]),.62*g,.5),1,0,.1); ack(tt,h,.42*g,.5,.008,-.25); (tt<H_+.3) and s.läg(tt,(kick(.5) if i%2==0 else klapp(.4)),1,0,.15); (tt<H_+.3) and s.läg(tt+q/2,hatt(.22),1,.3,.1)
# jubel, skall och fyrverkerier på samma tider som i bilden
for d,a,b_,o,p in ((.12,330,520,AA,.3),(.16,180,260,AA,-.35),(.62,520,760,II,.35),(.70,210,300,EH,-.3)): s.läg(HIT+d,röst(a,b_,.42,o,.34,.02),1,p,.45)
[s.läg(HIT+d,skall(.5,k),1,-.05,.3) for d,k in ((.30,1.),(.52,1.05),(1.02,1.),(1.5,1.1),(1.72,1.),(2.6,1.05))]; s.läg(HIT+1.35,jam(.42,.5,560,840),1,0,.5)
FY=(.10,.42,.86,1.32,1.78,2.28,2.72,3.10,3.42,3.80,4.10,4.50,4.92,5.20,5.62,6.02,6.35)
for i,d in enumerate(FY):
    tt=HIT+d; p=((i*37)%17)/17*1.2-.6; g=np.interp(tt,[HIT+3.4,SL],[.52,.40]); (d>.8) and tt-.7>0 and s.läg(tt-.72,vissel(.055*g/.5),1,p,.5); 
    if tt<SL-.05: s.läg(tt,boom(g*(.8+.3*r.random()),.9),1,p,.8); s.läg(tt+.14,knattra(.13*g/.5,1.1),1,p,.7)
in_(s,R_-.1,pan_svep(sus(1.1,.6),.2,-.2),1.); s.läg(H_+15/24,plopp(420,.45),1,-.1,.2); s.läg(H_+19/24,plopp(520,.5),1,.1,.2); s.läg(S__+107/24,plopp(380,.35),1,0,.2)
# ---------- mix: efterklangen från slutet läggs in i början
R=rum(1.9,5400); w=np.stack([fftconvolve(s.v[:,c],R[c])[:len(s.v)] for c in (0,1)],1); y=s.d+.40*w; n=s.n; sv=y[n:].copy(); y=y[:n]; k=min(n,len(sv)); y[:k]+=sv[:k]
y=np.concatenate([y[-SR:],y]); y=sosfilt(butter(2,34,'high',fs=SR,output='sos'),y,axis=0)[SR:]; y=np.tanh(y/np.percentile(np.abs(y),99.9)*1.0)/np.tanh(1.0)*.80
import soundfile as sf; fil='ljud-film.wav'; sf.write(fil,y,SR,subtype='PCM_16')
m=json.loads(subprocess.run(['ffmpeg','-hide_banner','-i',fil,'-af','loudnorm=I=-16:TP=-1.6:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr.split('[Parsed')[-1].split(']',1)[1]); g=min(-16-float(m['input_i']),-1.6-float(m['input_tp'])); print('LUFS',m['input_i'],'topp',m['input_tp'],'ändras',round(g,1),'dB')
V=sys.argv[1] if len(sys.argv)>1 else 'film-tyst.mp4'; U=sys.argv[2] if len(sys.argv)>2 else 'film.mp4'
if os.path.exists(V): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',V,'-i',fil,'-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={g}dB','-ar','48000','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',U],check=True); print(U)
