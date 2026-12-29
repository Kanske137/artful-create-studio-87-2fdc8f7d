"""Rum, saker och hjälp till dopfilmen."""
from figurer import *
D_='/home/claude/film3d/dop/'
W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',720),('H',1280),('SPP',10))); FPS=24
def pose(F,f,x=0,y=0,vrid=0,ben=(4,4),hopp=0,höft=(0,0,0),rygg=(0,0,0),huv=(0,0,0),lock=-64,bryn=((0,0,.012),(0,0,.012)),blick=(0,0),axel=((10,4,0),(-10,4,0)),armb=((0,-16,0),(0,-16,0)),isär=3,skala=1.):
    """Står med fötterna i golvet (eller hoppar), ger ryggens matris i figurens eget rum: origo på golvet, +x framåt."""
    l=[-ben[0]-höft[1],-ben[1]-höft[1]]; k=[2*b for b in ben]; fo=[-b for b in ben]; z=-min(fotlägen(höft[1],l,k,fo))+hopp
    F.håll(f,loc=(x,y,z*skala),rot=(0,0,vrid),höft=höft,rygg=rygg,huv=huv,lår=((-isär,l[0],0),(isär,l[1],0)),knä=k,fot=fo,axel=axel,armb=armb,lock=lock,bryn=bryn,blick=blick,skala=skala)
    return ryggbas((0,0,z),(0,0,0),höft,rygg)
def blink(t,*tider): return max([max(0,1-abs(t-a)/.075) for a in tider]+[0])
def rum(vägg,golv='#D9A877',list_='#FFFAF2',xw=-.95,fog='#B98452',bredd=6):
    VG=mat('vägg',vägg,.92); GO=mat('golvträ',golv,.55,coat=.15); LI=mat('list',list_,.6); FO=mat('fog',fog,.7)
    obj('vägg',[(xw,-bredd,-.1),(xw,bredd,-.1),(xw,bredd,6),(xw,-bredd,6)],[(0,3,2,1)],VG,slät=False); obj('golv',[(xw,-bredd,0),(9,-bredd,0),(9,bredd,0),(xw,bredd,0)],[(0,1,2,3)],GO,slät=False); obj('list',*låda(.03,2*bredd,.13,.006),LI,None,(xw+.015,0,.065),slät=False)
    for i in range(-22,23): obj('fog',*låda(9,.006,.002,0),FO,None,(3,i*.19+.05,.0005),slät=False)
def matta(cx,cy,a,b,f1,f2):
    for i,(k,m,dz) in enumerate(((1.,mat('m1'+f1,f1,.95),.018),(.84,mat('m2'+f2,f2,.95),.0195),(.77,mat('m1'+f1,f1,.95),.021))): obj('matta',*ringar([((cx,cy,0),a*k,b*k,2),((cx,cy,dz),a*k-.01,b*k-.01,2)],64),m)
def fönsterljus(s,xw,styrka=5.5,färg='#FFD9A6',us=(.04,.34,.40,.70),vs=(.98,1.36,1.42,1.80),rikt=(-.62,-.52,-.50)):
    d=Vector(rikt).normalized(); us=[-7,*us,7]; vs=[-6,*vs,8]; V=[];Fc=[]
    for j in range(5):
        for i in range(5):
            if i in (1,3) and j in (1,3): continue
            b=len(V); V+=[tuple(Vector((xw,y,z))-d*6.4) for y,z in ((us[i],vs[j]),(us[i+1],vs[j]),(us[i+1],vs[j+1]),(us[i],vs[j+1]))]; Fc.append((b,b+1,b+2,b+3))
    sk=obj('skärm',V,Fc,mat('svart','#101525'),slät=False); sk.visible_camera=False; sk.visible_diffuse=False; sk.visible_glossy=False
    so=ljus(s,'SUN','sol',styrka,färg,vinkel=.012); so.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); return so
