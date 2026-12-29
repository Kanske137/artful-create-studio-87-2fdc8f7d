"""Dopfilmens nya figurer: Sofia (Petras kompis, nybliven mamma), barnet Alma och kaninen."""
import sys; sys.path.insert(0,'/home/claude/film3d/a'); from petra import *
class Sofia(Mjuk):
    def __init__(s):
        super().__init__(seed=21); HU=mat('shud','#C48457',.5,sss=.12); NÄ=mat('snäs','#B86F48',.45,sss=.12); KL=mat('sklän','#5FA38A',.8); KL2=mat('skrage','#FFF6E6',.7); HÅ=mat('shår','#3B2118',.7,coat=.1); SK=mat('ssko','#F0705F',.5)
        byt(s,{'skalle':HU,'öra':HU,'lock':HU,'nacke':HU,'öra2':NÄ,'näsan':NÄ,'öv':HU,'öh':HU,'uv':HU,'uh':HU,'lv':HU,'lh':HU,'vv':HU,'vh':HU,'n':HU,'f':HU,'t':HU,'bål':KL,'halskant':KL2,'skov':SK,'skoh':SK,'hälkappa':KL2,'strumpav':KL2,'strumpah':KL2},('mustasch','band','hår','fl','lapp','svettv','svetth','sv2','klocka','brynhår','byxa','linning','benv','benh','kantv','kanth','rand','munnen','tänder','tungan','strumpav','strumpah'))
        # klänning: kjol, skärp, krage, puffärmar, prickar
        P=[(.075,.140,.108),(.05,.150,.118),(.0,.166,.134),(-.08,.186,.158),(-.16,.203,.178),(-.235,.216,.192),(-.245,.214,.190),(-.243,.200,.176),(-.10,.170,.140)]; V,F=ringar([((0,0,z),b,a,2.2) for z,a,b in P],48,False); obj('kjol',V,F,KL,s.höft,sub=1)
        V,F=ringar([((0,0,z),b,a,2.3) for z,a,b in [(.052,.1475,.1165),(.058,.154,.1225),(.082,.150,.1195),(.088,.142,.112)]],40); obj('skärp',V,F,KL2,s.höft)
        for q in 'vh': V,F=ringar([((0,0,-z),r,r,2) for z,r in [(-.058,.010),(-.050,.036),(-.030,.058),(.0,.069),(.035,.070),(.062,.060),(.068,.050)]],28); obj('puff',V,F,KL,s.A[q][0])
        for sd in (1,-1): V,F=klot(.030,.052,.010,20,10); obj('krage',V,F,KL2,s.rygg,(.066,sd*.044,.386),(math.radians(sd*-14),math.radians(44),math.radians(sd*24)))
        for rad,z in enumerate((.010,-.040,-.090,-.140,-.190,-.225)):
            k=0
            while k<len(P)-4 and P[k+1][0]>z: k+=1
            u=(z-P[k][0])/(P[k+1][0]-P[k][0]); ra=P[k][1]*(1-u)+P[k+1][1]*u; rb=P[k][2]*(1-u)+P[k+1][2]*u; f=lambda v:math.copysign(abs(v)**(2/2.2),v)
            for i in range(16): a=2*math.pi*(i+.5*(rad%2))/16; ca,sa=math.cos(a),math.sin(a); obj('prick',*klot(.0035,.0088,.0088,10,6),KL2,s.höft,(rb*f(ca)*1.004,ra*f(sa)*1.004,z),(0,0,math.atan2(sa/ra,ca/rb)))
        rnd=random.Random(5); c=s.hc; dl=[]; n=0
        V,F=klot(RX*1.04,RY*1.05,RZ*1.04,40,26,E); obj('hårbotten',V,[q for q in F if all(V[i][2]/RZ>(.60*max(0,V[i][0]/RX)**.7 if V[i][0]>0 else -.95) for i in q)],HÅ,c)
        # stora lockar i tre lager
        while n<230:
            a=rnd.uniform(0,2*math.pi); zz=rnd.uniform(-.98,1); cp=math.sqrt(1-zz*zz); d=Vector((cp*math.cos(a),cp*math.sin(a),zz)); p=ytp((d.x*RX,d.y*RY,d.z*RZ),0)
            gräns=(.115 if abs(p.y)<.07 else .085) if p.x>.055 else (-.005 if p.x>.0 else -.20)
            if p.z<gräns: continue
            ut=rnd.uniform(.012,.050)*(1.15 if p.x<.05 else .75); r=rnd.uniform(.034,.050); q=p+d*ut; dl.append((*klot(r,r,r*.94,12,8),tuple(q))); n+=1
        for sd in (1,-1):
            for i in range(16): z=rnd.uniform(-.235,-.02); r=rnd.uniform(.032,.046); dl.append((*klot(r,r,r,12,8),(rnd.uniform(-.13,-.012),sd*rnd.uniform(.135,.195)*(1-.55*max(0,-z-.15)/.1),z)))
        for i in range(22): z=rnd.uniform(-.25,-.10); r=rnd.uniform(.034,.048); dl.append((*klot(r,r,r,12,8),(rnd.uniform(-.17,-.10),rnd.uniform(-.13,.13),z)))
        V,F=ihop(dl); obj('lockar',V,F,HÅ,c)
        s.ansikte(bryn='#2C1810',kind='#D9634E',fräknar=False,ring='#FFC233',frans='#1E110C',läpp='#B2453C')
