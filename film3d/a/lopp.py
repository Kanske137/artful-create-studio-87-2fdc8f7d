import sys, os; sys.path.insert(0,'/home/claude/film3d'); sys.path.insert(0,'/home/claude/film3d/a')
from figur3d import *
W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',720),('H',1280),('SPP',14))); FPS=24; N=70; V0=22.
HOFT=periodisk([[0,34],[.1,22],[.16,8],[.25,-16],[.33,-32],[.42,-28],[.55,6],[.68,50],[.78,68],[.9,52]]); KNA=periodisk([[0,16],[.08,34],[.16,42],[.25,30],[.33,14],[.42,56],[.52,108],[.6,126],[.7,108],[.8,66],[.9,26]]); ANK=periodisk([[0,8],[.16,20],[.25,6],[.33,-32],[.42,-26],[.6,-8],[.8,6]])
st=lambda t,a,b:(lambda u:u*u*(3-2*u))(min(1,max(0,(t-a)/(b-a))))
s=scen(W,H,FPS,SPP,blur=.55); himmel(s,[(-1,'#7E8AA6'),(-.02,'#FFD9B0'),(.06,'#FFDDB5'),(.22,'#F9D9C4'),(.5,'#9CC9EE'),(1,'#5C9ADB')],1.0)
F=Figur(); rnd=random.Random(2)
def springsteg(f):
    t=(f-1)/FPS; c=t*4.02+.1; X=V0*t; b=.030*math.cos(4*math.pi*(c+.09)); tit=st(t,1.05,1.3)*(1-st(t,1.85,2.1)); tit2=st(t,2.15,2.35)*(1-st(t,2.75,2.95))
    l=[];k=[];fo=[];a=[];ar=[]
    for i in (0,1):
        p=c+.5*i; l.append((0,-float(HOFT(p%1))*1.12-10,0)); k.append(float(KNA(p%1))); fo.append(-float(ANK(p%1))); q=math.cos(2*math.pi*(p)); a.append(((1,-1)[i]*(16+7*q),62*q+10,0)); ar.append((0,-(100-20*q),0))
    F.håll(f,loc=(X,0,.565+b),höft=(5*math.sin(2*math.pi*c),13,-11*math.cos(2*math.pi*c)),rygg=(0,14,20*math.cos(2*math.pi*c)),huv=(-6*tit,-26+6*tit,-30*tit+34*tit2*0-8*math.cos(2*math.pi*c)),lår=l,knä=k,fot=fo,axel=a,armb=ar,lock=(-60+16*tit,-60+22*tit) ,bryn=((-10*(1-tit),0,-.002+.012*tit),(10*(1-tit)+8*tit,0,-.002+.022*tit)),blick=(-6*tit+20*tit2,0)); F.vind(f,t,1.1); return X
FÖRE=16   # bilder före start, till loopen i slutet av filmen
Xs={f:springsteg(f) for f in range(-FÖRE,N+2)}
# marken
GR=mat('gräs','#86B85A',.9); GR2=mat('gräs2','#6FA64E',.9); AS=mat('asfalt','#4A4F6A',.85); LJ=mat('linje','#FFF4DE',.7); ST=mat('stam','#8A5A3A',.8); BL=[mat('b1','#4E9A57',.85),mat('b2','#3E8656',.85),mat('b3','#7DB04A',.85),mat('b4','#F2A03D',.85)]
def plan(x0,x1,y0,y1,z,m): return obj('p',[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)],m,slät=False)
plan(-200,400,-300,300,-.02,GR); plan(-120,260,-1.15,2.35,0,AS); plan(-120,260,-1.30,-1.15,.004,LJ); plan(-120,260,2.35,2.50,.004,LJ)
for i in range(-30,110): plan(i*2.2,i*2.2+1.1,.80,.90,.004,LJ)
kl=klot(1,1,1,20,14); tm=[]
for m in BL: o=obj('k',*kl,m); o.hide_render=True; tm.append(o.data)
V,Fc=kapsel(.09,.12,1.); so=obj('s',V,Fc,ST); so.hide_render=True
def träd(x,y,h,c):
    a=bpy.data.objects.new('st',so.data); s.collection.objects.link(a); a.location=(x,y,h*.55); a.scale=(h*.5,h*.5,h*.6)
    for dx,dy,dz,r in ((0,0,.78,.36),(.20,.1,.60,.27),(-.18,-.12,.62,.28)): b=bpy.data.objects.new('kr',tm[c]); s.collection.objects.link(b); b.location=(x+dx*h,y+dy*h,h*dz); b.scale=(r*h,)*3