def studioljus(s,k=1.,mål=(0,0,.8),nyc='#FFF1DE',fyl='#E6EEFF',fk=1.):
    ljus(s,'AREA','nyckel',62*k,nyc,(2.7,-1.9,2.3),mål,storlek=1.5); ljus(s,'AREA','fyll',24*k*fk,fyl,(2.5,2.2,1.3),mål,storlek=1.8); ljus(s,'AREA','kant',16*k,'#FFC999',(-.6,.9,2.2),(0,0,1.1),storlek=.7)
def växt(loc,k=1.,kruka='#FFF6E8',seed=7,n=17):
    PO=nod('kruka',None,loc); PO.scale=(k,)*3; V,F=ringar([((0,0,.0),.13,.13,2),((0,0,.02),.145,.145,2),((0,0,.26),.18,.18,2),((0,0,.28),.175,.175,2),((0,0,.265),.15,.15,2)],36); obj('kr',V,F,mat('kruka'+kruka,kruka,.6),PO); obj('jord',*klot(.155,.155,.03,24,8),mat('jord','#4A3222',.95),PO,(0,0,.255)); rn=random.Random(seed); LF=[mat('blad','#3E8656',.5,coat=.2),mat('blad2','#5DA35A',.5,coat=.2)]
    for i in range(n):
        a=i*2.4; L=rn.uniform(.35,.80); ut=rn.uniform(.10,.30); q=nod('stjälk',PO,(0,0,.26)); q.rotation_euler=(0,0,a); P=[(0,0,0),(ut*.25,0,L*.55),(ut*.7,0,L*.88),(ut,0,L)]; obj('sj',*rör(P,[.007,.006,.005,.004],8),LF[0],q); obj('bl',*klot(.115,.060,.007,22,10,2),LF[i%2],q,(ut+.085,0,L-.012),(rn.uniform(-.3,.3),.42+rn.uniform(-.2,.3),0))
class Tavla:
    """inramad tavla 50×70, origo mitt i, framsidan mot +x"""
    BW,BH=.50,.70
    def __init__(s,fil,far=None,ram='#D3A06A',r=.020,glöd=.10):
        s.rot=nod('tavla',far); T=s.rot; TW,TH=s.BW,s.BH; m=bildmat('tb'+fil,D_+'tavlor/'+fil+'.png',.6,.2,glöd); obj('bild',[(0,-TW/2,-TH/2),(0,TW/2,-TH/2),(0,TW/2,TH/2),(0,-TW/2,TH/2)],[(0,1,2,3)],m,T,(.004,0,0),uv=[(0,0),(1,0),(1,1),(0,1)],slät=False); EK=mat('ram'+ram,ram,.5)
        for sd in (-1,1): obj('li',*låda(.026,r,TH+2*r,.003,2),EK,T,(0,sd*(TW/2+r/2),0),slät=False); obj('li2',*låda(.026,TW,r,.003,2),EK,T,(0,0,sd*(TH/2+r/2)),slät=False)
        obj('bak',*låda(.006,TW,TH,0),EK,T,(-.006,0,0),slät=False)
    def hörn(s,x=.004): return [s.rot.matrix_world@Vector((x,a*s.BW/2,b*s.BH/2)) for a,b in ((-1,1),(1,1),(1,-1),(-1,-1))]
