import os; os.environ['LAGE']='tavla'; os.environ.setdefault('N','44')
exec(open('/home/claude/film3d/c/loppet.py').read())
TW,TH=.46,.6133; TT=nod('tavla'); obj('bild',[(-TW/2,0,-TH/2),(TW/2,0,-TH/2),(TW/2,0,TH/2),(-TW/2,0,TH/2)],[(0,1,2,3)],bildmat('tavelbild','/home/claude/film3d/tavla/elin.png',.5,.3,.16),TT,(0,-.006,0),uv=[(0,0),(1,0),(1,1),(0,1)],slät=False)
EK=mat('ek','#B98553',.45,spec=.5); r=.016
for sd in (-1,1): obj('li',*låda(r,.024,TH+2*r,.0015,2),EK,TT,(sd*(TW/2+r/2),0,0),slät=False); obj('li2',*låda(TW,.024,r,.0015,2),EK,TT,(0,0,sd*(TH/2+r/2)),slät=False)
obj('bak',*låda(TW,.006,TH,0),EK,TT,(0,.006,0),slät=False)
fr=ljus(s,'AREA','front',float(os.environ.get('FRONT',46)),'#FFE9D2',(-1.5,-2.5,1.9),(0,-.2,1.2),storlek=1.3)
R_=M.R; H_=M.H; D_=M.D
def rotdiff(a,b): return a.rotation_difference(b)
GX=TW/2+r
def hand_mål(sd):
    q='L' if sd>0 else 'R'; W_=H_[f'wrist.{q}']; dh=(H_[f'finger3-1.{q}']-W_).normalized(); a=(H_[f'finger5-1.{q}']-H_[f'finger2-1.{q}']).normalized(); n_=(H_[f'finger2-1.{q}']-W_).cross(H_[f'finger5-1.{q}']-W_).normalized(); tu=M.arm.data.bones[f'finger1-3.{q}'].tail_local-W_; n_=n_ if n_.dot(tu)>0 else -n_; n_=(n_-n_.dot(dh)*dh).normalized()
    d1=Vector((-sd*.18,-1,.10)).normalized(); n1=Vector((-sd,0,0)); n1=(n1-n1.dot(d1)*d1).normalized(); A=Matrix((dh,n_,dh.cross(n_))).transposed(); B_=Matrix((d1,n1,d1.cross(n1))).transposed(); return (B_@A.transposed()).to_quaternion()
GR_={}
for sd,q in ((1,'L'),(-1,'R')):
    W_=H_[f'wrist.{q}']; a=(H_[f'finger5-1.{q}']-H_[f'finger2-1.{q}']).normalized(); n_=(H_[f'finger2-1.{q}']-W_).cross(H_[f'finger5-1.{q}']-W_).normalized(); tu=M.arm.data.bones[f'finger1-3.{q}'].tail_local-W_; n_=n_ if n_.dot(tu)>0 else -n_
    for i in range(2,6):
        for j,v in ((1,62),(2,46),(3,18)): b=f'finger{i}-{j}.{q}'; d=D_[b]; ro=Quaternion(a,math.radians(v)); ro=ro if (ro@d).dot(n_)>d.dot(n_) else Quaternion(a,-math.radians(v)); GR_[b]=R_[b].inverted()@ro@R_[b]
HW={sd:hand_mål(sd) for sd in (1,-1)}
def sätt(b,Q,QP,f):
    fp=M.far[b]; bas=(QP[fp]@(R_[fp].inverted()@R_[b])) if fp else R_[b]; QP[b]=Q; pb=M.arm.pose.bones[b]; lok=bas.inverted()@Q
    if pb.get('q0') is not None and Quaternion(pb['q0']).dot(lok)<0: lok=-lok
    pb['q0']=list(lok); pb.rotation_quaternion=lok; pb.keyframe_insert('rotation_quaternion',frame=f)
