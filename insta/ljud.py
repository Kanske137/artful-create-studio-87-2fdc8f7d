"""Eget ljud till filmerna: filtpiano, speldosa, klocka, penna. Allt räknas fram här, inga inspelningar."""
import numpy as np, sys, subprocess, json
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; rng=np.random.default_rng(7)
def hz(n): return 440*2**((n-69)/12)
NOT={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def nr(s): b=NOT[s[0]]; i=1; 
def nr(s):
    b=NOT[s[0]]; i=1
    if s[i] in '#b': b+=1 if s[i]=='#' else -1; i+=1
    return b+12*(int(s[i:])+1)
class Spår:
    def __init__(s, sek): s.n=int(sek*SR); s.d=np.zeros((s.n+SR*6,2)); s.v=np.zeros((s.n+SR*6,2))
    def läg(s, t, y, g=1., pan=0., efter=.3):
        i=int(t*SR); 
        if i<0: y=y[-i:]; i=0
        y=y[:len(s.d)-i]; l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
        st=np.stack([y*l,y*r],1)*g; s.d[i:i+len(y)]+=st; s.v[i:i+len(y)]+=st*efter
def env(n, a, d): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def piano(n, v=1., dur=3.2):
    f=hz(n); N=int(dur*SR); t=np.arange(N)/SR; y=np.zeros(N); B=0.00035
    for k in range(1,11):
        fk=f*k*np.sqrt(1+B*k*k)
        if fk>9000: break
        a=(1/k**1.75)*(0.5+0.5*v)**(k*0.35); d=2.6*(262/f)**0.45/(k**0.62)
        for det,g in ((-0.35,.5),(0.4,.5)): y+=g*a*np.sin(2*np.pi*(fk+det*0.4*k**.5)*t+rng.random()*0.6)*np.exp(-t/d)
    y*=np.minimum(1,t/0.007); h=rng.normal(0,1,N)*np.exp(-t/0.012)*0.05; h=sosfilt(butter(2,900,'low',fs=SR,output='sos'),h); y=y+h*2
    y[-2400:]*=np.linspace(1,0,2400); return y*v*0.42
def dosa(n, v=1., dur=2.4):
    f=hz(n); N=int(dur*SR); t=np.arange(N)/SR; y=np.zeros(N)
    for r,a,d in ((1,1,1.25),(2.0,.22,.7),(3.01,.10,.34),(5.42,.07,.12)): 
        if f*r<14000: y+=a*np.sin(2*np.pi*f*r*t)*np.exp(-t/d)
    return y*np.minimum(1,t/0.0025)*v*0.34
def marimba(n, v=1., dur=1.1):
    f=hz(n); N=int(dur*SR); t=np.arange(N)/SR; y=np.zeros(N)
    for r,a,d in ((1,1,.34),(3.93,.26,.09),(9.6,.09,.035)):
        if f*r<14000: y+=a*np.sin(2*np.pi*f*r*t)*np.exp(-t/d)
    return y*np.minimum(1,t/0.002)*v*0.5
def bas(n, v=1., dur=1.6):
    f=hz(n); N=int(dur*SR); t=np.arange(N)/SR; return (np.sin(2*np.pi*f*t)+.28*np.sin(4*np.pi*f*t)+.08*np.sin(6*np.pi*f*t))*np.minimum(1,t/0.012)*np.exp(-t/.75)*v*.4
def matta(noter, dur, v=1., a=1.2, r=1.4):
    N=int((dur+r)*SR); t=np.arange(N)/SR; y=np.zeros((N,2))
    for n in noter:
        f=hz(n)
        for c,det in ((0,-.10),(1,.11),(0,.03),(1,-.04)):
            for k in range(1,7): y[:,c]+=np.sin(2*np.pi*f*k*(1+det/100*1.2)*t+rng.random()*6.28)/(k**2.1)*(1+.12*np.sin(2*np.pi*(.13+.05*k)*t+k))
    e=np.minimum(1,t/a); e=np.where(t>dur,np.maximum(0,1-(t-dur)/r),e); e=e*e*(3-2*e); return y*e[:,None]*v*.05/np.sqrt(len(noter))
def kyrka(n, v=1., dur=6.):
    f=hz(n); N=int(dur*SR); t=np.arange(N)/SR; y=np.zeros(N)
    for r,a,d in ((.5,.55,5.2),(1,.8,3.4),(1.19,.62,2.6),(1.5,.3,1.9),(2,.7,1.7),(2.51,.22,1.0),(3.01,.26,.8),(4.12,.16,.5),(5.4,.1,.3)): y+=a*np.sin(2*np.pi*f*r*t+rng.random()*6)*np.exp(-t/d)
    return y*np.minimum(1,t/0.004)*v*.22
def band(y,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),y)
def pennljud(t0,t1,täthet=6.,seed=1):
    r=np.random.default_rng(seed); N=int((t1-t0)*SR); y=band(r.normal(0,1,N),1700,6200)*.7+band(r.normal(0,1,N),500,1500)*.35; e=np.zeros(N); p=0
    while p<N: d=int(SR*r.uniform(.06,.30)); g=r.uniform(.35,1.); q=np.arange(min(d,N-p))/d; e[p:p+len(q)]=np.maximum(e[p:p+len(q)],g*np.sin(np.pi*q)**.7); p+=int(d*r.uniform(.75,1.15)+SR*r.uniform(0,.5)/täthet)
    m=1+.35*np.interp(np.arange(N),np.arange(0,N,900),r.normal(0,1,len(range(0,N,900)))); e*=np.minimum(1,np.arange(N)/(.3*SR))*np.minimum(1,np.arange(N)[::-1]/(.4*SR)); return y*e*m
