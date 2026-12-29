"""Göran och Petra som par: Görans kläder för kvällen och årsdagen, sittställning, händer som håller i varandra, pussmunnar, hjärtan."""
import sys, os; sys.path[:0]=['/home/claude/film3d','/home/claude/film3d/a','/home/claude/film3d/dop']
from hander import *
from petra import *
S_='/home/claude/film3d/stjarna/'
def puss(c,far,m,z=-.098,bred=.019,ut=.004):
    """plutande läppar"""
    x=ytx(0,z)+ut; obj('pu',*klot(.012,bred,.0105,18,12),m,far,(x,0,z+.0075),(0,math.radians(-14),0)); obj('pu',*klot(.012,bred*.92,.0110,18,12),m,far,(x,0,z-.0080),(0,math.radians(14),0))
class GöranFin(Figur):
    """Göran i långbyxor och långärmat. Mustasch, lockar och pannband är alltid kvar. fluga=True: skjorta och rosett till årsdagen."""
    def __init__(s,tröja='#FC4C02',krage='#FFF3E0',byxa='#1D2C5B',vik='#38508C',fluga=False):
        super().__init__(); TR=mat('gtr'+tröja,tröja,.82); KR=mat('gkr'+krage,krage,.8); JE=mat('gjeans'+byxa,byxa,.88); JE2=mat('gvik'+vik,vik,.88); s.TR=TR
        byt(s,{**{k:TR for k in ('bål','öv','öh','uv','uh')},'halskant':KR,'byxa':JE,'linning':JE2},('lapp','svettv','svetth','sv2','klocka','benv','benh','kantv','kanth','lv','lh','vv','vh','rand','munnen','tänder','tungan'))
        for q in 'vh':
            t,k,f=s.L[q]; V,F=kapsel(.090,.074,.245,buk=lambda u:.004*math.sin(math.pi*u)); obj('jl',V,F,JE,t); V,F=ringar([((0,0,-z),r,r,2) for z,r in [(-.074,.012),(-.055,.050),(-.02,.072),(.03,.076),(.10,.072),(.168,.070),(.17,.063)]],30); obj('jv',V,F,JE,k)
            V,F=ringar([((0,0,-z),r,r,2) for z,r in [(.150,.066),(.153,.0755),(.158,.0775),(.183,.0775),(.188,.0755),(.190,.066)]],30); obj('uppvik',V,F,JE2,k)
            a,b,h=s.A[q]; V,F=ringar([((0,0,-z),r,r,2.2) for z,r in [(.114,.036),(.117,.0415),(.146,.0415),(.149,.034)]],24); obj('mudd',V,F,KR,b)
        # tröjans kant nertill
        R=[]
        for z,o in ((-.012,.000),(-.006,.007),(.016,.008),(.022,.001)): a,b,x0=bålmått(max(-.03,z)); R.append(((x0,0,z),b+.012+o,a+.012+o,2.35))
        if not fluga: obj('mudd2',*ringar(R,40),KR,s.rygg)
        if fluga:
            FL=mat('fluga','#FC4C02',.55); B=nod('rosett',s.rygg,(.088,0,.372)); B.rotation_euler=(0,math.radians(-24),0)
            for sd in (1,-1): obj('ro',*ringar([((0,0,0),.010,.012,2.2),((0,0,.012),.013,.017,2.4),((0,0,.050),.016,.033,2.6),((0,0,.062),.013,.032,2.6),((0,0,.064),.006,.024,2.6)],24),FL,B,(0,0,0),(-sd*math.pi/2,0,0))
            obj('rk',*klot(.016,.014,.016,16,12,2.6),FL,B,(.004,0,0))
            for z in (.30,.225,.15): obj('kn',*klot(.004,.009,.009,14,8),mat('knappb','#CFC4B2',.4),s.rygg,(fram(0,z,.003),0,z))
        c=s.hc; RÖ=mat('munröd','#8A1F2C',.5); GL=mat('öga','#FFFFFF',.12,coat=.6); TU=mat('tunga','#F0705F',.45); LÄ=mat('gläpp','#C95A4A',.45); s.munnar={}
        def mun(n): m=nod('mun_'+n,c); s.munnar[n]=m; return m
        m=mun('glad'); tp=lambda u:-.092+.012*u*u; bt=lambda u:-.092+.012*u*u-.056*math.sqrt(max(0,1-u*u)); dekal('mg',tp,bt,.066,RÖ,m,.003); dekal('tg',lambda u:-.0915+.012*u*u,lambda u:-.0915+.012*u*u-.019*(1-abs(u)**6),.060,GL,m,.0055); dekal('tug',lambda u:-.124+.010*(1-u*u)-.004,lambda u:-.124+.010*(1-u*u)-.002-.018*math.sqrt(max(0,1-u*u)),.036,TU,m,.005)
        m=mun('liten'); obj('ml',*rör([(ytx(y,-.116+.022*(y/.05)**2)+.003,y,-.116+.022*(y/.05)**2) for y in np.linspace(-.05,.05,13)],[.0056]*13,8),RÖ,m)
        m=mun('puss'); puss(c,m,LÄ,z=-.112)
        s.visa(None,'glad'); s.fr=[obj('gfrans',*rör([(.0500*math.cos(math.radians(a)),.0540*math.sin(math.radians(a)),.0005-.004*math.cos(math.radians(a))) for a in range(-72,73,9)],[.0018]+[.0030]*15+[.0018],8),mat('hår','#4A2415',.75),lo) for lo in s.lock]
        KI=mat('gkind','#F07A62',.6,alfa=.34); s.kind=[obj('kind',*klot(.006,.028,.020,20,12),KI,c,(ytx(sd*.108,-.040)-.001,sd*.108,-.040),(0,math.radians(8),sd*math.radians(34))) for sd in (1,-1)]
    visa=Mjuk.visa
    def slut(s,f,u):
        """fransar när han blundar"""
        for i,o in enumerate(s.fr): v=u if not hasattr(u,'__len__') else u[i]; nyckel(o,f,skala=1. if v>.4 else .0001)