def rq(x=0,y=0,z=0): g=math.radians; return Quaternion((0,0,1),g(z))@Quaternion((1,0,0),g(x))@Quaternion((0,1,0),g(y))
for f in range(0,N+2):
    t=(f-1)/FPS; up=mj(t,.05,.85); br=math.sin(t*2.1); QP={}; HP={}
    tc=Vector((-.02+.004*math.sin(t*1.7),-.315,1.02+.185*up+.004*br)); trot=rq(-14*(1-up)-2,0,3+.8*math.sin(t*1.3)); TT.rotation_mode='QUATERNION'; TT.rotation_quaternion=trot; TT.location=tc; TT.keyframe_insert('rotation_quaternion',frame=f); TT.keyframe_insert('location',frame=f)
    vr={'root':rq(z=4,y=-1.5),'spine03':rq(x=1.5*(1-up)+.5*br),'spine01':rq(x=-1.0*br*.6,z=-1),'neck01':rq(x=7*(1-up)),'neck03':rq(x=6*(1-up)-1),'head':rq(x=9*(1-up)-3*up,y=3.5*mj(t,.7,1.4),z=-5+2*math.sin(t*1.1))}
    ack={}; MÅ={}
    for b in M.ordn:
        fp=M.far[b]; bas=(QP[fp]@(R_[fp].inverted()@R_[b])) if fp else R_[b]; HP[b]=(HP[fp]+(QP[fp]@R_[fp].inverted())@(H_[b]-H_[fp])) if fp else H_[b]; q=b[-1] if b[-2:] in ('.L','.R') else None; sd=1 if q=='L' else -1
        if b in vr: Q=(vr[b])@bas
        elif b.startswith('upperarm01'):
            S_=HP[b]; mål_=tc+trot@Vector((sd*(GX+.030),.045,-.055)); MÅ[q]=mål_; L1=(H_[f'lowerarm01.{q}']-H_[b]).length; L2=(H_[f'wrist.{q}']-H_[f'lowerarm01.{q}']).length; d=mål_-S_; D=min(d.length,L1+L2-.002); n=d.normalized(); a=math.acos(max(-1,min(1,(L1*L1+D*D-L2*L2)/(2*L1*D)))); hint=Vector((sd*.75,.35,-.9)); pe=(hint-hint.dot(n)*n).normalized(); u=n*math.cos(a)+pe*math.sin(a); E_=S_+u*L1; ack[q]=(u,(mål_-E_).normalized()); d0=(H_[f'lowerarm01.{q}']-H_[b]).normalized(); D0=bas@R_[b].inverted(); Q=rotdiff(D0@d0,u)@bas
        elif b.startswith('lowerarm01'): d0=(H_[f'wrist.{q}']-H_[b]).normalized(); D0=bas@R_[b].inverted(); Q=rotdiff(D0@d0,ack[q][1])@bas
        elif b.startswith('lowerarm02'):
            Dw=HW[sd]; D0=bas@R_[b].inverted(); rel=(trot@Dw)@D0.inverted(); ax=ack[q][1]; tw=2*math.atan2(Vector((rel.x,rel.y,rel.z)).dot(ax),rel.w); tw=(tw+math.pi)%(2*math.pi)-math.pi; Q=Quaternion(ax,tw*.55)@bas
        elif b.startswith('wrist'): Q=trot@HW[sd]@R_[b]
        elif b in GR_: Q=bas@GR_[b]
        elif b.startswith('svans'): i=int(b[-1]); Q=rq(x=(-13 if i==0 else -4)+1.2*math.sin(t*2-i*.6),y=1.5*math.sin(t*1.6-i*.5))@bas
        else: Q=bas
        sätt(b,Q,QP,f)
    u=t/((N-1)/FPS); kp=Vector((-.72+.10*u,-3.72+.34*u,1.36)); sikta(KAM,kp,(-.01,-.1,1.385),f); KAM.data.dof.focus_distance=(kp-Vector((0,-.30,1.25))).length; KAM.data.dof.keyframe_insert('focus_distance',frame=f)
linjär()
if __name__=='__main__':
    b_=range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]; rendera(s,sys.argv[2],b_,'t')
