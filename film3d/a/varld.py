"""Gemensamt för de nya scenerna: grå färger, gång med fötterna i marken, pappan med barnvagnen, trötta Göran."""
import sys, os; sys.path.insert(0,'/home/claude/film3d'); sys.path.insert(0,'/home/claude/film3d/a')
import colorsys
from figur3d import *
st=lambda t,a,b:(lambda u:u*u*(3-2*u))(min(1,max(0,(t-a)/(b-a))))
def grå(h,m=.5,v=.9):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]; l=.3*r+.59*g+.11*b; t=(.96,1.,1.05); return '#'+''.join('%02X'%int(255*min(1,max(0,(c*(1-m)+l*k*m)*v))) for c,k in zip((r,g,b),t))
# gång: trött lunk och pigg jogg
H2=periodisk([[0,20],[.1,16],[.2,4],[.3,-8],[.4,-18],[.5,-14],[.62,6],[.75,22],[.88,24]]); K2=periodisk([[0,14],[.1,24],[.2,28],[.3,22],[.4,18],[.5,38],[.62,62],[.75,50],[.88,24]]); A2=periodisk([[0,6],[.1,10],[.2,12],[.3,4],[.4,-18],[.5,-20],[.65,-4],[.85,6]])
H3=periodisk([[0,26],[.1,19],[.2,2],[.3,-14],[.4,-26],[.5,-18],[.62,14],[.75,36],[.88,36]]); K3=periodisk([[0,12],[.1,26],[.2,30],[.3,20],[.4,16],[.5,52],[.62,88],[.75,70],[.88,30]]); A3=periodisk([[0,8],[.1,14],[.2,12],[.3,2],[.4,-24],[.5,-26],[.65,-6],[.85,8]])
def fotlägen(A,l,k,fo):
    """lägsta punkt under höften för varje fot, grader in"""
    ut=[]
    for i in (0,1):
        a=math.radians(A+l[i]); b=a+math.radians(k[i]); c=b+math.radians(fo[i]); x=-.245*math.sin(a)-.245*math.sin(b); z=-.02-.245*math.cos(a)-.245*math.cos(b); ut.append(min(z-px*math.sin(c)-.049*math.cos(c) for px in (-.06,.05,.145)))
    return ut
def gång(c,KH,KK,KA,A):
    l=[];k=[];fo=[]
    for i in (0,1): p=(c+.5*i)%1; l.append(-float(KH(p))-A); k.append(float(KK(p))); fo.append(-float(KA(p)))
    # låren räknas från lodlinjen, så kroppens lutning dras bort
    return l,k,fo,-min(fotlägen(A,l,k,fo))
def M(loc,rot): return Matrix.Translation(loc)@Euler(rot,'XYZ').to_matrix().to_4x4()
def arm(F,f,bas,q,sd,mål,hint=(-.25,1.0,-.35)):
    """armen räknas fram så att handen når mål (i samma rum som bas = ryggens matris)"""
    mål=Vector(mål); A=bas@Vector((.004,sd*.158,.318)); L1,L2=.165,.155; d=mål-A; D=min(d.length,L1+L2-.002); n=d.normalized(); a=math.acos(max(-1,min(1,(L1*L1+D*D-L2*L2)/(2*L1*D)))); h=Vector((hint[0],sd*hint[1],hint[2])); pe=(h-h.dot(n)*n).normalized(); u=(n*math.cos(a)+pe*math.sin(a)).normalized(); E_=A+u*L1; v=(mål-E_).normalized(); X=(v-v.dot(u)*u); X=X.normalized() if X.length>1e-5 else Vector((1,0,0)); Z=-u; Y=Z.cross(X); R=Matrix((X,Y,Z)).transposed(); b=math.acos(max(-1,min(1,u.dot(v))))
    lok=(bas.to_3x3().normalized().inverted()@R).to_quaternion(); t,k,_=F.A[q]; t.rotation_mode='QUATERNION'
    if t.get('q0') is not None and Quaternion(t['q0']).dot(lok)<0: lok=-lok
    t['q0']=list(lok); t.rotation_quaternion=lok; t.keyframe_insert('rotation_quaternion',frame=f); nyckel(k,f,(0,-b,0))
