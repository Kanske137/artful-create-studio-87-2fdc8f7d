"""Ljudet till stjärnfilmen. Allt räknas fram, inga inspelningar. Slutet klingar över i början, så att filmen kan gå runt.  python ljud.py <tyst.mp4> <film.mp4>"""
import json, subprocess, os, sys
exec(open('/home/claude/film3d/a/ljud.py').read().split("s=Spår(L_); b=60/150")[0])
_=open('/home/claude/film3d/dop/ljud.py').read(); exec(_[_.index("def t_ar"):_.index("CC,GG,AM,FF")])
P_=json.loads(subprocess.check_output(['node','-e',"const S=require('/home/claude/film3d/stjarna/plan.cjs').S,K=require('/home/claude/film3d/stjarna/komp.cjs').S;console.log(JSON.stringify([S,K]))"])); S_,K_=P_; A,D,E_,NN,SL=[S_[k]/24 for k in ('A','D','E','N','ALLT')]; s=Spår(SL)
def smack(v=1.):
    t=t_ar(.20); u=np.maximum(0,t-.055); sug=band(r.normal(0,1,len(t)),1400,5200)*np.exp(-((t-.045)/.022)**2)*.55; f=560+1500*(1-np.exp(-u/.018)); return (sug+(t>.055)*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-u/.016)*.9+(t>.055)*band(r.normal(0,1,len(t)),1800,6000)*np.exp(-u/.008)*.8)*v
def syrsa(f,v,period,fas_,pan):
    n=int(round(SL/period)); p=SL/n
    for i in range(n):
        t0=(i+fas_)*p; g=np.interp(t0,[0,3.6,5.6,NN+.35,NN+1.5,SL],[1,1,0,0,1,1])
        if g<.02: continue
        t=t_ar(.17); e=sum(np.exp(-((t-.022-.040*j)/.0095)**2) for j in range(4)); s.läg(t0,np.sin(2*np.pi*f*t+.6*np.sin(2*np.pi*70*t))*e*v*g,1,pan,.35)
for a in ((4150,.050,.66,.1,-.6),(4480,.036,.83,.55,.55),(3820,.026,1.05,.3,.15)): syrsa(*a)
# svag nattvind
t=np.arange(int(SL*SR))/SR; g=np.interp(t,[0,3.6,6.5,NN,NN+1.4,SL],[1,1,0,0,1,1]); s.läg(0,band(r.normal(0,1,len(t)),160,620)*g*.030*(1+.4*np.sin(2*np.pi*t*3/SL)),1,-.1,.1)
# ---------- musiken: sex åttondelar i takten, F-dur
def takt(t0,l,ack_,mel=(),v=.42,vb=.5,rytm=0.,pad=.55):
    e=l/6; H=[nr(q) for q in ack_]; m=matta(H[1:4],l*1.02,pad,.5,.9); i0=int(t0*SR); q=min(len(m),len(s.d)-i0); s.d[i0:i0+q]+=m[:q]*.8; s.v[i0:i0+q]+=m[:q]*.45
    for i,k in enumerate((1,2,3,4,3,2)): n=H[k] if k<len(H) else H[1]+12; s.läg(t0+i*e+r.uniform(-.004,.004),pluck(n,v*(1 if i in (0,3) else .74),.95),.85,-.32+.1*i,.45)
    s.läg(t0,bas(H[0],vb,1.1),1,0,.1); s.läg(t0+3*e,bas(H[0]+(7 if ack_[0][0] not in 'B' else 0),vb*.62,.7),1,0,.1)
    for i,n,w in mel: s.läg(t0+i*e,dosa(nr(n),w),1,-.18+.06*i,.85)
    if rytm:
        for i in range(6): s.läg(t0+i*e,hatt(.20*rytm*(1 if i%3 else .5)),1,.3,.1)
        s.läg(t0,kick(.42*rytm),1,0,.05); s.läg(t0+3*e,klapp(.20*rytm),1,.2,.3)