def pussmun(P): m=nod('mun_puss',P.hc); P.munnar['puss']=m; puss(P.hc,m,mat('läpp#D9574A','#D9574A',.5),z=-.100); P.visa(None,'glad')
def ihopknuten(far,GH=None):
    """två händer med flätade fingrar. Eget rum: x = framåt längs händerna, z = tummarnas sida, y tvärs. Göran på -y, Petra på +y. Handled vid HL*(±)."""
    HU=mat('hud','#F3B28A',.5,sss=.12); R=nod('händer',far)
    for sd in (-1,1):
        S=lambda p:(p[0],sd*p[1],p[2]); A=nod('hh',R); D=[kl((-.006,sd*.0205,-.002),(.034,.0165,.036)),kl((-.034,sd*.0245,-.001),(.026,.0185,.029))]
        for i in range(4):
            z=.0285-i*.0190+(-.0048 if sd>0 else .0048); r=(.0092,.0097,.0094,.0084)[i]; P=[(.012,.0205,z),(.0330,.0170,z),(.0435,.0020,z*1.0),(.0390,-.0200,z*.98),(.0250,-.0345,z*.96),(.0090,-.0385,z*.94)]; k=(.96,1,.98,.90)[i]; P=[(a*k if a>.02 else a,b,c_) for a,b,c_ in P]; D.append(finger([S(p) for p in P],[r*1.12,r*1.08,r*1.02,r,r*.96,r*.86])); nagel(S(P[-1]),Vector(S(P[-1]))-Vector(S(P[-2])),(0,-sd,0),r*.86,A)
        T=[(-.030,.0200,.022),(-.010,.0170,.0400),(.0110,.0070+(.004 if sd>0 else 0),.0470),(.0250,-.0020+(.006 if sd>0 else -.004),.0455)]; D.append(finger([S(p) for p in T],[.0150,.0128,.0110,.0094])); nagel(S(T[-1]),Vector(S(T[-1]))-Vector(S(T[-2])),(0,0,1),.0094,A)
        h=Vector((-.052,sd*.030,0)); D.append(kl(h,(.026,.024,.028))); D.append(rör([h,h+Vector((-.050,sd*.022,0))],[.0265,.0275],24)); lera('hh',D,HU,A,voxel=.0014,mjuk=7)
    return R
HL=(-.075,.040,0.)
def hjärtform(k=1.,djup=.32,n=44):
    """litet buktigt hjärta, framsidan mot +x"""
    V=[];F=[]; m=9
    for j in range(m):
        q=j/(m-1)*2-1; s_=math.sqrt(max(0.0009,1-abs(q)**2.2)); 
        for i in range(n): t=2*math.pi*i/n; y=16*math.sin(t)**3/17; z=(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)+2.5)/17; V.append((q*djup*k*.9,y*k*s_,z*k*s_))
    for j in range(m-1):
        for i in range(n): a=(i+1)%n; F.append((j*n+i,j*n+a,(j+1)*n+a,(j+1)*n+i))
    F.append(tuple(range(n-1,-1,-1))); F.append(tuple((m-1)*n+i for i in range(n))); return V,F
def hjärtan(lista,far=None,glöd=.45):
    """lista: (bild, plats, storlek, sidled, höjd, längd). Hjärtan som poppar fram och stiger."""
    HJ=mat('hjärta','#FF4B4B',.3,coat=.7,glöd=glöd)
    for i,(f0,p,k,dy,dz,L) in enumerate(lista):
        o=obj('hjärta',*hjärtform(1.),HJ,far); o.modifiers.new('s','SUBSURF').levels=1; nyckel(o,f0-1,loc=p,skala=.0001)
        for j in range(L+1):
            u=j/L; s_=min(1,j/5); s_=1+2.70158*(s_-1)**3+1.70158*(s_-1)**2; ut=1-st(u,.72,1.); v=math.sin(u*6+i)*.25; nyckel(o,f0+j,loc=(p[0]+.02*u,p[1]+dy*u+.018*math.sin(u*7+i*2),p[2]+dz*(1-(1-u)**1.6)),rot=(v*.7,0,v),skala=max(.0001,k*s_*ut))
        nyckel(o,f0+L+1,skala=.0001)
def sitt(F,f,x,y,z,vrid=0,höft=(0,0,0),rygg=(0,0,0),huv=(0,0,0),lock=-64,bryn=((0,0,.012),(0,0,.012)),blick=(0,0),ben=((-120,70,46,6),(-120,70,46,6)),skala=1.):
    """sittande. ben: (lår, knä, fot, isär) för vänster och höger, grader. Ger ryggens matris i världen."""
    F.håll(f,loc=(x,y,z),rot=(0,0,vrid),höft=höft,rygg=rygg,huv=huv,lår=((-ben[0][3],ben[0][0],0),(ben[1][3],ben[1][0],0)),knä=(ben[0][1],ben[1][1]),fot=(ben[0][2],ben[1][2]),lock=lock,bryn=bryn,blick=blick,skala=skala); return ryggbas((x,y,z),(0,0,vrid),höft,rygg)
def blunda(lk,u): return lk+(42-lk)*u
def stäng(F,f,u):
    """drar in pupillerna när ögonlocken stängs, så att de inte sticker igenom"""
    for i,o in enumerate(F.ögon): v=u if not hasattr(u,'__len__') else u[i]; nyckel(o,f,skala=1-.36*min(1,max(0,v)))
