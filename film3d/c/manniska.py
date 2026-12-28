import sys, os, json; sys.path.insert(0,'/home/claude/film3d')
from b3 import *
MH='/home/claude/makehumancommunity/makehuman/makehuman/data'; MOC='/home/claude/film3d/hamtat/mocap'
C=Matrix(((1,0,0),(0,0,-1),(0,1,0)))  # MakeHuman (y upp, fram +z) -> Blender (z upp, fram -y)
def läs_obj(fil):
    V=[];G={};g='body'
    for r in open(fil):
        if r.startswith('v '): V.append(tuple(map(float,r.split()[1:4])))
        elif r.startswith('g '): g=r.split()[1]
        elif r.startswith('f '): G.setdefault(g,[]).append(tuple(int(q.split('/')[0])-1 for q in r.split()[1:]))
    return np.array(V),G
def mål(V,namn,k):
    if not k: return
    for r in open(f'{MH}/targets/{namn}.target'):
        if r[0]=='#' or not r.strip(): continue
        a=r.split(); V[int(a[0])]+=k*np.array(list(map(float,a[1:4])))
def kropp(kön='female',mix_=None):
    V,G=läs_obj(MH+'/3dobjs/base.obj'); m='macrodetails/'
    for ras,k in (('caucasian',.8),('african',.1),('asian',.1)): mål(V,f'{m}{ras}-{kön}-young',k)
    for (mu,vi),k in (mix_ or {('average','average'):.35,('max','average'):.25,('average','min'):.25,('max','min'):.15}).items():
        mål(V,f'{m}universal-{kön}-young-{mu}muscle-{vi}weight',k); mål(V,f'{m}proportions/{kön}-young-{mu}muscle-{vi}weight-idealproportions',k*.7); mål(V,f'{m}height/{kön}-young-{mu}muscle-{vi}weight-maxheight',k*.25)
    return V,G
def rigg():
    d=json.load(open(MH+'/rigs/default.mhskel')); w=json.load(open(MH+'/rigs/default_weights.mhw'))['weights']; return d,w
