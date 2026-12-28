from manniska import *
LÄGE=os.environ.get('LAGE','spring'); W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',720),('H',1280),('SPP',16))); FPS=24; N=int(os.environ.get('N',72))
s=scen(W,H,FPS,SPP,blur=.5 if LÄGE=='spring' else 0); s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=float(os.environ.get('EXP','.35')); s.cycles.sample_clamp_indirect=3; s.cycles.max_bounces=5; s.cycles.transparent_max_bounces=10
rn=random.Random(5); nr=np.random.default_rng(5); mix2=lambda a,b,t:a+(b-a)*t; mj=lambda t,a,b:(lambda u:u*u*(3-2*u))(min(1,max(0,(t-a)/(b-a))))
def shader(namn,bygg):
    m=bpy.data.materials.new(namn); nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(bygg(nt),o.inputs[0]); return m
def blad(namn,f1,f2,tr=.6):
    def b(nt):
        N_=nt.nodes.new; d=N_('ShaderNodeBsdfDiffuse'); t=N_('ShaderNodeBsdfTranslucent'); x=N_('ShaderNodeMixShader'); d.inputs[0].default_value=(*lin(f1),1); t.inputs[0].default_value=(*lin(f2),1); x.inputs[0].default_value=tr; nt.links.new(d.outputs[0],x.inputs[1]); nt.links.new(t.outputs[0],x.inputs[2]); return x.outputs[0]
    return shader(namn,b)
