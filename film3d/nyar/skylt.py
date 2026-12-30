"""Porten med 2026. De springer in genom den, katten flyger upp och slår till sexan, som snurrar runt och blir en sjua. Fyrverkerierna ritas i komp.cjs."""
from by import *
N=130; HIT=38; s=nattscen(.42); B=By(-34,6.2,vägb=1.75,seed=9,hål=lambda x,y:(-2.4<x<2.8 and abs(y)<4.0))
L=lambda a,b,u:a+(b-a)*u
# ---------- porten
GU=mat('sguld','#FFC13A',.30,metall=.35,coat=.6,glöd=.22); OR=mat('sorange','#FC4C02',.32,coat=.6,glöd=.18); SV=mat('lsvart','#1B2136',.4,metall=.4,coat=.3); TR=mat('strä','#7A4B2E',.75); SN=B.SN; PX=-.75; ZB=1.62
font=bpy.data.fonts.load('/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf')
def siffra(t,m,far,h=.76):
    c=bpy.data.curves.new('sf'+t,'FONT'); c.body=t; c.font=font; c.align_x='CENTER'; c.align_y='CENTER'; c.size=1.; c.extrude=.115; c.bevel_depth=0; o=bpy.data.objects.new('sf'+t,c); s.collection.objects.link(o); bpy.context.view_layer.update(); bb=[Vector(q) for q in o.bound_box]; hh=max(q.y for q in bb)-min(q.y for q in bb); mx=(max(q.x for q in bb)+min(q.x for q in bb))/2; my=(max(q.y for q in bb)+min(q.y for q in bb))/2; k_=h/hh; dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    for v in me.vertices: a,b,z=v.co; v.co=(z*k_,(a-mx)*k_,(b-my)*k_)
    me.materials.clear(); me.materials.append(m); e=bpy.data.objects.new('siffra'+t,me); s.collection.objects.link(e); e.parent=far; r_=e.modifiers.new('r','REMESH'); r_.mode='VOXEL'; r_.voxel_size=.013; r_.use_smooth_shade=True; m_=e.modifiers.new('m','SMOOTH'); m_.factor=.5; m_.iterations=14; return e
SI=[]; 
for i,t in enumerate('202'): n=nod('sn',None,(PX,-.93+.62*i,ZB+.47)); siffra(t,GU,n); SI.append(n)
S6=nod('s6',None,(PX,.93,ZB+.47)); o6=siffra('6',OR,S6); o7=siffra('7',OR,S6); SI.append(S6)
for y in (-1.44,1.44):
    obj('ps',*rör([(PX,y,0),(PX,y,2.72)],[.065,.058],14),TR); obj('pk',*klot(.10,.10,.085,18,12),GU,None,(PX,y,2.78)); obj('sn',*klot(.26,.26,.12,18,10),SN,None,(PX,y,.02))
    for i in range(26): u=i/25; a=u*22; obj('bul',*klot(.020,.020,.024,8,6),mat('lampa%d'%(i%4),('#FFC45C','#FF7A3C','#FFE3A0','#5FD0E0')[i%4],.4,glöd=3.2),None,(PX+.075*math.cos(a),y+.075*math.sin(a),.15+2.45*u))
