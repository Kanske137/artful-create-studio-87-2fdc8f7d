"""Scen 3 och 4 i en tagning, 96 bilder: Göran faller i mål, klockan stannar på 19:56, kameran lyfter och eldspåret visar sig vara tavlans bana.
Marken är tavlan i skala 40 m bred: banan ligger exakt där butikens kod ritar den (../tavla/rutt.json)."""
from varld import *
import json
W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',720),('H',1280),('SPP',10))); FPS=24; N=96; S=40.; LINS=31.
Q=json.load(open('/home/claude/film3d/tavla/rutt.json'))['Q']; RU=[Vector(((x-.5)*S,(.5-y)*S*4/3,0)) for x,y in Q]; MÅL=RU[-1]; TH=math.radians(-45.)
s=scen(W,H,FPS,SPP,blur=.45); himmel(s,[(-1,'#7E858C'),(-.02,'#CDD2D5'),(.08,'#D2D7DA'),(.35,'#BCC4CB'),(1,'#A3ADB8')],1.15)
T=lambda h:grå(h,.26,1.); P_=lambda h:grå(h,.12,1.); rnd=random.Random(2)
SET=nod('set',None,MÅL); SET.rotation_euler=(0,0,TH); SM=Matrix.Translation(MÅL)@Matrix.Rotation(TH,4,'Z'); 
def V_(x,y,z=0): return SM@Vector((x,y,z))
T0,T1=.60,.96   # snubblar, landar
G=Trött(); G.rot.parent=SET; CAD=1.55
def göran(f):
    t=(f-1)/FPS; c=t*CAD+.32; ner=st(t,T0,T1); u=min(1,max(0,(t-T0)/(T1-T0))); l,k,fo,z=gång(c,H2,K2,A2,14); s1=math.sin(2*math.pi*c); c1=math.cos(2*math.pi*c); c2=math.cos(4*math.pi*(c-.1)); gå=1-ner
    x=-1.30+1.28*min(t,T0)+(0 if t<T0 else (1.05*u*(1-.12*u))*.80)+.13*st(t,T1,T1+.22); studs=.045*math.exp(-(t-T1)*9)*abs(math.sin((t-T1)*17)) if t>T1 else 0; zz=z*(1-u**1.7)+.112*u**1.7+.10*math.sin(math.pi*u)*(u<1)+studs
    pitch=90*(u**1.35)
    ben=[70*math.sin(math.pi*min(1,max(0,(t-T0-.08)/.62)))*(1 if i==0 else .72)+6 for i in (0,1)]; aw=8*math.sin(t*20)*gå
    a=[];ar=[]
    for i in (0,1):
        q=math.cos(2*math.pi*(c+.5*i)); upp=st(t,T0-.05,T0+.22); a.append(((1,-1)[i]*((9+4*q)*(1-upp)+(24+6*math.sin(t*22+i)*(1-ner))*upp),(24*q+18)*(1-upp)-(158+(0,10)[i])*upp,0)); ar.append((0,-(74-18*q)*(1-upp)-(28-10*i)*upp*(1-.4*ner),0))
    huvp=-24*gå-50*ner+16*(math.exp(-(t-T1)*8)*math.cos((t-T1)*20) if t>T1 else 0)*1; trött=st(t,T1+.1,T1+.5)
    G.håll(f,loc=(x,.02*s1*gå-.10*0,zz),rot=(0,pitch,0),höft=(6*s1*gå,14*gå,-7*c1*gå),rygg=(-10*s1*gå,(12+3*c2)*gå-5*ner,11*c1*gå),huv=(14*math.sin(2*math.pi*(c-.12))*gå+13*trött,huvp,-4*c1*gå),lår=[(0,l[i]*gå+(8-14*i)*ner*0,(6,-6)[i]*ner) for i in (0,1)],knä=[k[i]*gå+ben[i]*ner for i in (0,1)],fot=[fo[i]*gå+52*ner for i in (0,1)],axel=a,armb=ar,lock=(-24-30*st(t,T0-.05,T0+.05)*(1-trött)+34*trött,-30-26*st(t,T0-.05,T0+.05)*(1-trött)+42*trött),bryn=((-19,0,.012+.012*ner*(1-trött)),(19,0,.012+.012*ner*(1-trött))),blick=(0,-4))
    G.min(f,tunga=(16*math.sin(2*math.pi*(c-.22))*gå+25*trött,(-8-13*c2)*gå-62*ner+20*trött),längd=1.12+.1*c2*gå); G.vind(f,t*.3,.3*gå,60*gå+20*ner); return V_(x+(.17*gå+.62*ner),0,zz+.64*gå+.16*ner)
