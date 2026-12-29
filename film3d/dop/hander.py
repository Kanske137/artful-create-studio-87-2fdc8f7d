"""Händer med riktiga proportioner. Mobilens eget rum: x mot den som tittar på skärmen, y åt höger, z uppåt, mitten i mobilen.
grepp(far, sd): handen som håller. sd=1 är vänster hand (tummen längs vänster kant), sd=-1 höger hand.
pekare(far): höger hand med utsträckt pekfinger. Origo är fingertoppen mot glaset."""
from rum import *
def lera(namn,delar,m,far,voxel=.0013,mjuk=9):
    """slår ihop delarna till en enda mjuk form"""
    V,F=ihop([(v,f,(0,0,0)) for v,f in delar]); o=obj(namn,V,F,m,far); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=voxel; r.use_smooth_shade=True; s_=o.modifiers.new('m','SMOOTH'); s_.factor=.5; s_.iterations=mjuk; return o
def kl(c,r,rot=None):
    V,F=klot(*r,28,18); R=Euler(rot,'XYZ').to_matrix() if rot else Matrix.Identity(3); return [tuple(R@Vector(v)+Vector(c)) for v in V],F
def finger(P,ra,n=18):
    """mjukt böjt finger genom lederna P"""
    from scipy.interpolate import PchipInterpolator, CubicSpline
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; c=CubicSpline(d,P); r=PchipInterpolator(d,ra); u=np.linspace(0,d[-1],n); return rör([tuple(c(q)) for q in u],[float(r(q)) for q in u],16)
def nagel(p,rikt,normal,r,far,k=1.):
    """nagel på fingret: p fingertoppens mitt, rikt mot spetsen, normal utåt, r fingrets radie"""
    d=Vector(rikt).normalized(); n=Vector(normal); n=(n-n.dot(d)*d).normalized(); y=n.cross(d); M_=Matrix((n,y,d)).transposed(); V,F=klot(.0022,r*.66*k,r*.80*k,18,12,2.3); c=Vector(p)+n*(r*.86)+d*(r*.10); obj('nagel',[tuple(M_@Vector(v)+c) for v in V],F,mat('nagel','#FFD2BC',.32,coat=.5),far)
def ärm(P0,P1,r0,r1,far,start=.0,n=9):
    P0,P1=Vector(P0),Vector(P1); TR=mat('ptr','#FFF3E0',.8); RA=mat('prand','#FC4C02',.8); L=1/n
    for i in range(n): a,b=start+(1-start)*i*L,start+(1-start)*(i+1)*L; r=r0+(r1-r0)*a; obj('ärm',*rör([P0.lerp(P1,a),P0.lerp(P1,b)],[r,r+(r1-r0)*L],26),RA if i%2==0 else TR,far)
HANDLED=(-.030,-.036,-.104)
def grepp(far,sd=1,underarm=True,HU=None):
    HU=HU or mat('hud','#F3B28A',.5,sss=.12); S=lambda p:(p[0],p[1]*sd,p[2]); D=[]; A=nod('grepp',far)
    D+=[kl(S((-.0255,-.016,-.050)),(.0155,.040,.042)),kl(S((-.0255,-.030,-.084)),(.0185,.032,.034)),kl(S((-.0175,-.0455,-.066)),(.0150,.0140,.026))]
    # tummen upp längs kanten, spetsen vilar på ramen
    T=[(-.020,-.046,-.086),(-.0060,-.0575,-.060),(.0070,-.0560,-.034),(.0142,-.0475,-.0125),(.0160,-.0405,.0010)]; D.append(finger([S(p) for p in T],[.0165,.0142,.0124,.0112,.0100])); nagel(S(T[-1]),Vector(S(T[-1]))-Vector(S(T[-2])),(1,-.10*sd,0),.0100,A)
    # fyra fingrar bakom mobilen och runt andra kanten
    for z0,r,kort in ((.0050,.0098,0),(-.0165,.0103,0),(-.0380,.0099,.001),(-.0580,.0086,.0045)):
        P=[(-.0230,-.006,z0-.010),(-.0195,.024,z0-.004),(-.0140,.0465,z0-.001),(-.0010,.0560+(.0098-r)*-.6,z0+.001),(.0100,.0530,z0+.0022),(.0146,.0440+kort,z0+.0030)]; D.append(finger([S(p) for p in P],[r*1.10,r*1.08,r*1.04,r,r*.95,r*.88])); a,b=Vector(S(P[-2])),Vector(S(P[-1])); nagel(S(P[-1]),b-a,(.90,.42*sd,0),r*.88,A)
    h=Vector(S(HANDLED)); D.append(kl(h,(.0255,.0290,.030)))
    if underarm: P1=Vector(S((-.046,-.066,-.235))); D.append(rör([h,h.lerp(P1,.45)],[.0265,.0255],24)); ärm(h.lerp(P1,.26),P1,.0305,.0350,A)
    lera('hand',D,HU,A); return A