obj('bom',*rör([(PX,-1.44,ZB-.02),(PX,1.44,ZB-.02)],[.050]*2,14),TR); obj('bom2',*rör([(PX,-1.44,ZB+.98),(PX,1.44,ZB+.98)],[.035]*2,14),TR)
for i in range(40): y=-1.42+2.84*i/39; obj('gir',*rör([(PX+.05,y,ZB-.03),(PX+.075,y+.03,ZB-.10+.02*math.sin(i*2))],[.030,.012],6),mat('gran1' if i%2 else 'gran2','#1F5A44',.85))
for i in range(19): y=-1.36+2.72*i/18; obj('bul',*klot(.024,.024,.030,8,6),mat('lampa%d'%(i%4),'#FFC45C',.4,glöd=3.2),None,(PX+.10,y,ZB-.09)); obj('bul',*klot(.022,.022,.028,8,6),mat('lampa%d'%((i+2)%4),'#FFC45C',.4,glöd=3.2),None,(PX+.05,y,ZB+1.03))
for i in range(9): y=-1.28+.32*i; obj('snb',*klot(.20,.045,.030,14,8),SN,None,(PX,y,ZB+1.012),(0,0,math.pi/2))
# ---------- figurerna
G=GöranFin('#FFF6E8','#FFF6E8',fluga=True); P=Petra(); pussmun(P); HT=partyhatt(G); D=Hund(); K=Katt(); k=kamera(s,40,f=9.); k.rotation_mode='XYZ'
HOPP=lambda t,t0,d,h:(h*math.sin(math.pi*(t-t0)/d) if t0<t<t0+d else 0)
def katt(f):
    """kattens bana: flyger in från vänster nederkant, upp mot sexan, studsar och landar på porten"""
    t=(f-1)/FPS; th=(HIT-1)/FPS; MÅ=Vector((PX+.26,.74,ZB+.44)); S0=Vector((1.55,-1.75,.35)); TOP=Vector((PX,-.36,ZB+1.055))
    if t<th: u=max(0,(t-(th-.62))/.62); p=S0.lerp(MÅ,u**1.15)+Vector((.25,0,.42))*math.sin(math.pi*u)*.8; return p,'flyg',u
    u=min(1,(t-th)/.74); p=MÅ.lerp(TOP,u*u*(3-2*u))+Vector((.32,0,.62))*math.sin(math.pi*u); return p,('studs' if u<1 else 'står'),u
