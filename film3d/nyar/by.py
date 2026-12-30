"""Vinterbyn på nyårsnatten: snö, stugor, granar, lyktor och ljusslingor. Himlen är genomskinlig och ritas i komp.cjs."""
from djur import *
import json
HOFT=periodisk([[0,34],[.1,22],[.16,8],[.25,-16],[.33,-32],[.42,-28],[.55,6],[.68,50],[.78,68],[.9,52]]); KNA=periodisk([[0,16],[.08,34],[.16,42],[.25,30],[.33,14],[.42,56],[.52,108],[.6,126],[.7,108],[.8,66],[.9,26]]); ANK=periodisk([[0,8],[.16,20],[.25,6],[.33,-32],[.42,-26],[.6,-8],[.8,6]])
def nattscen(blur=.42):
    s=scen(W,H,FPS,SPP,blur=blur); himmel(s,[(-1,'#141E44'),(0,'#44528E'),(.25,'#2C3B78'),(1,'#1A2756')],.75); s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.compression=30; return s
def inst(o,far,loc,rot=(0,0,0),skala=1.):
    b=bpy.data.objects.new(o.name,o.data); bpy.context.scene.collection.objects.link(b); b.parent=far; b.location=loc; b.rotation_euler=rot; b.scale=skala if hasattr(skala,'__len__') else (skala,)*3
    for m in o.modifiers: q=b.modifiers.new(m.name,m.type); [setattr(q,a,getattr(m,a)) for a in ('levels','render_levels') if hasattr(m,a)]
    return b
