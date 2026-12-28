from b3 import *
E=2.3; RX,RY,RZ=.168,.168,.192
def ytx(y,z): return RX*max(0,1-abs(y/RY)**E-abs(z/RZ)**E)**(1/E)
def dekal(namn, topp, botten, w, m, far, off=.004, nu=22, nv=8, dy=0.):
    V=[];F=[]
    for j in range(nv+1):
        for i in range(nu+1):
            u=-1+2*i/nu; v=j/nv; y=dy+w*u; z=topp(u)+(botten(u)-topp(u))*v; V.append((ytx(y,z)+off,y,z))
    for j in range(nv):
        for i in range(nu): a=j*(nu+1)+i; F.append((a,a+nu+1,a+nu+2,a+1))
    return obj(namn,V,F,m,far)
class Figur:
    def __init__(s, medalj=False, seed=4):
        rnd=random.Random(seed)
        HUD=mat('hud','#F3B28A',.5,sss=.12); HÅR=mat('hår','#4A2415',.75); LIN=mat('linne','#FC4C02',.7); BYX=mat('byx','#1D2C5B',.7); VIT=mat('vit','#FFF8EC',.65); SVA=mat('svart','#101525',.35,coat=.4); GUL=mat('gul','#FFC233',.55); RÖD=mat('munröd','#8A1F2C',.5); TUN=mat('tunga','#F0705F',.45); ROS=mat('näsa','#F0936C',.45,sss=.15); GLA=mat('öga','#FFFFFF',.12,coat=.6)
        s.rot=nod('rot'); s.höft=nod('höft',s.rot); s.rygg=nod('rygg',s.höft); s.hals=nod('hals',s.rygg,(.012,0,.40)); s.huv=nod('huvud',s.hals,(.01,0,.035))
        # bål
        P=[(-.035,.100,.078,0),(.02,.128,.096,0),(.055,.139,.106,.002),(.09,.137,.106,.004),(.16,.132,.102,.006),(.24,.146,.110,.008),(.31,.146,.105,.006),(.355,.122,.088,.004),(.385,.078,.064,.006),(.398,.055,.05,.008)]
        V,F=ringar([((x0,0,z),b,a,2.35) for z,a,b,x0 in P],36); obj('bål',V,F,LIN,s.rygg,sub=1)
        V,F=ringar([((.008,0,.375),.056,.062,2),((.008,0,.396),.06,.066,2),((.008,0,.404),.055,.061,2)],28); obj('halskant',V,F,VIT,s.rygg)
        V,F=kapsel(.047,.05,.06); obj('nacke',V,F,HUD,s.hals,(0,0,.05))
        # nummerlapp
        n=14; V=[];F=[];uv=[]
        for j in range(7):
            for i in range(n+1):
                u=i/n; v=j/6; y=.092-.184*u; z=.285-.142*v; 
                import bisect
                k=0
                while k<len(P)-2 and P[k+1][0]<z: k+=1
                q=(z-P[k][0])/(P[k+1][0]-P[k][0]); a=P[k][1]*(1-q)+P[k+1][1]*q; b=P[k][2]*(1-q)+P[k+1][2]*q; x0=P[k][3]*(1-q)+P[k+1][3]*q
                V.append((x0+b*max(.05,1-abs(y/a)**2.35)**(1/2.35)+.0035,y,z)); uv.append((1-u,1-v))
        for j in range(6):
            for i in range(n): a=j*(n+1)+i; F.append((a,a+n+1,a+n+2,a+1))
        obj('lapp',V,F,bildmat('lapp','/home/claude/film3d/a/bib.png',.6),s.rygg,uv=uv)
        # byxor
        V,F=ringar([((0,0,z),b,a,2.3) for z,a,b in [(-.06,.10,.085),(-.045,.135,.108),(0,.152,.118),(.045,.152,.118),(.062,.148,.115)]],36); obj('byxa',V,F,BYX,s.höft,sub=1); V,F=ringar([((0,0,z),b,a,2.3) for z,a,b in [(.045,.150,.1165),(.052,.156,.1225),(.068,.155,.1215),(.074,.147,.1135)]],36); obj('linning',V,F,VIT,s.höft)
        s.L={}
        for q,sd in (('v',1),('h',-1)):
            t=nod('lår_'+q,s.höft,(0,sd*.078,-.02)); k=nod('knä_'+q,t,(0,0,-.245)); f=nod('fot_'+q,k,(0,0,-.245)); s.L[q]=(t,k,f)
            V,F=kapsel(.078,.052,.245,buk=lambda u:.006*math.sin(math.pi*u)); obj('l'+q,V,F,HUD,t); V,F=kapsel(.052,.034,.245,buk=lambda u:.016*math.exp(-((u-.3)/.2)**2)); obj('v'+q,V,F,HUD,k)
            V,F=ringar([((0,0,-z),r,r,2) for z,r in [(-.089,.004),(-.082,.034),(-.063,.063),(-.034,.082),(.0,.0895),(.06,.093),(.125,.100),(.128,.095),(.06,.086)]],28,False); obj('ben'+q,V,F,BYX,t); V,F=ringar([((0,0,-z),r,r,2) for z,r in [(.114,.0985),(.117,.1015),(.129,.1025),(.132,.099)]],28); obj('kant'+q,V,F,VIT,t)
            V,F=ringar([((0,0,-z),r,r,2) for z,r in [(.105,.059),(.112,.0645),(.15,.061),(.2,.05),(.245,.043),(.27,.043)]],26); obj('strumpa'+q,V,F,VIT,k)
            for z,m in ((.127,LIN),(.143,BYX)): V,F=ringar([((0,0,-z+d),r,r,2) for d,r in [(.005,.0632),(.003,.0655),(-.003,.065),(-.005,.0625)]],26); obj('rand',V,F,m,k)
            # sko
            S=[(-.066,.028,.052),(-.058,.040,.066),(-.03,.046,.072),(.01,.046,.066),(.05,.050,.050),(.09,.056,.042),(.125,.052,.036),(.146,.036,.028),(.153,.016,.018)]
            def sula(h0,h1,ut): 
                V=[];F=[];n=20
                for x,w,h in S:
                    for i in range(n):
                        a=2*math.pi*i/n; y=(w+ut)*math.copysign(abs(math.cos(a))**.8,math.cos(a)); zz=h0+((h if h1 is None else h1)-h0)*(.5+.5*math.copysign(abs(math.sin(a))**.7,math.sin(a))); V.append((x+(ut*.8 if x>.1 else -ut*.6 if x<-.05 else 0),y,zz-.047))
                for j in range(len(S)-1):
                    for i in range(n): k2=(i+1)%n; F.append((j*n+i,(j+1)*n+i,(j+1)*n+k2,j*n+k2))
                F.append(tuple(range(n))); F.append(tuple((len(S)-1)*n+i for i in range(n-1,-1,-1))); return V,F
            V,F=sula(.012,None,0); obj('sko'+q,V,F,GUL,f,sub=1); V,F=sula(0,.026,.007); obj('sula'+q,V,F,VIT,f,sub=1)
            for i in range(3): V,F=rör([(.028+i*.02,-.022,.026-i*.0085),(.034+i*.02,0,.031-i*.0085),(.028+i*.02,.022,.026-i*.0085)],[.004]*3,8); obj('snöre',V,F,VIT,f)
            V,F=klot(.02,.03,.026,16,10); obj('hälkappa',V,F,LIN,f,(-.058,0,.0))
        s.A={}
        for q,sd in (('v',1),('h',-1)):
            t=nod('axel_'+q,s.rygg,(.004,sd*.158,.318)); k=nod('armb_'+q,t,(0,0,-.165)); h=nod('hand_'+q,k,(0,0,-.155)); s.A[q]=(t,k,h)
            V,F=kapsel(.052,.041,.165); obj('ö'+q,V,F,HUD,t); V,F=kapsel(.041,.033,.15); obj('u'+q,V,F,HUD,k)
            V,F=ringar([((0,0,-z),r,r,2.2) for z,r in [(.098,.040),(.101,.0445),(.128,.0445),(.131,.040)]],24); obj('svett'+q,V,F,VIT if sd<0 else SVA,k)
            if sd>0: V,F=låda(.012,.036,.036,.006); obj('klocka',V,F,GLA,k,(0,.045,-.114),(0,0,math.pi/2))
            else: V,F=ringar([((0,0,-z),r,r,2.2) for z,r in [(.110,.0448),(.112,.0458),(.117,.0458),(.119,.0448)]],24); obj('sv2',V,F,LIN,k)
            s.hander(h,q,sd,HUD)
        # huvud
        H=s.huv; c=nod('hc',H,(0,0,.165)); s.hc=c; V,F=klot(RX,RY,RZ,48,30,E); obj('skalle',V,F,HUD,c)
        for sd in (1,-1): V,F=klot(.026,.022,.040,18,12); obj('öra',V,F,HUD,c,(-.012,sd*.172,-.012)); V,F=klot(.014,.012,.024,14,8); obj('öra2',V,F,ROS,c,(.004,sd*.181,-.012))
        V,F=klot(.044,.040,.038,24,16); obj('näsan',V,F,ROS,c,(.186,0,-.020))
        s.ögon=[];s.lock=[];s.bryn=[]
        for sd in (1,-1):
            e=nod('ögc',c,(.128,sd*.057,.042)); V,F=klot(.046,.050,.056,28,18); obj('ögonvita',V,F,GLA,e); p=nod('pup',e); V,F=klot(.012,.0225,.0255,20,12); obj('pupill',V,F,SVA,p,(.0395,0,0)); V,F=klot(.004,.007,.008,12,8); obj('glans',V,F,mat('glansljus','#FFFFFF',.2,glöd=1.5),p,(.0505,-.008,.010)); s.ögon.append(p)
            lo=nod('lock',e); V,F=klot(.0495,.0535,.0595,28,18); keep=[f for f in F if all(V[i][2]>-.001 for i in f)]; obj('lock',V,keep,HUD,lo); lo.rotation_euler=(0,math.radians(-62),0); s.lock.append(lo)
            b=nod('bryn',c,(.156,sd*.060,.099)); V,F=rör([(-.004,-sd*.036,-.006),(.006,-sd*.012,.006),(.003,sd*.014,.007),(-.014,sd*.040,-.004)],[.0095,.0135,.0125,.007],12); obj('brynhår',V,F,HÅR,b); s.bryn.append(b)
        # mustasch
        for sd in (1,-1):
            pts=[];rad=[]
            for i in range(9):
                u=i/8; y=.004+.108*u; z=-.062-.030*math.sin(u*2.0)+.040*max(0,u-.62)**1.2*2; pts.append((ytx(y,z)+.012-.006*u,sd*y,z)); rad.append(.019*(1-u**2.6)+.006+.007*math.sin(math.pi*u))
            V,F=rör(pts,rad,16); obj('mustasch',V,F,HÅR,c)
        # mun
        s.mun=nod('mun',c); tp=lambda u:-.092+.012*u*u; bt=lambda u:-.092+.012*u*u-.056*math.sqrt(max(0,1-u*u)); dekal('munnen',tp,bt,.066,RÖD,s.mun,.003); dekal('tänder',lambda u:-.0915+.012*u*u,lambda u:-.0915+.012*u*u-.019*(1-abs(u)**6),.060,GLA,s.mun,.0055); dekal('tungan',lambda u:-.124+.010*(1-u*u)-.004,lambda u:-.124+.010*(1-u*u)-.002-.018*math.sqrt(max(0,1-u*u)),.036,TUN,s.mun,.005)
        # pannband
        def bandring(z0,z1,ut,m):
            R=[]
            for z,o in ((z0,ut-.004),(z0+.002,ut),((z0+z1)/2,ut+.001),(z1-.002,ut),(z1,ut-.004)): k=max(.02,1-abs(z/RZ)**E)**(1/E); R.append(((0,0,z),RX*k+o,RY*k+o,E))
            V,F=ringar(R,48); return obj('band',V,F,m,c)
        bandring(.112,.153,.010,VIT); bandring(.1175,.1265,.0125,LIN); bandring(.138,.1465,.0125,BYX)
        # flärpar bak
        s.flärp=[]
        for sd in (1,-1):
            p=nod('fl0',c,(-.158,sd*.012,.132)); kedja=[]
            for i in range(6): V,F=låda(.044,.010,.034-.001*i,.004,2); o=obj('fl',V,F,VIT if i<5 else LIN,p,(-.020,0,0)); kedja.append(p); p=nod('fl%d'%(i+1),p,(-.037,0,0))
            s.flärp.append(kedja)
        # lockigt hår
        dl=[];n=0
        while n<150:
            a=rnd.uniform(0,2*math.pi); zz=rnd.uniform(-.55,1); cp=math.sqrt(1-zz*zz); d=(cp*math.cos(a),cp*math.sin(a),zz); f=lambda v:math.copysign(abs(v)**(2/E),v); z=RZ*f(zz); x=RX*f(cp)*f(math.cos(a)); y=RY*f(cp)*f(math.sin(a))
            if not (z>.152 or (x<-.03 and z<.106 and z>-.13) or (x<.03 and z<.106 and z>.05 and abs(y)>.12)): continue
            r=rnd.uniform(.030,.044); dl.append((*[klot(r,r,r*.95,12,8)],(x*1.02,y*1.02,z*1.03))); n+=1
        V,F=ihop([(v,f,d) for (v,f),d in [((a[0],a[1]),b) for a,b in dl]]); obj('hår',V,F,HÅR,c)
    def hander(s,h,q,sd,HUD):
        s.H=getattr(s,'H',{}); näve=nod('näve_'+q,h); V,F=klot(.040,.036,.042,22,14,2.4); obj('n',V,F,HUD,näve,(0,0,-.030))
        for i in range(4): V,F=kapsel(.0125,.012,.020,12); obj('f',V,F,HUD,näve,(.026,(i-1.5)*-.0,-.014-i*.0165),(0,math.radians(90),0) if False else (math.radians(90),0,0))
        V,F=kapsel(.013,.012,.026,12); obj('t',V,F,HUD,näve,(.022,-sd*.022,-.012),(math.radians(sd*20),math.radians(-60),0)); s.H[q]=näve
    def håll(s, f, rot=(0,0,0), loc=(0,0,0), höft=(0,0,0), rygg=(0,0,0), huv=(0,0,0), lår=((0,0,0),(0,0,0)), knä=(0,0), fot=(0,0), axel=((0,0,0),(0,0,0)), armb=((0,0,0),(0,0,0)), hand=((0,0,0),(0,0,0)), lock=-62, bryn=((0,0,0),(0,0,0)), blick=(0,0), mun=1., skala=1.):
        g=math.radians; e=lambda t:tuple(g(a) for a in t)
        nyckel(s.rot,f,e(rot),loc,skala); nyckel(s.höft,f,e(höft)); nyckel(s.rygg,f,e(rygg)); nyckel(s.hals,f,tuple(g(a)*.4 for a in huv)); nyckel(s.huv,f,tuple(g(a)*.6 for a in huv))
        for i,q in enumerate('vh'): nyckel(s.L[q][0],f,e(lår[i])); nyckel(s.L[q][1],f,(0,g(knä[i]),0)); nyckel(s.L[q][2],f,(0,g(fot[i]),0)); nyckel(s.A[q][0],f,e(axel[i])); nyckel(s.A[q][1],f,e(armb[i])); nyckel(s.A[q][2],f,e(hand[i]))
        lk=lock if hasattr(lock,'__len__') else (lock,lock)
        for i in (0,1): nyckel(s.lock[i],f,(0,g(lk[i]),0)); nyckel(s.ögon[i],f,(0,g(-blick[1]),g(blick[0]))); b=bryn[i]; nyckel(s.bryn[i],f,(g(b[0]),0,0),(.156,(1,-1)[i]*.060+b[1],.099+b[2]))
        nyckel(s.mun,f,skala=(1,1,1))
    def vind(s,f,t,styrka=1.,häng=0.):
        for i,k in enumerate(s.flärp):
            for j,n in enumerate(k): a=styrka*(8+5*j)*math.sin(t*34-j*1.0+i*1.3); nyckel(n,f,(0,math.radians((a*.55) - (häng if j<2 else 0) + (6 if j==0 else 0)),math.radians(a*.6+(1,-1)[i]*5)))