hv={f:göran(f) for f in range(0,N+2)}
svettregn(s,lambda f:hv[min(N+1,max(0,int(f)))],-8,24,56,G.SV,fart=1.15)
# damm när han landar
rv=obj('r',*klot(1,1,1,18,12),mat('damm','#E4E4E6',.98,alfa=.45)); rv.hide_render=True; f0=T1*FPS+1
for i in range(0):   # dammet såg ut som stenar, avstängt
    a=rnd.uniform(0,2*math.pi); r=rnd.uniform(.04,.08); o=bpy.data.objects.new('da',rv.data); s.collection.objects.link(o); b=rnd.uniform(.35,.75); d0=rnd.uniform(0,2)
    for q,k in ((-1,.001),(0,.3),(2,1.),(5,.8),(10,.001)): u=1-math.exp(-max(0,q)/6); nyckel(o,f0+d0+q,loc=V_(.42+(.42+b*u)*math.cos(a),(.20+b*u)*math.sin(a),r*.6+.10*u),skala=(r*k*1.25,r*k*1.25,r*k*.7))
# skylten med klockan
MB=1.30; BZ=1.50; BR=2.0; ÖG=mat('stolpe',P_('#F4F1EA'),.5); 
for sd in (1,-1): obj('stolpe',*kapsel(.055,.055,BZ+.42,18),ÖG,SET,(0,sd*MB,BZ+.42)); obj('fotp',*låda(.42,.42,.07,.02),mat('fotp','#16213E',.6),SET,(0,sd*MB,.035))
obj('balk',*låda(.10,2*MB+.02,.75,.025),mat('balk','#121829',.6),SET,(-.02,0,BZ+.375))
def skärm(namn,fil,w,h,z,x,glöd): o=obj(namn,[(x,-w/2,z-h/2),(x,w/2,z-h/2),(x,w/2,z+h/2),(x,-w/2,z+h/2)],[(0,1,2,3)],bildmat(namn,'/home/claude/film3d/a/'+fil,.5,.2,glöd),SET,uv=[(0,0),(1,0),(1,1),(0,1)],slät=False); return o
KL=[skärm('k'+n,'k%s.png'%n,2.581,.6613,BZ+.375,.036,g) for n,g in (('54',.9),('55',.9),('56b',.5),('56',.9))]
TS=.82
def vilken(t): return 0 if t<.22 else 1 if t<TS else (2 if (t-TS)<.16 or .30<(t-TS)<.44 or .58<(t-TS) else 3)
for f in range(0,N+2):
    v=vilken((f-1)/FPS)
    for i,o in enumerate(KL): o.hide_render=(i!=v); o.keyframe_insert('hide_render',frame=f)
# mållinje i rutor
R1=mat('ruta1','#FFFDF7',.6); R2=mat('ruta2','#1B2033',.6)
for j in range(3):
    for i in range(18): w=2*1.17/18; obj('ru',[(-.27+j*.13-0,-1.17+i*w,.008),(-.27+(j+1)*.13,-1.17+i*w,.008),(-.27+(j+1)*.13,-1.17+(i+1)*w,.008),(-.27+j*.13,-1.17+(i+1)*w,.008)],[(0,1,2,3)],(R1,R2)[(i+j)%2],SET,slät=False)
# konfetti
KO=[mat('ko%d'%i,c,.5,glöd=.15) for i,c in enumerate(('#FC4C02','#FFC233','#2F9E97','#FFFDF7','#3E6FE0','#F0705F'))]; kd=[]
for m in KO: o=obj('ko',[(-.5,-.32,0),(.5,-.32,0),(.5,.32,0),(-.5,.32,0)],[(0,1,2,3)],m,slät=False); o.hide_render=True; kd.append(o.data)
for i in range(130):
    sd=rnd.choice((1,-1)); o=bpy.data.objects.new('kf',rnd.choice(kd)); s.collection.objects.link(o); fs=TS*FPS+1+rnd.uniform(0,7); v=Vector((rnd.uniform(.0,1.5),-sd*rnd.uniform(.2,2.6),rnd.uniform(1.2,3.2))); p=Vector((.05,sd*MB*.96,BZ+.72)); r=rnd.uniform(.035,.060); w=[rnd.uniform(-9,9) for _ in range(3)]; fas=rnd.uniform(0,6); nyckel(o,fs-1,loc=V_(*p),skala=.0001); slut=False
    for j in range(0,46,2):
        q=j/24; e=(1-math.exp(-3.2*q))/3.2; pp=p+v*e*1.5+Vector((.08*math.sin(q*6+fas),.08*math.cos(q*5+fas),-.95*max(0,q-.12)-.3*q)); 
        if pp.z<.02: pp.z=.02; slut=True
        nyckel(o,fs+j,loc=V_(*pp),rot=tuple(a*q for a in w),skala=r)
        if slut: break