for i in range(74): sd=1 if i%4 else -1; y=.6+sd*rnd.uniform(3.4,11); träd(-22+i*1.7+rnd.uniform(-.6,.6),y,rnd.uniform(1.5,3.1),rnd.choice((0,0,1,1,2,3)))
for i in range(46): b=bpy.data.objects.new('bu',tm[rnd.choice((0,1,2))]); s.collection.objects.link(b); r=rnd.uniform(.18,.42); b.location=(-20+i*2.4,rnd.choice((-1,1))*rnd.uniform(2.0,3.0)+.6,r*.35); b.scale=(r*1.3,r*1.1,r*.8)
# röda stugor
FA=mat('faluröd','#B23A2E',.85); TA=mat('tak','#4A4C5C',.8); VT=mat('vitsnick','#FFF8EC',.7); GF=mat('glasruta','#A9D3E6',.2)
def stuga(x,y,k):
    n=nod('stuga',None,(x,y,0)); n.scale=(k,)*3; n.rotation_euler=(0,0,rnd.uniform(-.3,.3)); obj('v',*låda(2.4,1.7,1.3,.01,1),FA,n,(0,0,.65),slät=False); obj('g',[(-1.2,-.85,1.3),(-1.2,.85,1.3),(-1.2,0,2.1),(1.2,-.85,1.3),(1.2,.85,1.3),(1.2,0,2.1)],[(0,1,2),(3,5,4),(0,3,4,1)],FA,n,slät=False)
    for sd in (1,-1): obj('t',*låda(2.75,1.27,.08,.01,1),TA,n,(0,sd*.49,1.70),(sd*-.755,0,0),slät=False)
    for hx in (-1.2,1.2):
        for hy in (-.85,.85): obj('h',*låda(.12,.12,1.3,.01,1),VT,n,(hx,hy,.65),slät=False)
    for hx in (-.6,.6): obj('f',*låda(.46,.06,.52,.01,1),VT,n,(hx,-.86,.75),slät=False); obj('f2',*låda(.36,.06,.42,.01,1),GF,n,(hx,-.875,.75),slät=False)
    obj('d',*låda(.36,.06,.8,.01,1),VT,n,(0,-.86,.4),slät=False); obj('sk',*låda(.24,.24,.6,.01,1),TA,n,(.5,0,2.1),slät=False)
for x,y,k in ((2,9.5,1.2),(17,11,1.3),(33,8.6,1.1),(50,10,1.3),(66,9,1.2),(-12,10,1.3)): stuga(x,y,k)
HI=[mat('h1','#7FB86E',.9),mat('h2','#6CA98A',.9),mat('h3','#8FB9B4',.95)]
for i in range(26): a=rnd.uniform(-60,220); r=rnd.uniform(16,34); o=obj('hk',*kl,HI[i%3],None,(a,rnd.uniform(46,110),-r*.35)); o.scale=(r*1.6,r,r*.75)
MO=mat('moln','#FFFFFF',.9,glöd=.35)
for i in range(16):
    x,y,z=rnd.uniform(-90,170),rnd.uniform(60,140),rnd.uniform(26,60); 
    for j in range(5): o=obj('mo',*kl,MO,None,(x+(j-2)*4.6+rnd.uniform(-1,1),y+rnd.uniform(-2,2),z+rnd.uniform(-1,1.5))); r=rnd.uniform(2.6,4.8)*(1.2-.25*abs(j-2)); o.scale=(r*1.25,r,r*.85)
