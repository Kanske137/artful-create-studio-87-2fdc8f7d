"""Scen 2: Hur det ser ut. Samma väg i grått ljus, 84 bilder."""
from varld import *
W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',720),('H',1280),('SPP',10))); FPS=24; N=84; V0=1.25
s=scen(W,H,FPS,SPP,blur=.45); himmel(s,[(-1,'#6B7078'),(-.02,'#CDD2D5'),(.08,'#D2D7DA'),(.35,'#BCC4CB'),(1,'#A3ADB8')],1.22)
T=lambda h:grå(h,.52,1.02); P=lambda h:grå(h,.16,1.0)
G=Trött(); rnd=random.Random(2)
CAD=1.5
def göran(f):
    t=(f-1)/FPS; c=t*CAD+.05; X=V0*t; l,k,fo,z=gång(c,H2,K2,A2,12); s1=math.sin(2*math.pi*c); c1=math.cos(2*math.pi*c); c2=math.cos(4*math.pi*(c-.1)); z+=.012*max(0,-c2); se=st(t,1.05,1.35)*(1-st(t,2.75,3.1))
    höft=(5*s1,12,-7*c1); rygg=(-9*s1,10+3*c2,11*c1); huv=(13*math.sin(2*math.pi*(c-.12))+5,-25-5*c2,-4*c1+27*se)
    a=[];ar=[]
    for i in (0,1): q=math.cos(2*math.pi*(c+.5*i)); a.append(((1,-1)[i]*(9+4*q),24*q+18,0)); ar.append((0,-(74-18*q),0))
    G.håll(f,loc=(X,.02*s1,z),höft=höft,rygg=rygg,huv=huv,lår=[(0,v,0) for v in l],knä=k,fot=fo,axel=a,armb=ar,lock=(-24-16*se,-30-16*se),bryn=((-19,0,.012+.006*se),(19,0,.012+.006*se)),blick=(13*se,2-8*(1-se)))
    G.min(f,tunga=(16*math.sin(2*math.pi*(c-.22)),-8-13*math.cos(4*math.pi*(c-.2))),längd=1.12+.12*math.cos(4*math.pi*(c-.2))); nyckel(G.gap,f,skala=(1,1,1)); G.vind(f,t*.3,.35,60); return (X+.17,0,z+.64)
hv={f:göran(f) for f in range(0,N+2)}
svettregn(s,lambda f:hv[min(N+1,max(0,int(f)))],-8,N,120,G.SV)
# pappan med vagnen
D=Pappa(P); B=Vagn(P); [n.scale.__setitem__(slice(None),(1,1,1)) for n in D.H.values()]
def rel(t):
    P_=[(-.2,-3.5),(.0,-3.05),(1.0,-.72),(1.35,-.30),(1.9,-.12),(2.3,.10),(2.75,.62),(3.2,1.45),(3.7,2.5)]
    from scipy.interpolate import PchipInterpolator
    rel.k=getattr(rel,'k',None) or PchipInterpolator(*zip(*P_)); return float(rel.k(t))
YD=.93
for f in range(0,N+2):
    t=(f-1)/FPS; c=t*1.62+.3; X=V0*t+rel(t); l,k,fo,z=gång(c,H3,K3,A3,5); s1=math.sin(2*math.pi*c); c1=math.cos(2*math.pi*c); c2=math.cos(4*math.pi*(c-.1)); z+=.022*max(0,-c2); ti=st(t,.95,1.25)*(1-st(t,2.45,2.8)); vi=st(t,1.0,1.25)*(1-st(t,2.35,2.65))
    höft=(3*s1,5,-6*c1); rygg=(-3*s1,2,6*c1-8*ti); D.håll(f,loc=(X,YD,z),höft=höft,rygg=rygg,huv=(-5*ti+3*math.sin(t*9)*vi,-7,-46*ti),lår=[(0,v,0) for v in l],knä=k,fot=fo,axel=((14,0,0),(-14,-30*c1+8,0)),armb=((0,-70,0),(0,-85,0)),lock=(-62,-62),bryn=((0,0,.012+.010*vi),(0,0,.012+.010*vi)),blick=(-14*ti,0)); D.vind(f,t,0)
    B.rull(f,X+.235,.004*abs(math.sin(t*17)),YD); bas=ryggbas((X,YD,z),(0,0,0),höft,rygg); arm(D,f,bas,'v',1,(X+.215,YD+.10,.725))
    w=math.sin((t-1.0)*15); axel=bas@Vector((.004,-.158,.318)); mål=Vector((X+.06-.12*(1-vi)+.10*c1*(1-vi),YD-.30-.02*vi+(.11*w)*vi+.09*(1-vi),(z+.60)*vi+(z+.12)*(1-vi))); arm(D,f,bas,'h',-1,mål,(-.3,.9,-.6))