# pappan är redan i mål
D=Pappa(P_); B=Vagn(P_); D.rot.parent=SET; DX,DY,DV=-.02,.86,math.radians(-58)
for f in range(0,N+2):
    t=(f-1)/FPS; hopp=.05*abs(math.sin(t*9))*st(t,TS,TS+.15); kn=10-6*(hopp>0.02); z=-min(fotlägen(0,[-kn,-kn],[2*kn,2*kn],[-kn,-kn]))+hopp; D.håll(f,loc=(DX,DY,z),rot=(0,0,math.degrees(DV)),rygg=(3*math.sin(t*9),6,0),huv=(4*math.sin(t*9),6-10*st(t,T0,T0+.1)+24*st(t,T0+.1,T1),0),lår=((0,-kn,0),)*2,knä=(2*kn,)*2,fot=(-kn,)*2,lock=(-64,-64),bryn=((0,0,.018),)*2,blick=(0,-6))
    bas=ryggbas((0,0,z),(0,0,0),(0,0,0),(3*math.sin(t*9),6,0)); kl=.125*abs(math.sin(t*15)); 
    for q,sd in (('v',1),('h',-1)): arm(D,f,bas,q,sd,(.265,sd*(.030+kl),z+.235),(-.2,1.0,-.5))
B.rot.parent=SET; B.rot.location=(.30,1.32,0); B.rot.rotation_euler=(0,0,math.radians(-42)); B.barn.rotation_euler=(0,0,0)
# marken sedd uppifrån: tavlans landskap
GR=mat('gräs',T('#8CBF63'),.95); GR2=mat('gräs2',T('#A5CB6B'),.95); GR3=mat('gräs3',T('#79B062'),.95); ÅK=mat('åker',T('#E5C368'),.95); AS=mat('asfalt',T('#5A6075'),.8); LJ=mat('linje',T('#FFF4DE'),.7); VA=mat('vatten',T('#4FA9CC'),.12,spec=.7); SA=mat('sand',T('#EBD9A8'),.95)
def yta(P,z,m): return obj('yta',[(x,y,z) for x,y in P],[tuple(range(len(P)))],m,slät=False)
yta([(-160,-160),(160,-160),(160,160),(-160,160)],-.03,GR)
def blob(cx,cy,a,b,fr,am,rot=0,n=70): return [(cx+math.cos(rot)*a*r*math.cos(w)-math.sin(rot)*b*r*math.sin(w),cy+math.sin(rot)*a*r*math.cos(w)+math.cos(rot)*b*r*math.sin(w)) for w in [2*math.pi*i/n for i in range(n)] for r in [1+am*math.sin(fr*w+1.3)+am*.6*math.sin((fr+2)*w+.4)]]
ZF=[-.029]
for cx,cy,a,b,m,rt in ((-15,17,8,5,GR2,.3),(15,18,9,6,ÅK,-.2),(17,-14,8,7,GR2,.5),(-17,-3,5,9,ÅK,.1),(2,-24,13,4.5,GR3,.1),(0,24,12,4,GR3,0),(-20,-20,6,5,GR2,.2),(24,2,5,9,GR3,0),(-26,12,6,10,GR3,0),(27,-22,8,8,ÅK,.3),(-28,-16,7,9,ÅK,0),(28,24,9,9,GR2,0)): yta(blob(cx,cy,a,b,3,.10,rt),ZF[0],m); ZF[0]+=.0011
sjö=blob(.4,-4.0,6.6,5.6,3,.11,.4); yta([((x-.4)*1.10+.4,(y+4)*1.10-4) for x,y in sjö],-.012,SA); yta(sjö,-.007,VA)
# vägen längs banan
def jämn(P,steg):
    d=np.r_[0,np.cumsum([math.dist(P[i],P[i+1]) for i in range(len(P)-1)])]; A=np.array([(p[0],p[1]) for p in P]); n=int(d[-1]/steg); q=np.linspace(0,d[-1],n+1); return np.c_[np.interp(q,d,A[:,0]),np.interp(q,d,A[:,1])]