class Människa:
    BENEN=None
    def __init__(s, kön='female', mix_=None, extra=(), skala=.1):
        s.V,s.G=kropp(kön,mix_)
        for n,k in extra: mål(s.V,n,k)
        s.d,s.w=rigg(); gr=s.V[s.G['body'] and sorted({i for f in s.G['body'] for i in f})][:,1].min(); s.V[:,1]-=gr
        s.P={k:Vector(C@Vector(s.V[v].mean(0))*skala) for k,v in s.d['joints'].items()}; s.skala=skala; s.B=np.array([C@Vector(v)*skala for v in s.V])
        a=bpy.data.armatures.new('rigg'); s.arm=bpy.data.objects.new('rigg',a); bpy.context.scene.collection.objects.link(s.arm); bpy.context.view_layer.objects.active=s.arm; bpy.ops.object.mode_set(mode='EDIT'); s.ordn=[]
        kvar=dict(s.d['bones'])
        while kvar:
            for n,b in list(kvar.items()):
                if b['parent'] and b['parent'] in kvar: continue
                e=a.edit_bones.new(n); e.head=s.P[b['head']]; e.tail=s.P[b['tail']]; 
                if (e.tail-e.head).length<1e-4: e.tail=e.head+Vector((0,0,.01))
                if b['parent']: e.parent=a.edit_bones[b['parent']]
                e.use_connect=False; s.ordn.append(n); kvar.pop(n)
        bpy.ops.object.mode_set(mode='OBJECT'); s.R={b.name:b.matrix_local.to_3x3().to_quaternion() for b in a.bones}; s.H={b.name:b.head_local.copy() for b in a.bones}; s.D={b.name:(b.tail_local-b.head_local).normalized() for b in a.bones}; s.far={b.name:(b.parent.name if b.parent else None) for b in a.bones}
        for p in s.arm.pose.bones: p.rotation_mode='QUATERNION'
    def mesh(s, namn, F, m, ut=0., sub=1, tjock=0., färg=None, vikt=None, välj=None):
        if välj is not None: F=[f for f in F if välj(s.B[list(f)].mean(0))]
        ids=sorted({i for f in F for i in f}); ny={i:k for k,i in enumerate(ids)}; V=s.B[ids].copy(); FF=[tuple(ny[i] for i in f) for f in F]; o=obj(namn,V,FF,m)
        if ut:
            nn=np.array([v.normal for v in o.data.vertices]); o.data.vertices.foreach_set('co',(V+nn*ut).ravel()); o.data.update()
        for b,l in s.w.items():
            vg=None
            for i,k in l:
                if i in ny and k>0:
                    vg=vg or o.vertex_groups.new(name=b); vg.add([ny[i]],k,'REPLACE')
        md=o.modifiers.new('a','ARMATURE'); md.object=s.arm; md.use_deform_preserve_volume=True
        if tjock: q=o.modifiers.new('t','SOLIDIFY'); q.thickness=tjock; q.offset=-1
        if sub: q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=sub
        if färg is not None:
            at=o.data.color_attributes.new('färg','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.array([(*färg(p),1) for p in V]).ravel())
        o.parent=s.arm; return o
def klipp(M, F, g):
    """Klipper ytor längs g(punkt)=0 och behåller g>0. Ger ett klippt plagg med rena kanter."""
    G={}; V=[];nyid={};kant={};ut=[];ur=[]
    def val(i):
        if i not in G: G[i]=float(g(M.B[i],i))
        return G[i]
    def orig(i):
        if i not in nyid: nyid[i]=len(V); V.append(M.B[i]); ur.append(((i,1.),))
        return nyid[i]
    def snitt(a,b):
        k=(min(a,b),max(a,b))
        if k not in kant: ga,gb=val(k[0]),val(k[1]); t=ga/(ga-gb); kant[k]=len(V); V.append(M.B[k[0]]*(1-t)+M.B[k[1]]*t); ur.append(((k[0],1-t),(k[1],t)))
        return kant[k]
    for f in F:
        q=[]
        for a,b in zip(f,f[1:]+f[:1]):
            if val(a)>0: q.append(orig(a))
            if (val(a)>0)!=(val(b)>0): q.append(snitt(a,b))
        if len(q)>=3: ut.append(tuple(q))
    return np.array(V),ut,ur
def plagg(M, namn, F, g, m, ut=.003, sub=2, tjock=.002):
    V,FF,ur=klipp(M,F,g); o=obj(namn,V,FF,m,M.arm); import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.dissolve_degenerate(bm,dist=.0012,edges=bm.edges); bm.normal_update(); lag=None; bm.free()
    nn=np.array([v.normal for v in o.data.vertices]); o.data.vertices.foreach_set('co',(V+nn*ut).ravel()); o.data.update()
    vik={}
    for b,l in M.w.items():
        for i,k in l: vik.setdefault(i,[]).append((b,k))
    gr={}
    for a,u in enumerate(ur):
        acc={}
        for i,t in u:
            for b,k in vik.get(i,()): acc[b]=acc.get(b,0)+k*t
        for b,k in acc.items(): (gr.get(b) or gr.setdefault(b,o.vertex_groups.new(name=b))).add([a],k,'REPLACE')
    md=o.modifiers.new('a','ARMATURE'); md.object=M.arm; md.use_deform_preserve_volume=True
    if tjock: q=o.modifiers.new('t','SOLIDIFY'); q.thickness=tjock; q.offset=1
    if sub: q=o.modifiers.new('s','SUBSURF'); q.levels=q.render_levels=sub
    return o
class BVH:
    def __init__(s,fil):
        s.J=[]; st_=[]; L=open(fil).read().split('\n'); i=0; s.off={}; s.far={}; s.kan=[]; akt=None
        while not L[i].startswith('MOTION'):
            q=L[i].split()
            if q and q[0] in('ROOT','JOINT'): akt=q[1]; s.J.append(akt); s.far[akt]=st_[-1] if st_ else None
            elif q and q[0]=='End': akt='#end'+str(i); 
            elif q and q[0]=='{': st_.append(akt)
            elif q and q[0]=='}': st_.pop()
            elif q and q[0]=='OFFSET': s.off[st_[-1]]=Vector(map(float,q[1:4]))
            elif q and q[0]=='CHANNELS': s.kan+=[(st_[-1],c) for c in q[2:]]
            i+=1
        s.n=int(L[i+1].split()[1]); s.dt=float(L[i+2].split()[2]); s.X=np.array([[float(v) for v in r.split()] for r in L[i+3:i+3+s.n]])
    def värld(s,t):
        t=max(0,min(s.n-1.001,t)); a=int(t); u=t-a; ut={}
        def en(k):
            r={j:Quaternion() for j in s.J}; pos=Vector()
            for (j,c),v in zip(s.kan,s.X[k]):
                if c.endswith('position'): pos['XYZ'.index(c[0])]=v
                else: r[j]=r[j]@Quaternion(('XYZ'.index(c[0])==0,'XYZ'.index(c[0])==1,'XYZ'.index(c[0])==2),math.radians(v))
            G={}
            for j in s.J: G[j]=(G[s.far[j]]@r[j]) if s.far[j] else r[j]
            return pos,G
        p0,G0=en(a); p1,G1=en(a+1); return p0.lerp(p1,u),{j:(G0[j].slerp(G1[j] if G0[j].dot(G1[j])>=0 else -G1[j],u)) for j in s.J}
KARTA={'root':'Hips','spine05':'LowerBack','spine04':'LowerBack','spine03':'Spine','spine02':'Spine','spine01':'Spine1','neck01':'Neck','neck02':'Neck1','neck03':'Neck1','head':'Head'}
for q,Q in (('L','Left'),('R','Right')): KARTA.update({f'clavicle.{q}':Q+'Shoulder',f'upperarm01.{q}':Q+'Arm',f'lowerarm01.{q}':Q+'ForeArm',f'wrist.{q}':Q+'Hand',f'upperleg01.{q}':Q+'UpLeg',f'lowerleg01.{q}':Q+'Leg',f'foot.{q}':Q+'Foot'}); KARTA.update({f'toe{i}-1.{q}':Q+'ToeBase' for i in range(1,6)})
RAK={f'{b}.{q}':(Q+j) for q,Q in (('L','Left'),('R','Right')) for b,j in (('upperarm01','ForeArm'),('lowerarm01','Hand'),('upperleg01','Leg'),('lowerleg01','Foot'))}
Cq=C.to_quaternion()
def pose(M,bv,t,f,vrid=None,extra=None):
    pos,G=bv.värld(t); QP={}
    for n in M.ordn:
        fp=M.far[n]; rel=(M.R[fp].inverted()@M.R[n]) if fp else M.R[n]; bas=(QP[fp]@rel) if fp else M.R[n]
        if n in KARTA:
            D=Cq@G[KARTA[n]]@Cq.inverted(); A=Quaternion()
            if n in RAK: barn=RAK[n]; 
            if n in RAK: d1=(Cq@bv.off[RAK[n]]).normalized(); e2=n.replace('01','02'); d0=(M.D[n]+M.D[e2]).normalized(); A=d0.rotation_difference(d1)
            Q=D@A@M.R[n]
        else: Q=bas
        if extra and n in extra: Q=Q@extra[n](t) if callable(extra[n]) else Q@extra[n]
        QP[n]=Q; b=M.arm.pose.bones[n]; lok=bas.inverted()@Q
        if b.get('q0') is not None and Quaternion(b['q0']).dot(lok)<0: lok=-lok
        b['q0']=list(lok); b.rotation_quaternion=lok; b.keyframe_insert('rotation_quaternion',frame=f)
    p=Cq@pos*(.0254/.45) if False else Cq@pos; return p,QP