class Kanin:
    """mjukiskaninen från födelsetavlan. Origo i magen."""
    def __init__(s,far=None,k=1.):
        s.rot=nod('kanin',far); s.rot.scale=(k,)*3; R=s.rot; BE=mat('kbeige','#CDB89E',.95); LJ=mat('kljus','#EADFCF',.95); SV=mat('svart','#101525',.35,coat=.4); RO=mat('krosa','#E7A79B',.9)
        obj('km',*klot(.030,.036,.045,20,14),BE,R,(0,0,-.004)); obj('kmag',*klot(.012,.022,.028,16,10),LJ,R,(.022,0,-.004)); obj('kh',*klot(.037,.041,.037,22,14),BE,R,(.004,0,.066)); obj('knos',*klot(.014,.020,.014,14,10),LJ,R,(.034,0,.056)); obj('kno',*klot(.005,.006,.004,10,6),RO,R,(.048,0,.061))
        for sd in (1,-1):
            o=nod('köra',R,(-.004,sd*.018,.094)); o.rotation_euler=(math.radians(-13*sd),math.radians(-6),0); obj('kö',*klot(.009,.0135,.044,14,12),BE,o,(0,0,.036)); obj('kö2',*klot(.004,.0075,.032,12,10),RO,o,(.007,0,.036)); obj('kög',*klot(.0045,.0050,.0056,10,8),SV,R,(.0375,sd*.0165,.071))
            obj('karm',*rör([(.006,sd*.030,.026),(.020,sd*.046,.006),(.026,sd*.044,-.016)],[.012,.012,.013],12),BE,R); obj('kben',*rör([(.006,sd*.018,-.036),(.022,sd*.026,-.060),(.034,sd*.027,-.066)],[.014,.014,.016],12),BE,R)