for f in range(0,N+2):
    t=(f-1)/FPS; th=(HIT-1)/FPS; e=max(0,t-th)
    # sexan blir sjuan: snurrar tre varv, byter siffra när den står på kant
    u=min(1,e/.92); va=3*2*math.pi*(1-(1-u)**2.6)+math.pi*0; gung=.16*math.exp(-(e-.92)*4)*math.sin((e-.92)*16) if e>.92 else 0; nyckel(S6,f,rot=(gung*.6,0,va+gung),loc=(PX+.10*math.sin(math.pi*u),.93,ZB+.47+.16*math.sin(math.pi*min(1,u*1.4)) if u<.71 else ZB+.47),skala=1+.16*math.sin(math.pi*u))
    byt_=va<2*math.pi*1.25; [ (setattr(o,'hide_render',h),o.keyframe_insert('hide_render',frame=f)) for o,h in ((o6,not byt_),(o7,byt_))]
    for i,n in enumerate(SI[:3]): q=.05*math.exp(-e*5)*math.sin(e*26+i) if e>0 else 0; nyckel(n,f,rot=(q,0,q*.8),loc=(PX,-1.02+.68*i,ZB+.47+.02*HOPP(e,.05*(2-i),.25,1)))
    fest=[HOPP(t,a,.40,1) for a in (th+.10,th+.56,th+1.02,th+1.52,th+2.02,th+2.52,th+3.02,th+3.5)]; hp=sum(fest); hp2=sum(HOPP(t,a,.40,1) for a in (th+.16,th+.62,th+1.10,th+1.60,th+2.10,th+2.60,th+3.10,th+3.6)); glad=st(t,th-.05,th+.10)
    # hunden: genom porten, bromsar, tittar upp, sätter sig och skäller av lycka
    a=min(1,(t+.10)/.98); dx=L(-3.4,.92,1-(1-a)**1.7); dy=L(-.10,-.16,a); spring=1-st(t,.62,.90); sitter=st(t,.92,1.14)
    if spring>.02: D.galopp(f,t*2.5,dx,dy,vrid=0,k=max(.15,spring),käke=18,lock=-66)
    else:
        ben={q:tuple(L((0,0,0)[i],SITT[q][i],sitter) for i in range(3)) for q in SITT}; hh=.10*sum(HOPP(t,a_,.34,1) for a_ in (th+.10,th+.58,th+1.06,th+1.56,th+2.06,th+2.56))
        D.ställ(f,dx,dy,-6*sitter,hh,lut=34*sitter,ben={q:(ben[q][0]-34*sitter*(1 if q[1]=='f' else 1),ben[q][1],ben[q][2]) for q in ben} if False else {'vf':(-34*sitter,0,30*sitter),'hf':(-34*sitter,0,30*sitter),'vb':(L(0,46,sitter),L(0,-132,sitter),L(0,52,sitter)),'hb':(L(0,46,sitter),L(0,-132,sitter),L(0,52,sitter))},hals=-20*sitter,huv=(6*math.sin(t*5)*glad,L(-4,18*(1-st(t,th+.9,th+1.3)),sitter),12*math.sin(t*2.2)*glad),käke=12+16*abs(math.sin(t*9))*glad,öron=(10+30*hh/.1,-8),svans=(34*math.sin(t*26),30,8),lock=-66,blick=(0,10*(1-glad))); D.tyg.fladdra(f,t*5,.35)
    # katten
    p,l,uu=katt(f); fl=t*3.2
    if l=='flyg': K.ställ(f,p.x,p.y,vrid=L(118,150,uu),z=p.z/1.32,lut=L(22,34,uu),fram=6,bak=-6,ben={'vf':(92,0,0),'hf':(60,-60,0),'vb':(-62,-12,-40),'hb':(-54,-30,-40)},hals=-10,huv=(0,-14,0),käke=12,svans=(0,8,4),lock=-52,golv=False,skala=1.32); K.tyg.fladdra(f,-fl*2.2*math.pi,1.2); K.hz=0
    elif l=='studs': K.ställ(f,p.x,p.y,vrid=150-150*uu-360*st(uu,.05,.9),z=p.z/1.32,lut=34-34*uu,ben={'vf':(40,-60,0),'hf':(40,-60,0),'vb':(30,-70,0),'hb':(30,-70,0)},huv=(0,0,0),käke=12,svans=(0,30,0),lock=-64,golv=False,skala=1.32); K.tyg.fladdra(f,-fl*2*math.pi,1.1)
    else:
        # hjälteposen: står på bakbenen, tassarna i sidan
        v=t-th-.74; ned=.18*math.exp(-v*7)*math.cos(v*18); K.ställ(f,p.x-.02,p.y,vrid=0,z=(p.z+.255*1.32-.05*max(0,ned)*2)/1.32,lut=80,fram=2,bak=-4,ben={'vf':(-52,-96+ned*40,0),'hf':(-52,-96+ned*40,0),'vb':(-68-ned*60,-10+ned*120,74),'hb':(-86-ned*60,-10+ned*120,92)},hals=-34,huv=(5*math.sin(t*2.6),-45,10*math.sin(t*1.7)),käke=6,svans=(18*math.sin(t*4),46,-14),lock=-60,golv=False,skala=1.32); K.tyg.fladdra(f,-t*2*math.pi*1.6,1.)
    K.märke2.hide_render=l!='står'; K.märke2.keyframe_insert('hide_render',frame=f); K.märke.hide_render=l=='står'; K.märke.keyframe_insert('hide_render',frame=f)
    for i,sd in enumerate((1,-1)): r_=30*st(uu,0,1)*(l=='står'); q='vf' if i==0 else 'hf'; nyckel(K.B[q][0],f,rot=(math.radians(sd*(34 if l=='står' else 0)),K.B[q][0].rotation_euler[1],0))
    # Göran och Petra: springer in, tittar upp, jublar
    a=min(1,max(0,(t-.18)/1.05)); fr=1-(1-a)**1.6; gx,px=L(-4.9,.10,fr),L(-5.3,.05,fr); gy,py=L(-.45,-.86,fr),L(.40,.84,fr); sp=1-st(t,1.00,1.26)
    if sp>.05: c=t*2.2; språng(G,f,c,gx,gy,vrid=0,k=max(.25,sp),huv=(0,4,0),lock=-66,bryn=((-8,0,.016),(8,0,.016))); språng(P,f,c+.27,px,py,vrid=0,k=max(.25,sp),huv=(0,3,0),lock=-68,bryn=((-8,0,.022),(8,0,.022)))
    else:
        upp=1-st(t,th+.75,th+1.15); j=glad; w=math.sin(t*13)
        G.rot.location=(gx,gy,0); b1=pose(G,f,gx,gy,14*(1-upp),ben=(5+14*max(0,.12-hp)*4*j,)*2,hopp=.17*hp,rygg=(-3*w*j,-4,0),huv=(5*w*j,L(-4,-20,upp),L(6,22,upp)),lock=-66,bryn=((-6,0,.020),(6,0,.020)),blick=(6*upp,14*upp),axel=((0,0,0),)*2); b1=Matrix.Translation((gx,gy,0))@Euler((0,0,math.radians(14*(1-upp))),'XYZ').to_matrix().to_4x4()@b1
        b2=pose(P,f,px,py,-14*(1-upp),ben=(5+14*max(0,.12-hp2)*4*j,)*2,hopp=.19*hp2,rygg=(3*w*j,-4,0),huv=(-5*w*j,L(-4,-18,upp),L(-6,10,upp)),lock=-68,bryn=((-6,0,.026),(6,0,.026)),blick=(0,14*upp),axel=((0,0,0),)*2); b2=Matrix.Translation((px,py,0))@Euler((0,0,math.radians(-14*(1-upp))),'XYZ').to_matrix().to_4x4()@b2
        for F,b_,ww in ((G,b1,w),(P,b2,-w)):
            for q,sd in (('v',1),('h',-1)): ner=b_@Vector((.06,sd*.225,.02)); upp_=b_@Vector((.05+.04*ww,sd*(.265+.02*ww*sd),.655)); arm(F,f,b_,q,sd,ner.lerp(upp_,j),(-.3,1.,-.3))
    G.visa(f,'glad'); P.visa(f,'oj' if t<th+.5 and t>1.0 else 'glad'); G.slut(f,0); stäng(G,f,0); G.vind(f,t*.6,.6,20*(1-sp)); P.vind(f,t,0); nyckel(HT,f,rot=(math.radians(-9+6*math.sin(t*13)),math.radians(-10),0),loc=(-.030,.020,.196+.10*hp))
    # kameran: rakt framifrån, skakar till vid smällen, sedan upp mot himlen
    sm=math.exp(-e*7)*math.sin(e*60)*.03 if e>0 else 0; up=st(f,N-30,N+6); zo=st(t,0,1.4)-.35*st(t,th+.6,th+2.6); el=L(9.0,62,up**1.25); k.location=(4.55-.35*zo,.0+sm,.92+sm*.6); k.rotation_euler=(math.radians(90+el),0,math.radians(90)); k.keyframe_insert('location',frame=f); k.keyframe_insert('rotation_euler',frame=f); k.data.lens=L(35,29,up); k.data.keyframe_insert('lens',frame=f); k.data.dof.focus_distance=4.4; k.data.dof.keyframe_insert('focus_distance',frame=f)