# himmel med solglöd
AZ=math.radians(15.5); EL=math.radians(6.2); SOL=Vector((math.sin(AZ)*math.cos(EL),math.cos(AZ)*math.cos(EL),math.sin(EL)))
nt=s.world.node_tree; nt.nodes.clear(); N_=nt.nodes.new; ut_=N_('ShaderNodeOutputWorld'); bg=N_('ShaderNodeBackground'); g=N_('ShaderNodeTexCoord'); sep=N_('ShaderNodeSeparateXYZ'); mr=N_('ShaderNodeMapRange'); cr=N_('ShaderNodeValToRGB'); dt=N_('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; dt.inputs[1].default_value=SOL
nt.links.new(g.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs['Z'],mr.inputs['Value']); mr.inputs['From Min'].default_value=-.2; mr.inputs['From Max'].default_value=1; nt.links.new(mr.outputs[0],cr.inputs[0]); e=cr.color_ramp.elements
for i,(h,c) in enumerate(((-.2,'#5B4A3C'),(-.01,'#D98A55'),(.03,'#F7B77A'),(.10,'#F5B98A'),(.22,'#D9AFA0'),(.42,'#7FA0C6'),(1,'#3F6FA8'))):
    q=e[i] if i<2 else e.new(.5); q.position=(h+.2)/1.2; q.color=(*lin(c),1)
nt.links.new(g.outputs['Generated'],dt.inputs[0]); summa=cr.outputs[0]
for pw,st_,c in ((14,.40,'#FFB066'),(160,1.6,'#FFC98A'),(2600,14.,'#FFE9C4')):
    p=N_('ShaderNodeMath'); p.operation='POWER'; cl=N_('ShaderNodeMath'); cl.operation='MAXIMUM'; cl.inputs[1].default_value=0; nt.links.new(dt.outputs['Value'],cl.inputs[0]); nt.links.new(cl.outputs[0],p.inputs[0]); p.inputs[1].default_value=pw; v=N_('ShaderNodeVectorMath'); v.operation='SCALE'; v.inputs[0].default_value=[x*st_ for x in lin(c)]; nt.links.new(p.outputs[0],v.inputs['Scale']); a=N_('ShaderNodeVectorMath'); a.operation='ADD'; nt.links.new(summa,a.inputs[0]); nt.links.new(v.outputs[0],a.inputs[1]); summa=a.outputs[0]
nt.links.new(summa,bg.inputs[0]); nt.links.new(bg.outputs[0],ut_.inputs[0]); bg.inputs[1].default_value=float(os.environ.get('HIM','.5'))
so=ljus(s,'SUN','sol',float(os.environ.get('SOLK','24')),'#FFA95C',vinkel=.02); so.rotation_euler=(-SOL).to_track_quat('-Z','Y').to_euler()
# människan
M=Människa(mix_={('average','average'):.40,('average','min'):.42,('max','min'):.18},extra=[('expression/units/caucasian/mouth-corner-puller',.55 if LÄGE=='tavla' else .25),('expression/units/caucasian/mouth-parling',.35)])
bpy.context.view_layer.objects.active=M.arm; bpy.ops.object.mode_set(mode='EDIT'); K=Vector((0,.066,1.742)); pkt=[K,K+Vector((0,.055,.012)),K+Vector((0,.105,-.045)),K+Vector((0,.120,-.13)),K+Vector((0,.112,-.22)),K+Vector((0,.10,-.32))]; eb=M.arm.data.edit_bones; prev='head'
for i in range(5): b=eb.new(f'svans{i}'); b.head=pkt[i]; b.tail=pkt[i+1]; b.parent=eb[prev]; prev=b.name; M.ordn.append(b.name)
bpy.ops.object.mode_set(mode='OBJECT')
for b in M.arm.data.bones:
    if b.name.startswith('svans'): M.R[b.name]=b.matrix_local.to_3x3().to_quaternion(); M.H[b.name]=b.head_local.copy(); M.D[b.name]=(b.tail_local-b.head_local).normalized(); M.far[b.name]=b.parent.name
for p in M.arm.pose.bones: p.rotation_mode='QUATERNION'
nV=len(M.B); vb=np.zeros((nV,3))
for b,l in M.w.items():
    k=0 if any(q in b for q in ('arm','wrist','finger','metac','shoulder01')) else 1 if any(q in b for q in ('leg','foot','toe')) else 2
    for i,x in l: vb[i,k]+=x
vb/=np.maximum(vb.sum(1,keepdims=True),1e-6)
def hudmat():
    m=mat('hud','#C08A66',.50,spec=.38,sss=.05,coat=.07,sssk=.004); nt=m.node_tree; b=nt.nodes['Principled BSDF']; N_=nt.nodes.new; at=N_('ShaderNodeAttribute'); at.attribute_name='färg'; no=N_('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=38; hs=N_('ShaderNodeHueSaturation'); mp=N_('ShaderNodeMapRange'); mp.inputs['To Min'].default_value=.84; mp.inputs['To Max'].default_value=1.14; nt.links.new(no.outputs[0],mp.inputs[0]); nt.links.new(mp.outputs[0],hs.inputs['Value']); nt.links.new(at.outputs['Color'],hs.inputs['Color']); nt.links.new(hs.outputs[0],b.inputs['Base Color'])
    n2=N_('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=700; bu=N_('ShaderNodeBump'); bu.inputs['Strength'].default_value=.10; bu.inputs['Distance'].default_value=.0006; nt.links.new(n2.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal']); return m
HB=np.array(lin('#CF9C7A')); LÄ=np.array(lin('#9A4A40')); RO=np.array(lin('#B0644A'))
def hudfärg(p):
    c=HB.copy(); 
    if p[1]<-.12 and abs(p[2]-1.614)<.03: k=math.exp(-((p[0]/.021)**4)-(((p[2]-1.6135)/.0085)**4)); c=c*(1-k*.75)+LÄ*k*.75
    k=.4*math.exp(-(((abs(p[0])-.042)/.022)**2)-(((p[2]-1.645)/.022)**2)) if p[1]<-.06 else 0; return c*(1-k)+RO*k
M.mesh('kropp',M.G['body'],hudmat(),färg=hudfärg)
ty=M.G['helper-tights']; T=lambda f:vb[list(f)].mean(0)
def tyg(namn,färg,r=.75):
    m=mat(namn,färg,r); nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value=.25; w=nt.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=16; w.inputs['Distortion'].default_value=1.2; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.35; bu.inputs['Distance'].default_value=.012; nt.links.new(w.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal']); return m
LIN=tyg('linne','#F0500F'); SHO=tyg('shorts','#1A2547')
def g_linne(p,i):
    x,y,z=abs(p[0]),p[1],p[2]; fram=y<-.015; hals=(1.395 if fram else 1.445)+(.0 if x<.030 else (x-.030)*2.4 if x<.070 else .2); arm=.128-.060*max(0,(1.43-z)/.09)**1.0*0; ärm=(.122+.05*max(0,(1.36-z)/.10)**1.5) if z>1.26 else 9
    return min((hals-z)*1.,(ärm-x)*1.,(z-.965)*1.,(.50-vb[i,0])*.2 if z<1.36 else 9)
linne=plagg(M,'linne',ty,g_linne,LIN,ut=.0042)
plagg(M,'shorts',ty,lambda p,i:min(1.02-p[2],p[2]-.765-.10*max(0,.10-abs(p[0]))*0,(.45-vb[i,0])*.3),SHO,ut=.0026)
F1=[f for f in ty if T(f)[0]<.42 and M.B[list(f)].mean(0)[2]>.96 and M.B[list(f)].mean(0)[2]<1.40]
SV=mat('svart','#0B0C10',.35,coat=.5)
plagg(M,'klocka',ty,lambda p,i:min(p[0]-.436,.458-p[0]),SV,ut=.0035,sub=1,tjock=.003)
# nummerlapp mot linnets yta
from mathutils.bvhtree import BVHTree
bt=BVHTree.FromPolygons([tuple(v) for v in M.B],[f for f in F1]); V=[];Fc=[];uv=[];nx,nz=16,12
for j in range(nz+1):
    for i in range(nx+1):
        x=-.088+.176*i/nx; z=1.225-.137*j/nz; h=bt.ray_cast(Vector((x,-1,z)),Vector((0,1,0))); y=h[0].y if h[0] else -.1; V.append((x,y-.0085,z)); uv.append((1-i/nx,1-j/nz))
V=np.array(V); Y=V[:,1].reshape(nz+1,nx+1); Y=np.minimum(Y,(np.roll(Y,1,0)+np.roll(Y,-1,0))/2); V[:,1]=Y.ravel()
Fc=[(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(nz) for i in range(nx)]; lapp=obj('lapp',V,Fc,bildmat('lapp','/home/claude/film3d/c/bib.png',.55,.3),M.arm,uv=[(1-a,b) for a,b in uv]); 
from scipy.spatial import cKDTree
ids=sorted({i for f in F1 for i in f}); kd=cKDTree(M.B[ids])
VB={i:[] for i in range(nV)}
for b,l in M.w.items():
    for i,x in l: VB[i].append((b,x))
def vikta(o,V,k=4):
    d,ix=kd.query(V,k=k); gr={}
    for a in range(len(V)):
        w=1/(d[a]+1e-4); w/=w.sum(); acc={}
        for q,ww in zip(ix[a],w):
            for b,x in VB[ids[q]]: acc[b]=acc.get(b,0)+x*ww
        for b,x in acc.items(): (gr.get(b) or gr.setdefault(b,o.vertex_groups.new(name=b))).add([a],x,'REPLACE')
    md=o.modifiers.new('a','ARMATURE'); md.object=M.arm; q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=1
vikta(lapp,V)
# ögon och glasögon
for g_ in ('helper-l-eye','helper-r-eye'): M.mesh(g_,M.G[g_],mat('ögonvita','#E8E2DA',.12,coat=.6))
kb=BVHTree.FromPolygons([tuple(v) for v in M.B],M.G['body']); V=[];n=40
for j,(dz,ds) in enumerate(((.0205,.0),(.012,.0025),(.0,.0032),(-.011,.0022),(-.0195,.0))):
    for i in range(n+1):
        a=math.radians(-82+164*i/n); kn=max(0,1-abs(a)/.17); z=1.674+dz*(1-.28*abs(a)/1.43)+(.010*kn if j>2 else 0)+.004*abs(a); V.append((.0835*math.sin(a)*(1+.02*math.cos(a)),-.052-(.0995+ds)*math.cos(a),z))
Fc=[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(4) for i in range(n)]
def fäst(o,ben='head'):
    v=o.vertex_groups.new(name=ben); v.add(list(range(len(o.data.vertices))),1,'REPLACE'); o.modifiers.new('a','ARMATURE').object=M.arm; o.parent=M.arm; return o
GL=mat('glas','#1A0E08',.06,metall=.35,spec=.9,coat=1.); gl=obj('glas',V,Fc,GL); fäst(gl); q=gl.modifiers.new('t','SOLIDIFY'); q.thickness=.0022; q=gl.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=1
fäst(obj('båge',*rör([(.0835*math.sin(math.radians(a))*1.01,-.052-.1005*math.cos(math.radians(a)),1.6955-.0050*abs(math.radians(a))) for a in range(-84,85,6)],[.0028]*29,8),SV))
for sd in (1,-1): fäst(obj('skalm',*rör([(sd*.0805,-.058,1.688),(sd*.083,-.03,1.690),(sd*.080,.0,1.684)],[.0028,.0025,.002],8),SV))
# pannband
hl=lambda y:float(np.interp(y,[-.17,-.128,-.100,-.075,-.055,-.03,-.01,.015,.06],[1.765,1.745,1.728,1.708,1.700,1.672,1.655,1.640,1.632]))
# hår: strån längs skallen in i tofsen, och själva tofsen
hudF=[f for f in M.G['body'] if all(M.B[i][2]>hl(M.B[i][1])-.002 for i in f) and M.B[list(f)].mean(0)[2]>1.6]; tri=[]
for f in hudF: tri.append(f[:3]); (len(f)>3) and tri.append((f[0],f[2],f[3]))
A_=np.array([np.linalg.norm(np.cross(M.B[b]-M.B[a],M.B[c]-M.B[a])) for a,b,c in tri]); A_/=A_.sum(); cen=Vector((0,-.045,1.692)); HM=mat('hår','#8A5832',.30,spec=.7); HM.node_tree.nodes['Principled BSDF'].inputs['Anisotropic'].default_value=.6
bas_=obj('hårbotten',M.B[sorted({i for f in hudF for i in f})],[tuple(sorted({i for f in hudF for i in f}).index(q) for q in f) for f in hudF],HM); nn=np.array([v.normal for v in bas_.data.vertices]); co=M.B[sorted({i for f in hudF for i in f})]+nn*.0025; bas_.data.vertices.foreach_set('co',co.ravel()); fäst(bas_)
def strån(ban,rad,namn,vikt):
    V=[];Fc=[];vg={}
    for P,r in zip(ban,rad):
        m=len(P); b0=len(V)
        for i,p in enumerate(P):
            t=(P[min(m-1,i+1)]-P[max(0,i-1)]).normalized(); a=t.orthogonal().normalized(); b=t.cross(a); rr=r*(1-.75*(i/(m-1))**3)
            for k in range(3): V.append(tuple(p+a*(rr*math.cos(2.094*k))+b*(rr*math.sin(2.094*k)))); 
            for bn,x in vikt(i/(m-1)):
                vg.setdefault(bn,[]).append((b0+i*3,x))
        for i in range(m-1):
            for k in range(3): k2=(k+1)%3; Fc.append((b0+i*3+k,b0+i*3+k2,b0+(i+1)*3+k2,b0+(i+1)*3+k))
    o=obj(namn,V,Fc,HM,M.arm)
    for bn,l in vg.items():
        g=o.vertex_groups.new(name=bn)
        for a,x in l: g.add([a,a+1,a+2],x,'REPLACE')
    o.modifiers.new('a','ARMATURE').object=M.arm; return o
NH=int(os.environ.get('NH',4200)); ban=[];rad=[]; val=nr.choice(len(tri),NH,p=A_); dK=(K-cen); lK=dK.length; dK.normalize()
for q in val:
    a,b,c=tri[q]; u,v=nr.random(2); 
    if u+v>1: u,v=1-u,1-v
    p=Vector(M.B[a]*(1-u-v)+M.B[b]*u+M.B[c]*v); d0=p-cen; l0=d0.length; d0.normalize(); an=math.acos(max(-1,min(1,d0.dot(dK)))); m=9; bul=.004+.007*nr.random(); P=[]; flyg=nr.random()<.09; j3=Vector(nr.normal(0,1,3))*(.013 if flyg else .0024)
    for i in range(m):
        t=i/(m-1)*.985; k0=math.sin((1-t)*an)/max(1e-4,math.sin(an)); k1=math.sin(t*an)/max(1e-4,math.sin(an)); d=(d0*k0+dK*k1).normalized(); P.append(cen+d*(l0*(1-t)+(lK-.004)*t+bul*math.sin(math.pi*min(1,t*1.25+.12)))+j3*math.sin(math.pi*t)*(1 if not flyg else 1.6*t))
    ban.append(P); rad.append(.00040+.00025*nr.random())
strån(ban,rad,'hår',lambda t:(('head',1.),))
NS=int(os.environ.get('NS',2600)); ban=[];rad=[]; from mathutils import geometry
kurv=[]
for i in range(41): t=i/40*5; j=min(4,int(t)); u=t-j; p0,p1,p2,p3=(pkt[max(0,min(5,j+q))] for q in (-1,0,1,2)); kurv.append(.5*((2*p1)+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3))
for _ in range(NS):
    a,r=nr.random()*2*math.pi,math.sqrt(nr.random()); L=.72+.28*nr.random(); vil=Vector(nr.normal(0,1,3))*(.008+.04*(nr.random()<.10)); fs=nr.random()*6; P=[]
    for i in range(13):
        t=i/12*L; k=t*40; j=min(39,int(k)); c=kurv[j].lerp(kurv[j+1],k-j); tn=(kurv[min(40,j+1)]-kurv[max(0,j-1)]).normalized(); sx=Vector((1,0,0)); sy=tn.cross(sx).normalized(); br=(.011+.030*math.sin(min(1,t*1.5)*math.pi*.62))*(1-.55*max(0,t-.55)/.45); P.append(c+sx*(r*math.cos(a)*br*1.05+.004*math.sin(t*11+fs)*t)+sy*(r*math.sin(a)*br*.8+.004*math.cos(t*9+fs)*t)+vil*t*t)
    ban.append(P); rad.append(.00042+.00028*nr.random())
def sv(t): x=t*5-.5; j=max(0,min(4,int(math.floor(x)))); u=max(0,min(1,x-j)); return ((f'svans{j}',1-u),(f'svans{min(4,j+1)}',u)) if j<4 else (('svans4',1.),)
strån(ban,rad,'svans',sv); fäst(obj('snodd',*klot(.0155,.011,.0155,18,12),mat('orange','#F0500F',.7),None,tuple(K+Vector((0,.006,.001)))))
# händer
KN={}
for sd,q in ((1,'L'),(-1,'R')):
    W_=M.H[f'wrist.{q}']; a=(M.H[f'finger5-1.{q}']-M.H[f'finger2-1.{q}']).normalized(); n_=(M.H[f'finger2-1.{q}']-W_).cross(M.H[f'finger5-1.{q}']-W_).normalized(); tu=M.arm.data.bones[f'finger1-3.{q}'].tail_local-W_; n_=n_ if n_.dot(tu)>0 else -n_
    for i in range(2,6):
        for j,v in ((1,34+5*i),(2,52),(3,30)):
            b=f'finger{i}-{j}.{q}'; d=M.D[b]; ro=Quaternion(a,math.radians(v)); ro=ro if (ro@d).dot(n_)>d.dot(n_) else Quaternion(a,-math.radians(v)); KN[b]=M.R[b].inverted()@ro@M.R[b]
    b=f'finger1-2.{q}'; ax=(M.D[b].cross(n_)).normalized(); KN[b]=M.R[b].inverted()@Quaternion(ax,math.radians(18))@M.R[b]
# ---------- miljön
AS=mat('asfalt','#33343A',.85,spec=.12); nt=AS.node_tree; b=nt.nodes['Principled BSDF']; no=nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=60; bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=.5; bu.inputs['Distance'].default_value=.01; nt.links.new(no.outputs[0],bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal']); tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],no.inputs['Vector'])
def plan(x0,x1,y0,y1,z,m): return obj('p',[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)],m,slät=False)
plan(-3.2,2.4,-60,400,0,AS); plan(-300,300,-60,400,-.03,mat('mark','#4B4A26',.95)); plan(2.05,2.17,-60,400,.003,mat('kantlinje','#D8D2C4',.7))
GB=[blad('g1','#4F5A22','#B9B045',.6),blad('g2','#6B6A2C','#D9B85A',.65)]
def tuva(m,n=26):
    V=[];Fc=[]
    for _ in range(n): x,y=nr.normal(0,.10,2); h=nr.uniform(.22,.62); a=nr.random()*6.28; w=.004; lx,ly=nr.normal(0,.12,2); b=len(V); V+=[(x-w*math.cos(a),y-w*math.sin(a),0),(x+w*math.cos(a),y+w*math.sin(a),0),(x+lx*.4+w*.6*math.cos(a),y+ly*.4,h*.6),(x+lx*.4-w*.6*math.cos(a),y+ly*.4,h*.6),(x+lx,y+ly,h)]; Fc+=[(b,b+1,b+2,b+3),(b+3,b+2,b+4)]
    o=obj('tuva',V,Fc,m); o.hide_render=True; return o.data
TV=[tuva(GB[i%2]) for i in range(4)]
for i in range(900): o=bpy.data.objects.new('tu',TV[i%4]); s.collection.objects.link(o); y=nr.uniform(-8,45); sida=nr.random()<.62; o.location=((2.45+abs(nr.normal(0,1.6))) if sida else (-3.3-abs(nr.normal(0,1.6))),y,-.03); o.rotation_euler=(0,0,nr.random()*6.28); o.scale=(1.2,1.2,nr.uniform(.8,1.5))
BL=[blad('l1','#3C4A1C','#B7A63A',.62),blad('l2','#4A4A1E','#E0A63E',.66),blad('l3','#2F421E','#8E9E36',.6)]; BK=mat('bark','#2E241C',.9)
def krona(m,n=1500):
    V=[];Fc=[]; kl=[(nr.normal(0,.75),nr.normal(0,.75),nr.uniform(2.2,5.2),nr.uniform(.55,1.05)) for _ in range(13)]
    for _ in range(n): c=kl[nr.integers(13)]; d=nr.normal(0,1,3); d/=np.linalg.norm(d); p=np.array(c[:3])+d*c[3]*nr.random()**.35; a=nr.normal(0,1,3); a/=np.linalg.norm(a); e=np.cross(a,nr.normal(0,1,3)); e/=np.linalg.norm(e); r=nr.uniform(.05,.10); b=len(V); V+=[tuple(p-a*r),tuple(p+e*r*.55),tuple(p+a*r),tuple(p-e*r*.55)]; Fc.append((b,b+1,b+2,b+3))
    o=obj('krona',V,Fc,m,slät=False); o.hide_render=True; return o.data
KR=[krona(BL[i%3]) for i in range(5)]; V,Fc=rör([(0,0,0),(.06,.03,1.4),(-.03,.0,2.8),(.05,0,4.2)],[.13,.10,.08,.04],10); st=obj('stam',V,Fc,BK); st.hide_render=True
for i in range(60):
    y=nr.uniform(5,80); sida=nr.random()<.58; x=(3.9+abs(nr.normal(0,3.0))+y*.02) if sida else (-4.9-abs(nr.normal(0,3.2)))
    if .06*y-1.2<x<.40*y+1.6: continue
    k=nr.uniform(.8,1.5)
    for me in (KR[i%5],st.data): o=bpy.data.objects.new('tr',me); s.collection.objects.link(o); o.location=(x,y,-.05); o.scale=(k,)*3; o.rotation_euler=(0,0,i*1.7)
MB=mat('skogsbryn','#5A4334',1.)
V=[];Fc=[]; 
for i in range(241): x=-120+i; V+=[(x,95,-1),(x,95,2.6+2.2*abs(math.sin(i*.37))+1.6*nr.random())]
Fc=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(240)]; obj('bryn',V,Fc,MB,slät=False)
def dis(namn,y,a,färg,z1):
    def b(nt):
        N_=nt.nodes.new; e=N_('ShaderNodeEmission'); t=N_('ShaderNodeBsdfTransparent'); x=N_('ShaderNodeMixShader'); e.inputs[0].default_value=(*lin(färg),1); e.inputs[1].default_value=1.05; gc=N_('ShaderNodeTexCoord'); sp=N_('ShaderNodeSeparateXYZ'); m=N_('ShaderNodeMapRange'); m.inputs['From Max'].default_value=1; m.inputs['To Min'].default_value=a; m.inputs['To Max'].default_value=0; nt.links.new(gc.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs['Z'],m.inputs[0]); nt.links.new(m.outputs[0],x.inputs[0]); nt.links.new(t.outputs[0],x.inputs[1]); nt.links.new(e.outputs[0],x.inputs[2]); return x.outputs[0]
    o=obj(namn,[(-90,y,-.02),(90,y,-.02),(90,y,z1),(-90,y,z1)],[(0,1,2,3)],shader(namn,b),slät=False); o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False
for i,(y,a,z1) in enumerate(((9,.05,3.5),(16,.12,5),(26,.24,7),(44,.40,10),(80,.60,16))): dis(f'dis{i}',y,a*.55,'#FFC48C',z1)
MO=mat('damm','#FFE2B0',.5,glöd=9); da=obj('d',*klot(.0011,.0011,.0011,8,6),MO); da.hide_render=True
for i in range(0):
    o=bpy.data.objects.new('dm',da.data); s.collection.objects.link(o); o.location=(nr.uniform(-1.6,1.6),nr.uniform(-9,6) if LÄGE=='spring' else nr.uniform(.5,7),nr.uniform(.3,2.4)); o.scale=(nr.uniform(.6,1.8),)*3
BAKRE=[]
if LÄGE=='spring' and not os.environ.get('ENSAM'):
    for kön,x_,y_,c1,c2,fil,t0 in (('male',.95,4.6,'#2F6FB0','#15181F','09_02',10),('female',2.12,5.3,'#F2C230','#2A2A33','09_03',14),('male',1.55,9.2,'#E9E6DF','#8A1F2C','09_06',22)):
        B_=Människa(kön=kön,mix_={('average','average'):.6,('average','min'):.4}); B_.mesh('b',B_.G['body'],mat('hudb'+str(x_),('#A8765A','#C9977A','#7A5240','#B98566')[len(BAKRE)],.55)); ty_=B_.G['helper-tights']; w_=np.zeros((len(B_.B),1))
        for b_n,l in B_.w.items():
            if any(q in b_n for q in ('arm','wrist','finger','metac','shoulder01')):
                for i,xx in l: w_[i,0]+=xx
        plagg(B_,'tr',ty_,lambda p,i:min(B_.H['neck01'].z-.045-p[2]+.35*max(0,abs(p[0])-.05)*0,p[2]-.95,(.50-w_[i,0])*.3),mat('tb'+c1,c1,.8),ut=.005,sub=1); plagg(B_,'sh',ty_,lambda p,i:min(1.0-p[2],p[2]-.66,(.45-w_[i,0])*.3),mat('sb'+c2,c2,.8),ut=.006,sub=1); hf=[f for f in B_.G['body'] if all(B_.B[i][2]>hl(B_.B[i][1])+(B_.H['head'].z-M.H['head'].z)-.004 for i in f) and B_.B[list(f)].mean(0)[2]>B_.H['head'].z-.03]; B_.mesh('hr',hf,mat('hrb'+str(len(BAKRE)),('#2A1C14','#5A3A20','#1B1512','#7A5A3A')[len(BAKRE)],.6),ut=.008); BAKRE.append((B_,x_,y_,BVH(MOC+'/'+fil+'.bvh'),t0))
ljusrigg=nod('ljusrigg'); fy=ljus(s,'AREA','fyll',float(os.environ.get('FYLL',62 if LÄGE=='spring' else 46)),'#F3EEE8',(-2.3,-2.3,2.5),(0,0,1.35),storlek=1.7); fy.parent=ljusrigg; fy.visible_glossy=True
KAM=kamera(s,float(os.environ.get('LINS',82)),f=float(os.environ.get('F',1.8)))
if LÄGE=='spring':
    bv=BVH(MOC+'/'+os.environ.get('BVH','09_05')+'.bvh'); ben=(bv.off['LeftLeg'].length+bv.off['LeftFoot'].length); sc=((M.H['lowerleg01.L']-M.H['upperleg01.L']).length+(M.H['foot.L']-M.H['lowerleg01.L']).length)/ben; T0,DS=float(os.environ.get('T0',14)),float(os.environ.get('DS',1.55)); tid=lambda f:T0+(f-1)*DS
    P=np.array([list(Cq@bv.värld(tid(f))[0]*sc) for f in range(0,N+2)]); X=np.arange(N+2); ky=np.polyfit(X,P[:,1],1); kx=np.polyfit(X,P[:,0],1); per=float(os.environ.get('PER',84)); x0=np.polyval(kx,N/2)
    def sväng(i):
        def q(t): c=2*math.pi*t/per; ax=math.radians((5+4*i)*math.sin(2*c-i*.75+.4)+(-9 if i==0 else -3)); az=math.radians((7+4.5*i)*math.sin(c-i*.6)); R=M.R[f'svans{i}']; return R.inverted()@(Quaternion((1,0,0),ax)@Quaternion((0,1,0),az))@R
        return q
    ex={**KN,**{f'svans{i}':sväng(i) for i in range(5)}}
    for q in ('L','R'): ex[f'wrist.{q}']=Quaternion()
    def bakre(f,y):
        for B_,x_,y_,b2,t0 in BAKRE:
            tt=t0+(f-1)*DS; pose(B_,b2,tt,f); pk=(Cq@b2.värld(tt)[0])*sc; B_.arm.location=Vector((x_,y+y_,pk.z))-B_.H['root']; B_.arm.keyframe_insert('location',frame=f)
    for f in range(0,N+2):
        p,_=pose(M,bv,tid(f),f,extra=ex); M.arm.location=Vector((p.x*sc-x0,p.y*sc,p.z*sc))-M.H['root']+Vector((0,0,.0)); M.arm.keyframe_insert('location',frame=f); y=np.polyval(ky,f); bakre(f,y); t=(f-1)/(N-1); nyckel(ljusrigg,f,loc=(0,y,0)); kp=(-1.22+.20*t+.006*math.sin(f*.21),y-3.75+.35*t,1.36+.010*math.sin(f*.17)); sikta(KAM,kp,(0.0+.005*math.sin(f*.13),y-.05,1.475),f); KAM.data.dof.focus_distance=(Vector(kp)-Vector((0,y-.15,1.5))).length; KAM.data.dof.keyframe_insert('focus_distance',frame=f)
linjär(); s.frame_start,s.frame_end=1,N
if __name__=='__main__' and LÄGE=='spring':
    b_=range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]; rendera(s,sys.argv[2],b_,'s')