def smatt(v=1.):
    N=int(1.1*SR); t=np.arange(N)/SR; r=rng.normal(0,1,N); return (sosfilt(butter(2,420,'low',fs=SR,output='sos'),r)*np.exp(-t/.16)*1.6+band(r,1500,5200)*np.exp(-t/.05)*.22)*v
def knaster(v=1.):
    N=int(1.3*SR); y=np.zeros(N)
    for _ in range(46): i=int(rng.uniform(.1,1.15)*SR); m=min(300,N-i); y[i:i+m]+=rng.normal(0,1,m)*np.exp(-np.arange(m)/60)*rng.uniform(.2,1)
    return band(y,2500,8000)*v*np.exp(-np.arange(N)/SR/.6)
def sus(dur,v=1.,upp=True):
    N=int(dur*SR); q=np.linspace(0,1,N); y=band(rng.normal(0,1,N),350,2600); return y*np.sin(np.pi*q**(1.6 if upp else .7))**2*v
def rum(sek=2.4,hög=5200):
    N=int(sek*SR); t=np.arange(N)/SR; o=[]
    for _ in range(2): y=rng.normal(0,1,N)*np.exp(-t/(sek/5.2)); y=sosfilt(butter(1,hög,'low',fs=SR,output='sos'),y); y=sosfilt(butter(2,180,'high',fs=SR,output='sos'),y); y[:int(.012*SR)]=0; o.append(y/np.sqrt((y**2).sum()))
    return o
def klart(s, fil, video, ut, rumsek=2.4, våt=.72, ton_ut=1.6):
    R=rum(rumsek); w=np.stack([fftconvolve(s.v[:,c],R[c])[:len(s.v)] for c in (0,1)],1); y=(s.d+våt*w)[:s.n]; y=sosfilt(butter(2,32,'high',fs=SR,output='sos'),y,axis=0)
    k=int(ton_ut*SR); y[-k:]*=(np.cos(np.linspace(0,np.pi,k))*.5+.5)[:,None]; y=np.tanh(y/np.abs(y).max()*1.15)/np.tanh(1.15)*.82
    import soundfile as sf; sf.write(fil,y,SR,subtype='PCM_16')
    if video: subprocess.run(['ffmpeg','-y','-loglevel','error','-i',video,'-i',fil,'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-16:TP=-1.5:LRA=11','-ar','48000','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',ut],check=True)