def ryggbas(loc,rot,höft,rygg):
    g=lambda t:tuple(math.radians(a) for a in t); return M(loc,g(rot))@M((0,0,0),g(höft))@M((0,0,0),g(rygg))
def delar(F): return F.rot.children_recursive
def byt(F,karta,bort=()):
    """byt material på delar efter namn, ta bort andra"""
    for o in delar(F):
        n=o.name.split('.')[0]
        if n in bort: o.hide_render=True; continue
        if n in karta and o.type=='MESH': o.data=o.data.copy(); o.data.materials[0]=karta[n]
class Trött(Figur):
    """Göran som det ser ut: illröd, tungan ute, svettpärlor"""
    def __init__(s,röd=1.):
        super().__init__(); RH=mat('hudröd','#E94A36',.46,sss=.16,coat=.18); RN=mat('näsröd','#D42A26',.42,coat=.2); RK=mat('hudrosa','#F09C7C',.48,sss=.12)
        byt(s,{'skalle':RH,'öra':RH,'lock':RH,'nacke':RH,'näsan':RN,'öra2':RN,'öv':RK,'öh':RK,'uv':RK,'uh':RK,'lv':RK,'lh':RK,'vv':RK,'vh':RK,'n':RK,'f':RK,'t':RK},('munnen','tänder','tungan'))
        c=s.hc; m=nod('gap',c); s.gap=m; dekal('gapet',lambda u:-.090+.010*u*u,lambda u:-.090+.010*u*u-.084*math.sqrt(max(0,1-u*u)),.064,mat('munröd','#8A1F2C',.5),m,.004); dekal('gaptand',lambda u:-.0895+.010*u*u,lambda u:-.0895+.010*u*u-.018*(1-abs(u)**6),.056,mat('öga','#FFFFFF',.12,coat=.6),m,.0065)
        s.tung=nod('tunga1',c,(.128,.012,-.146)); TU=mat('tunga2','#FF7C86',.28,coat=.6); V,F=rör([(-.02,0,.006),(.018,0,.002),(.040,0,-.020),(.050,0,-.052),(.052,0,-.085)],[.026,.029,.031,.033,.030],18); V=[(x*1.0 if True else x,y*1.12,z) for x,y,z in V]; V=[(x-.35*(x-.045) if z<-.02 else x,y,z) for x,y,z in V]; obj('tung',V,F,TU,s.tung,sub=1); V,F=rör([(.052,0,-.024),(.066,0,-.050),(.068,0,-.082)],[.004,.005,.003],8); obj('fåra',V,F,mat('fåra','#D9505E',.4),s.tung)
        SV=mat('svett','#CFEFFF',.06,coat=1.,glöd=.12)
        for y,z,r in ((.09,.086,.011),(-.075,.092,.012),(.135,.02,.010),(-.132,-.01,.012),(.118,-.06,.009),(-.105,.045,.008),(-.12,-.085,.010),(.02,.098,.010)): V,F=klot(r*.6,r*.85,r*1.25,14,10); obj('pärla',V,F,SV,c,(ytx(y,z)+.002,y,z))
        s.SV=SV
    def min(s,f,tunga=(0,0),längd=1.): nyckel(s.tung,f,rot=(math.radians(tunga[0]),math.radians(tunga[1]),0),skala=(1,1,längd))
def svettregn(s,mitt,f0,f1,antal,SV,seed=5,mark=0.,fart=1.):
    """droppar som sprutar från huvudet. mitt(f) ger huvudets läge"""
    rnd=random.Random(seed); V,F=klot(1,1,1,12,10); V=[(x*(1-.55*max(0,z)),y*(1-.55*max(0,z)),z*(1 if z<0 else 1.7)) for x,y,z in V]; b=obj('droppe',V,F,SV); b.hide_render=True
    for i in range(antal):
        fs=f0+(f1-f0)*i/antal; a=rnd.uniform(0,2*math.pi); ut=rnd.uniform(.5,1.35)*fart; vz=rnd.uniform(.7,1.9)*fart; r=rnd.uniform(.013,.027); p=Vector(mitt(fs))+Vector((.15*math.cos(a),.17*math.sin(a),rnd.uniform(-.02,.15))); v=Vector((ut*math.cos(a)+rnd.uniform(.4,1.0),ut*math.sin(a),vz)); o=bpy.data.objects.new('sv',b.data); s.collection.objects.link(o); nyckel(o,fs-1,loc=p,skala=.0001)
        for j in range(15):
            q=j/24; pp=p+v*q+Vector((0,0,-4.6*q*q)); w=v+Vector((0,0,-9.2*q)); 
            if pp.z<mark+.01: nyckel(o,fs+j,loc=(pp.x,pp.y,mark+.01),skala=.0001); break
            nyckel(o,fs+j,loc=pp,rot=tuple((-w).to_track_quat('Z','Y').to_euler()),skala=r*(1 if j<12 else (15-j)/4))
        else: nyckel(o,fs+15,skala=.0001)
