"""Kvällen de träffades: paret på gräset, handen i handen, kyssen, och kameran som vänds upp mot himlen.
Bara förgrunden ritas här, med genomskinlig himmel (PNG). Himlen ritas i komp.cjs från samma kamera (kvall.json).
Bild 1-26: kameran kommer ner från himlen (filmens slut). Bild 27-: filmens början."""
from par import *
import json; from scipy.optimize import least_squares
N0=26; N=int(os.environ.get('N',160)); s=scen(W,H,FPS,SPP,blur=.42); himmel(s,[(-1,'#0B1430'),(0,'#3A4A86'),(.25,'#26376E'),(1,'#16224E')],.55)
s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.compression=30
rn=random.Random(5); nr=np.random.default_rng(5)
# ---------- kullen, gräset, blommorna
def mark(x,y): r2=np.maximum(0,(np.hypot(x-.15,y)-.55)); return -.035*r2**1.6-.012*np.sin(x*2.1+y*1.3)*np.minimum(1,r2)
xs=np.concatenate([np.linspace(-9,-2,18)[:-1],np.linspace(-2,3.2,60)]); ys=np.concatenate([np.linspace(-9,-2,14)[:-1],np.linspace(-2,2,48),np.linspace(2,9,14)[1:]]); V=[(x,y,float(mark(x,y))) for y in ys for x in xs]; nx=len(xs); F_=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(len(ys)-1) for i in range(nx-1)]
obj('mark',V,F_,mat('mark','#1F5A3C',.95))
def strån(n,x0,x1,y0,y1,h0,h1,m,namn,b=.0042,glesa=True):
    x=nr.uniform(x0,x1,n); y=nr.uniform(y0,y1,n); h=nr.uniform(h0,h1,n)
    if glesa: inne=(x>-.20)&(x<.50)&(abs(y)<.40); h=np.where(inne,h*.42,h)
    a=nr.uniform(0,2*math.pi,n); lut=nr.uniform(.05,.55,n)*h; la=nr.uniform(0,2*math.pi,n); z=mark(x,y); dx,dy=np.cos(a)*b,np.sin(a)*b; ox,oy=np.cos(la)*lut,np.sin(la)*lut
    P=np.stack([np.stack([x-dx,y-dy,z-.004],1),np.stack([x+dx,y+dy,z-.004],1),np.stack([x-dx*.75+ox*.35,y-dy*.75+oy*.35,z+h*.55],1),np.stack([x+dx*.75+ox*.35,y+dy*.75+oy*.35,z+h*.55],1),np.stack([x+ox,y+oy,z+h],1)],1).reshape(-1,3)
    i=np.arange(n)*5; F=[(k,k+1,k+3,k+2) for k in i]+[(k+2,k+3,k+4) for k in i]; obj(namn,P,F,m,slät=False)
for i,c in enumerate(('#2C7A48','#3C9052','#1F6A4A')): strån(11000,-2.6,1.75,-1.5,1.5,.045,.105,mat('strå%d'%i,c,.8),'gräs')
strån(5000,-6,-2.4,-3.2,3.2,.07,.14,mat('strå0','#2C7A48'),'gräs',.008)
VI=mat('blomvit','#FFFDF4',.7); GU=mat('gul','#FFC233',.55); BL=mat('blomblå','#8FA8FF',.7); ST=mat('stjälk','#3C9052',.8)
def blomma(x,y,h,r,m,lut):
    z=float(mark(x,y)); B=nod('blomma',None,(x,y,z)); B.rotation_euler=(lut[0],lut[1],rn.uniform(0,6)); obj('st',*rör([(0,0,0),(.004,0,h*.5),(0,0,h)],[.0026]*3,6),ST,B); K=nod('kr',B,(0,0,h)); K.rotation_euler=(rn.uniform(-.4,.4),.55+rn.uniform(-.2,.3),0)
    dl=[]
    for i in range(9): a=2*math.pi*i/9; v,f=klot(r*.40,r*.19,r*.07,8,6); c,s_=math.cos(a),math.sin(a); v=[((x_+r*.66)*c-y_*s_,(x_+r*.66)*s_+y_*c,z_) for x_,y_,z_ in v]; dl.append((v,f,(0,0,0)))
    obj('kb',*ihop(dl),m,K); obj('km',*klot(r*.33,r*.33,r*.20,12,8),GU,K,(0,0,r*.05))
for i in range(64):
    while 1:
        x,y=rn.uniform(-1.4,1.45),rn.uniform(-1.05,1.05)
        if not(-.35<x<.58 and abs(y)<.47): break
    blomma(x,y,rn.uniform(.06,.12),rn.uniform(.018,.026),VI if i%4 else BL,(rn.uniform(-.2,.2),rn.uniform(-.2,.2)))