# eld och rök
FL=[mat('e1','#FFD23F',.5,glöd=2.6),mat('e2','#FF8412',.5,glöd=2.0),mat('e3','#F53A00',.5,glöd=1.7)]; RO=mat('rök','#FFF3E2',.95)
fv,ff=klot(1,1,1,14,12); fv=[(x*(1-.62*max(0,z)**1.3),y*(1-.62*max(0,z)**1.3),z*(1.0 if z<0 else 1.9)) for x,y,z in fv]; fm=[]
for m in FL: o=obj('fl',fv,ff,m); o.hide_render=True; fm.append(o.data)
rv=obj('r',*klot(1,1,1,18,12),RO); rv.hide_render=True
def liv(o,f0,ln,topp,loc,stig,dr):
    for q,k in ((-1,0.001),(0,.001),(max(1,ln*.22),1),(ln*.6,.72),(ln,.001)): f=f0+q; nyckel(o,f,loc=(loc[0]-dr*max(0,q),loc[1],loc[2]+stig*max(0,q)),skala=tuple(topp[i]*k for i in range(3)))
for f in range(-16,N+1):
    for j in range(6):
        ff0=f+j/6; X=V0*(ff0-1)/FPS-.02; sd=rnd.choice((-1,1)); r=rnd.uniform(.06,.15); o=bpy.data.objects.new('eld',fm[rnd.choice((0,1,1,2,2))]); s.collection.objects.link(o); o.rotation_euler=(rnd.uniform(-.3,.3),rnd.uniform(-.9,-.3),0); liv(o,ff0,rnd.uniform(8,15),(r,r*.9,r*rnd.uniform(1.1,2.0)),(X,sd*.10+rnd.uniform(-.07,.07),.04),.004,-.02)
    for j in range(2):
        ff0=f+j/2; X=V0*(ff0-1)/FPS-.6; r=rnd.uniform(.16,.36); o=bpy.data.objects.new('rök',rv.data); s.collection.objects.link(o); liv(o,ff0,rnd.uniform(20,30),(r,r,r),(X,rnd.choice((-1,1))*rnd.uniform(.12,.50),.10+r*.5),.018,-.05)
# samma eld och rök för bilderna före start, med egen slump så att resten av scenen inte ändras
r2=random.Random(77)
for f in range(-16-FÖRE,-16):
    for j in range(6):
        ff0=f+j/6; X=V0*(ff0-1)/FPS-.02; sd=r2.choice((-1,1)); r=r2.uniform(.06,.15); o=bpy.data.objects.new('eld',fm[r2.choice((0,1,1,2,2))]); s.collection.objects.link(o); o.rotation_euler=(r2.uniform(-.3,.3),r2.uniform(-.9,-.3),0); liv(o,ff0,r2.uniform(8,15),(r,r*.9,r*r2.uniform(1.1,2.0)),(X,sd*.10+r2.uniform(-.07,.07),.04),.004,-.02)
    for j in range(2):
        ff0=f+j/2; X=V0*(ff0-1)/FPS-.6; r=r2.uniform(.16,.36); o=bpy.data.objects.new('rök',rv.data); s.collection.objects.link(o); liv(o,ff0,r2.uniform(20,30),(r,r,r),(X,r2.choice((-1,1))*r2.uniform(.12,.50),.10+r*.5),.018,-.05)