class Pappa(Figur):
    """Pappan: samma kropp, egen frisyr, skägg, glasögon och tröja"""
    def __init__(s,ton=lambda h:h):
        super().__init__(seed=9); HU=mat('phud',ton('#F6C3A0'),.5,sss=.12); TR=mat('ptröja',ton('#2F9E97'),.75); TR2=mat('ptröja2',ton('#F7E3C4'),.7); BY=mat('pbyx',ton('#3B4259'),.7); SK=mat('psko',ton('#F4F1EA'),.55); HÅ=mat('phår',ton('#B5642C'),.8); NÄ=mat('pnäsa',ton('#F0A582'),.45)
        byt(s,{**{k:HU for k in ('skalle','öra','lock','nacke','lv','lh','vv','vh','n','f','t')},**{k:TR for k in ('bål','öv','öh','uv','uh')},'halskant':TR2,'näsan':NÄ,'öra2':NÄ,'byxa':BY,'benv':BY,'benh':BY,'linning':BY,'kantv':BY,'kanth':BY,'skov':SK,'skoh':SK,'hälkappa':TR,'brynhår':HÅ},('mustasch','band','hår','fl','lapp','svettv','svetth','sv2','klocka'))
        c=s.hc
        for sd in (1,-1): V,F=ringar([((0,0,-z),r,r,2.2) for z,r in [(.118,.040),(.121,.0455),(.150,.0455),(.153,.036)]],24); obj('mudd',V,F,TR2,s.A['v' if sd>0 else 'h'][1])
        rnd=random.Random(3); dl=[]
        # kort hår och skägg av små klot, som Görans lockar
        n=0
        while n<120:
            a=rnd.uniform(0,2*math.pi); zz=rnd.uniform(-.2,1); cp=math.sqrt(1-zz*zz); fn=lambda v:math.copysign(abs(v)**(2/E),v); z=RZ*fn(zz); x=RX*fn(cp)*fn(math.cos(a)); y=RY*fn(cp)*fn(math.sin(a))
            if not (z>.125 or (x<.01 and z>-.05)): continue
            r=rnd.uniform(.026,.034); dl.append((klot(r,r,r*.8,12,8),(x*.99,y*.99,z*.99))); n+=1
        for i in range(46):
            u=-1+2*i/45; w=1.62*u
            for rad in range(2):
                y=.166*math.sin(w)*(1-.10*rad); z=-.020-.135*math.cos(w)**.8-.016*rad if abs(w)<1.57 else -.02; z=max(-.176,z); r=.021
                x=ytx(y,z)-.006 if abs(w)<1.25 else .03*(1.62-abs(w))/.37+.004; dl.append((klot(r,r,r,10,7),(x,y,z)))
        V,F=ihop([(v,f,d) for (v,f),d in dl]); obj('phår',V,F,HÅ,c)
        GL=mat('glasögon','#22283A',.3,coat=.5)
        for sd in (1,-1): P=[(.186,sd*.060+.050*math.cos(a),.040+.050*math.sin(a)) for a in [2*math.pi*i/20 for i in range(21)]]; obj('båge',*rör(P,[.0055]*21,8),GL,c)
        obj('brygga',*rör([(.186,-.012,.048),(.190,0,.052),(.186,.012,.048)],[.005]*3,8),GL,c)
        for sd in (1,-1): obj('skalm',*rör([(.186,sd*.110,.045),(.10,sd*.165,.045),(.0,sd*.178,.040)],[.005]*3,8),GL,c)