class Alma:
    """barnet, exakt 0,51 lång från hjässa till häl. Origo mellan hälarna, +x framåt."""
    L=.51
    def __init__(s,far=None,kanin=True):
        s.rot=nod('alma',far); R=s.rot; HU=mat('ahud','#DDA57C',.5,sss=.15); NÄ=mat('anäs','#CF8C66',.5,sss=.15); KL=mat('akolt','#FFFBF2',.8,sss=.05); SP=mat('aspets','#FFFFFF',.7); SV=mat('svart','#101525',.35,coat=.4); GL=mat('glansljus','#FFFFFF',.2,glöd=1.5); HÅ=mat('ahår','#4A2A1C',.7); RO=mat('arosett','#F6B3A6',.6); KI=mat('akind','#EB7B66',.6,alfa=.45); MU=mat('munröd','#8A1F2C',.5); TU=mat('tunga','#F0705F',.45)
        hr=(.099,.105,.100); s.hals=nod('ahals',R,(0,0,.325)); H=nod('ahuv',s.hals,(0,0,Alma.L-.325-hr[2])); s.huv=H; s.kropp=nod('akropp',R,(0,0,.21))
        yt=lambda y,z:hr[0]*max(0,1-(y/hr[1])**2-(z/hr[2])**2)**.5
        obj('ah',*klot(*hr,36,24,2.12),HU,H)
        for sd in (1,-1): obj('aö',*klot(.013,.013,.021,14,10),HU,H,(-.006,sd*.098,-.012))
        obj('an',*klot(.017,.017,.015,16,12),NÄ,H,(.094,0,-.016)); s.ögon=[]; s.blund=[]
        for sd in (1,-1):
            e=nod('aög',H,(yt(.036,.006)-.002,sd*.036,.006)); obj('aö1',*klot(.008,.0135,.0165,16,12),SV,e); obj('aö2',*klot(.003,.0045,.0050,10,8),GL,e,(.0075,-.004,.005)); s.ögon.append(e)
            b=nod('abl',H,(0,0,0)); obj('abli',*rör([(yt(y,z)+.001,sd*y,z) for y,z in ((.020,.004),(.028,-.003),(.036,-.005),(.044,-.003),(.052,.004))],[.0022,.0030,.0032,.0030,.0020],8),mat('hår','#4A2415',.75),b); s.blund.append(b)
            obj('ak',*klot(.004,.019,.015,16,10),KI,H,(yt(.058,-.030)-.0005,sd*.058,-.030),(0,math.radians(14),sd*math.radians(38))); obj('abr',*rör([(yt(y,z)+.001,sd*y,z) for y,z in ((.026,.036),(.036,.040),(.046,.037))],[.0020,.0032,.0018],8),HÅ,H)
        s.mun=nod('amun',H,(yt(0,-.047),0,-.047)); V=[];F=[]; n=18
        def fläck(z0,h,w,ut,m,far):
            V=[(ut,0,z0)]+[(ut-.25*(w*math.cos(a))**2/.09,w*math.cos(a),z0+min(0,h*math.sin(a))) for a in np.linspace(math.pi,2*math.pi,n)]; obj('amu',V,[(0,i,i+1) for i in range(1,n)],m,far,slät=False)
        fläck(.006,.026,.026,.002,MU,s.mun); fläck(-.010,.010,.014,.0035,TU,s.mun)
        s.ler=nod('aler',H); obj('al',*rör([(yt(y,z)+.001,y,z) for y,z in ((-.018,-.040),(-.009,-.046),(0,-.048),(.009,-.046),(.018,-.040))],[.0022,.0028,.0028,.0028,.0022],8),MU,s.ler)
        # hårtofs
        for a,l,b in ((0,.052,0),(.5,.044,.010),(-.55,.046,-.011),(1.1,.034,.018),(-1.1,.034,-.018)): obj('at',*rör([(.010,b,.088),(.018,b+.010*a,.088+l*.55),(.034,b+.020*a,.088+l*.95)],[.0085,.0070,.0018],10),HÅ,H)
        # dopkolt till knäna, spets och rosett
        P=[(.335,.044,.042),(.328,.060,.054),(.305,.076,.064),(.26,.086,.074),(.20,.098,.086),(.14,.112,.098),(.098,.120,.106),(.092,.117,.103),(.094,.104,.090),(.15,.08,.07)]; V,F=ringar([((0,0,z-.21),b,a,2.1) for z,a,b in P],40,False); obj('akl',V,F,KL,s.kropp,sub=1); 
        for i in range(26): a=2*math.pi*i/26; obj('asp',*klot(.013,.013,.011,12,8),SP,s.kropp,(.102*math.cos(a),.117*math.sin(a),.094-.21))
        for i in range(14): a=2*math.pi*i/14; obj('asp',*klot(.013,.013,.009,12,8),SP,s.kropp,(.050*math.cos(a),.056*math.sin(a),.329-.21))
        for sd in (1,-1): obj('aro',*klot(.008,.017,.011,14,10),RO,s.kropp,(.069,sd*.015,.298-.21),(sd*.35,0,0))
        obj('aro',*klot(.009,.008,.008,12,8),RO,s.kropp,(.073,0,.298-.21)); s.ben={}; s.arm={}
        for q,sd in (('v',1),('h',-1)):
            b=nod('aben',R,(0,sd*.046,.150)); s.ben[q]=b; obj('al1',*kapsel(.036,.028,.085,20,h=6),HU,b); obj('al2',*klot(.030,.030,.012,16,8),HU,b,(0,0,-.082)); obj('afo',*klot(.042,.026,.022,18,12,2.3),HU,b,(.018,0,-.128)); obj('atå',*klot(.010,.012,.010,10,8),HU,b,(.052,-sd*.008,-.124)); obj('avr',*ringar([((0,0,-z),r,r,2) for z,r in ((.098,.022),(.112,.024),(.128,.026))],16),HU,b)
            t=nod('aarm',s.kropp,(.0,sd*.066,.300-.21)); k=nod('aarmb',t,(0,0,-.062)); s.arm[q]=(t,k); obj('aa1',*kapsel(.034,.030,.062,20,h=6),KL,t); obj('aa2',*kapsel(.027,.021,.046,20,h=6),HU,k); obj('aha',*klot(.024,.024,.026,16,12),HU,k,(0,0,-.070)); obj('amu',*ringar([((0,0,-z),r,r,2) for z,r in ((-.004,.029),(.0,.034),(.012,.034),(.016,.029))],20),SP,k)
        if kanin: s.kan=Kanin(s.kropp,.80); s.kan.rot.location=(.108,.0,.205-.21)
        s.blunda(0,0.); s.le(0,True)
    def blunda(s,f,k):
        for e,b in zip(s.ögon,s.blund): nyckel(e,f,skala=(1,1,1) if k<.5 else .0001); nyckel(b,f,skala=.0001 if k<.5 else 1.)
    def le(s,f,öppen): nyckel(s.mun,f,skala=1. if öppen else .0001); nyckel(s.ler,f,skala=.0001 if öppen else 1.)
    def armar(s,f,v,h):
        g=math.radians
        for q,(a,b) in zip('vh',(v,h)): nyckel(s.arm[q][0],f,tuple(g(x) for x in a)); nyckel(s.arm[q][1],f,(0,g(b),0))
    def hand(s,f,q,mål):
        """handen når mål i kroppens rum (origo i magen, +x framåt)"""
        sd=1 if q=='v' else -1; mål=Vector(mål); A=Vector((0,sd*.066,.300-.21)); L1,L2=.062,.070; d=mål-A; D=min(d.length,L1+L2-.002); n=d.normalized(); a=math.acos(max(-1,min(1,(L1*L1+D*D-L2*L2)/(2*L1*D)))); h=Vector((-.2,sd*1.0,-.4)); pe=(h-h.dot(n)*n).normalized(); u=(n*math.cos(a)+pe*math.sin(a)).normalized(); v=(mål-A-u*L1).normalized(); X=(v-v.dot(u)*u); X=X.normalized() if X.length>1e-5 else Vector((1,0,0)); Z=-u; R=Matrix((X,Z.cross(X),Z)).transposed(); b=math.acos(max(-1,min(1,u.dot(v)))); lok=R.to_quaternion(); t,k=s.arm[q]; t.rotation_mode='QUATERNION'
        if t.get('q0') is not None and Quaternion(t['q0']).dot(lok)<0: lok=-lok
        t['q0']=list(lok); t.rotation_quaternion=lok; t.keyframe_insert('rotation_quaternion',frame=f); nyckel(k,f,(0,-b,0))