VÄ=jämn(RU,.35); VS=VÄ.copy()
for _ in range(6): VS[1:-1]=(VS[:-2]+VS[1:-1]*2+VS[2:])/4
def band(P,w,z,m,o=0.,i0=0,i1=None):
    P=P[i0:i1]; t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9; n=np.c_[-t[:,1],t[:,0]]; V=[];F=[]
    for p,q in zip(P,n): V+=[(*(p+q*(o+w/2)),z),(*(p+q*(o-w/2)),z)]
    for i in range(len(P)-1): F.append((2*i+1,2*i+3,2*i+2,2*i))
    return obj('band',V,F,m,slät=False)
band(VS,2.5,0,AS); 
for sd in (1,-1): band(VS,.10,.003,LJ,sd*1.17,14,-1)
k0=20
while k0<len(VS)-22: band(VS,.09,.0035,LJ,0,k0,k0+4); k0+=8
yta([tuple(V_(x,y)[:2]) for x,y in blob(1.2,0,3.4,2.4,2,.02)],.0012,AS)
# träd, buskar och stugor
BL=[mat('b1',T('#4E9A57'),.9),mat('b2',T('#3E8656'),.9),mat('b3',T('#7DB04A'),.9),mat('b4',T('#F2A03D'),.9)]; ST=mat('stam',T('#8A5A3A'),.85); kl=klot(1,1,1,16,10); tm=[]
for m in BL: o=obj('k',*kl,m); o.hide_render=True; tm.append(o.data)
so=obj('s',*kapsel(.09,.12,1.),ST); so.hide_render=True; VT_=[tuple(p) for p in VÄ[::3]]; from mathutils import geometry
def fri(x,y,m=2.2):
    if min(math.dist((x,y),p) for p in VT_)<m: return False
    if ((x-.4)/7.6)**2+((y+4)/6.6)**2<1.15: return False
    q=SM.inverted()@Vector((x,y,0)); return not (-3<q.x<8.5 and abs(q.y)<2.9)
def träd(x,y,h,c):
    a=bpy.data.objects.new('st',so.data); s.collection.objects.link(a); a.location=(x,y,h*.55); a.scale=(h*.5,h*.5,h*.6); v=rnd.uniform(0,6)
    for dx,dy,dz,r in ((0,0,.78,.36),(.20,.1,.60,.27),(-.18,-.12,.62,.28)): b=bpy.data.objects.new('kr',tm[c]); s.collection.objects.link(b); b.location=(x+(dx*math.cos(v)-dy*math.sin(v))*h,y+(dx*math.sin(v)+dy*math.cos(v))*h,h*dz); b.scale=(r*h,)*3
TR=[]; n=0
while n<330:
    x,y=rnd.uniform(-34,34),rnd.uniform(-50,50)
    if n%3==0: i=rnd.randrange(len(VÄ)); a=rnd.uniform(0,6.3); x,y=VÄ[i][0]+rnd.uniform(2.3,4.2)*math.cos(a),VÄ[i][1]+rnd.uniform(2.3,4.2)*math.sin(a)
    if not fri(x,y): continue
    träd(x,y,rnd.uniform(1.5,2.9),rnd.choice((0,0,1,1,1,2,3))); n+=1
FA=mat('faluröd',T('#B23A2E'),.88); TA=mat('tak',T('#4A4C5C'),.8); VT=mat('vitsnick',T('#FFF8EC'),.7); GF=mat('glasruta',T('#A9D3E6'),.2)
def stuga(x,y,k,v):
    n=nod('stuga',None,(x,y,0)); n.scale=(k,)*3; n.rotation_euler=(0,0,v); obj('v',*låda(2.4,1.7,1.3,.01,1),FA,n,(0,0,.65),slät=False); obj('g',[(-1.2,-.85,1.3),(-1.2,.85,1.3),(-1.2,0,2.1),(1.2,-.85,1.3),(1.2,.85,1.3),(1.2,0,2.1)],[(0,1,2),(3,5,4),(0,3,4,1)],FA,n,slät=False)
    for sd in (1,-1): obj('t',*låda(2.75,1.27,.08,.01,1),TA,n,(0,sd*.49,1.70),(sd*-.755,0,0),slät=False)
    for hx in (-1.2,1.2):
        for hy in (-.85,.85): obj('h',*låda(.12,.12,1.3,.01,1),VT,n,(hx,hy,.65),slät=False)
    for hx in (-.6,.6): obj('f',*låda(.46,.06,.52,.01,1),VT,n,(hx,-.86,.75),slät=False); obj('f2',*låda(.36,.06,.42,.01,1),GF,n,(hx,-.875,.75),slät=False)
    obj('sk',*låda(.24,.24,.6,.01,1),TA,n,(.5,0,2.1),slät=False)