# vägen
GR=mat('gräs',T('#7FA85E'),.95); AS=mat('asfalt',T('#565B6C'),.62,spec=.5); LJ=mat('linje',T('#FFF4DE'),.7); ST=mat('stam',T('#7A5540'),.85); BL=[mat('b1',T('#4E8A57'),.9),mat('b2',T('#3E7656'),.9),mat('b3',T('#76994E'),.9),mat('b4',T('#C98F45'),.9)]
def plan(x0,x1,y0,y1,z,m): return obj('p',[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)],m,slät=False)
plan(-200,200,-300,300,-.02,GR); plan(-140,60,-1.15,2.35,0,AS); plan(-140,60,-1.30,-1.15,.004,LJ); plan(-140,60,2.35,2.50,.004,LJ)
for i in range(-50,20): plan(i*2.2,i*2.2+1.1,.50,.59,.004,LJ)
PO=mat('pöl','#A9B4BE',.03,spec=.9)
for x,y,a,b in ((-1.6,-.55,.42,.20),(2.1,1.75,.55,.24),(-4.4,1.5,.7,.3),(.9,-.72,.30,.13),(-7.5,-.3,.9,.36)): V,Fc=ringar([((x,y,.003),a,b,2.3),((x,y,.005),a*.97,b*.96,2.3)],40); obj('pöl',V,Fc,PO)
kl=klot(1,1,1,20,14); tm=[]
for m in BL: o=obj('k',*kl,m); o.hide_render=True; tm.append(o.data)
V,Fc=kapsel(.09,.12,1.); so=obj('s',V,Fc,ST); so.hide_render=True
def träd(x,y,h,c):
    a=bpy.data.objects.new('st',so.data); s.collection.objects.link(a); a.location=(x,y,h*.55); a.scale=(h*.5,h*.5,h*.6)
    for dx,dy,dz,r in ((0,0,.78,.36),(.20,.1,.60,.27),(-.18,-.12,.62,.28)): b=bpy.data.objects.new('kr',tm[c]); s.collection.objects.link(b); b.location=(x+dx*h,y+dy*h,h*dz); b.scale=(r*h,)*3
for i in range(54): sd=1 if i%4 else -1; y=.6+sd*rnd.uniform(3.4,11); träd(5-i*1.5+rnd.uniform(-.6,.6),y,rnd.uniform(1.5,3.1),rnd.choice((0,0,1,1,2,3)))
for i in range(34): b=bpy.data.objects.new('bu',tm[rnd.choice((0,1,2))]); s.collection.objects.link(b); r=rnd.uniform(.18,.42); b.location=(4-i*2.0,rnd.choice((-1,1))*rnd.uniform(2.1,3.0)+.6,r*.35); b.scale=(r*1.3,r*1.1,r*.8)
FA=mat('faluröd',T('#A8433A'),.9); TA=mat('tak',T('#4A4C5C'),.8); VT=mat('vitsnick',T('#FFF8EC'),.7); GF=mat('glasruta',T('#A9C3D6'),.2)
def stuga(x,y,k):
    n=nod('stuga',None,(x,y,0)); n.scale=(k,)*3; n.rotation_euler=(0,0,rnd.uniform(-.3,.3)); obj('v',*låda(2.4,1.7,1.3,.01,1),FA,n,(0,0,.65),slät=False); obj('g',[(-1.2,-.85,1.3),(-1.2,.85,1.3),(-1.2,0,2.1),(1.2,-.85,1.3),(1.2,.85,1.3),(1.2,0,2.1)],[(0,1,2),(3,5,4),(0,3,4,1)],FA,n,slät=False)
    for sd in (1,-1): obj('t',*låda(2.75,1.27,.08,.01,1),TA,n,(0,sd*.49,1.70),(sd*-.755,0,0),slät=False)
    for hx in (-1.2,1.2):
        for hy in (-.85,.85): obj('h',*låda(.12,.12,1.3,.01,1),VT,n,(hx,hy,.65),slät=False)
    for hx in (-.6,.6): obj('f',*låda(.46,.06,.52,.01,1),VT,n,(hx,-.86,.75),slät=False); obj('f2',*låda(.36,.06,.42,.01,1),GF,n,(hx,-.875,.75),slät=False)
    obj('d',*låda(.36,.06,.8,.01,1),VT,n,(0,-.86,.4),slät=False); obj('sk',*låda(.24,.24,.6,.01,1),TA,n,(.5,0,2.1),slät=False)
for x,y,k in ((-10,7.4,1.25),(-24,9,1.3),(-17,-9,1.2)): stuga(x,y,k)
HI=[mat('h1',T('#7FA87E'),.95),mat('h2',T('#7A9C98'),.95),mat('h3',T('#9FB0B4'),.95)]
for i in range(18): a=rnd.uniform(-170,-60); r=rnd.uniform(14,28); o=obj('hk',*kl,HI[i%3],None,(a,rnd.uniform(-70,90),-r*.35)); o.scale=(r,r*1.6,r*.75)
# ljus: mulet, mjukt
ljus(s,'SUN','sol',1.9,'#E8EEF4',rot=(math.radians(38),0,math.radians(20)),vinkel=1.2); R_=nod('ljusrigg'); fy=ljus(s,'AREA','fyll',34,'#F2F6FA',(2.8,-1.6,2.0),(0,.3,.8),storlek=2.4); fy.parent=R_; ka=ljus(s,'AREA','kant',20,'#DDE8F2',(-1.6,1.6,1.9),(0,.2,.9),storlek=1.2); ka.parent=R_
k=kamera(s,31); kr=random.Random(4); sk=[(kr.uniform(-1,1),kr.uniform(-1,1),kr.uniform(-1,1)) for _ in range(40)]
from scipy.interpolate import CubicSpline
sk=CubicSpline(np.arange(40)*.28,np.array(sk))
for f in range(0,N+2):
    t=(f-1)/FPS; X=V0*t; nyckel(R_,f,loc=(X,0,0)); q=sk(t)*.010; u=st(t,0,3.4); sikta(k,(X+2.62-.10*u+q[0],-.66+.04*u+q[1],.62+q[2]),(X+.0,.27+.05*u,.86),f)
linjär(); s.frame_start,s.frame_end=1,N
if __name__=='__main__':
    b=range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]; rendera(s,sys.argv[2],b,'v')
