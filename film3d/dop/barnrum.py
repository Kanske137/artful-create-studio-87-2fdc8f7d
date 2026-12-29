"""Scen 6 och 1a i en tagning: barnrummet, mobilen plingar, kameran sveper ner till den (72 bilder), sedan inbjudan i närbild (30 bilder, filmens början)."""
from rum import *
NG,NA=72,30; N=NG+NA; s=scen(W,H,FPS,SPP,blur=.45); himmel(s,[(-1,'#B9A58F'),(0,'#F8F1EA'),(1,'#E4ECF6')],.66)
rum('#F8DDD2',golv='#E0BD98',fog='#C09A72'); fönsterljus(s,-.95,3.4,färg='#FFE9CC',us=(-.95,-.66,-.60,-.31),vs=(.62,.95,1.01,1.34)); studioljus(s,1.0,(-.3,0,.95),'#FFF9F0','#E2ECFF',1.3); matta(.10,-.15,.60,.85,'#8CC3B4','#FFFDF7')
TF=Tavla('fodelse',glöd=.08); TN=Tavla('namn',glöd=.08); TF.rot.location=(-.930,-.430,1.615); TN.rot.location=(-.930,.155,1.615)
# spjälsäng
SÄ=nod('säng',None,(-.60,-.19,0)); VI=mat('sängvit','#FFFDF7',.5,coat=.2); b,d,h=.90,.46,.60
for sx in (1,-1):
    for sy in (1,-1): obj('stolpe',*kapsel(.022,.020,h-.02,16),VI,SÄ,(sx*d/2,sy*b/2,h)); obj('kula',*klot(.028,.028,.028,16,12),mat('gul','#FFC233'),SÄ,(sx*d/2,sy*b/2,h+.018))
    for z in (h-.03,.20): obj('list',*rör([(sx*d/2,-b/2,z),(sx*d/2,b/2,z)],[.017,.017],12),VI,SÄ)
    for i in range(11): y=-b/2+b*(i+1)/12; obj('sp',*rör([(sx*d/2,y,.20),(sx*d/2,y,h-.03)],[.0085,.0085],10),VI,SÄ)
for sy in (1,-1):
    for z in (h-.03,.20): obj('list',*rör([(-d/2,sy*b/2,z),(d/2,sy*b/2,z)],[.017,.017],12),VI,SÄ)
obj('madrass',*låda(d-.05,b-.05,.08,.025),mat('madrass','#F7F1E8',.9),SÄ,(0,0,.27)); obj('kudde',*klot(.12,.13,.035,24,14,2.6),mat('kudde','#FFFFFF',.9),SÄ,(0,-.29,.325))
A=Alma(kanin=False); A.rot.parent=SÄ; R=Matrix(((0,-1,0),(0,0,-1),(1,0,0))); A.rot.rotation_euler=R.to_euler(); A.rot.location=(.02,.13,.385); A.blunda(0,1.); A.le(0,False); FI=obj('filt',*klot(.150,.215,.085,34,20,2.5),mat('filt','#F6B3A6',.95),SÄ,(.02,.055,.355)); obj('filtk',*klot(.152,.030,.080,30,14,2.5),mat('filtk','#FFFDF7',.95),SÄ,(.02,-.135,.362)); KA=Kanin(SÄ,.85); KA.rot.location=(.165,-.20,.36); KA.rot.rotation_euler=(.12,-.25,.35)
växt((-.62,-1.02,0),.85,kruka='#FFF6E8',seed=5)
# runt bord med mobilen
BZ=.52; BP=Vector((.62,.36,BZ)); BT=mat('bordek','#E6BE8E',.5,coat=.15); obj('bp',*ringar([((BP.x,BP.y,BZ-.030),.235,.235,2),((BP.x,BP.y,BZ-.026),.245,.245,2),((BP.x,BP.y,BZ-.005),.245,.245,2),((BP.x,BP.y,BZ),.238,.238,2)],64),BT); 
for i in range(3): a=i*2*math.pi/3+.5; obj('bb',*rör([(BP.x+.10*math.cos(a),BP.y+.10*math.sin(a),BZ-.03),(BP.x+.19*math.cos(a),BP.y+.19*math.sin(a),.0)],[.017,.012],12),BT)
rg=random.Random(2)
for i in range(15): y=BP.y-.205+i*.029; l=math.sqrt(.236**2-(y-BP.y)**2)*.98; obj('åd',*rör([(BP.x-l,y+rg.uniform(-.006,.006),BZ-.0002),(BP.x,y+rg.uniform(-.008,.008),BZ-.0002),(BP.x+l,y+rg.uniform(-.006,.006),BZ-.0002)],[.00045]*3,6),mat('ådring','#D8AC78',.6))
MB=Mobil(None,glöd=.92); MP=Vector((BP.x+.012,BP.y-.02,BZ+.0053))
VS=nod('vas',None,(BP.x+.055,BP.y+.074,BZ)); obj('va',*ringar([((0,0,z),r,r,2) for z,r in ((0,.013),(.012,.019),(.030,.017),(.045,.011),(.051,.013))],24),mat('vas','#5FA9A0',.35,coat=.5),VS)
for i in range(5):
    a=i*2.4+.4; L=.018+.007*(i%3); u=.016+.008*(i%2); b_=nod('bl',VS,(u*math.cos(a),u*math.sin(a),.05+L)); obj('st',*rör([(0,0,.04),(u*math.cos(a),u*math.sin(a),.05+L)],[.0022]*2,6),mat('blad','#3E8656',.5,coat=.2),VS)
    for j in range(6): q=j*math.pi/3; obj('kb',*klot(.011,.0085,.0045,10,7),mat(('blv','blr','blo')[i%3],('#FFFDF7','#F0907E','#FFC98A')[i%3],.7),b_,(.012*math.cos(q),.012*math.sin(q),0),(0,-.3,q))
    obj('kn',*klot(.0065,.0065,.005,10,7),mat('gul','#FFC233'),b_,(0,0,.003))
