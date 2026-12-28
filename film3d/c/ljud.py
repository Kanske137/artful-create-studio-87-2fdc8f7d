import sys, os; sys.path.insert(0,'/home/claude/insta')
exec(open('/home/claude/film3d/b/ljud.py').read().split("s=Spår(7.4)")[0])
T1=56/24; L_=T1+(40+24)/24
def slag(v=1.): N=int(1.6*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*(46*t+70*.06*(1-np.exp(-t/.06))))*np.exp(-t/.42)+.18*band(r.normal(0,1,N),120,900)*np.exp(-t/.05))*v
def andning(v=1.,in_=True): N=int(.42*SR); q=np.linspace(0,1,N); y=band(r.normal(0,1,N),700 if in_ else 380,3600 if in_ else 2200); return y*np.sin(np.pi*q**(.8 if in_ else .55))**2*v
s=Spår(L_)
for t,ac,d in ((0,('D3','A3','D4','F#4'),1.3),(1.25,('B2','F#3','B3','D4'),1.3),(T1,('G2','D3','B3','D4','G4'),1.35),(T1+1.3,('D3','A3','D4','F#4','A4'),1.6)):
    q=matta([nr(a) for a in ac],d,2.6,.35 if t else .5,.8); j=int(t*SR); q=q[:len(s.d)-j]; s.d[j:j+len(q)]+=q; s.v[j:j+len(q)]+=q*.7
for t,v in ((0,1.),(.625,.45),(1.25,.9),(1.875,.5),(2.19,.55),(T1,1.25)): s.läg(t,slag(v),1,0,.35)
for i in range(6): s.läg(.10+i*.42,andning(.55,i%2==0),.5,.12,.25)
for i in range(6): s.läg(.02+i*.417,band(r.normal(0,1,int(.12*SR)),180,2400)*np.exp(-np.arange(int(.12*SR))/SR/.025)*.5,1,(-.15,.15)[i%2],.2)
v=band(r.normal(0,1,int(L_*SR)),160,700)*.05; s.läg(0,v,1,-.3,.1); s.läg(0,band(r.normal(0,1,int(L_*SR)),160,700)*.05,1,.3,.1)
in_(s,T1-.55,pan_svep(sus(.62,1.),-.3,.3),1.1); s.läg(T1,knaster(.18),1,0,.6)
for i,n in enumerate(('D5','F#5','A5','D6','A5','F#5','D5','E5','F#5','A5')): s.läg(.0+i*.3125 if i<8 else T1+.0+(i-8)*.4,piano(nr(n),.40),1,.3*np.sin(i*1.7),.6)
for t,n in ((T1+.0,'B4'),(T1+.0,'G5'),(T1+.55,'A5'),(T1+.85,'B5'),(T1+1.3,'A5'),(T1+1.3,'F#5'),(T1+1.7,'D6'),(T1+2.0,'F#6')): s.läg(t,piano(nr(n),.55),1,.15,.7); s.läg(t+.01,dosa(nr(n),.22),1,-.2,.8)
for i in range(6): t=T1+.5+i*.36+r.uniform(0,.12); N=int(.14*SR); u=np.arange(N)/SR; f=3300+(500+150*i)*np.sin(2*np.pi*(11+2*i)*u); s.läg(t,np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*u/.14)**2*.04,1,.7*(-1)**i,.7)
klart(s,'ljud.wav','tyst.mp4' if os.path.exists('tyst.mp4') else None,'Demo realistisk.mp4',2.4,.6,.9)
