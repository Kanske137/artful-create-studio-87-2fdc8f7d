"""Hunden Buddy och katten Blixt-Findus, lika djuren på tavlorna Hund som kung och Husdjur som superhjälte. Fram = +x.
Krona och hermelinmantel till hunden. Katten har en egen dräkt med tassmärke, inget lånat märke."""
import sys, os; sys.path[:0]=['/home/claude/film3d','/home/claude/film3d/a','/home/claude/film3d/dop','/home/claude/film3d/stjarna']
from par import *
N_='/home/claude/film3d/nyar/'
def xrör(P,n=30):
    """kropp längs x: P = (x, z, ry, rz)"""
    V=[];F=[]
    for x,z,ry,rz in P:
        for i in range(n): a=2*math.pi*i/n; V.append((x,ry*math.cos(a),z+rz*math.sin(a)))
    for j in range(len(P)-1):
        for i in range(n): k=(i+1)%n; F.append((j*n+i,(j+1)*n+i,(j+1)*n+k,j*n+k))
    F.append(tuple(range(n))); F.append(tuple((len(P)-1)*n+i for i in range(n-1,-1,-1))); return V,F
def kula(namn,r,m,far,loc,rot=(0,0,0),e=2.): return obj(namn,*klot(*r,26,16,e),m,far,loc,rot)
class Tyg:
    """kappa som fladdrar: en vandrande våg av två formnycklar, så att rörelseoskärpan stämmer"""
    def __init__(s,far,fil,form,våg,nu=26,nv=16,tj=.006,namn='tyg'):
        V=[];F=[];uv=[]
        for i in range(nu+1):
            for j in range(nv+1): u,v=i/nu,j/nv; V.append(form(u,v*2-1)); uv.append((v,1-u))
        for i in range(nu):
            for j in range(nv): a=i*(nv+1)+j; F.append((a,a+1,a+nv+2,a+nv+1))
        o=s.o=obj(namn,V,F,bildmat(namn+fil,N_+'tyg/'+fil+'.png',.75,.25),far,uv=uv); o.shape_key_add(name='B'); s.k=[]
        for q in (0,1):
            kb=o.shape_key_add(name='v%d'%q); kb.slider_min=-3; kb.slider_max=3
            for n_,(p,c) in enumerate(zip(V,uv)): u=1-c[1]; v=c[0]*2-1; d=våg(u,v,q); kb.data[n_].co=Vector(p)+Vector(d)
            s.k.append(kb)
        m=o.modifiers.new('t','SOLIDIFY'); m.thickness=tj; m.offset=1
    def fladdra(s,f,fas,styrka=1.):
        for q,kb in enumerate(s.k): kb.value=styrka*(math.sin(fas),math.cos(fas))[q]; kb.keyframe_insert('value',frame=f)