l=D/6
takt(0,l,('F2','F3','A3','C4','F4'),((0,'A5',.42),(2,'C6',.36),(3,'F6',.42),(5,'E6',.30)),.36,.42)
takt(l,l,('E2','E3','G3','C4','E4'),((0,'C6',.42),(2.05,'G6',.34),(3,'E6',.40)),.36,.42)
takt(2*l,l,('D2','D3','A3','C4','F4'),((0,'D6',.36),(1,'F6',.34),(2,'A6',.36)),.36,.46,pad=.8)
takt(3*l,l,('Bb2','F3','A3','D4','F4'),((0,'D6',.34),(3,'C6',.30)),.36,.46,pad=.9)
takt(4*l,l,('C2','F3','A3','C4','F4'),(),.36,.40,pad=.8)
takt(5*l,l,('C2','E3','Bb3','C4','G4'),((3,'G5',.30),(4,'Bb5',.32),(5,'C6',.36)),.38,.44)
m_=(E_-D)/3
takt(D,m_,('F2','F3','A3','C4','F4'),((0,'F6',.46),(2,'A5',.34),(3,'C6',.42),(5,'D6',.36)),.46,.56,.8)
takt(D+m_,m_,('Bb2','F3','Bb3','D4','F4'),((0,'F6',.42),(2,'D6',.34),(3,'G6',.42),(5,'F6',.34)),.46,.56,.8)
takt(D+2*m_,m_,('C2','E3','G3','C4','E4'),((0,'E6',.42),(1,'G6',.36),(4,'Bb5',.32),(5,'C6',.34)),.42,.50,.35)
h=(SL-E_)/4
takt(E_,h,('F2','F3','A3','C4','F4'),((0,'A5',.44),(2,'C6',.38),(3,'F6',.44),(5,'E6',.32)),.46,.56,.8)
takt(E_+h,h,('D2','D3','F3','A3','D4'),((0,'D6',.42),(2,'F6',.36),(3,'A6',.42),(5,'G6',.32)),.46,.56,.8)
takt(E_+2*h,h,('Bb2','F3','Bb3','D4','F4'),((0,'F6',.40),(3,'D6',.34)),.42,.50,.35,pad=.8)
takt(E_+3*h,h,('C2','E3','Bb3','C4','G4'),((1,'G5',.30),(3,'Bb5',.30),(4,'C6',.32),(5,'E6',.32)),.36,.42)
# ---------- kvällen
for q,f0,v in ((.95,322,.10),(1.22,300,.13)): s.läg(q,röst(f0,f0*.94,.24,OO,v),1,-.7,1.1)
s.läg(1.16,röst(480,620,.16,II,.13),1,.25,.4); s.läg(2.16,smack(.62),1,0,.35); s.läg(2.16,taiko(.22),1,0,.2)
for i,(f,n) in enumerate(((0,'A5'),(7,'C6'),(13,'F6'),(21,'A6'),(29,'C7'))): s.läg(2.18+f/24,dosa(nr(n),.40),1,-.3+.15*i,.9)
# kameran vänds upp, stjärnfallet, stjärnbilderna tänds
in_(s,3.15,pan_svep(sus(1.9,.62),-.3,.3),1.); [s.läg(3.30+i*.105,pluck(nr(n),.26+.012*i,1.2),.8,-.5+.07*i,.7) for i,n in enumerate(('F3','A3','C4','E4','F4','A4','C5','E5','F5','A5','C6','E6','F6','A6'))]
t0=104/24; in_(s,t0,pan_svep(band(glid(5200,1500,.70,.9)+.5*r.normal(0,1,int(.7*SR))*np.exp(-t_ar(.7)/.3),1400,9000),.6,-.6),.36,.8); [s.läg(t0+.05*i,dosa(nr(n),.26*(1-.07*i)),1,.6-.13*i,1.) for i,n in enumerate(('F7','E7','C7','A6','G6','F6','E6','C6'))]
to=('F6','A6','C7','E6','G6','D7','C6','A6','F7','G6'); 
for i in range(22): s.läg((109+i*1.9)/24,dosa(nr(to[i*7%10]),.15+.06*r.random()),1,r.uniform(-.7,.7),1.); s.läg((109+i*1.9)/24,tok(2300+140*(i%5),.05),1,r.uniform(-.6,.6),.4)
# utzoomningen landar i tavlan, texterna kommer en i taget
a,b=[q/24 for q in K_['zoom']]; in_(s,a,pan_svep(sus(b-a+.15,.85),.3,-.3),1.1); s.läg(a+.1,glid(760,190,b-a-.05,.10,.8),1,0,.4); s.läg(b-.10,taiko(.55),1,0,.3); [s.läg(b-.10+.012*i,pluck(nr(n),.62,1.8),.8,-.2+.1*i,.6) for i,n in enumerate(('F3','C4','F4','A4','C5'))]
for k,n in (('namn','F5'),('ded','A5'),('datum','C6'),('plats','F6')): s.läg(K_[k][0]/24+.10,dosa(nr(n),.52),1,.05,.8); s.läg(K_[k][0]/24+.10,plopp(330,.12),1,0,.2)
# ---------- ett år senare
in_(s,D+.02,pan_svep(sus(1.15,.5),0,0),.9); s.läg(D+20/24,plopp(420,.42),1,0,.2); s.läg(D+.60,röst(170,215,.22,AA,.34),1,-.3,.25); s.läg(D+.82,röst(215,190,.26,AA,.34),1,-.3,.25)
in_(s,D+.93,pan_svep(band(r.normal(0,1,int(.22*SR)),900,3800)*np.linspace(0,1,int(.22*SR))**1.6*.20,.35,.35),1.); s.läg(D+1.08,röst(520,820,.30,OO,.40),1,.35,.35)
in_(s,D+1.76,pan_svep(sus(.44,.55),-.4,.2),1.); s.läg(D+2.34,tok(620,.55),1,.1,.25); s.läg(D+2.34,tok(410,.4),1,.1,.25); s.läg(D+59/24,plopp(460,.40),1,0,.2); in_(s,D+2.40,pan_svep(sus(.40,.4),.1,.45),.9)
s.läg(D+2.66,röst(560,690,.20,AA,.30),1,.35,.35); s.läg(D+2.84,röst(690,500,.52,AA,.34,.012),1,.35,.4); s.läg(D+3.04,boing(.62),1,.35,.2); s.läg(D+3.33,steg(.6),1,.35,.1); s.läg(D+4.10,smack(.85),1,0,.35)
for i,(f,n) in enumerate(((0,'C6'),(6,'F6'),(11,'A6'),(17,'C7'))): s.läg(D+4.12+f/24,dosa(nr(n),.46),1,-.25+.15*i,.9)
s.läg(D+4.50,skratt(4,235,.42),1,-.3,.3)
# ---------- tavlan på väggen
s.läg(E_+5/24,plopp(400,.40),1,-.1,.2); s.läg(E_+.95,skratt(3,520,.26),1,.3,.3); s.läg(E_+1.10,skratt(3,240,.26),1,-.3,.3); s.läg(E_+50/24,plopp(440,.42),1,-.1,.2); s.läg(E_+55/24,plopp(540,.46),1,.1,.2); s.läg(E_+2.98,dosa(nr('C7'),.52),1,-.3,.9); s.läg(E_+2.98,tok(1900,.22),1,-.3,.3)
# in i himlen och ner till paret igen
z=E_+98/24; in_(s,z,pan_svep(sus(1.75,1.0),-.2,.2),1.15); [s.läg(z+.35+i*.075,pluck(nr(n),.24+.012*i,1.0),.8,-.5+.08*i,.7) for i,n in enumerate(('C4','E4','G4','Bb4','C5','E5','G5','Bb5','C6','E6','G6'))]
in_(s,NN+.72,pan_svep(sus(1.15,.55)[::-1],.3,-.2),1.); [s.läg(NN+.78+i*.10,dosa(nr(n),.24),1,.4-.1*i,1.) for i,n in enumerate(('C7','Bb6','G6','E6','C6'))]
# ---------- mix: efterklangen från slutet läggs in i början
R=rum(2.6,5400); w=np.stack([fftconvolve(s.v[:,c],R[c])[:len(s.v)] for c in (0,1)],1); y=s.d+.46*w; n=s.n; sv=y[n:].copy(); y=y[:n]; k=min(n,len(sv)); y[:k]+=sv[:k]
y=np.concatenate([y[-SR:],y]); y=sosfilt(butter(2,32,'high',fs=SR,output='sos'),y,axis=0)[SR:]; y=np.tanh(y/np.percentile(np.abs(y),99.97)*1.05)/np.tanh(1.05)*.80
import soundfile as sf; fil='ljud-film.wav'; sf.write(fil,y,SR,subtype='PCM_16')
m=json.loads(subprocess.run(['ffmpeg','-hide_banner','-i',fil,'-af','loudnorm=I=-16.5:TP=-1.6:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr.split('[Parsed')[-1].split(']',1)[1]); g=min(-16.5-float(m['input_i']),-1.6-float(m['input_tp'])); print('LUFS',m['input_i'],'topp',m['input_tp'],'höjs',round(g,1),'dB')
V=sys.argv[1] if len(sys.argv)>1 else 'film-tyst.mp4'; U=sys.argv[2] if len(sys.argv)>2 else 'film.mp4'
if os.path.exists(V): subprocess.run(['ffmpeg','-y','-loglevel','error','-i',V,'-i',fil,'-map','0:v','-map','1:a','-c:v','copy','-af',f'volume={g}dB','-ar','48000','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',U],check=True); print(U)