NP=nod('napp',None,(BP.x+.078,BP.y-.094,BZ+.008)); NP.rotation_euler=(0,0,1.1); obj('ns',*klot(.012,.022,.005,18,10,2.4),mat('bnapp','#7AD0C4',.4),NP); obj('nk',*klot(.009,.009,.009,14,10),mat('nappsil','#F3DDB8',.3,coat=.5),NP,(-.0,0,.010)); obj('nr',*rör([(.013*math.cos(q)+.012,.013*math.sin(q),0) for q in np.linspace(0,2*math.pi,20)],[.0022]*20,8),mat('blr','#F0907E'),NP)
P=Petra(); k=kamera(s,46,f=8.)
D0,D1=3.70,.395; MÅ0=Vector((-.93,.020,1.225)); MÅ1=Vector((MP.x-.0265,MP.y,BZ))
for f in range(0,N+2):
    t=(f-1)/FPS; tk=1.98; tit=1-st(t,.62,.86); vk=st(t,1.22,1.29)*(1-st(t,1.50,1.58)); pl=st(t,tk,tk+.12); nöjd=st(t,.0,.4)
    bas=pose(P,f,-.18,.475,-12+8*pl,ben=(5,5),rygg=(3*math.sin(t*3),0,-6*tit),huv=(-8*tit+7*vk+4*pl,-12*tit+22*pl-2,-34*tit-8*(1-tit)*0+0*pl),lock=(-62-6*pl,-62-6*pl+102*vk),bryn=((-4*pl,0,.012+.014*pl),(4*pl,0,.012+.014*pl-.012*vk)),blick=(-10*tit+4*pl,8*tit-14*pl),axel=((0,0,0),)*2); z0=bas.translation.z
    nyckel(P.ögon[1],f,skala=1-.34*vk); P.visa(f,'oj' if t>tk+.05 else 'glad'); kl=.012*math.sin(t*6)
    arm(P,f,bas,'h',-1,(.155,-.028,z0+.235+kl),(-.3,.9,-.7)); arm(P,f,bas,'v',1,(.165,.030,z0+.250+kl),(-.3,.9,-.7)); P.vind(f,t,0)
    nyckel(A.kropp,f,skala=1+.012*math.sin(t*2.6)); nyckel(FI,f,skala=(1,1,1+.03*math.sin(t*2.6)))
    ki=f-(NG+1); bu=(math.exp(-((ki+4)/3.2)**2)+math.exp(-((ki-3)/3.0)**2)*.8+math.exp(-((ki-12)/2.5)**2)*.5); v=math.sin(f*2.4)*bu; M_=Matrix(((0,0,-1),(0,1,0),(1,0,0))) # skärmen uppåt, telefonens överkant bort från kameran
    e=M_.to_euler(); nyckel(MB.rot,f,loc=(MP.x,MP.y+.0016*v,MP.z+.0010*abs(v)),rot=(e.x,e.y,e.z)); MB.rot.rotation_mode='QUATERNION'; MB.rot.rotation_quaternion=(Quaternion((0,0,1),math.radians(-3.5+1.6*v))@M_.to_quaternion()); MB.rot.keyframe_insert('rotation_quaternion',frame=f)
    u=min(1,max(0,(f-52)/20)); q=u*u*u*(u*(6*u-15)+10); d=math.exp(math.log(D0-.16*st(t,0,2.2))*(1-q)+math.log(D1)*q); el=math.radians(.4+89.6*q**1.15); m=MÅ0.lerp(MÅ1,1-(1-min(1,q*1.12))**1.6)
    if f>=72: d=D1-.012*(f-72)/30
    r=Vector((0,1,0)); z=Vector((math.cos(el),0,math.sin(el))); y=z.cross(r); p=m+z*d; Q_=Matrix((r,y,z)).transposed().to_quaternion(); k.rotation_mode='QUATERNION'
    if k.get('_q') is not None and Quaternion(k['_q']).dot(Q_)<0: Q_=-Q_
    k['_q']=list(Q_); k.location=p; k.rotation_quaternion=Q_; k.keyframe_insert('location',frame=f); k.keyframe_insert('rotation_quaternion',frame=f); k.data.dof.focus_distance=d*(1-.18*(1-q)); k.data.dof.keyframe_insert('focus_distance',frame=f); k.data.dof.aperture_fstop=8.-2.2*q; k.data.dof.keyframe_insert('aperture_fstop',frame=f)
def skärm(f): i=min(32,max(-12,f-(NG+1))); MB.visa(D_+f"skarm/las{('m'+str(-i)) if i<0 else i}.jpg")
if __name__=='__main__': kör(s,N,'g',skärm)