for x,y,h in ((1.55,-.40,.17),(1.62,-.31,.13),(1.60,.36,.16),(1.50,.44,.20),(1.66,.29,.11)): blomma(x,y,h,.024,VI,(rn.uniform(-.2,.2),.1))
# ---------- fjärran: kullar, granar och en stuga med ljus i fönstret
def platt(namn,färg,styrka=1.):
    m=bpy.data.materials.new(namn); nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); o=nt.nodes.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value=(*lin(färg),1); e.inputs[1].default_value=styrka; nt.links.new(e.outputs[0],o.inputs[0]); return m
def kulle(x,m,h,seed):
    q=random.Random(seed); fa=[q.uniform(0,6) for _ in range(4)]; Y=np.linspace(-abs(x)*.55,abs(x)*.55,90); z=lambda y:h*(1+.45*math.sin(y*6/abs(x)+fa[0])+.22*math.sin(y*15/abs(x)+fa[1])); obj('kulle',[(x,y,-abs(x)*.25) for y in Y]+[(x,y,z(y)) for y in Y],[(i,i+1,90+i+1,90+i) for i in range(89)],m,slät=False); return z
K1,K2,K3=platt('k1','#0C1836'),platt('k2','#14254C'),platt('k3','#22386A'); z3=kulle(-60,K3,2.6,2); z2=kulle(-38,K2,1.25,8); z1=kulle(-22,K1,.25,4)
def gran(x,y,z,h,m): 
    P=[]; n=6
    for i in range(n): a=h*(.14+.86*i/n); b=h*(.14+.86*(i+1.35)/n); w=h*.21*(1-i/n)**.9+.02*h; P+=[((x,y-w,z+a),(x,y+w,z+a),(x,y,z+min(b,h)))]
    V=[p for t in P for p in t]+[(x,y-.02*h,z-.1*h),(x,y+.02*h,z-.1*h),(x,y,z+.3*h)]; obj('gran',V,[(3*i,3*i+1,3*i+2) for i in range(len(V)//3)],m,slät=False)
for i in range(46): y=rn.uniform(-15,15); gran(-37.9,y,z2(y)-.1,rn.uniform(1.0,2.4),K2)
for y,h in ((-6.3,2.6),(-5.6,3.3),(-4.95,2.2),(-4.3,2.9),(-3.7,1.6),(6.0,2.8),(5.4,1.9),(-7,3.4)): gran(-21.9,y,z1(y)-.15,h,K1)
HX,HY=-37.5,7.75; hz=z2(HY)-.05; RD,RD2,VT,LJ=platt('stuga','#5A1E2A'),platt('tak','#0A1228'),platt('knut','#8A93B8'),platt('fönster','#FFC76B',2.2)
obj('hus',[(HX,HY-.80,hz-.4),(HX,HY+.80,hz-.4),(HX,HY+.80,hz+.95),(HX,HY-.80,hz+.95)],[(0,1,2,3)],RD,slät=False); obj('tak',[(HX+.05,HY-.95,hz+.90),(HX+.05,HY+.95,hz+.90),(HX+.05,HY+.72,hz+1.55),(HX+.05,HY-.72,hz+1.55)],[(0,1,2,3)],RD2,slät=False); obj('skorsten',[(HX+.04,HY+.30,hz+1.4),(HX+.04,HY+.50,hz+1.4),(HX+.04,HY+.50,hz+1.85),(HX+.04,HY+.30,hz+1.85)],[(0,1,2,3)],RD2,slät=False)
for y in (-.40,.40):
    q=lambda w,h,dx,m,dy=0,dz=0: obj('fö',[(HX+dx,HY+y+dy-w,hz+.48+dz-h),(HX+dx,HY+y+dy+w,hz+.48+dz-h),(HX+dx,HY+y+dy+w,hz+.48+dz+h),(HX+dx,HY+y+dy-w,hz+.48+dz+h)],[(0,1,2,3)],m,slät=False); q(.20,.23,.02,VT); q(.165,.195,.03,LJ); q(.014,.195,.04,VT); q(.165,.014,.04,VT)
# ---------- lyktan
LX,LY=.44,.425; LA=nod('lykta',None,(LX,LY,float(mark(LX,LY))+.004)); SV=mat('lsvart','#1B2136',.4,metall=.4,coat=.3); obj('lb',*ringar([((0,0,0),.050,.050,2),((0,0,.012),.052,.052,2),((0,0,.020),.044,.044,2)],28),SV,LA); obj('lt',*ringar([((0,0,.128),.046,.046,2),((0,0,.136),.050,.050,2),((0,0,.158),.022,.022,2),((0,0,.172),.018,.018,2)],28),SV,LA)
for i in range(4): a=math.pi/4+i*math.pi/2; obj('ls',*rör([(.042*math.cos(a),.042*math.sin(a),.015),(.042*math.cos(a),.042*math.sin(a),.132)],[.0032]*2,8),SV,LA)
obj('lh',*rör([(0,.034*math.cos(a),.168+.050*math.sin(a)) for a in np.linspace(0,math.pi,15)],[.0032]*15,8),SV,LA); obj('ljus',*ringar([((0,0,.018),.022,.022,2),((0,0,.062),.022,.022,2),((0,0,.064),.018,.018,2)],22),mat('stearin','#FFE9C4',.6,glöd=.12),LA); obj('låga',*klot(.0065,.0065,.0150,14,12),platt('låga','#FFC765',5.),LA,(0,0,.086))
pl=ljus(s,'POINT','lyktljus',1.5,'#FFA94F',(LX,LY,.115)); pl.data.shadow_soft_size=.02
# ---------- ljuset på paret: svalt nattljus framifrån, varm kant bakifrån
ljus(s,'AREA','natt',66,'#B9CBFF',(2.3,-1.7,2.4),(0,0,.45),storlek=1.7); ljus(s,'AREA','varm',34,'#FFC58F',(1.7,1.7,.65),(0,.1,.42),storlek=.9); ljus(s,'AREA','kant1',20,'#8FB0FF',(-1.6,-1.1,1.7),(0,-.1,.6),storlek=.8); ljus(s,'AREA','kant2',18,'#FF9F7F',(-1.6,1.2,1.1),(0,.1,.6),storlek=.8)
# ---------- paret
G=GöranFin(); P=Petra(); pussmun(P); HV=ihopknuten(None); Y0=.238; Z0=.088
for F in (G,P): 
    q='v' if F is G else 'h'
    for o in F.H[q].children_recursive: o.hide_render=True
def mun(y0,rygg,huv,x0=0.,z0=Z0): 
    g=lambda k:tuple(math.radians(a)*k for a in huv); return (ryggbas((x0,y0,z0),(0,0,0),(0,0,0),rygg)@M((.012,0,.40),g(.4))@M((.01,0,.035),g(.6))@Vector((.172,0,.165-.104)))
# kyssen löses ut: munnarna möts i en gemensam punkt
ROLL,YAW,TW,HP=26.,59.,17.,-5.; RP,YP=15.,54.
def fel(p,y0,sd,mål): m=mun(y0,(p[0],p[1],sd*TW),(ROLL,HP,YAW) if sd>0 else (RP,HP,-YP)); return [m.x-mål[0],m.y-mål[1]]
KG=least_squares(fel,[-6,0],args=(-Y0,1,(.040,-.004)),bounds=([-25,-20],[25,20]),diff_step=.02,x_scale=5.); KP=least_squares(fel,[6,0],args=(Y0,-1,(.040,.004)),bounds=([-25,-20],[25,20]),diff_step=.02,x_scale=5.); print('munhöjd',mun(-Y0,(KG.x[0],KG.x[1],TW),(ROLL,HP,YAW)).z,mun(Y0,(KP.x[0],KP.x[1],-TW),(RP,HP,-YP)).z); print('kyss',KG.x.round(1),KG.cost,KP.x.round(1),KP.cost)
k=kamera(s,45,f=6.3); k.rotation_mode='XYZ'; E0,LENS,L1=6.0,45.,20.6; T1,T2=3.15,5.10; ut={}
def kam(t):
    S=st(t,T1,T2) if t>=0 else 1-st(t,-(N0+1)/FPS,0.); S=S if t>=0 else S; e=E0+(90-E0)*S; D=2.78-.34*st(t,.9,3.1) if t>=0 else 2.78; return e,1/((1-S)/LENS+S/L1),D
sk=[]
for f in range(0,N+2):
    t=(f-1-N0)/FPS; and_=math.sin(t*2*math.pi/2.4)*(1-st(t,1.2,1.6)); titt=st(t,.45,.85); svar=st(t,.85,1.20); in_=st(t,1.55,2.12); tr=0 if t<2.12 else math.exp(-(t-2.12)*7)*math.sin((t-2.12)*20); blg=max(blink(t,.62),st(t,1.86,2.02)); blp=max(blink(t,.30,1.04),st(t,1.90,2.06)); L=lambda a,b:a+(b-a)*in_
    nick=.8*math.sin((t-2.2)*3.2)*st(t,2.2,2.5)
    rg=(L(-1.5+.6*and_,KG.x[0]-.7*tr),L(-7+.7*and_,KG.x[1]),L(5*titt,TW)); hg=(L(4*titt,ROLL),L(-17+11*titt+and_,HP+nick),L(-7+61*titt,YAW)); rp=(L(1.5+.6*and_,KP.x[0]+.7*tr),L(-7-.7*and_,KP.x[1]),L(-5*svar,-TW)); hp=(L(-5+8*svar,RP),L(-18+12*svar-and_,HP-nick),L(6-60*svar,-YP))
    tå=st(t,2.10,2.30); bg=((-120,65,55,5),(-122-3*tå,67,55,7)); bp=((-122,67,55-26*tå+3*math.sin(t*9)*tå,7),(-120,65,55-26*tå-3*math.sin(t*9)*tå,5))
    le=st(t,.8,1.1)*(1-in_)
    b1=sitt(G,f,0,-Y0,Z0,0,(0,0,0),rg,hg,lock=blunda(-60-4*le,blg),bryn=((0,0,.010+.012*titt*(1-in_)+.004*in_),(0,0,.010+.012*titt*(1-in_)+.004*in_)),blick=(-3+13*titt*(1-in_),9*(1-titt)),ben=bg); b2=sitt(P,f,0,Y0,Z0,0,(0,0,0),rp,hp,lock=blunda(-60-4*le,blp),bryn=((0,0,.012+.010*svar*(1-in_)),(0,0,.012+.010*svar*(1-in_))),blick=(3-13*svar*(1-in_),9*(1-svar)),ben=bp)
    G.slut(f,blg); stäng(G,f,blg); stäng(P,f,blp); G.vind(f,t*.30,.35,32); P.vind(f,t,0); m='liten' if t<.95 else 'glad' if t<1.62 else 'puss'; G.visa(f,m); P.visa(f,'liten' if t<1.12 else 'glad' if t<1.66 else 'puss')
    # händerna mellan dem, lyfts lite när de kysser
    hp_=Vector((.185-.010*in_,0,.196+.012*in_+.003*and_)); hr=(math.radians(2*and_),math.radians(26-6*in_),0); nyckel(HV,f,hr,hp_); HM=M(hp_,hr)
    arm(G,f,b1,'v',1,HM@Vector((-.092,-.047,.0)),(-.55,.55,-.5)); arm(P,f,b2,'h',-1,HM@Vector((-.092,.047,.0)),(-.55,.55,-.5))
    # ytterhänderna: Göran stödjer sig i gräset, Petra lägger handen på knät och sedan mot hans bröst
    arm(G,f,b1,'h',-1,Vector((-.06,-Y0-.262,float(mark(-.06,-.5))+.062)),(-.5,1.0,.2)); nyckel(G.H['h'],f,rot=(0,math.radians(-8),0))
    kn=Vector((.175,Y0+.105,.268)); br=Vector((.165,Y0+.085,.275)); arm(P,f,b2,'v',1,kn.lerp(br,st(t,1.60,2.10))+Vector((.05,.0,.02))*0,(-.35,1.0,-.35))
    fl=1+.10*math.sin(t*23)+.07*math.sin(t*37+1); pl.data.energy=1.5*fl; pl.data.keyframe_insert('energy',frame=f)
    e,l,D=kam(t); k.location=(D,0,.46); k.rotation_euler=(math.radians(90+e),0,math.radians(90)); k.data.lens=l; k.keyframe_insert('location',frame=f); k.keyframe_insert('rotation_euler',frame=f); k.data.keyframe_insert('lens',frame=f); k.data.dof.focus_distance=D-.05; k.data.dof.keyframe_insert('focus_distance',frame=f)
    if 1<=f<=N: syns=e-math.degrees(math.atan(18/l))<16; ut[f]=dict(e=e,lins=l,D=D,z=.46,t=t,syns=syns); sk+=[f] if syns else []
f0=N0+1+int(2.16*24); hjärtan([(f0,(.10,0,.90),.026,.02,.24,34),(f0+7,(.08,-.06,.90),.017,-.10,.20,30),(f0+13,(.09,.06,.89),.020,.12,.24,32),(f0+21,(.10,-.02,.92),.024,-.05,.26,32),(f0+29,(.08,.05,.91),.016,.08,.22,30)],glöd=.6)
json.dump(ut,open(S_+'kvall.json','w'))
if __name__=='__main__':
    linjär(); s.frame_start,s.frame_end=1,N; b=sk if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]; import time; mapp=sys.argv[2]; os.makedirs(mapp,exist_ok=True)
    for f in b:
        fil=f'{mapp}/k{f:04d}.png'
        if os.path.exists(fil) and os.path.getsize(fil)>1000 and not os.environ.get('OM'): continue
        t0=time.time(); s.frame_set(f); s.render.filepath=fil+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(fil+'.tmp.png',fil); print('bild',f,round(time.time()-t0,1),'s',flush=True)
