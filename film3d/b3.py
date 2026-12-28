"""Gemensamt för 3D-demorna: material, former, noder."""
import bpy, math, random, numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
_m={}
def mat(namn, färg, r=.55, metall=0., spec=.4, sss=0., glöd=0., coat=0., alfa=1., sssk=.02):
    if namn in _m: return _m[namn]
    m=bpy.data.materials.new(namn); b=m.node_tree.nodes['Principled BSDF']; f=lin(färg) if isinstance(färg,str) else färg
    b.inputs['Base Color'].default_value=(*f,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metall; b.inputs['Specular IOR Level'].default_value=spec
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.35,.2); b.inputs['Subsurface Scale'].default_value=sssk
    if glöd: b.inputs['Emission Color'].default_value=(*f,1); b.inputs['Emission Strength'].default_value=glöd
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.2
    if alfa<1: b.inputs['Alpha'].default_value=alfa
    m.diffuse_color=(*f,1); _m[namn]=m; return m
def bildmat(namn, fil, r=.6, spec=.3, glöd=0.):
    m=bpy.data.materials.new(namn); nt=m.node_tree; b=nt.nodes['Principled BSDF']; t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(fil); t.extension='EXTEND'; t.interpolation='Cubic'
    nt.links.new(t.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=r; b.inputs['Specular IOR Level'].default_value=spec
    if glöd: nt.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=glöd
    return m
def nod(namn, förälder=None, loc=(0,0,0)):
    o=bpy.data.objects.new(namn,None); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_mode='XYZ'
    if förälder: o.parent=förälder
    return o
def obj(namn, V, F, m, förälder=None, loc=(0,0,0), rot=(0,0,0), slät=True, uv=None, mats=None, fm=None, sub=0):
    me=bpy.data.meshes.new(namn); me.from_pydata([tuple(map(float,v)) for v in V],[],F); 
    for mm in (mats or [m]): me.materials.append(mm)
    if fm is not None: me.polygons.foreach_set('material_index',fm)
    if slät: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if uv is not None:
        l=me.uv_layers.new(name='uv'); d=np.array([uv[i] for i in [me.loops[k].vertex_index for k in range(len(me.loops))]]).ravel(); l.data.foreach_set('uv',d)
    me.update(); o=bpy.data.objects.new(namn,me); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=rot
    if förälder: o.parent=förälder
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def ringar(R, n=28, slut=True):
    """R: lista av (mitt xyz, a, b, exp) med tvärsnitt i xy-planet. Ger V,F."""
    V=[];F=[]
    for (c,a,b,e) in R:
        for i in range(n):
            t=2*math.pi*i/n; ct,st=math.cos(t),math.sin(t); V.append((c[0]+a*math.copysign(abs(ct)**(2/e),ct), c[1]+b*math.copysign(abs(st)**(2/e),st), c[2]))
    for j in range(len(R)-1):
        for i in range(n): k=(i+1)%n; F.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    if slut: F.append(tuple(range(n-1,-1,-1))); F.append(tuple((len(R)-1)*n+i for i in range(n)))
    return V,F
def kapsel(r0, r1, L, n=24, buk=None, h=7):
    """Rundad pelare från origo (radie r0) ner till z=-L (radie r1)."""
    R=[]
    for i in range(h): a=math.pi/2*(1-i/h); R.append(((0,0,r0*math.sin(a)),max(1e-4,r0*math.cos(a)),max(1e-4,r0*math.cos(a)),2))
    for i in range(13):
        t=i/12; r=r0+(r1-r0)*t+(buk(t) if buk else 0); R.append(((0,0,-L*t),r,r,2))
    for i in range(1,h+1): a=math.pi/2*i/h; R.append(((0,0,-L-r1*math.sin(a)),max(1e-4,r1*math.cos(a)),max(1e-4,r1*math.cos(a)),2))
    return ringar(R[::-1],n)
def klot(rx,ry,rz,n=28,m=16,e=2.):
    V=[];F=[]
    for j in range(m+1):
        p=math.pi*j/m-math.pi/2; cp,sp=math.cos(p),math.sin(p); cp=max(cp,1e-4)
        for i in range(n):
            t=2*math.pi*i/n; f=lambda c:math.copysign(abs(c)**(2/e),c); V.append((rx*f(cp)*f(math.cos(t)),ry*f(cp)*f(math.sin(t)),rz*f(sp)))
    for j in range(m):
        for i in range(n): k=(i+1)%n; F.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    return V,F
def rör(P, rad, n=14):
    """Rör längs punkter P med radier rad, rundade ändar."""
    P=[Vector(p) for p in P]; V=[];F=[]; up=Vector((0,0,1)); prev=None; R=[]
    m=len(P)
    for i in range(m):
        t=(P[min(m-1,i+1)]-P[max(0,i-1)]).normalized(); a=(prev-prev.dot(t)*t).normalized() if prev else (up.cross(t) if abs(up.dot(t))<.9 else Vector((1,0,0)).cross(t)).normalized(); prev=a; b=t.cross(a); R.append((P[i],a,b,rad[i],t))
    ring=[]
    def lägg(c,a,b,r): ring.append(len(V)//n); V.extend([tuple(c+a*(r*math.cos(2*math.pi*k/n))+b*(r*math.sin(2*math.pi*k/n))) for k in range(n)])
    c,a,b,r,t=R[0]
    for q in (1,.7,.35): w=q*math.pi/2; lägg(c-t*r*math.sin(w),a,b,max(1e-4,r*math.cos(w)))
    for c,a,b,r,t in R: lägg(c,a,b,r)
    for q in (.35,.7,1): w=q*math.pi/2; lägg(c+t*r*math.sin(w),a,b,max(1e-4,r*math.cos(w)))
    for j in range(len(ring)-1):
        for i in range(n): k=(i+1)%n; F.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    return V,F
def ihop(delar):
    V=[];F=[]
    for v,f,(dx,dy,dz) in delar: b=len(V); V+= [(x+dx,y+dy,z+dz) for x,y,z in v]; F+=[tuple(i+b for i in q) for q in f]
    return V,F
def låda(sx,sy,sz,r=.02,seg=3):
    """Låda med rundade kanter (superellipsoid räcker inte): bevel i mesh."""
    import bmesh
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    if r: bmesh.ops.bevel(bm,geom=list(bm.edges)+list(bm.verts),offset=r,segments=seg,profile=.5,affect='EDGES')
    bm.verts.index_update(); V=[tuple(v.co) for v in bm.verts]; F=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return V,F
def periodisk(P):
    from scipy.interpolate import CubicSpline
    x=np.array([p[0] for p in P]); y=np.array([p[1] for p in P],float); return CubicSpline(np.append(x,1+x[0]),np.append(y,y[0]),bc_type='periodic')
def nyckel(o, f, rot=None, loc=None, skala=None):
    if rot is not None: o.rotation_euler=rot; o.keyframe_insert('rotation_euler',frame=f)
    if loc is not None: o.location=loc; o.keyframe_insert('location',frame=f)
    if skala is not None: o.scale=skala if hasattr(skala,'__len__') else (skala,)*3; o.keyframe_insert('scale',frame=f)
def scen(W,H,fps,spp,motor='CYCLES',blur=.5):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); s=bpy.context.scene; s.render.engine='CYCLES'; r=s.render; r.resolution_x,r.resolution_y=W,H; r.resolution_percentage=100; r.fps=fps
    c=s.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='FAST'; c.denoising_quality='BALANCED'
    c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=2; c.transparent_max_bounces=6; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.adaptive_min_samples=6; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False; c.use_animated_seed=True; c.blur_glossy=1
    r.use_persistent_data=True; r.use_motion_blur=blur>0; r.motion_blur_shutter=blur or .5; r.image_settings.file_format='JPEG'; r.image_settings.quality=96
    s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'; s.view_settings.exposure=0; s.view_settings.gamma=1
    w=bpy.data.worlds.new('v'); s.world=w; return s
def himmel(s, stopp, styrka=1., kamera=None):
    """Tonad himmel: stopp = [(höjd -1..1, hex)]."""
    nt=s.world.node_tree; nt.nodes.clear(); N=nt.nodes.new; o=N('ShaderNodeOutputWorld'); b=N('ShaderNodeBackground'); g=N('ShaderNodeTexCoord'); sep=N('ShaderNodeSeparateXYZ'); mr=N('ShaderNodeMapRange'); cr=N('ShaderNodeValToRGB')
    nt.links.new(g.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs['Z'],mr.inputs['Value']); mr.inputs['From Min'].default_value=-1; mr.inputs['From Max'].default_value=1; nt.links.new(mr.outputs[0],cr.inputs[0]); nt.links.new(cr.outputs[0],b.inputs[0]); nt.links.new(b.outputs[0],o.inputs[0]); b.inputs[1].default_value=styrka
    e=cr.color_ramp.elements; 
    while len(e)>1: e.remove(e[0])
    for i,(h,c) in enumerate(stopp):
        q=e[0] if i==0 else e.new((h+1)/2); q.position=(h+1)/2; q.color=(*lin(c),1)
def ljus(s, typ, namn, energi, färg='#FFFFFF', loc=(0,0,3), mål=None, rot=None, storlek=1., vinkel=.02):
    l=bpy.data.lights.new(namn,typ); l.energy=energi; l.color=lin(färg)
    if typ=='AREA': l.shape='DISK'; l.size=storlek
    if typ=='SUN': l.angle=vinkel
    o=bpy.data.objects.new(namn,l); s.collection.objects.link(o); o.location=loc
    if mål is not None: o.rotation_euler=(Vector(mål)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if rot: o.rotation_euler=rot
    return o
def kamera(s, lins=35, sensor=36, f=None):
    c=bpy.data.cameras.new('kam'); o=bpy.data.objects.new('kam',c); s.collection.objects.link(o); s.camera=o; c.lens=lins; c.sensor_fit='VERTICAL'; c.sensor_height=sensor; c.clip_end=2000; c.clip_start=.02
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f
    return o
def sikta(o, frm, mål, f=None, roll=0.):
    q=(Vector(mål)-Vector(frm)).to_track_quat('-Z','Y') @ Quaternion((0,0,1),roll); o.rotation_mode='QUATERNION'; o.location=frm
    if o.get('_q') is not None and Quaternion(o['_q']).dot(q)<0: q=-q
    o['_q']=list(q); o.rotation_quaternion=q
    if f is not None: o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
def linjär():
    for a in bpy.data.actions:
        try: kurvor=[fc for l in a.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
        except Exception: kurvor=list(getattr(a,'fcurves',[]))
        for fc in kurvor:
            for k in fc.keyframe_points: k.interpolation='LINEAR'
def rendera(s, mapp, bilder, prefix='b'):
    import os, time
    os.makedirs(mapp,exist_ok=True)
    for f in bilder:
        fil=f'{mapp}/{prefix}{f:04d}.jpg'
        if os.path.exists(fil) and os.path.getsize(fil)>1000 and not os.environ.get('OM'): continue
        t=time.time(); s.frame_set(f); s.render.filepath=fil+'.tmp.jpg'; bpy.ops.render.render(write_still=True); os.replace(fil+'.tmp.jpg',fil); print('bild',f,round(time.time()-t,1),'s',flush=True)