class Mobil:
    """mobilen, origo mitt i, skärmen mot +x, upp = +z. bild(f) ger filnamn på skärmbilden i varje bildruta."""
    BW,BH,BD=.0885,.186,.0095
    def __init__(s,far=None,skal='#FC4C02',glöd=.85):
        s.rot=nod('mobil',far); R=s.rot; w,h,d=s.BW,s.BH,s.BD; SK=mat('mskal',skal,.45,coat=.4); SV=mat('mglas','#0E1220',.12,coat=.8)
        def platta(w,h,x0,x1,r,m,namn):
            pts=[]
            for cx,cz,a0 in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)): pts+=[(cx+r*math.cos(math.radians(a0+q*15)),cz+r*math.sin(math.radians(a0+q*15))) for q in range(7)]
            n=len(pts); V=[(x0,y,z) for y,z in pts]+[(x1,y,z) for y,z in pts]; F=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]; o=obj(namn,V,F,m,R,slät=False); return o
        platta(w,h,-d/2,d/2-.0008,.014,SK,'mskal'); platta(w-.004,h-.004,d/2-.0010,d/2,.0125,SV,'mglas'); sw,sh=w-.0085,h-.0085; r=.0105; pts=[]
        for cx,cz,a0 in ((sw/2-r,sh/2-r,0),(-sw/2+r,sh/2-r,90),(-sw/2+r,-sh/2+r,180),(sw/2-r,-sh/2+r,270)): pts+=[(cx+r*math.cos(math.radians(a0+q*15)),cz+r*math.sin(math.radians(a0+q*15))) for q in range(7)]
        s.sw,s.sh=sw,sh; m=bpy.data.materials.new('mskärm'); nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.interpolation='Cubic'; t.extension='EXTEND'; nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glöd; b.inputs['Base Color'].default_value=(.004,.004,.006,1); b.inputs['Roughness'].default_value=.25; s.tex=t; s.m=m
        obj('mskärm',[(d/2+.0004,y,z) for y,z in pts],[tuple(range(len(pts)))],m,R,slät=False,uv=[((y+sw/2)/sw,(z+sh/2)/sh) for y,z in pts]); s.nu=None
        obj('mkam',*klot(.0012,.0016,.0016,10,8),mat('mkam','#05060A',.1),R,(d/2+.0003,0,sh/2-.0055))
    def visa(s,fil):
        if fil==s.nu: return
        im=bpy.data.images.load(fil,check_existing=True); gammal=s.tex.image; s.tex.image=im; s.nu=fil
        if gammal and gammal!=im and gammal.users==0: bpy.data.images.remove(gammal)
def rendera2(s,mapp,bilder,prefix,före):
    os.makedirs(mapp,exist_ok=True)
    for f in bilder:
        fil=f'{mapp}/{prefix}{f:04d}.jpg'
        if os.path.exists(fil) and os.path.getsize(fil)>1000 and not os.environ.get('OM'): continue
        före(f); rendera(s,mapp,[f],prefix)
def kasta(o,f0,p,v,w,g=5.2,slut=26,golv=.05,skala=1.):
    """kastad sak: parabel med snurr från bild f0"""
    p=Vector(p); v=Vector(v); nyckel(o,f0-1,loc=p,skala=.0001)
    for j in range(slut):
        q=j/24; pp=p+v*q+Vector((0,0,-g*q*q/1)); nyckel(o,f0+j,loc=pp,rot=tuple(a*q for a in w),skala=skala*min(1,.3+.35*j))
        if pp.z<golv and j>4: break
def kaktus(far=None):
    R=nod('kaktus',far); KR=mat('tegel','#D2744C',.8); GR=mat('kaktus','#4F9A5B',.7); TA=mat('tagg','#F3F0D8',.6); obj('kk',*ringar([((0,0,-.060),.034,.034,2),((0,0,-.056),.037,.037,2),((0,0,-.012),.046,.046,2),((0,0,-.012),.052,.052,2),((0,0,.004),.052,.052,2),((0,0,.004),.044,.044,2),((0,0,-.004),.040,.040,2)],28),KR,R); V=[];F=[]; n=30
    V,F=klot(.036,.036,.066,30,18); V=[(x*(1+.09*math.cos(9*math.atan2(y,x))),y*(1+.09*math.cos(9*math.atan2(y,x))),z) for x,y,z in V]; obj('kg',V,F,GR,R,(0,0,.052)); obj('kg2',*rör([(0,.028,.045),(0,.058,.050),(0,.063,.085)],[.013,.014,.012],12),GR,R); obj('kg3',*rör([(0,-.028,.060),(0,-.053,.066),(0,-.057,.090)],[.011,.012,.010],12),GR,R)
    for i in range(5): a=i*2*math.pi/5; obj('kb',*klot(.013,.009,.006,10,8),mat('kblom','#F0705F',.6),R,(.011*math.cos(a),.011*math.sin(a),.121),(0,0,a))
    obj('kb2',*klot(.006,.006,.005,10,8),mat('gul','#FFC233'),R,(0,0,.124))
    for i in range(40): a=i*2.4; z=-.045+.10*(i/40); r=.036*math.sqrt(max(0,1-(z/.066)**2))*1.09; obj('ta',*rör([(r*math.cos(a)*.97,r*math.sin(a)*.97,.052+z),((r+.010)*math.cos(a),(r+.010)*math.sin(a),.056+z)],[.0011,.0004],5),TA,R)
    return R
