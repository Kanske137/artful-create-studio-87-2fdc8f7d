"""Jakten: hunden springer först med krona, sedan katten som superhjälte, sedan Göran och Petra. Alla springer mot kameran, byn rör sig bakåt. Slow motion när namnen visas."""
from by import *
N=112; s=nattscen(.42); B=By(-46,30); V0=4.4
# fart: 1 = full fart, lågt = slow motion
SL=((10,32,.16),(46,68,.16),(86,112,.55))
def fart(f):
    v=1.
    for a,b,k in SL: v*=1-(1-k)*st(f,a-3,a+3)*(1-st(f,b-3,b+3))
    return v
CU=[0.]; 
for f in range(-60,N+8): CU.append(CU[-1]+fart(f+.5)/FPS)
def T(f): i=int(math.floor(f))+60; return CU[max(0,min(len(CU)-1,i))]
X=lambda f:V0*T(f); X0=X(1)
G=GöranFin('#FFF6E8','#FFF6E8',fluga=True); P=Petra(); pussmun(P); HT=partyhatt(G); D=Hund(); K=Katt(); L=lambda a,b,u:a+(b-a)*u
KOPP=nod('koppel',G.H['v'],(0,0,-.03)); RÖ=mat('koppel','#E0263C',.5); obj('kp',*rör([(.0,0,.02),(-.05,.01,-.05),(-.13,.03,-.03),(-.22,.02,-.10),(-.30,.05,-.06),(-.36,.03,-.12)],[.007]*6,8),RÖ,KOPP)
def läge(f):
    """var var och en är framför kameran: x (mot kameran), y"""
    a=st(f,-14,11); b=st(f,30,41); dx=L(-3.0,.0,a)+.12*st(f,10,32)+3.1*b**1.5; dy=L(.05,-.02,a)-.62*b
    c=st(f,29,46); e=st(f,66,77); kx=L(L(-4.1,-2.1,st(f,-10,10)),.12,c)+.10*st(f,46,68)+3.0*e**1.5; ky=L(.30,.02,c)+.55*e
    g=st(f,64,86); gx=L(L(-5.6,-4.3,st(f,-10,30)),-.80,g)+.16*st(f,86,112); return (dx,dy),(kx,ky),(gx,)
puff=[]; k=kamera(s,40,f=5.6)
for f in range(0,N+2):
    t=T(f); (dx,dy),(kx,ky),(gx,)=läge(f); nyckel(B.env,f,loc=(-(X(f)-X0),0,0)); s1=st(f,8,13)*(1-st(f,30,34)); s2=st(f,44,49)*(1-st(f,66,70)); s3=st(f,84,90)
    D.galopp(f,t*2.45+.10,dx,dy,vrid=-4*s1,huv=(5*s1*math.sin(f*.12),4*s1,9*s1),lock=-66,käke=22,blick=(-5*s1,0)); K.galopp(f,t*3.1+.35,kx,ky,vrid=4*s2,huv=(-4*s2,5*s2,-6*s2),lock=(-58,-58),käke=8)
    c=t*2.1; A1=None
    språng(G,f,c,gx,-.33,vrid=4*s3,k=1.,huv=(4*math.sin(c*6.28),4,8*s3),lock=-66,bryn=((-10,0,.016),(10,0,.016)),blick=(4,-3)); G.vind(f,f/24.,.9); G.visa(f,'glad'); G.slut(f,0); stäng(G,f,0)
    språng(P,f,c+.27,gx-.16,.36,vrid=-4*s3,k=1.,huv=(-3*math.sin(c*6.28),3,-6*s3),lock=-68,bryn=((-9,0,.022),(9,0,.022)),blick=(-3,-3)); P.vind(f,f/24.,0); P.visa(f,'oj' if (f//9)%3 else 'glad'); nyckel(HT,f,rot=(math.radians(-9+7*math.sin(c*12.6)),math.radians(-10+5*math.cos(c*12.6)),0))
    nyckel(KOPP,f,rot=(math.radians(20*math.sin(c*6.28)),math.radians(-20+30*math.sin(c*6.28+1)),0))
    # kameran: lågt för djuren, högre för Göran och Petra
    h=st(f,66,86); q=.006*fart(f); sk=lambda a:q*math.sin(f*a); kk=st(f,30,46); C=Vector((L(L(1.58,1.16,kk),1.98,h)+sk(1.9),L(L(.62,-.50,kk),.02,h)+sk(2.3),L(.50,.80,h)+sk(2.9))); C2=L(L(-.10,.29,kk),.02,h); Mz=L(L(.45,.31,kk),.64,h); C.z=L(L(.50,.36,st(f,30,46)),.80,h)+sk(2.9); sikta(k,C,(-.35,C2,Mz),f); fok=L(L(1.55,1.12,kk),2.72,h); k.data.dof.focus_distance=fok; k.data.dof.keyframe_insert('focus_distance',frame=f)
    for w,(px,py,fr,am) in enumerate(((dx,dy,2.45,1.),(kx,ky,3.1,.6),(gx,-.33,4.2,.9),(gx-.16,.36,4.2,.9))):
        if int(T(f)*fr*2)!=int(T(f-1)*fr*2) and -4.5<px<2.5: puff.append((f,px+(.12 if w<2 else .05),py+random.Random(f+w).uniform(-.07,.07),am))
snöpuff(next(o for o in bpy.data.objects if o.name.startswith('kl')),puff,X,N)
ljus(s,'AREA','nyckel',62,'#FFE8CC',(2.3,-1.9,2.1),(-.2,0,.45),storlek=1.3); ljus(s,'AREA','fyll',34,'#C9D6FF',(2.2,2.0,1.2),(-.2,0,.4),storlek=1.7); ljus(s,'AREA','kant',44,'#FFB46A',(-2.2,1.3,2.2),(-.3,0,.5),storlek=.9); ljus(s,'AREA','kant2',36,'#7FA0FF',(-2.2,-1.5,1.8),(-.3,0,.5),storlek=.9); ljus(s,'AREA','bak',46,'#FFDDB4',(-3.6,0,2.3),(-5.5,0,.2),storlek=2.4)
if __name__=='__main__': linjär(); s.frame_start,s.frame_end=1,N; kamut(k,N,'kam-j.json') if sys.argv[1]=='film' or len(sys.argv)>3 else None; png(s,sys.argv[2],range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')],'j')