def pekare(far,HU=None):
    HU=HU or mat('hud','#F3B28A',.5,sss=.12); A=nod('pekare',far); D=[]; q=1.35
    X=lambda P:[(p[0]*q if i else p[0],p[1],p[2]) for i,p in enumerate(P)]; Y=lambda P:[(p[0]*q,p[1],p[2]) for p in P]
    I=X([(.0090,0,0),(.0138,.0050,-.0185),(.0225,.0125,-.0420),(.0370,.0260,-.0730),(.0430,.0360,-.0930)]); D.append(finger(I,[.0088,.0098,.0108,.0126,.0150])); d=Vector(I[0])-Vector(I[1]); nagel(I[0],d,(1,-.05,.1),.0088,A,1.05)
    for P,r in (([(.0440,.0480,-.0900),(.0420,.0460,-.0730),(.0270,.0415,-.0540),(.0185,.0390,-.0660),(.0215,.0385,-.0830),(.0320,.0400,-.0920)],.0108),([(.0465,.0640,-.0980),(.0450,.0635,-.0810),(.0300,.0590,-.0635),(.0215,.0560,-.0750),(.0245,.0550,-.0915),(.0345,.0560,-.1000)],.0104),([(.0470,.0770,-.1080),(.0460,.0780,-.0920),(.0325,.0745,-.0765),(.0250,.0710,-.0865),(.0275,.0695,-.1010),(.0365,.0700,-.1080)],.0092)): D.append(finger(Y(P),[r*1.12,r*1.10,r*1.04,r,r*.96,r*.9]))
    T=Y([(.0400,.0310,-.1260),(.0265,.0190,-.1070),(.0185,.0215,-.0860),(.0165,.0310,-.0715)]); D.append(finger(T,[.0170,.0142,.0122,.0104])); nagel(T[-1],Vector(T[-1])-Vector(T[-2]),(.75,-.65,.0),.0104,A)
    D+=[kl((.0465*q,.0530,-.1060),(.0215,.0350,.0330),(.25,.20,0)),kl((.0480*q,.0480,-.1300),(.0235,.0320,.0290))]; h=Vector((.0520*q,.0520,-.1500)); P1=Vector((.0700*q,.0900,-.3000)); D+=[kl(h,(.0265,.0290,.0300)),rör([h,h.lerp(P1,.35)],[.0265,.0255],24)]; ärm(h.lerp(P1,.18),P1,.0305,.0350,A); lera('hand2',D,HU,A); return A
if __name__=='__main__':
    s=scen(W,H,24,SPP,blur=0); himmel(s,[(-1,'#B9A58F'),(0,'#F3EADF'),(1,'#DCE6F0')],.7); rum('#BFDDD4',xw=-1.6); R=nod('r',None,(0,0,1.)); v=int(sys.argv[1]); MB=Mobil(R,glöd=.92); MB.visa(D_+'butik/prov.jpg'); grepp(R,1); p=pekare(R); p.location=(MB.BD/2+.0006,(.267-.5)*MB.sw,(.5-.607)*MB.sh) if v!=2 else (MB.BD/2+.03,.03,-.05)
    studioljus(s,1.,(0,0,1.)); ljus(s,'AREA','nära',1.6,'#FFF3E4',(.42,-.30,1.25),(0,0,.98),storlek=.35); k=kamera(s,60,f=4.); k.data.clip_start=.01; sikta(k,*(((.47,0,1.026),(0,0,.985)),((-.35,.25,1.05),(0,0,.95)),((.36,.30,1.10),(0,0,.97)))[v]); k.data.dof.focus_distance=.45; s.frame_start=s.frame_end=1; os.environ['OM']='1'; rendera(s,D_+'prov',[1],f'hand{v}')