def strumpa(far=None,f1='#7E63B8',f2='#FFC233'):
    R=nod('strumpa',far); A=mat('st'+f1,f1,.9); B=mat('st'+f2,f2,.9); P=[(0,0,.085),(0,0,.06),(0,0,.03),(0,0,0),(.004,0,-.028),(.020,0,-.050),(.048,0,-.058),(.078,0,-.056)]; ra=[.030,.029,.027,.026,.029,.031,.029,.024]; obj('so',*rör(P,ra,18),A,R,sub=1)
    for z in (.052,.026,.0): obj('sr',*ringar([((0,0,z-.006),.0275,.0275,2),((0,0,z-.005),.0302,.0302,2),((0,0,z+.005),.0302,.0302,2),((0,0,z+.006),.0275,.0275,2)],24),B,R)
    obj('sk',*ringar([((0,0,.078),.029,.029,2),((0,0,.080),.034,.034,2),((0,0,.098),.034,.034,2),((0,0,.100),.026,.026,2)],24),B,R); obj('st',*klot(.021,.026,.024,16,12),B,R,(.082,0,-.056)); obj('hål',*klot(.006,.010,.012,12,8),mat('hud','#F3B28A'),R,(.103,.004,-.056)); return R
def anka(far=None):
    R=nod('anka',far); G=mat('ankgul','#FFD23F',.35,coat=.5); obj('ak',*klot(.050,.040,.034,22,14),G,R); obj('ah',*klot(.029,.028,.028,18,12),G,R,(.030,0,.046)); obj('an',*klot(.016,.014,.006,12,8),mat('orange','#FC4C02',.4,coat=.4),R,(.062,0,.042)); obj('as',*rör([(-.040,0,.008),(-.058,0,.026)],[.016,.005],10),G,R)
    for sd in (1,-1): obj('aö',*klot(.004,.005,.005,8,6),mat('svart','#101525',.35,coat=.4),R,(.050,sd*.014,.054)); obj('av',*klot(.028,.008,.018,14,10),G,R,(-.004,sd*.038,.004))
    return R
def vimplar(y0,y1,x,z,sag,n,färger,far=None):
    P=[(x,y0+(y1-y0)*i/40,z-sag*(1-(2*i/40-1)**2)) for i in range(41)]; obj('snöre',*rör(P,[.0035]*41,6),mat('snöre','#FFFFFF',.8),far)
    for i in range(n):
        u=(i+.5)/n; y=y0+(y1-y0)*u; zz=z-sag*(1-(2*u-1)**2); l=(y1-y0)/n*.40; o=obj('vimpel',[(0,-l,0),(0,l,0),(.006,0,-l*2.3)],[(0,1,2)],mat('vi'+färger[i%len(färger)],färger[i%len(färger)],.85),far,(x+.004,y,zz),(math.atan2(-sag*4*(2*u-1)*-1,(y1-y0))*1.0,0,0),slät=False); so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.004
def kör(s,N,prefix,före=None):
    linjär(); s.frame_start,s.frame_end=1,N; b=range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]
    rendera2(s,sys.argv[2],b,prefix,före or (lambda f:None))