class Djur:
    def nyck(s,o,f,rot=None,loc=None,skala=None): nyckel(o,f,rot=None if rot is None else tuple(math.radians(a) for a in rot),loc=loc,skala=skala)
    def ansikte(s,far,ex,ey,ez,r,iris,katt=False,lockm=None):
        VT=mat('öga','#FFFFFF',.12,coat=.6); SV=mat('svart','#101525',.35,coat=.4); s.ögon=[]; s.lock=[]; s.bryn=[]
        for sd in (1,-1):
            e=nod('ögc',far,(ex,sd*ey,ez)); obj('ögonvita',*klot(r*.92,r,r*1.08,24,16),VT if not katt else mat('kattöga','#F3F6D8',.12,coat=.6),e); p=nod('pup',e); obj('iris',*klot(r*.30,r*.66,r*.74,20,12),mat('iris'+iris,iris,.3,coat=.5),p,(r*.72,0,0)); obj('pupill',*klot(r*.30,r*(.30 if katt else .46),r*(.58 if katt else .50),20,12),SV,p,(r*.80,0,0)); obj('glans',*klot(r*.09,r*.16,r*.18,12,8),mat('glansljus','#FFFFFF',.2,glöd=1.5),p,(r*1.06,-r*.16,r*.24)); s.ögon.append(p)
            lo=nod('lock',e); V,F=klot(r*1.03,r*1.09,r*1.17,24,16); obj('lock',V,[f for f in F if all(V[i][2]>-.0005 for i in f)],lockm,lo); lo.rotation_euler=(0,math.radians(-60),0); s.lock.append(lo)
    def blick(s,f,lock=-62,yp=(0,0)):
        lk=lock if hasattr(lock,'__len__') else (lock,lock)
        for i in (0,1): s.nyck(s.lock[i],f,(0,lk[i],0)); s.nyck(s.ögon[i],f,(0,-yp[1],yp[0])); nyckel(s.ögon[i],f,skala=1-.40*min(1,max(0,(lk[i]+20)/50)))
    def ben_(s,q,far,loc,L1,L2,r,bak,m,mt,fot):
        a=nod('b1'+q,far,loc); b=nod('b2'+q,a,(0,0,-L1)); c=nod('b3'+q,b,(0,0,-L2)); s.B[q]=(a,b,c); s.LL[q]=(L1,L2,loc,bak)
        obj('b1',*kapsel(r[0],r[1],L1),m,a); obj('b2',*kapsel(r[1],r[2],L2),mt,b); fx,fy,fz=fot; kula('tass',(fx,fy,fz),mt if fot is None else s.TASS,c,(fx*.42,0,-fz*.10),e=2.3)
        for i in (-1,0,1): kula('tå',(fx*.36,fy*.36,fz*.62),s.TASS,c,(fx*1.12,i*fy*.52,-fz*.30))
    def fk(s,q,lut,del_,a,b):
        """fotens höjd och läge under kroppens mitt för ett ben, grader (framåt positivt)"""
        L1,L2,loc,bak=s.LL[q]; g=math.radians; w=lut+del_; x,z=loc[0],loc[2]; X=x*math.cos(g(w))-z*math.sin(g(w)); Z=x*math.sin(g(w))+z*math.cos(g(w)); t1=a+w; t2=t1+b; return X+L1*math.sin(g(t1))+L2*math.sin(g(t2)),Z-L1*math.cos(g(t1))-L2*math.cos(g(t2))
    def ställ(s,f,x,y,vrid=0,z=0.,lut=0,fram=0,bak=0,ben=None,hals=0,huv=(0,0,0),käke=0,öron=(0,0),svans=(0,0,20),lock=-62,blick=(0,0),roll=0,skala=1.,golv=True):
        """lut: nos upp positivt. ben: {vf,hf,vb,hb: (övre, nedre, tass)} framåt positivt. golv: kroppens höjd räknas så att lägsta foten når marken, z läggs till"""
        ben=ben or {}; h=0
        for q in s.B:
            a,b,c=ben.get(q,(0,0,0)); _,zz=s.fk(q,lut,bak if q[1]=='b' else fram,a,b); h=min(h,zz-s.FOT) if golv else h
        hz=(-h if golv else 0)+z; s.nyck(s.rot,f,(roll,0,vrid),(x,y,hz*skala),skala); s.nyck(s.kropp,f,(0,-lut,0)); s.nyck(s.fram,f,(0,-fram,0)); s.nyck(s.bak,f,(0,-bak,0)); s.hz=hz
        for q,(A_,B_,C_) in s.B.items(): a,b,c=ben.get(q,(0,0,0)); s.nyck(A_,f,(0,-a,0)); s.nyck(B_,f,(0,-b,0)); s.nyck(C_,f,(0,-c,0))
        s.nyck(s.hals,f,(0,-hals,huv[2]*.4)); s.nyck(s.huv,f,(huv[0],-huv[1],huv[2]*.6)); s.nyck(s.käke,f,(0,käke,0)); s.blick(f,lock,blick)
        for i,o in enumerate(s.öron): s.nyck(o,f,(s.ÖR[i][0]+(1,-1)[i]*öron[0],s.ÖR[i][1]+öron[1],s.ÖR[i][2]))
        for i,o in enumerate(s.svans): s.nyck(o,f,(0,svans[1]+svans[2] if i else svans[1],svans[0]*(.6+.25*i)))
        return hz
    def galopp(s,f,fas,x,y,vrid=0,k=1.,z=0.,huv=(0,0,0),lock=-64,käke=16,lut0=0,roll=0,skala=1.,blick=(0,0)):
        """fas i varv. k=1 full fart"""
        p=fas%1; ben={}
        for q,d in (('vb',0.),('hb',.10),('vf',.46),('hf',.57)):
            u=(p-d)%1; bk=q[1]=='b'; fr,bk_=((48,-40) if bk else (46,-46)); 
            if u<.34: w=u/.34; a=fr+(bk_-fr)*w; b=(-34+10*math.sin(math.pi*w)) if bk else (-6*math.sin(math.pi*w)); c=(-20-24*w) if bk else -30*w*w
            else: w=(u-.34)/.66; e=w*w*(3-2*w); a=bk_+(fr-bk_)*e; b=(-34-62*math.sin(math.pi*w)**1.1) if bk else -96*math.sin(math.pi*w)**1.15; c=(-44+24*w) if bk else -30-30*math.sin(math.pi*w)+30*w
            ben[q]=(a*k,b*k,c*k)
        sv=math.sin(2*math.pi*(p-.06)); luft=max(0,math.sin(2*math.pi*(p-.30)*1.))**2*.0+max(0,math.sin(2*math.pi*(p+.02)))**1.5*.075+max(0,math.sin(2*math.pi*(p-.47)))**1.5*.050; flex=math.sin(2*math.pi*(p-.70))
        s.ställ(f,x,y,vrid,z+luft*k*s.STOR,lut0+7*k*math.sin(2*math.pi*(p-.52)),-9*k*flex,9*k*flex,ben,hals=-6*k*math.sin(2*math.pi*(p-.52)),huv=(huv[0],huv[1]-3*k*sv,huv[2]),käke=käke+5*sv,öron=(26*k*max(0,sv)+10*k,-24*k*max(0,-sv)),svans=(14*math.sin(4*math.pi*p),(40 if not s.KATT else 58)*k+12*sv,(9 if not s.KATT else -13)+8*sv),lock=lock,roll=roll,skala=skala,blick=blick)
        if s.tyg: s.tyg.fladdra(f,-2*math.pi*fas*1.0,.55+.45*k)
        return ben