class By:
    """allt som passerar ligger under noden env, som flyttas bakåt när de springer"""
    def __init__(s,x0,x1,vägb=1.75,seed=4,hål=None):
        rn=random.Random(seed); E_=s.env=nod('by'); SN=mat('snö','#EEF3FF',.75,sss=.12,sssk=.05); SN2=mat('snö2','#DCE6FA',.8); ST=mat('stam','#5B3A26',.8); GR=[mat('gran1','#1F5A44',.85),mat('gran2','#2A6B4C',.85)]; FA=mat('faluröd','#A8322A',.85); FG=mat('gulhus','#E0A940',.85); FB=mat('blåhus','#4B7FA8',.85); VT=mat('vitsnick','#FFF8EC',.7); LJ=mat('fönsterljus','#FFC873',.5,glöd=2.6); SV=mat('lsvart','#1B2136',.4,metall=.4,coat=.3); s.SN=SN
        # marken: väg med upptrampad snö och vallar
        nr=np.random.default_rng(seed); xs=np.arange(x0,x1+.01,.22); ys=np.concatenate([np.linspace(-14,-3,9)[:-1],np.linspace(-3,3,46),np.linspace(3,14,9)[1:]]); g=nr.normal(0,1,(len(ys),len(xs)))
        def h(i,j,x,y): b=abs(y)-vägb; return -.018+.012*g[i,j]*(abs(y)<vägb)+(.20*(1-math.exp(-max(0,b)*3.2))+.03*math.sin(x*1.7+y)*min(1,max(0,b))+.05*max(0,b)*.6)
        obj('snömark',[(x,y,h(i,j,x,y)) for i,y in enumerate(ys) for j,x in enumerate(xs)],[(i*len(xs)+j,i*len(xs)+j+1,(i+1)*len(xs)+j+1,(i+1)*len(xs)+j) for i in range(len(ys)-1) for j in range(len(xs)-1)],SN,E_)
        # förlagor
        kl=obj('kl',*klot(1,1,1,16,10),SN); gp=[]; 
        for m in GR:
            V=[];F=[]
            for k in range(5): a,b,c=ringar([((0,0,z),r,r,2) for z,r in ((.16+.16*k,.30-.050*k),(.20+.16*k,.27-.048*k),(.44+.15*k,.02))],14),0,0; q=len(V); V+=a[0]; F+=[tuple(i+q for i in f) for f in a[1]]
            gp.append(obj('gr',V,F,m))
        V=[];F=[]
        for k in range(5): a=ringar([((0,0,z),r,r,2) for z,r in ((.245+.16*k,.232-.045*k),(.262+.16*k,.236-.045*k),(.452+.15*k,.02))],14); q=len(V); V+=a[0]; F+=[tuple(i+q for i in f) for f in a[1]]
        gs=obj('grsnö',V,F,SN); st_=obj('stm',*kapsel(.035,.045,.2,10),ST); fö=[kl,*gp,gs,st_]
        def gran(x,y,hh): n=rn.choice(gp); inst(n,E_,(x,y,.05),(0,0,rn.uniform(0,6)),hh); inst(gs,E_,(x,y,.05),(0,0,rn.uniform(0,6)),hh); inst(st_,E_,(x,y,.05+.2*hh),(0,0,0),hh)
        # stuga med snötak
        def stuga(x,y,m,k,vr):
            n=nod('stuga',E_,(x,y,.12)); n.scale=(k,)*3; n.rotation_euler=(0,0,vr); obj('v',*låda(2.0,1.5,1.2,.01,1),m,n,(0,0,.6),slät=False); obj('g',[(-1.,-.75,1.2),(-1.,.75,1.2),(-1.,0,1.95),(1.,-.75,1.2),(1.,.75,1.2),(1.,0,1.95)],[(0,1,2),(3,5,4),(0,3,4,1)],m,n,slät=False)
            for sd in (1,-1): obj('t',*låda(2.3,1.16,.13,.05,3),SN,n,(0,sd*.44,1.62),(sd*-.785,0,0))
            for hx in (-1.,1.):
                for hy in (-.75,.75): obj('hö',*låda(.10,.10,1.2,.01,1),VT,n,(hx,hy,.6),slät=False)
            for hx,hz in ((-.52,.72),(.52,.72)): obj('f',*låda(.46,.06,.50,.01,1),VT,n,(hx,-.755,hz),slät=False); [obj('f2',*låda(.17,.03,.19,.0,1),LJ,n,(hx+a*.10,-.785,hz+b*.11),slät=False) for a in (-1,1) for b in (-1,1)]
            obj('d',*låda(.38,.05,.78,.01,1),VT,n,(0,-.76,.39),slät=False); obj('d2',*låda(.30,.05,.70,.01,1),mat('dörrblå','#2B5C8A',.6),n,(0,-.775,.38),slät=False); obj('krans',*rör([(.085*math.cos(a),-.81,.52+.085*math.sin(a)) for a in np.linspace(0,6.283,20)],[.022]*20,8),GR[0],n); obj('sk',*låda(.24,.24,.6,.01,1),mat('tegelr','#8A4030',.8),n,(.5,.1,1.95),slät=False); obj('sks',*låda(.30,.30,.09,.03,2),SN,n,(.5,.1,2.27))
            for hx in (-.52,.52): q=nod('fst',n,(hx,-.88,.36)); obj('fl',[(-.26,-.0,-.0),(.26,0,0),(.42,-.95,-.42),(-.42,-.95,-.42)],[(0,1,2,3)],LJ,q).hide_render=True
        x=x0+1.5; i=0
        while x<x1-1:
            for sd in (1,-1):
                y=sd*(vägb+2.15+rn.uniform(0,.5)); xx=x+(1.6 if sd<0 else 0)
                if hål and hål(xx,y): continue
                stuga(xx,y,(FA,FG,FA,FB)[(i+(sd>0)*2)%4],rn.uniform(.95,1.2),(0 if sd>0 else math.pi)+rn.uniform(-.12,.12))
            x+=3.7; i+=1
        for i in range(int((x1-x0)*1.3)):
            sd=rn.choice((1,-1)); x=rn.uniform(x0,x1); y=sd*(vägb+rn.uniform(.55,1.0) if rn.random()<.35 else vägb+rn.uniform(3.9,8)); 
            if hål and hål(x,y): continue
            gran(x,y,rn.uniform(.7,1.2) if abs(y)<vägb+1.2 else rn.uniform(1.6,3.2))
        for i in range(int((x1-x0)*2)): sd=rn.choice((1,-1)); r=rn.uniform(.08,.24); inst(kl,E_,(rn.uniform(x0,x1),sd*(vägb+rn.uniform(.05,.5)),.02),(0,0,0),(r*1.4,r*1.2,r*.7))
        # lyktstolpar och slingor över vägen
        BU=[mat('lampa%d'%i,c,.4,glöd=3.2) for i,c in enumerate(('#FFC45C','#FF7A3C','#FFE3A0','#5FD0E0'))]; b0=obj('bulb',*klot(.028,.028,.036,10,8),BU[0]); bl=[b0]; 
        for m in BU[1:]: q=obj('bulb',*klot(.028,.028,.036,10,8),m); bl.append(q)
        fö+=bl; x=x0+2.6; i=0; s.stolpar=[]
        while x<x1-1:
            for sd in (1,-1):
                if hål and hål(x,sd*(vägb+.18)): continue
                obj('stolpe',*rör([(x,sd*(vägb+.18),0),(x,sd*(vägb+.18),2.25)],[.030,.022],10),SV,E_); obj('ltak',*ringar([((x,sd*(vägb+.18),z),r,r,2) for z,r in ((2.42,.11),(2.46,.10),(2.54,.02))],14),SV,E_); obj('lglas',*ringar([((x,sd*(vägb+.18),z),r,r,2) for z,r in ((2.24,.055),(2.25,.062),(2.41,.085),(2.42,.08))],14),mat('lglas','#FFD79A',.4,glöd=3.4),E_); inst(kl,E_,(x,sd*(vägb+.18),2.50),(0,0,0),(.10,.10,.045)); s.stolpar.append((x,sd*(vägb+.18)))
            if not (hål and hål(x,0)):
                P=[(x,-(vägb+.18)+(2*vägb+.36)*u,2.22-.42*(1-(2*u-1)**2)) for u in np.linspace(0,1,19)]; obj('tråd',*rör(P,[.007]*19,6),SV,E_)
                for j,p in enumerate(P[1:-1]): inst(bl[j%4],E_,(p[0],p[1],p[2]-.045))
            x+=2.6; i+=1
        for o in fö: o.hide_render=True