for i in range(16): sd=1 if i%4 else -1; träd(-24-i*1.7+r2.uniform(-.6,.6),.6+sd*r2.uniform(3.4,11),r2.uniform(1.5,3.1),r2.choice((0,0,1,1,2,3)))
SL=mat('streck','#FFFFFF',.5,glöd=2.2)
for i in range(18): o=obj('sl',*rör([(-r2.uniform(.3,.9),0,0),(r2.uniform(.3,.9),0,0)],[.0032,.0032],6),SL,None,(r2.uniform(-20,-4),r2.uniform(.7,3.2),r2.uniform(.25,1.9)))
for i in range(90): o=obj('sl',*rör([(-rnd.uniform(.3,.9),0,0),(rnd.uniform(.3,.9),0,0)],[.0032,.0032],6),SL,None,(rnd.uniform(-4,80),rnd.uniform(.7,3.2),rnd.uniform(.25,1.9)))
# bilen
B=nod('bil'); BM=mat('billack','#27A3A0',.25,coat=.9); DK=mat('däck','#1B2033',.7); KR=mat('krom','#E9EDF2',.2,metall=.8); SI=mat('sits','#F7E3C4',.7)
V,Fc=ringar([((0,0,.17),.76,.33,3.2),((0,0,.20),.80,.36,3.2),((0,0,.32),.81,.37,3.2),((0,0,.40),.79,.36,3.2),((0,0,.44),.72,.32,3.2)],48); obj('kaross',V,Fc,BM,B,sub=1); V,Fc=ringar([((-.14,0,.42),.34,.27,3),((-.14,0,.452),.33,.26,3)],36); obj('hål',V,Fc,DK,B); obj('säte',*låda(.10,.44,.26,.04),SI,B,(-.40,0,.50),(0,-.2,0)); obj('ruta',*låda(.02,.54,.20,.008),GF,B,(.17,0,.54),(0,-.5,0))
for x in (-.48,.50):
    for sd in (-1,1):
        h=nod('hjul',B,(x,sd*.33,.155)); obj('dä',*[(lambda V,F:([(a,c,b) for a,b,c in V],F))(*ringar([((0,0,-.06),.13,.13,2),((0,0,-.05),.155,.155,2),((0,0,.05),.155,.155,2),((0,0,.06),.13,.13,2)],28))][0],DK,h); obj('na',*klot(.075,.018,.075,18,8),KR,h,(0,sd*.055,0)); 
for sd in (-1,1): obj('lj',*klot(.03,.055,.055,16,10),mat('lykta','#FFF2C0',.3,glöd=2),B,(.775,sd*.22,.34)); obj('lj2',*klot(.02,.05,.03,14,8),mat('baklykta','#F0344A',.3,glöd=1.5),B,(-.785,sd*.22,.35))
obj('stöt',*låda(.05,.62,.06,.02),KR,B,(.80,0,.22)); obj('stöt',*låda(.05,.62,.06,.02),KR,B,(-.80,0,.22))
D=nod('förare',B,(-.20,-.02,.60)); HD=mat('hud2','#C98A62',.5,sss=.1); obj('hv',*klot(.12,.12,.14,28,18,2.2),HD,D,(0,0,.10)); obj('kr',*klot(.13,.17,.13,24,14),mat('tröja','#F7B53C',.7),D,(-.02,0,-.10)); obj('nä',*klot(.03,.026,.026,14,10),HD,D,(.125,0,.085))
for sd in (-1,1): e=nod('e',D,(.085,sd*.05,.135)); obj('v',*klot(.036,.040,.048,20,12),mat('öga','#FFFFFF',.12,coat=.6),e); s_p=obj('p',*klot(.009,.013,.013,12,8),mat('svart','#101525'),e,(.030,-.012,0))
obj('mun',*klot(.02,.030,.040,16,10),mat('munröd','#8A1F2C'),D,(.108,0,.015)); HT=nod('hatt',D,(-.02,0,.25)); HM=mat('hatt','#6B3E8E',.7); obj('b',*ringar([((0,0,0),.17,.17,2),((0,0,.018),.17,.17,2)],28),HM,HT); obj('k',*ringar([((0,0,0),.11,.10,2.2),((0,0,.09),.10,.09,2.2),((0,0,.12),.07,.06,2.2)],24),HM,HT)
def rel(t,a,b,x0,x1): return x0+(x1-x0)*(t-a)/(b-a)
for f in range(-FÖRE,N+2):
    t=(f-1)/FPS; x=V0*t+rel(t,.45,1.75,3.2,-8.5); nyckel(B,f,loc=(x,1.62,.012*math.sin(t*50)),rot=(0,.012*math.sin(t*41),0)); u=max(0,t-1.0); nyckel(HT,f,loc=(-.02-1.9*u,.25*u,.25+.9*u-1.0*u*u),rot=(.0,-6*u,2*u)); nyckel(D,f,rot=(0,-.05,-math.radians(20+55*st(t,.8,1.4))*1))