class Hund(Djur):
    KATT=False; STOR=1.; FOT=.030
    def __init__(s):
        PÄ=mat('hpäls','#E0A050',.78,sss=.04); LJ=mat('hljus','#F5D29A',.8,sss=.04); MÖ=mat('hmörk','#C07E36',.8); SV=mat('hnos','#241817',.28,coat=.6); GU=mat('guld','#F2B632',.24,metall=.75,coat=.4); s.TASS=LJ; s.B={}; s.LL={}
        s.rot=nod('hund'); K=s.kropp=nod('hkropp',s.rot); s.fram=nod('hfram',K); s.bak=nod('hbak',K)
        obj('bål1',*xrör([(-.10,.004,.02,.02),(-.09,.004,.075,.08),(-.05,.004,.108,.118),(.02,.0,.124,.136),(.10,-.004,.132,.146),(.17,.002,.122,.138),(.215,.012,.090,.108),(.240,.02,.045,.055),(.246,.02,.004,.004)]),PÄ,s.fram,sub=1); obj('bål2',*xrör([(-.262,.018,.004,.004),(-.254,.018,.05,.05),(-.225,.014,.092,.096),(-.17,.008,.116,.122),(-.09,.004,.112,.118),(.0,.002,.106,.112),(.07,.0,.070,.075),(.085,0,.01,.01)]),PÄ,s.bak,sub=1)
        kula('bröst',(.085,.098,.125),LJ,s.fram,(.168,0,-.018)); kula('mage',(.17,.080,.05),LJ,s.fram,(-.02,0,-.095))
        for q,sd in (('v',1),('h',-1)): s.ben_(q+'f',s.fram,(.150,sd*.082,-.050),.150,.140,(.060,.041,.034),False,PÄ,PÄ,(.052,.040,.028)); s.ben_(q+'b',s.bak,(-.165,sd*.086,-.020),.165,.155,(.080,.046,.034),True,PÄ,PÄ,(.052,.040,.028))
        h=s.hals=nod('hhals',s.fram,(.165,0,.070)); obj('hals',*xrör([(-.05,-.05,.03,.03),(-.03,-.03,.088,.092),(.02,.03,.086,.088),(.06,.085,.078,.078),(.08,.12,.06,.06)]),PÄ,h,sub=1)
        H=s.huv=nod('hhuv',h,(.070,0,.140)); kula('skalle',(.112,.108,.100),PÄ,H,(0,0,.030),e=2.2); kula('kind',(.075,.090,.060),PÄ,H,(.045,0,-.014))
        kula('nosrygg',(.082,.055,.044),LJ,H,(.108,0,-.006),(0,.12,0),2.3); 
        for sd in (1,-1): kula('läpp',(.056,.036,.036),LJ,H,(.128,sd*.026,-.030),(0,.1,sd*.12))
        kula('nos',(.026,.034,.024),SV,H,(.186,0,.012)); kula('glans',(.006,.012,.006),mat('glansljus','#FFFFFF',.2,glöd=1.5),H,(.200,-.008,.026))
        j=s.käke=nod('hkäke',H,(.030,0,-.040)); kula('underkäke',(.078,.046,.020),LJ,j,(.066,0,-.022)); kula('gap',(.066,.038,.014),mat('munröd','#8A1F2C',.5),j,(.066,0,-.010)); t=s.tunga=nod('htunga',j,(.100,0,-.004)); TU=mat('tunga2','#FF7C86',.28,coat=.6); V,F=rör([(-.04,0,0),(.0,0,.002),(.028,0,-.010),(.040,0,-.036),(.044,0,-.066)],[.018,.022,.024,.025,.021],18); obj('tung',[(x,y*1.05,z) for x,y,z in V],F,TU,t,sub=1)
        s.öron=[]; s.ÖR=[(20,6,14),(-20,6,-14)]
        for sd in (1,-1): o=nod('höra',H,(-.006,sd*.088,.098)); V,F=klot(.056,.019,.092,22,14,2.2); obj('öra',[(x*(1+.30*(-z/.092)),y+sd*.016*math.sin(max(0,(z+.092)/.184)*math.pi),z-.080) for x,y,z in V],F,MÖ,o); s.öron.append(o)
        s.ansikte(H,.086,.044,.052,.031,'#7A4A22',lockm=PÄ)
        for sd in (1,-1): kula('brynh',(.012,.026,.008),MÖ,H,(.092,sd*.046,.104),(sd*-.05,-.15,0))
        s.svans=[]; far=s.bak; p=(-.240,0,.050)
        for i in range(5): o=nod('hsv%d'%i,far,p); r=.034-.0042*i; obj('sv',*xrör([(.012,0,r*.5,r*.5),(0,0,r,r),(-.055,0,r*1.02,r*1.02),(-.072,0,r*.55,r*.55)],16),PÄ if i<4 else LJ,o); s.svans.append(o); far=o; p=(-.056,0,0)
        # kronan: egen guldkrona med stenar
        C=s.krona=nod('krona',H,(-.012,0,.122)); C.rotation_euler=(0,math.radians(-6),0); n=48; V=[];F=[]
        for i in range(n):
            a=2*math.pi*i/n; k=abs(((i/n*8)%1)-.5)*2; zt=.036+.040*k**1.3
            for r,z in ((.066,0),(.070+.010*zt/.07,zt),(.066+.010*zt/.07,zt),(.062,0)): V.append((r*math.cos(a),r*math.sin(a),z))
        for i in range(n):
            k=(i+1)%n
            for q in range(4): F.append((i*4+q,k*4+q,k*4+(q+1)%4,i*4+(q+1)%4))
        obj('kr',V,F,GU,C); obj('kr1',*ringar([((0,0,-.004),.066,.066,2),((0,0,-.002),.074,.074,2),((0,0,.012),.074,.074,2),((0,0,.014),.066,.066,2)],36),GU,C)
        for i in range(8): a=2*math.pi*(i)/8; kula('krk',(.009,.009,.009),GU,C,(.079*math.cos(a),.079*math.sin(a),.082)); a+=math.pi/8; kula('st',(.006,.008,.008),mat(('rubin','safir','smaragd')[i%3],('#E0263C','#2F6FE0','#1F9A5A')[i%3],.12,coat=1.),C,(.073*math.cos(a),.073*math.sin(a),.020),(0,0,a))
        # manteln med hermelinkrage och guldhalsband
        KR=s.krage=nod('krage',s.fram,(.150,0,.070)); KR.rotation_euler=(0,math.radians(-52),0); HE=mat('hermelin','#FBF5E9',.95,sss=.05); SP=mat('hsvans','#1B1716',.9); nk=34
        P=[]
        for i in range(nk+4): a=2*math.pi*i/nk+math.pi/2-.15; P.append((.0+.012*math.cos(a*2),.128*math.cos(a),.134*math.sin(a)))
        obj('kr2',*rör(P,[.043+.004*math.sin(i*2.3) for i in range(nk+4)],14),HE,KR)
        for i in range(15): a=2*math.pi*(i+.3)/15; b=(.5,1.2,2.0)[i%3]; R=.043; kula('hs',(.010,.007,.015),SP,KR,(.012*math.cos(2*a)+R*math.cos(b),(.128+R*math.sin(b)*.9)*math.cos(a),(.134+R*math.sin(b)*.9)*math.sin(a)),(0,0,0))
        def form(u,v):
            br=.150+.075*u; w=v*(1.75-.35*u); x=.150-.64*u; return (x,br*math.sin(w)*1.08,.030+(.150+.02*u)*math.cos(w)-.030*u+.045*u*u)
        s.tyg=Tyg(K,'mantel',form,lambda u,v,q:(0,.030*u*v*(math.cos,math.sin)[q](5.2*u),(.062*u**1.2)*(math.cos,math.sin)[q](6.0*u+.6*v)),tj=.010,namn='mantel')
        HB=nod('halsband',s.fram,(.196,0,.060)); HB.rotation_euler=(0,math.radians(-52),0); obj('hb',*ringar([((0,0,z),.098,.104,2) for z in ()] or [((0,0,-.014),.100,.100,2),((0,0,-.012),.108,.108,2),((0,0,.012),.106,.106,2),((0,0,.014),.098,.098,2)],36),GU,HB)
        kula('häng',(.012,.022,.026),mat('rubin','#E0263C',.12,coat=1.),s.fram,(.268,0,-.040)); kula('häng2',(.008,.029,.033),GU,s.fram,(.262,0,-.040)); s.kung=[C,KR,HB]+[o for o in s.fram.children if o.name.startswith('häng')]+[s.tyg.o]
    def klä(s,på,f=None):
        """krona och mantel av eller på"""
        for r in s.kung:
            for o in [r]+list(r.children_recursive): o.hide_render=not på; f is not None and o.keyframe_insert('hide_render',frame=f)
