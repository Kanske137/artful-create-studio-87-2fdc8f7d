"""Petra, Arthenas andra maskot. Samma kropp, näsa och ögon som Göran, egen siluett: stor hårknut med en penna i, randig tröja och hängselbyxor."""
from varld import *
def ytp(d,ut=0.):
    """punkt på huvudets yta i riktningen d, ut meter utanför"""
    d=Vector(d).normalized(); t=(abs(d.x/RX)**E+abs(d.y/RY)**E+abs(d.z/RZ)**E)**(-1/E); return d*(t+ut)
def bågpunkter(a,b,n,ut0,ut1,höj=0.):
    a=Vector(a).normalized(); b=Vector(b).normalized(); w=math.acos(max(-1,min(1,a.dot(b)))); ut=[]
    for i in range(n): u=i/(n-1); d=(a*math.sin((1-u)*w)+b*math.sin(u*w))/math.sin(w); ut.append(ytp(d,ut0+(ut1-ut0)*u+höj*math.sin(math.pi*u)))
    return ut
BÅL=[(-.035,.100,.078,0),(.02,.128,.096,0),(.055,.139,.106,.002),(.09,.137,.106,.004),(.16,.132,.102,.006),(.24,.146,.110,.008),(.31,.146,.105,.006),(.355,.122,.088,.004),(.385,.078,.064,.006),(.398,.055,.05,.008)]
def bålmått(z):
    k=0
    while k<len(BÅL)-2 and BÅL[k+1][0]<z: k+=1
    q=(z-BÅL[k][0])/(BÅL[k+1][0]-BÅL[k][0]); return [BÅL[k][i]*(1-q)+BÅL[k+1][i]*q for i in (1,2,3)]
def fram(y,z,ut): a,b,x0=bålmått(z); return x0+b*max(.05,1-abs(y/a)**2.35)**(1/2.35)+ut
class Mjuk(Figur):
    """Figur utan mustasch: fransar, bryn, rosiga kinder, örhängen och fyra munnar (visa väljer)."""
    def ansikte(s,bryn='#8A4F16',kind='#F48A78',fräknar=True,ring='#FC4C02',frans='#3A2416',läpp='#D9574A'):
        c=s.hc; BR=mat('bryn'+bryn,bryn,.7); ORA=mat('ring'+ring,ring,.4,coat=.4)
        for i,sd in enumerate((1,-1)):
            lo=s.lock[i]
            for w,l in ((26,.020),(44,.027),(62,.030)): a=math.radians(w)*sd; p0=Vector((.0495*math.cos(a),.0535*math.sin(a),.002)); ut=Vector((math.cos(a)*.55,math.sin(a)*1.05,.35)).normalized(); obj('frans',*rör([p0,p0+ut*l*.55+Vector((0,0,.001)),p0+ut*l+Vector((0,0,.006))],[.0036,.0030,.0010],8),mat('frans'+frans,frans,.6),lo)
            obj('bryn2',*rör([(.010,-sd*.034,-.006),(.018,-sd*.012,.004),(.016,sd*.014,.006),(.002,sd*.038,-.004)],[.0055,.0082,.0076,.004],10),BR,s.bryn[i])
            obj('kind',*klot(.006,.030,.022,20,12),mat('kind'+kind,kind,.6,alfa=.42),c,(ytx(sd*.108,-.052)-.001,sd*.108,-.052),(0,math.radians(8),sd*math.radians(34)))
            for y,z in (() if not fräknar else ((.052,-.018),(.068,-.030),(.082,-.016),(.064,-.006))): obj('fräkne',*klot(.0022,.0042,.0042,10,6),mat('fräkne','#C97A4E',.7),c,(ytx(sd*y,z)+.0006,sd*y,z),(0,0,sd*math.radians(20)))
            V,F=rör([(.0,.017*math.cos(q),-.017+.017*math.sin(q)) for q in np.linspace(math.pi/2,math.pi/2+2*math.pi,22)],[.0042]*22,8); obj('örhänge',V,F,ORA,c,(-.006,sd*.186,-.052))
        # munnar: glad, liten, oj, orolig
        RÖ=mat('munröd','#8A1F2C',.5); GL=mat('öga','#FFFFFF',.12,coat=.6); TU=mat('tunga','#F0705F',.45); LÄ=mat('läpp'+läpp,läpp,.5); s.munnar={}
        def mun(namn): m=nod('mun_'+namn,c); s.munnar[namn]=m; return m
        def linje(pts,r,m,far): obj('ml',*rör([(ytx(y,z)+.003,y,z) for y,z in pts],[r]*len(pts),8),m,far)
        m=mun('glad'); tp=lambda u:-.080+.016*u*u; bt=lambda u:-.080+.016*u*u-.060*math.sqrt(max(0,1-u*u)); dekal('mg',tp,bt,.072,RÖ,m,.003); dekal('tg',lambda u:-.0795+.016*u*u,lambda u:-.0795+.016*u*u-.019*(1-abs(u)**6),.065,GL,m,.0055); dekal('tug',lambda u:-.112+.012*(1-u*u)-.004,lambda u:-.112+.012*(1-u*u)-.004-.022*math.sqrt(max(0,1-u*u)),.038,TU,m,.005); linje([(.080*math.sin(a)*1.0,-.080+.016*math.sin(a)**2) for a in np.linspace(-1.45,1.45,15)],.0042,LÄ,m)
        m=mun('liten'); linje([(y,-.098+.020*(y/.05)**2) for y in np.linspace(-.05,.05,13)],.0058,RÖ,m)
        m=mun('oj'); dekal('mo',lambda u:-.108+.026*math.sqrt(max(0,1-u*u)),lambda u:-.108-.030*math.sqrt(max(0,1-u*u)),.024,RÖ,m,.003); linje([(.026*math.cos(a),-.110+.031*math.sin(a)) for a in np.linspace(0,2*math.pi,21)],.0048,LÄ,m)
        m=mun('orolig'); linje([(y,-.106+.006*math.sin(y*120)-.012*(y/.05)**2) for y in np.linspace(-.05,.05,19)],.0058,RÖ,m)
        s.visa(None,'glad')
    def visa(s,f,vilken):
        for n,m in s.munnar.items():
            for o in m.children_recursive:
                o.hide_render=n!=vilken
                if f is not None: o.keyframe_insert('hide_render',frame=f)