b1=V_(-9.5,4.6); stuga(b1.x,b1.y,1.15,TH+math.radians(80)); b2=V_(-14,-6.5); stuga(b2.x,b2.y,1.2,TH+math.radians(120))
for x,y,k,v in ((4,14,1.2,.4),(-13,8,1.2,1.2),(14,-1.5,1.2,.2),(5,-19.5,1.2,-.3),(-15.5,-11,1.1,.9),(17,10,1.2,1.5),(-4,21,1.2,.1)): stuga(x,y,k,v)
# eldspåret: banan som en glödande linje, tänds vid målet och springer baklänges runt hela varvet
LG=mat('spår','#FC4C02',.9,glöd=1.0,spec=0.); LG.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0,0,0,1); SK=mat('sken','#FF6A10',.9,glöd=.9,spec=0.,alfa=.42); SK.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0,0,0,1); cu=bpy.data.curves.new('spår','CURVE'); cu.dimensions='3D'; sp=cu.splines.new('POLY'); sp.points.add(len(RU)-1); RB=.0067*S/2
for p,q in zip(sp.points,RU): p.co=(q.x,q.y,0,1)
cu.bevel_depth=RB; cu.bevel_resolution=4; cu.use_fill_caps=True; cu.materials.append(LG); co=bpy.data.objects.new('spår',cu); s.collection.objects.link(co); co.location=(0,0,.03); co.scale=(1,1,.35); cu.bevel_factor_mapping_start='SPLINE'; cu.bevel_factor_mapping_end='SPLINE'; TA0,TA1=1.72,3.22
cu2=cu.copy(); cu2.materials.clear(); cu2.materials.append(SK); cu2.bevel_depth=RB*3.; co2=bpy.data.objects.new('sken',cu2); s.collection.objects.link(co2); co2.scale=(1,1,.03); al=SK.node_tree.nodes['Principled BSDF'].inputs['Alpha']
RL=np.r_[0,np.cumsum([math.dist(RU[i],RU[i+1]) for i in range(len(RU)-1)])]; RA=np.array([(p.x,p.y) for p in RU])
def front(t): u=min(1,max(0,(t-TA0)/(TA1-TA0))); return 1-(u*u*(3-2*u)*.45+u**1.9*.55)
for f in range(0,N+2):
    t=(f-1)/FPS; cu.bevel_factor_start=min(.9999,front(t)); cu.keyframe_insert('bevel_factor_start',frame=f); nyckel(co,f,loc=(0,0,.03 if t>TA0 else -3)); cu2.bevel_factor_start=cu.bevel_factor_start; cu2.keyframe_insert('bevel_factor_start',frame=f); nyckel(co2,f,loc=(0,0,.018 if t>TA0 else -3)); al.default_value=(.34+.14*math.sin(t*31))*(1-st(t,3.3,3.75))*st(t,TA0,TA0+.35); al.keyframe_insert('default_value',frame=f)
# kameran: står still i målet, sveper upp och lägger sig rakt över tavlan
k=kamera(s,LINS); HB=S*1080/860/(2*18/LINS*W/H); TK0,TK1=1.86,3.62; kr=random.Random(4); from scipy.interpolate import CubicSpline
sk=CubicSpline(np.arange(40)*.28,np.array([[kr.uniform(-1,1) for _ in range(3)] for _ in range(40)])); D0=3.55
def kam(f):
    t=(f-1)/FPS; u=min(1,max(0,(t-TK0)/(TK1-TK0))); e=u*u*u*(u*(6*u-15)+10); d=math.exp(math.log(D0)*(1-e)+math.log(HB)*e); w=(d-D0)/(HB-D0); el=math.radians(1.5+88.5*(1-(1-min(1,e/.62))**2.0)); az=TH*(1-e)+math.radians(-90)*e
    sj=V_(.30*e**.3,.16*(1-e),1.02*(1-min(1,e*2.2))); m=sj*(1-w); q=sk(t)*.010*(1-e); sm=.05*math.exp(-(t-T1)*8)*math.sin((t-T1)*60) if t>T1 else 0
    r=Vector((-math.sin(az),math.cos(az),0)); z=Vector((math.cos(el)*math.cos(az),math.cos(el)*math.sin(az),math.sin(el))); y=z.cross(r); p=m+z*d+Vector(q)+Vector((0,0,sm)); return p,r,y,z