class Katt(Djur):
    KATT=True; STOR=.62; FOT=.020
    def __init__(s):
        PÄ=mat('kpäls','#E8893A',.78,sss=.04); RA=mat('krand','#B9561C',.8); VI=mat('kvit','#FFF6EA',.8,sss=.05); s.TASS=VI; DR=mat('kdräkt','#22B3C4',.42,coat=.35); DR2=mat('kdräkt2','#123A5E',.45,coat=.3); GU=mat('gul','#FFC233',.55); s.B={}; s.LL={}; RO=mat('knos','#F0788A',.4)
        s.rot=nod('katt'); K=s.kropp=nod('kkropp',s.rot); s.fram=nod('kfram',K); s.bak=nod('kbak',K)
        obj('bål1',*xrör([(-.07,0,.01,.01),(-.062,0,.05,.054),(-.02,0,.068,.074),(.05,0,.074,.082),(.10,.002,.070,.078),(.135,.008,.050,.058),(.150,.010,.02,.02),(.152,.01,.002,.002)]),DR,s.fram,sub=1); obj('bål2',*xrör([(-.170,.010,.002,.002),(-.166,.010,.03,.03),(-.145,.008,.056,.060),(-.10,.004,.070,.075),(-.04,0,.068,.072),(.03,0,.060,.066),(.06,0,.01,.01)]),DR,s.bak,sub=1)
        obj('bälte',*xrör([(-.074,.002,.071,.076),(-.072,.002,.078,.083),(-.050,.002,.078,.083),(-.048,.002,.070,.075)]),GU,s.bak)
        for q,sd in (('v',1),('h',-1)): s.ben_(q+'f',s.fram,(.092,sd*.046,-.026),.090,.086,(.034,.025,.021),False,DR,PÄ,(.032,.025,.019)); s.ben_(q+'b',s.bak,(-.108,sd*.048,-.010),.100,.098,(.046,.028,.021),True,DR,PÄ,(.032,.025,.019))
        for q in s.B: a,b,c=s.B[q]; obj('kuff',*ringar([((0,0,z),r,r,2) for z,r in ((.012,.022),(.010,.031),(-.014,.031),(-.016,.022))],24),GU,b); [obj('rb',*ringar([((0,0,-z-d),r+o_,r+o_,2) for d,o_ in ((-.006,-.001),(-.004,.0018),(.004,.0018),(.006,-.001))],20),RA,b) for z,r in ((.036,.0245),(.058,.0230))]
        h=s.hals=nod('khals',s.fram,(.105,0,.045)); obj('hals',*xrör([(-.03,-.03,.02,.02),(-.02,-.02,.052,.054),(.01,.02,.050,.050),(.035,.05,.044,.044)]),DR,h,sub=1); obj('kragek',*xrör([(.012,.020,.046,.046),(.014,.023,.054,.053),(.022,.034,.053,.052),(.024,.037,.044,.044)]),GU,h)
        H=s.huv=nod('khuv',h,(.044,0,.092)); kula('skalle',(.082,.090,.078),PÄ,H,(0,0,.016),e=2.2); 
        for sd in (1,-1): kula('kind',(.046,.042,.036),VI,H,(.050,sd*.026,-.018)); kula('mor',(.022,.021,.017),VI,H,(.088,sd*.016,-.020))
        kula('hak',(.030,.032,.020),VI,H,(.056,0,-.044)); kula('nos',(.008,.011,.008),RO,H,(.108,0,-.006))
        j=s.käke=nod('kkäke',H,(.040,0,-.030)); kula('underkäke',(.034,.022,.010),VI,j,(.034,0,-.012)); kula('gap',(.026,.017,.007),mat('munröd','#8A1F2C',.5),j,(.036,0,-.004)); kula('tungk',(.014,.010,.005),mat('tunga','#F0705F',.45),j,(.044,0,.001))
        for sd in (1,-1):
            for i in (-1,0,1): obj('morr',*rör([(.084,sd*.024,-.016+.006*i),(.092,sd*.070,-.012+.014*i),(.078,sd*.112,-.014+.024*i)],[.0013,.0011,.0004],6),mat('morrhår','#FFFFFF',.5),H)
        s.öron=[]; s.ÖR=[(0,0,0),(0,0,0)]
        for sd in (1,-1):
            o=nod('köra',H,(-.012,sd*.052,.074)); o.scale=(1,1,1)
            def örat(k,dx,m,dj): obj('öra',*ringar([((dx-.004*u,sd*(.010*u+.020*u*u),.108*k*u-.022),.017*dj*(1-u)**.8+.0012,.046*k*(1-u**1.25)+.0022,2.1) for u in np.linspace(0,1,12)],22),m,o)
            örat(1.,0,PÄ,1.); örat(.74,.0085,RO,.75)
            s.öron.append(o)
        s.ansikte(H,.052,.037,.026,.027,'#8FC23A',True,PÄ)
        for y,a in ((0,0),(.020,.35),(-.020,-.35)): obj('ränd',*rör([(.058-abs(y)*.5,y,.080-abs(y)*.25),(.022,y*1.5,.097-abs(y)*.4),(-.022,y*1.9,.094-abs(y)*.4)],[.0030,.0052,.0030],8),RA,H)
        for sd in (1,-1):
            for zz in (.010,-.010): obj('ränd',*rör([(.044,sd*.078,zz-.006),(.014,sd*.0905,zz+.004),(-.018,sd*.089,zz+.012)],[.0024,.0048,.0026],8),RA,H)
        s.svans=[]; far=s.bak; p=(-.158,0,.030)
        for i in range(7): o=nod('ksv%d'%i,far,p); r=.019-.0004*i; obj('sv',*xrör([(.008,0,r*.5,r*.5),(0,0,r,r),(-.036,0,r,r),(-.048,0,r*.6,r*.6)],14),(PÄ,RA)[i%2] if i<6 else RA,o); s.svans.append(o); far=o; p=(-.037,0,0)
        # märket: egen tass på bröstet
        n=36; V=[(0,0,0)]+[(-.004-.006*(1 if 1 else 0),.040*math.cos(2*math.pi*i/n),.040*math.sin(2*math.pi*i/n)) for i in range(n)]; uv=[(.5,.5)]+[(.5+.5*math.cos(2*math.pi*i/n),.5+.5*math.sin(2*math.pi*i/n)) for i in range(n)]; s.märke=obj('märke',V,[(0,i+1,(i+1)%n+1) for i in range(n)],bildmat('tass',N_+'tyg/tass.png',.4,.4,.15),s.fram,(.158,0,-.012),(0,math.radians(8),0),uv=uv)
        s.märke2=obj('märke2',[(0,0,.0)]+[(-.034*math.cos(2*math.pi*i/n),.034*math.sin(2*math.pi*i/n),.006*1) for i in range(n)],[(0,i+1,(i+1)%n+1) for i in range(n)],bildmat('tass2',N_+'tyg/tass.png',.4,.4,.15),s.fram,(.062,0,-.084),(0,math.radians(4),0),uv=[(.5,.5)]+[(.5+.5*math.sin(2*math.pi*i/n),.5-.5*math.cos(2*math.pi*i/n)) for i in range(n)]); s.märke2.hide_render=True   # syns när katten står på bakbenen
        def form(u,v): w=v*(1.35-.25*u); br=.062+.085*u; return (.098-.40*u,br*math.sin(w)*1.15,.030+(.072+.03*u)*math.cos(w)+.05*u*u)
        s.tyg=Tyg(K,'kappa',form,lambda u,v,q:(0,.020*u*v*(math.cos,math.sin)[q](6*u),(.056*u**1.15)*(math.cos,math.sin)[q](7.0*u+.7*v)),tj=.005,namn='kappa'); s.hjälte=[s.tyg.o,s.märke]
        # knappar som håller kappan
        for sd in (1,-1): kula('knk',(.009,.011,.011),GU,s.fram,(.118,sd*.040,.052))
        s.dräktdelar=[o for o in s.rot.children_recursive if o.type=='MESH' and o.data.materials and o.data.materials[0] in (DR,DR2,GU)]; s.PÄ=PÄ
    def klä(s,på):
        """superhjältedräkten av eller på (av = vanlig orange katt)"""
        s.tyg.o.hide_render=s.märke.hide_render=not på
        if not på:
            for o in s.dräktdelar:
                n=o.name.split('.')[0]
                if n in ('bälte','kuff','kragek','sida','knk'): o.hide_render=True
                else: o.data=o.data.copy(); o.data.materials[0]=s.PÄ
SITT={'vf':(4,0,0),'hf':(4,0,0),'vb':(78,-128,50),'hb':(78,-128,50)}