class Petra(Mjuk):
    def __init__(s):
        super().__init__(seed=11); HU=mat('hud','#F3B28A'); TR=mat('ptr','#FFF3E0',.8); RA=mat('prand','#FC4C02',.8); JE=mat('jeans','#26375C',.88); JE2=mat('jeans2','#43597F',.88); SÖ=mat('sömmar','#FFC233',.6); SK=mat('psko2','#2C9C93',.55); VI=mat('vit','#FFF8EC',.65); HÅ=mat('phår2','#E3A23A',.55,coat=.12); HM=mat('phår3','#C98222',.6); NÄ=mat('pnäs','#F08F70',.45,sss=.15); BR=mat('pbryn','#8A4F16',.7); ORA=mat('orange','#FC4C02',.4,coat=.4)
        byt(s,{'bål':TR,'öv':TR,'öh':TR,'uv':TR,'uh':TR,'halskant':RA,'byxa':JE,'linning':JE,'skov':SK,'skoh':SK,'hälkappa':VI,'näsan':NÄ,'strumpav':VI,'strumpah':VI},('mustasch','band','hår','fl','lapp','svettv','svetth','sv2','klocka','brynhår','benv','benh','kantv','kanth','lv','lh','vv','vh','rand','munnen','tänder','tungan'))
        # randig tröja
        for z in (.095,.135,.175,.215,.255,.295,.335):
            V,F=ringar([((bålmått(z+d)[2],0,z+d),bålmått(z+d)[1]+o,bålmått(z+d)[0]+o,2.35) for d,o in ((-.0085,.0005),(-.006,.0035),(.006,.0035),(.0085,.0005))],40); obj('prand',V,F,RA,s.rygg)
        for q in 'vh':
            t,k,h=s.A[q]
            for L,r0,r1,n,far,zz in ((.165,.052,.041,3,t,(.045,.085,.125)),(.15,.041,.033,3,k,(.005,.045,.085))):
                for z in zz: r=r0+(r1-r0)*z/L; V,F=ringar([((0,0,-z-d),r+o,r+o,2) for d,o in ((-.0085,.0005),(-.006,.003),(.006,.003),(.0085,.0005))],26); obj('prand',V,F,RA,far)
            V,F=ringar([((0,0,-z),r,r,2.2) for z,r in [(.114,.036),(.117,.0415),(.146,.0415),(.149,.034)]],24); obj('mudd',V,F,RA,k)
        # hängselbyxor: bröstlapp, ficka, hängslen, knappar
        def lapp(namn,y0,y1,z0,z1,ut,m,runda=0.):
            V=[];F=[];n=16;j_=8
            for j in range(j_+1):
                for i in range(n+1): v=j/j_; z=z1+(z0-z1)*v; kv=1-.10*(1-v); y=(y0+(y1-y0)*i/n)*kv; V.append((fram(y,z,ut),y,z))
            for j in range(j_):
                for i in range(n): a=j*(n+1)+i; F.append((a,a+n+1,a+n+2,a+1))
            o=obj(namn,V,F,m,s.rygg); so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.007; so.offset=1; return o
        lapp('bröstlapp',-.092,.092,.02,.262,.0035,JE); lapp('ficka',-.048,.048,.128,.205,.0115,JE2)
        obj('ficksöm',*rör([(fram(y,.199,.021),y,.199) for y in np.linspace(-.040,.040,9)],[.0022]*9,6),SÖ,s.rygg)
        for sd in (1,-1):
            pts=[(fram(sd*.070,.245,.012),sd*.070,.245),(fram(sd*.076,.31,.011),sd*.076,.31),(.074,sd*.082,.372),(.030,sd*.086,.402),(-.025,sd*.084,.400),(-.072,sd*.072,.362),(-.106,sd*.055,.290),(-.113,sd*.035,.200),(-.112,sd*.022,.10),(-.112,sd*.02,.05)]
            from scipy.interpolate import CubicSpline
            c=CubicSpline(range(len(pts)),np.array(pts)); P=[tuple(c(u)) for u in np.linspace(0,len(pts)-1,34)]
            for dy in (-.0085,0,.0085): obj('hängsle',*rör([(x,y+dy,z) for x,y,z in P],[.0085]*34,10),JE,s.rygg)
            V,F=klot(.007,.014,.014,18,10); obj('knapp',V,F,SÖ,s.rygg,(fram(sd*.070,.245,.024),sd*.070,.245))
        V,F=ringar([((0,0,z),b,a,2.3) for z,a,b in [(.030,.156,.1215),(.036,.161,.127),(.066,.159,.1255),(.072,.151,.117)]],40); obj('linning2',V,F,JE2,s.höft)
        for q in 'vh':
            t,k,f=s.L[q]; V,F=kapsel(.092,.076,.245,buk=lambda u:.004*math.sin(math.pi*u)); obj('jl',V,F,JE,t); V,F=ringar([((0,0,-z),r,r,2) for z,r in [(-.074,.012),(-.055,.050),(-.02,.073),(.03,.077),(.10,.073),(.168,.071),(.17,.064)]],30); obj('jv',V,F,JE,k)
            V,F=ringar([((0,0,-z),r,r,2) for z,r in [(.150,.066),(.153,.0765),(.158,.0785),(.183,.0785),(.188,.0765),(.190,.066)]],30); obj('uppvik',V,F,JE2,k)
        # huvudet: hår, knut, penna, lugg, fransar, örhängen, fräknar, rosiga kinder
        c=s.hc; rnd=random.Random(6); KN=Vector((-.075,0,.205)); topp=(-.42,0,1.)
        V,F=klot(RX*1.035,RY*1.045,RZ*1.035,48,30,E); keep=[]
        def innanför(x,y,z):
            """sant där håret täcker"""
            fx=x/RX; linje=.62*max(0,fx)**.8 if fx>0 else -.62*min(1,(-fx)*1.6)**.9; return z/RZ>linje-.02
        for f_ in F:
            if all(innanför(*V[i]) for i in f_): keep.append(f_)
        obj('hårbotten',V,keep,HÅ,c)
        # slingor från hårfästet upp till knuten
        n=46; dl=[]
        for i in range(n):
            a=2*math.pi*i/n; ca,sa=math.cos(a),math.sin(a); z=.62*max(0,ca)**.8 if ca>0 else -.62*min(1,-ca*1.6)**.9; d=(ca*math.sqrt(max(.05,1-z*z))*RX,sa*math.sqrt(max(.05,1-z*z))*RY,z*RZ); P=bågpunkter(d,(topp[0]*RX,rnd.uniform(-.05,.05)*RY,topp[2]*RZ),12,.004,.012,.006); r=rnd.uniform(.0135,.0175); dl.append((*rör(P,[r*(.62+.38*math.sin(math.pi*min(1,.18+u*.8))) for u in np.linspace(0,1,12)],10),(0,0,0)))
        for i in range(2): V,F=ihop(dl[i::2]); obj('slingor',V,F,(HÅ,HÅ)[i],c)
        kn=nod('knut',c,KN); s.knut=kn; V,F=klot(.088,.096,.080,30,20,2.1); obj('kn',V,F,HÅ,kn,(0,0,.040)); 
        for i in range(9):
            a0=i*2*math.pi/9; P=[]
            for j in range(13): u=j/12; th=a0+u*2.1; fi=-.75+u*2.1; P.append((.092*math.cos(fi)*math.cos(th),.100*math.cos(fi)*math.sin(th),.040+.084*math.sin(fi)))
            obj('snurr',*rör(P,[.010+.010*math.sin(math.pi*j/12) for j in range(13)],10),HÅ,kn)
        V,F=ringar([((0,0,z),r,r,2) for z,r in [(-.030,.058),(-.026,.068),(-.012,.070),(-.008,.060)]],30); obj('snodd',V,F,ORA,kn)
        # lösa hårslingor vid öronen och på knuten
        for sd in (1,-1): obj('lös',*rör([ytp((.30*RX,sd*.95*RY,.40*RZ),.012),ytp((.34*RX,sd*1.0*RY,.12*RZ),.016),ytp((.30*RX,sd*1.0*RY,-.16*RZ),.018),ytp((.36*RX,sd*.98*RY,-.40*RZ),.022)],[.010,.012,.010,.003],10),HÅ,c)
        for a,l in ((.6,.05),(2.3,.06),(4.0,.045)): obj('tofs',*rör([(.05*math.cos(a),.05*math.sin(a),.105),(.07*math.cos(a),.07*math.sin(a),.105+l*.7),(.10*math.cos(a),.10*math.sin(a),.105+l)],[.008,.006,.002],8),HÅ,kn)
        # lugg: sned, från benan på hennes högra sida
        for i in range(9):
            u=i/8; a=(.62,-.34+.05*u,.80-.10*u); b=(.80-.42*u**1.4,.10+.86*u,.52-.22*u); P=bågpunkter((a[0]*RX,a[1]*RY,a[2]*RZ),(b[0]*RX,b[1]*RY,b[2]*RZ),10,.012,.013,.012); obj('lugg',*rör(P,[.014+.006*math.sin(math.pi*k/9)-.011*(k/9)**3 for k in range(10)],10),HÅ,c)
        for i in range(4):
            u=i/3; a=(.60,-.36-.03*u,.80-.08*u); b=(.70-.34*u,-.52-.42*u,.50-.18*u); P=bågpunkter((a[0]*RX,a[1]*RY,a[2]*RZ),(b[0]*RX,b[1]*RY,b[2]*RZ),9,.012,.012,.010); obj('lugg',*rör(P,[.014+.004*math.sin(math.pi*k/8)-.011*(k/8)**3 for k in range(9)],10),HÅ,c)
        # pennan
        pe=nod('penna',kn,(0,0,.045)); pe.rotation_euler=(math.radians(-62),math.radians(8),0); s.penna=pe; PO=mat('pennlack','#FC4C02',.35,coat=.6); V,F=ringar([((0,0,z),.0165,.0165,2) for z in (-.180,.170)],6); obj('pe',V,F,PO,pe,slät=False); V,F=ringar([((0,0,.170),.0160,.0160,2),((0,0,.212),.0052,.0052,2)],12); obj('trä',V,F,mat('pennträ','#F2D3A2',.7),pe); V,F=ringar([((0,0,.211),.0054,.0054,2),((0,0,.229),.0006,.0006,2)],10); obj('bly',V,F,mat('bly','#2A2E3A',.4),pe)
        V,F=ringar([((0,0,-.180),.0178,.0178,2),((0,0,-.204),.0178,.0178,2)],14); obj('hylsa',V,F,mat('krom','#E9EDF2',.2,metall=.8),pe); V,F=ringar([((0,0,z),r,r,2) for z,r in [(-.204,.0165),(-.228,.0165),(-.236,.010)]],14); obj('sudd',V,F,mat('sudd','#F59CA0',.7),pe)
        s.ansikte()