def hörn(f):
    p,r,y,z=kam(f); ut=[]
    for X,Y in ((-S/2,S*2/3),(S/2,S*2/3),(S/2,-S*2/3),(-S/2,-S*2/3)):
        v=Vector((X,Y,.03))-p; dz=-v.dot(z); ut.append((540+v.dot(r)/dz*LINS/36*1920,960-v.dot(y)/dz*LINS/36*1920) if dz>.1 else None)
    return ut
# lågor i spårets framkant, växer med kamerans höjd
FL=[mat('e1','#FFD23F',.5,glöd=2.4),mat('e2','#FF8412',.5,glöd=1.9),mat('e3','#F53A00',.5,glöd=1.6)]; fv,ff=klot(1,1,1,14,12); fv=[(x*(1-.62*max(0,z)**1.3),y*(1-.62*max(0,z)**1.3),z*(1. if z<0 else 1.9)) for x,y,z in fv]; fm=[]
for m in FL: o=obj('fl',fv,ff,m); o.hide_render=True; fm.append(o.data)
for f in range(int(TA0*FPS)+1,int(TA1*FPS)+3):
    for j in range(9):
        fs=f+j/9; t=(fs-1)/FPS; L=front(t)*RL[-1]; x,y=np.interp(L,RL,RA[:,0]),np.interp(L,RL,RA[:,1]); h=kam(min(N,fs+2))[0].z; r=rnd.uniform(.05,.10)*(1+h*.085); o=bpy.data.objects.new('eld',rnd.choice(fm)); s.collection.objects.link(o); o.rotation_euler=(rnd.uniform(-.5,.5),rnd.uniform(-.5,.5),0); ln=rnd.uniform(6,12); p=(x+rnd.uniform(-1,1)*r*1.1,y+rnd.uniform(-1,1)*r*1.1,.05)
        for q,kk in ((-1,.001),(0,.001),(ln*.22,1),(ln*.6,.7),(ln,.001)): nyckel(o,fs+q,loc=(p[0],p[1],p[2]+r*.12*max(0,q)),skala=(r*kk,r*kk,r*1.5*kk))
# ljus: mulet i målet, solen kommer fram när spåret tänds
so=ljus(s,'SUN','sol',2.0,'#E8EEF4',rot=(math.radians(36),0,TH+math.radians(65)),vinkel=.6); fy=ljus(s,'AREA','fyll',74,'#F2F6FA',V_(3.4,-1.5,1.5),V_(-.4,.1,.7),storlek=2.6); ka=ljus(s,'AREA','kant',24,'#DDE8F2',V_(-1.9,1.2,2.6),V_(0,.0,.8),storlek=1.2)
for f in range(0,N+2):
    t=(f-1)/FPS; u=st(t,1.8,2.9); so.data.energy=2.0+2.3*u; so.data.color=tuple(a*(1-u)+b*u for a,b in zip(lin('#E8EEF4'),lin('#FFE3BC'))); so.data.angle=.6-.52*u
    for p in ('energy','color','angle'): so.data.keyframe_insert(p,frame=f)
    p,r,y,z=kam(f); q=Matrix((r,y,z)).transposed().to_quaternion(); k.rotation_mode='QUATERNION'
    if k.get('_q') is not None and Quaternion(k['_q']).dot(q)<0: q=-q
    k['_q']=list(q); k.location=p; k.rotation_quaternion=q; k.keyframe_insert('location',frame=f); k.keyframe_insert('rotation_quaternion',frame=f)
linjär(); s.frame_start,s.frame_end=1,N
json.dump({f:hörn(f) for f in range(1,N+1)},open('/home/claude/film3d/a/horn-mal.json','w'))
if __name__=='__main__':
    b=range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]; rendera(s,sys.argv[2],b,'m')