def arp(s,t,acc,steg,v,inst=piano,mönster=(0,2,1,3,2,4,3,5),n=8,pan=.35,efter=.45):
    for i in range(n): k=mönster[i%len(mönster)]; m=acc[k%len(acc)]+12*(k//len(acc)); s.läg(t+i*steg+rng.uniform(-.006,.006),inst(m,v*(.82+.18*(i%4==0))*rng.uniform(.9,1.05)),1.,pan*np.sin(i*1.7),efter)
def L(*a): return [nr(q) for q in a]
def stad():
    s=Spår(15); B=60/88; bar=4*B
    acc=[L('D3','A3','D4','F#4'),L('C#3','A3','C#4','E4'),L('B2','F#3','B3','D4'),L('G2','D3','G3','B3'),L('D3','A3','D4','F#4'),L('G2','D3','B3','D4')]
    for i,a in enumerate(acc):
        t=i*bar; 
        if t>14: break
        arp(s,t,a,B/2,.62); s.läg(t,bas(a[0]-12 if a[0]>45 else a[0],.55),1,0,.12); m=matta([x+12 for x in a[1:]],bar*.95,.9); s.d[int(t*SR):int(t*SR)+len(m)]+=m; s.v[int(t*SR):int(t*SR)+len(m)]+=m*.5
    s.läg(.05,pennljud(.05,8.3,5.,3),.14,-.15,.12)
    for i,n in enumerate(L('A4','D5','F#5','A5','D6')): s.läg(8.55+i*.13,dosa(n,.55),1,-.4+.2*i,.7)
    s.läg(8.35,sus(1.9),.05,0,.4); s.läg(11.35,sus(1.2),.05,.1,.4)
    return s
def himlen():
    s=Spår(15)
    for t,a,d in ((0,L('A2','E3','A3','C4'),3.6),(3.5,L('F2','C3','A3','C4'),3.6),(7.0,L('C3','G3','C4','E4'),4.6),(11.6,L('F2','C3','A3','C4'),1.9),(13.3,L('C3','G3','C4','E4'),2)): m=matta([x+12 for x in a],d,1.5,1.1,1.2); i=int(t*SR); s.d[i:i+len(m)]+=m; s.v[i:i+len(m)]+=m*.8; s.läg(t,bas(a[0],.5,2.6),1,0,.3)
    pent=L('A4','C5','D5','E5','G5','A5','C6','D6','E6')
    for i in range(24): t=.6+i*(6.2/24); s.läg(t,dosa(pent[(i*2+i//3)%9],.24+.012*i),1,.6*np.sin(i*2.1),.95)
    for i in range(4): s.läg(7.0+i*1.18,kyrka(nr('C4') if i%2==0 else nr('C4'),.62),1,-.1,.75)
    for t0,p in ((7.15,-.6),(7.55,.6),(8.15,-.8),(8.6,.8),(9.3,-.5)): s.läg(t0,smatt(.13),1,p,.7); s.läg(t0+.15,knaster(.05),1,p,.5)
    for i,n in enumerate(L('E5','G5','C6','E6','G6')): s.läg(7.25+i*.16,dosa(n,.34),1,-.4+.2*i,.9)
    for i,n in enumerate(L('C5','F5','A5','G5','C6')): s.läg(12.0+i*.36,dosa(n,.36),1,.3*np.sin(i*2),.9)
    return s
def namn():
    s=Spår(15); T0,ST=.75,1.42; acc=[L('C4','E4','G4','C5','E5'),L('A3','C4','E4','A4','C5'),L('F3','A3','C4','F4','A4'),L('G3','B3','D4','G4','B4'),L('E3','G3','C4','E4','G4'),L('F3','A3','C4','D4','F4')]; ant=[3,2,3,3,2,5]
    for i,(a,n) in enumerate(zip(acc,ant)):
        t=T0+i*ST; s.läg(t,bas(a[0]-12,.6,1.3),1,0,.1); s.läg(t+ST*.5,bas(a[0]-12,.36,.8),1,0,.1)
        for k in range(8): s.läg(t+k*ST/8,marimba(a[(k*2)%5]+(12 if k%4==3 else 0),.17+.05*(k%2==0)),1,.35*np.sin(k*2),.3)
        for k in range(n): s.läg(t+.14+k*.09,dosa(a[min(4,k+(5-n)//2)]+12,.8),1,-.4+.8*k/max(1,n-1),.5)
        m=matta([x+12 for x in a[:3]],ST*.9,.55,.2,.3); j=int(t*SR); s.d[j:j+len(m)]+=m; s.v[j:j+len(m)]+=m*.4
        for k in range(4): N=int(.05*SR); s.läg(t+k*ST/4,band(rng.normal(0,1,N),6000,11000)*np.exp(-np.arange(N)/500),.035 if k%2 else .06,.2,.15)
    e=T0+6*ST
    for i in range(4): s.läg(e+.12+i*.12,marimba(nr('G4')+[0,2,4,7][i],.6),1,-.3+.2*i,.5)
    for t,a in ((e+.05,L('G2','D3','G3','B3')),(e+1.42,L('A2','E3','A3','C4')),(e+2.84,L('F2','C3','F3','A3')),(e+4.2,L('C3','G3','C4','E4'))): 
        if t<14.6: m=matta([x+12 for x in a[1:]],1.3,.9,.15,.5); j=int(t*SR); s.d[j:j+len(m)]+=m; s.v[j:j+len(m)]+=m*.5; s.läg(t,bas(a[0],.55),1,0,.1); [s.läg(t+k*ST/8,marimba(a[(k*2)%4]+12,.17),1,.3*np.sin(k),.3) for k in range(8)]
    return s
def tradgard():
    s=Spår(14); acc=[L('F3','C4','F4','A4'),L('D3','A3','D4','F4'),L('Bb2','F3','Bb3','D4'),L('C3','G3','C4','E4'),L('F3','C4','F4','A4')]; mel=[L('C5','F5','A5'),L('A4','D5','F5'),L('F5','A5','Bb5'),L('G5','Bb5','C6'),L('A5','C6','F6')]
    for i,(a,m) in enumerate(zip(acc,mel)):
        t=[0.0,.95,2.2,3.45,4.7][i]; s.läg(t,bas(a[0]-12 if a[0]>48 else a[0],.4,1.6),1,0,.15); [s.läg(t+k*.21,piano(a[k%4],.46),1,.3*np.sin(k*2),.4) for k in range(6)]
        [s.läg(t+.35+k*.17,dosa(n,.6),1,-.5+.25*i,.75) for k,n in enumerate(m)]
        q=matta([x+12 for x in a[1:]],1.2,.8,.4,.5); j=int(t*SR); s.d[j:j+len(q)]+=q; s.v[j:j+len(q)]+=q*.5
    for t,a in ((6.0,L('Bb2','F3','Bb3','D4')),(7.4,L('C3','G3','Bb3','E4')),(8.8,L('F3','C4','F4','A4')),(10.2,L('D3','A3','D4','F4')),(11.5,L('Bb2','F3','Bb3','D4')),(12.7,L('F3','C4','F4','A4'))):
        [s.läg(t+k*.23,piano(a[k%4]+(12 if k>3 else 0),.44),1,.3*np.sin(k*2),.45) for k in range(6)]; s.läg(t,bas(a[0]-12 if a[0]>48 else a[0],.4,1.6),1,0,.15); q=matta([x+12 for x in a[1:]],1.4,.8,.4,.5); j=int(t*SR); s.d[j:j+len(q)]+=q; s.v[j:j+len(q)]+=q*.5
    for t,n in ((6.4,'D6'),(6.8,'C6'),(7.8,'Bb5'),(8.9,'A5'),(9.3,'C6'),(10.4,'F5'),(11.0,'A5'),(11.7,'Bb5'),(12.3,'D6'),(12.9,'C6'),(13.2,'F6')): s.läg(t,dosa(nr(n),.5),1,.3,.8)
    return s
def nyfodd():
    s=Spår(14); B=60/66; acc=[L('F3','C4','A4'),L('F3','D4','Bb4'),L('E3','C4','G4'),L('F3','C4','A4'),L('D3','A3','F4'),L('Bb2','F3','D4'),L('C3','G3','E4'),L('F3','C4','A4')]
    for i,a in enumerate(acc):
        t=i*B*2; 
        if t>13.6: break
        for k in range(4): s.läg(t+k*B/2,piano([a[0],a[1],a[2],a[1]][k],.40),1,[-.2,0,.25,.05][k],.5)
        q=matta([x+12 for x in a[1:]],B*1.9,.7,.5,.7); j=int(t*SR); s.d[j:j+len(q)]+=q; s.v[j:j+len(q)]+=q*.6
    for t,n in ((0,'C5'),(1.5,'A5'),(2,'G5'),(3,'F5'),(4,'G5'),(5.5,'E5'),(6,'F5'),(8,'A5'),(9,'Bb5'),(10,'A5'),(11,'F5'),(12,'G5'),(13,'E5'),(14,'F5')): 
        if t*B<13.4: s.läg(t*B+.02,dosa(nr(n),.5),1,.25,.85)
    s.läg(.05,pennljud(.05,7.9,3.,9),.10,-.1,.12); return s
def handen():
    s=Spår(16); 
    for t,a,d in ((0,L('D2','A2','D3','F3'),4.2),(4.1,L('Bb1','F2','Bb2','D3'),2.6),(6.6,L('C2','G2','C3','E3'),3.9),(10.4,L('D2','A2','D3','F#3'),2.1),(12.4,L('G2','D3','G3','B3'),1.7),(14.0,L('D3','A3','D4','F#4'),2)): q=matta([x+12 for x in a],d,1.5,.9,1.); i=int(t*SR); s.d[i:i+len(q)]+=q; s.v[i:i+len(q)]+=q*.7; s.läg(t,bas(a[0]+12,.6,2.4),1,0,.3)
    t=1.7; k=0; HP=[(1.7,0),(2.4,.35),(4.2,2.2),(6.6,7),(8.6,11.6),(10.4,18)]
    def tid(al):
        for (a,b),(c,d) in zip(HP,HP[1:]):
            if al<=d: return a+(al-b)/(d-b)*(c-a)
        return HP[-1][0]
    skala=L('D4','E4','F4','G4','A4','Bb4','C5','D5','E5','F5','G5','A5','Bb5','C6','D6','E6','F#6','A6')
    for år in range(1,19): s.läg(tid(år),marimba(skala[år-1],.42),1,.5*np.sin(år*1.9),.6); s.läg(tid(år)+.01,dosa(skala[år-1],.2),1,-.3,.8)
    for i,n in enumerate(L('D5','F#5','A5','D6','F#6')): s.läg(10.45+i*.14,dosa(n,.45),1,-.4+.2*i,.85)
    for i,n in enumerate(L('D5','G5','B5','A5','F#5','A5','D6')): s.läg(12.6+i*.42,dosa(n,.36),1,.3*np.sin(i*2),.85)
    return s
FILM={'01-stad':(stad,2.2),'03-himlen':(himlen,3.6),'05-grundamnen':(namn,1.3),'06-tradgard':(tradgard,2.2),'07-nyfodd':(nyfodd,2.6),'10-handen':(handen,3.2)}
if __name__=='__main__':
    for k in (sys.argv[1:] or FILM):
        f,r=FILM[k]; import os; v=f'reels/{k}.tyst.mp4'; klart(f(),f'audio/{k}.wav',v if os.path.exists(v) else None,f'reels/{k}.mp4',r); print(k,'klart')