class Vagn:
    """joggingvagn med sovande barn. Origo på marken under handtaget, +x framåt"""
    def __init__(s,ton=lambda h:h,far=None):
        s.rot=nod('vagn',far); R=s.rot; TY=mat('vtyg',ton('#FFC233'),.8); TY2=mat('vtyg2',ton('#F09A1E'),.85); RO=mat('vrör',ton('#D8DDE6'),.3,metall=.5); DK=mat('vdäck',ton('#1B2033'),.7); IN=mat('vin',ton('#FFF3DC'),.8); BH=mat('bhud',ton('#F3B28A'),.5,sss=.12); s.hjul=[]
        for x,y,r in ((.30,.21,.13),(.30,-.21,.13),(.88,0,.11)):
            h=nod('vhjul',R,(x,y,r)); s.hjul.append((h,r)); V,F=ringar([((0,0,-.022),r*.80,r*.80,2),((0,0,-.02),r,r,2),((0,0,.02),r,r,2),((0,0,.022),r*.80,r*.80,2)],30); obj('vd',[(a,c,b) for a,b,c in V],[tuple(reversed(q)) for q in F],DK,h); V,F=ringar([((0,0,-.026),r*.62,r*.62,2),((0,0,.026),r*.62,r*.62,2)],30); obj('vn',[(a,c,b) for a,b,c in V],[tuple(reversed(q)) for q in F],TY,h)
            for i in range(3): a=i*2*math.pi/3; obj('ve',*låda(r*.16,.058,r*1.0,.004,1),RO,h,(r*.28*math.sin(a),0,r*.28*math.cos(a)),(0,a,0))
        for sd in (1,-1): obj('vr',*rör([(0,sd*.17,.70),(.06,sd*.175,.66),(.30,sd*.185,.40),(.60,sd*.12,.20),(.86,sd*.045,.13)],[.013]*5,10),RO,R); obj('vr2',*rör([(.30,sd*.20,.13),(.36,sd*.185,.36)],[.011]*2,10),RO,R)
        obj('vh',*rör([(0,-.18,.70),(-.012,-.10,.705),(-.012,.10,.705),(0,.18,.70)],[.018]*4,12),mat('vhandtag',ton('#22283A'),.6),R)
        # sits: skål öppen framåt och uppåt
        V,F=klot(.25,.165,.20,30,20,2.4); obj('vs',V,[f for f in F if all(V[i][2]<.02 for i in f)],TY,R,(.46,0,.44)); V2,F2=klot(.235,.150,.185,30,20,2.4); obj('vsi',V2,[f for f in F2 if all(V2[i][2]<.02 for i in f)],IN,R,(.46,0,.445))
        V,F=klot(.21,.172,.24,30,20,2.2); obj('vsuf',V,[f for f in F if all(V[i][2]>-.01 and V[i][0]<.055 for i in f)],TY2,R,(.40,0,.45)); 
        obj('vfilt',*klot(.17,.142,.10,26,14,2.5),mat('vfilt',ton('#8CCBE8'),.9),R,(.52,0,.40))
        s.barn=nod('barn',R,(.40,0,.535)); obj('bh',*klot(.082,.084,.086,26,18,2.1),BH,s.barn); obj('bm',*klot(.088,.090,.075,24,14,2.1),mat('bmössa',ton('#E85B4A'),.85),s.barn,(-.012,0,.034)); obj('bto',*klot(.022,.022,.022,14,10),mat('bmössa2',ton('#FFF8EC'),.9),s.barn,(-.012,0,.115)); obj('bn',*klot(.013,.012,.011,12,8),BH,s.barn,(.082,0,-.012))
        for sd in (1,-1): obj('bö',*rör([(.074,sd*.045,.004),(.081,sd*.031,-.004),(.082,sd*.018,.004)],[.0032]*3,8),mat('svart','#101525'),s.barn)
        obj('bnapp',*klot(.012,.026,.020,16,10),mat('bnapp',ton('#7AD0C4'),.4),s.barn,(.076,0,-.040)); obj('bnapp2',*klot(.012,.010,.010,12,8),mat('bmössa2',ton('#FFF8EC')),s.barn,(.088,0,-.040))
    def rull(s,f,x,z=0.,y=0.,vink=0.):
        nyckel(s.rot,f,loc=(x,y,z),rot=(0,0,vink)); 
        for h,r in s.hjul: nyckel(h,f,rot=(0,x/r,0))