# raketen
Ra=nod('raket'); RV=mat('rvit','#FFF8EC',.35,coat=.6); RR=mat('rröd','#E8413A',.35,coat=.6); vr=lambda VF:([(z,y,x) for x,y,z in VF[0]],[tuple(reversed(q)) for q in VF[1]])
obj('kropp',*vr(ringar([((0,0,z),r,r,2) for z,r in [(-.62,.13),(-.60,.15),(-.3,.20),(.05,.215),(.32,.19),(.42,.168)]],36)),RV,Ra); obj('nos',*vr(ringar([((0,0,z),r,r,2) for z,r in [(.42,.170),(.44,.166),(.58,.125),(.70,.07),(.77,.025),(.785,.004)]],36)),RR,Ra); obj('ring',*vr(ringar([((0,0,z),r,r,2) for z,r in [(-.66,.12),(-.65,.145),(-.59,.155),(-.58,.13)]],30)),mat('krom','#E9EDF2'),Ra)
for i in range(4): a=i*math.pi/2+math.pi/4; o=obj('fena',*låda(.30,.028,.24,.012),RR,Ra,(-.50,.22*math.sin(a)*-1,.22*math.cos(a)),(a,.5,0))
G=nod('fönster',Ra,(.12,-.205,.03)); G.rotation_euler=(0,0,0); obj('gr',*[(lambda V,F:([(a,c,b) for a,b,c in V],F))(*ringar([((0,0,-.02),.10,.10,2),((0,0,.02),.095,.095,2)],28))][0],mat('krom','#E9EDF2'),G); obj('gl',*klot(.078,.02,.078,24,12),GF,G,(0,-.012,0)); obj('hu',*klot(.050,.016,.054,20,12),HD,G,(0,-.024,-.008))
for sd in (-1,1): obj('ö',*klot(.015,.008,.019,14,8),mat('öga','#FFFFFF'),G,(sd*.019,-.040,.006)); obj('p',*klot(.006,.005,.006,10,6),mat('svart','#101525'),G,(sd*.019-.004,-.047,.004))
obj('mu',*klot(.010,.006,.014,12,8),mat('munröd','#8A1F2C'),G,(0,-.040,-.030)); fl=[]
for m,k in ((FL[2],1.),(FL[1],.72),(FL[0],.46)): o=obj('rf',*vr(ringar([((0,0,-z),r*k,r*k,2) for z,r in [(0,.10),(.08,.125),(.25,.10),(.45,.05),(.62,.006)]],20)),m,Ra,(-.64,0,0)); fl.append(o)
for f in range(-FÖRE,N+2):
    t=(f-1)/FPS; x=V0*t+rel(t,1.6,2.85,3.4,-9); nyckel(Ra,f,loc=(x,1.30,1.42+.03*math.sin(t*23)),rot=(.25*math.sin(t*9)*.4,-.06+.03*math.sin(t*31),.02*math.sin(t*17)))
    for i,o in enumerate(fl): nyckel(o,f,skala=(1+.35*math.sin(t*90+i),1,1))
# ljus
ljus(s,'SUN','sol',4.2,'#FFD3A0',rot=(math.radians(52),0,math.radians(-38)),vinkel=.05)
KR_=nod('ljusrigg'); fy=ljus(s,'AREA','fyll',60,'#FFF1E0',(2.4,-2.2,1.6),(0,0,.8),storlek=2.2); fy.parent=KR_; ka=ljus(s,'AREA','kant',70,'#FFB070',(-1.7,1.5,1.7),(0,0,.9),storlek=.9); ka.parent=KR_
k=kamera(s,27); kr=random.Random(9); sk=[(kr.uniform(-1,1),kr.uniform(-1,1),kr.uniform(-1,1)) for _ in range(N+4)]
for f in range(-FÖRE,N+2):
    t=(f-1)/FPS; X=V0*t; nyckel(KR_,f,loc=(X,0,0)); a=.010*(1+1.5*(st(t,.9,1.05)-st(t,1.2,1.5))+2.*(st(t,2.0,2.2)-st(t,2.4,2.7))); q=sk[f]; u=st(t,0,3.1); sikta(k,(X+2.02-.08*u+a*q[0],-1.06+.14*u+a*q[1],.50-.06*u+a*q[2]),(X+.02,.06,.93),f)
linjär(); s.frame_start,s.frame_end=1,N
if __name__=='__main__':
    b=range(-13,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]; rendera(s,sys.argv[2],b,'l')