def partyhatt(F,färg='#E0263C',f2='#FFC233'):
    """strut på Görans lockar. Pannbandet syns under"""
    n=nod('hatt',F.hc,(-.030,.020,.196)); n.rotation_euler=(math.radians(-9),math.radians(-10),0); A_=mat('ph1',färg,.5,coat=.3); B_=mat('ph2',f2,.5,coat=.3)
    for i in range(6): a,b=i/6,(i+1)/6; R=lambda u:.082*(1-u)+.004; obj('str',*ringar([((0,0,.20*a),R(a),R(a),2),((0,0,.20*b),R(b),R(b),2)],28,False),(A_,B_)[i%2],n)
    for i in range(12): a=i*2.4; obj('tofs',*klot(.016,.016,.016,8,6),B_,n,(.012*math.cos(a),.012*math.sin(a),.205+.010*math.sin(i*1.7)))
    obj('gummi',*rör([ytp((.02,.17*math.cos(a),.17*math.sin(a)),.004) for a in np.linspace(math.radians(150),math.radians(390),26)],[.0022]*26,6),mat('vit','#FFF8EC'),F.hc) if False else None
    return n
def språng(F,f,c,x,y,vrid=0,k=1.,lut=12,huv=(0,0,0),lock=-64,bryn=((0,0,.012),(0,0,.012)),blick=(0,0),armar=None,skala=1.,z=0.):
    """löpsteg. c = fas i varv, k = hur stora steg"""
    b=.030*math.cos(4*math.pi*(c+.09))*k; l=[];kn=[];fo=[];a=[];ar=[]
    for i in (0,1): p=c+.5*i; l.append((0,-float(HOFT(p%1))*1.05*k-lut*.8,0)); kn.append(float(KNA(p%1))*k); fo.append(-float(ANK(p%1))*k); q=math.cos(2*math.pi*p); a.append(((1,-1)[i]*(16+7*q),62*q*k+8,0)); ar.append((0,-(98-20*q),0))
    F.håll(f,loc=(x,y,.563+b+z),rot=(0,0,vrid),höft=(5*k*math.sin(2*math.pi*c),lut,-10*k*math.cos(2*math.pi*c)),rygg=(0,lut*.5,18*k*math.cos(2*math.pi*c)),huv=(huv[0],huv[1]-lut*1.3,huv[2]-7*k*math.cos(2*math.pi*c)),lår=l,knä=kn,fot=fo,axel=armar[0] if armar else a,armb=armar[1] if armar else ar,lock=lock,bryn=bryn,blick=blick,skala=skala)
def snöpuff(kl,lista,X,N,seed=5):
    """lista: (bild, x, y, styrka) i gruppens rum. X(f): hur långt de har sprungit"""
    r=random.Random(seed)
    for f0,x,y,st0 in lista:
        for j in range(6):
            v=(r.uniform(-.9,.1),r.uniform(-.55,.55),r.uniform(.5,1.35)); R=r.uniform(.008,.034)*st0; o=bpy.data.objects.new('puff',kl.data); bpy.context.scene.collection.objects.link(o); nyckel(o,f0-1,loc=(x,y,.02),skala=.0001); L=13; tau=0
            for q in range(L):
                f=f0+q; tau=(X(f)-X(f0))/4.4; z=.02+v[2]*tau*st0-3.6*tau*tau; nyckel(o,f,loc=(x-(X(f)-X(f0))+v[0]*tau,y+v[1]*tau,max(.0,z)),skala=R*(1+2.2*tau)*max(.001,1-tau/.42))
            nyckel(o,f0+L,skala=.0001)
def png(s,mapp,bilder,pre):
    import time; os.makedirs(mapp,exist_ok=True)
    for f in bilder:
        fil=f'{mapp}/{pre}{f:04d}.png'
        if os.path.exists(fil) and os.path.getsize(fil)>1000 and not os.environ.get('OM'): continue
        t=time.time(); s.frame_set(f); s.render.filepath=fil+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(fil+'.tmp.png',fil); print('bild',f,round(time.time()-t,1),'s',flush=True)
def kamut(k,N,fil):
    """kamerans läge, riktning och brännvidd per bild, för himlen i komp.cjs"""
    ut={}
    for f in range(1,N+1): bpy.context.scene.frame_set(f); m=k.matrix_world; ut[f]=dict(p=list(m.translation),r=list(m.col[0][:3]),u=list(m.col[1][:3]),z=list(m.col[2][:3]),F=k.data.lens/k.data.sensor_height*1920)
    json.dump(ut,open(N_+fil,'w'))