ljus(s,'AREA','nyckel',95,'#FFEBD2',(3.4,-2.3,2.7),(-.2,0,.9),storlek=1.7); ljus(s,'AREA','fyll',56,'#C4D2FF',(3.2,2.6,1.6),(-.2,0,.9),storlek=2.1); ljus(s,'AREA','kant',60,'#FFB46A',(-2.8,1.6,2.9),(-.3,0,.8),storlek=1.); ljus(s,'AREA','kant2',56,'#7FA0FF',(-2.8,-1.8,2.6),(-.3,0,.8),storlek=1.)
# fyrverkeriernas sken på snön och figurerna
FY=[(HIT+4,'#FF5A3C',(1.5,-2.5,4.6)),(HIT+13,'#5FD0E0',(1.5,2.4,4.8)),(HIT+23,'#FFC233',(1.6,-.4,5.0)),(HIT+34,'#FF7AB0',(1.5,2.3,4.6)),(HIT+45,'#9BE06A',(1.5,-2.3,4.8)),(HIT+57,'#FFC233',(1.6,1.2,5.0)),(HIT+69,'#FF5A3C',(1.5,-1.6,4.7))]
for i,(f0,c,p) in enumerate(FY):
    l=ljus(s,'AREA','fyr%d'%i,0,c,p,(.2,0,.4),storlek=1.2)
    for f in range(0,N+2): q=f-f0; l.data.energy=(0 if q<0 else 210*math.exp(-q/7)*(1 if q>1 else .5)); l.data.keyframe_insert('energy',frame=f)
if __name__=='__main__': linjär(); s.frame_start,s.frame_end=1,N; kamut(k,N,'kam-s.json') if sys.argv[1]=='film' or len(sys.argv)>3 else None; png(s,sys.argv[2],range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')],'s')
