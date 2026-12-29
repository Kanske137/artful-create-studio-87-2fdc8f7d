"""Scen 5: dopet. Sofia håller Alma bredvid födelsetavlan, de är exakt lika långa. 84 bilder."""
from rum import *
import json; from PIL import Image
N=84; s=scen(W,H,FPS,SPP,blur=.42); himmel(s,[(-1,'#B9A58F'),(0,'#F8F1E8'),(1,'#E4ECF6')],.66)
rum('#FBEBD3',golv='#D8B48E',fog='#B8906A'); fönsterljus(s,-.95,3.6,färg='#FFE9CC',us=(-.10,.20,.26,.56),vs=(1.25,1.62,1.68,2.05)); studioljus(s,1.0,(0,0,.85),'#FFF9F0','#E2ECFF',1.35)
vimplar(-1.25,.10,-.90,2.02,.13,7,['#FFFDF7','#F6B3A6','#8CC3B4']); vimplar(.10,1.45,-.90,2.02,.13,7,['#FFC98A','#FFFDF7','#F6B3A6'])
# bord med tårta och blommor, namntavlan står på bordet
BO=nod('bord',None,(-.60,-.78,0)); DU=mat('duk','#FFFDF7',.9); obj('bo',*ringar([((0,0,z),a,b,3.0) for z,a,b in ((.02,.30,.52),(.30,.285,.50),(.52,.27,.485),(.535,.268,.482),(.538,.10,.2))],48,False),DU,BO,sub=1); obj('bs',*ringar([((0,0,.532),.267,.48,3),((0,0,.541),.262,.475,3)],48),DU,BO)
TA=nod('tårta',BO,(.09,.20,.54)); GR=mat('grädde','#FFF3E6',.6,sss=.1); RS=mat('trosa','#F6B3A6',.6)
for z,r,h in ((0,.125,.075),(.075,.085,.065)):
    obj('tb',*ringar([((0,0,z),r,r,2),((0,0,z+h-.008),r,r,2),((0,0,z+h),r-.010,r-.010,2)],36),GR,TA)
    for i in range(14): a=2*math.pi*i/14; obj('tk',*klot(.014,.014,.013,12,8),RS if i%2 else GR,TA,((r-.004)*math.cos(a),(r-.004)*math.sin(a),z+.008))
obj('tj',*klot(.022,.022,.020,16,10),mat('jordgubbe','#E2392F',.4,coat=.4),TA,(0,0,.156))
VA=nod('vas',BO,(-.02,-.24,.54)); obj('va',*ringar([((0,0,z),r,r,2) for z,r in ((0,.035),(.03,.05),(.08,.045),(.12,.028),(.14,.034))],24),mat('vas','#5FA9A0',.35,coat=.5),VA)
rn=random.Random(4)
for i in range(9):
    a=i*2.4; L=rn.uniform(.10,.20); ut=rn.uniform(.03,.10); obj('st',*rör([(0,0,.12),(ut*.5*math.cos(a),ut*.5*math.sin(a),.12+L*.6),(ut*math.cos(a),ut*math.sin(a),.12+L)],[.004]*3,6),mat('blad','#3E8656',.5,coat=.2),VA); b=nod('bl',VA,(ut*math.cos(a),ut*math.sin(a),.125+L)); fg=mat(('blv','blr','blo')[i%3],('#FFFDF7','#F0907E','#FFC98A')[i%3],.7)
    for j in range(6): q=j*math.pi/3; obj('kb',*klot(.017,.013,.007,10,7),fg,b,(.018*math.cos(q),.018*math.sin(q),0),(0,-.3,q))
    obj('kn',*klot(.010,.010,.008,10,7),mat('gul','#FFC233'),b,(0,0,.004))
# ballonger till höger
for i,(y,z,c) in enumerate(((1.02,1.28,'#F6B3A6'),(.86,1.52,'#8CC3B4'),(1.16,1.62,'#FFC98A'))): B_=nod('ballong',None,(-.66,y,z)); obj('ba',*klot(.125,.125,.150,26,18),mat('ba'+c,c,.25,coat=.6),B_); obj('bk',*ringar([((0,0,-.150),.012,.012,2),((0,0,-.168),.020,.020,2)],12),mat('ba'+c,c),B_); obj('bs',*rör([(-.66,y,z-.165),(-.66,y+.01,z-.6),(-.66,1.0,.02)],[.0022]*3,6),mat('snöre','#FFFFFF'))
TN=Tavla('namn',glöd=.05); TN.rot.location=(-.70,-.98,.90); TN.rot.rotation_euler=(0,math.radians(-7),math.radians(8))
# tavlan som Petra håller, och var barnet ligger på den
px=np.asarray(Image.open(D_+'tavlor/fodelse-bild.png').convert('L')).astype(int); rader=np.where((px<110).sum(1)>2)[0]; häl=1-rader.max()/px.shape[0]; HÄL=(häl-.5)*.70; HJÄ=HÄL+.51; TX,TY=.205,.315
TF=Tavla('fodelse',glöd=.05); P=Petra(); S=Sofia(); A=Alma(); BX=.205; ut={}
[n.scale.__setitem__(slice(None),(.0001,)*3) for n in P.H.values()]
HU=mat('hud','#F3B28A'); GY=.25+.020+.022; GZ=-.045
for sd in (-1,1):
    obj('handfl',*klot(.036,.030,.054,24,16,2.3),HU,TF.rot,(-.012,sd*GY,GZ))
    for i in range(4): z=GZ+.036-i*.0245; kf=1-.06*abs(i-1.2); obj('fing',*rör([(-.010,sd*(GY+.010),z),(.018,sd*(GY+.008),z),(.031,sd*(GY-.014),z),(.0315,sd*(GY-.046*kf),z)],[.0125,.0130,.0125,.0118],14),HU,TF.rot)
k=kamera(s,46,f=8.)
for f in range(0,N+2):
    t=(f-1)/FPS; upp=st(t,.08,.46); fj=0 if t<.46 else math.exp(-(t-.46)*6)*math.sin((t-.46)*20); mot=st(t,.98,1.30); mf=0 if t<1.30 else math.exp(-(t-1.30)*6)*math.sin((t-1.30)*20); fn=st(t,1.45,1.6)*(1-st(t,3.3,3.5)); sk=abs(math.sin((t-1.45)*10.5))*fn; gung=math.sin((t-1.45)*10.5)*fn; vk=st(t,2.35,2.42)*(1-st(t,2.62,2.70))
    # Petra lyfter upp tavlan
    bj=20*(1-upp)-5*fj; bj=max(0,bj)+4; bas=pose(P,f,-.02,TY,0,ben=(bj,bj),rygg=(0,14*(1-upp)-4*fj,0),huv=(-3*mot+5*vk,20*(1-upp)-4*fj-2,-30*mot*(1-st(t,2.15,2.35))),lock=(-60+20*(1-upp),-60+20*(1-upp)+100*vk),bryn=((0,0,.012+.010*mot),(0,0,.012+.010*mot-.012*vk)),blick=(-10*mot*(1-st(t,2.15,2.35)),-12*(1-upp)-4*mot*(1-st(t,2.15,2.35))),axel=((0,0,0),)*2)
    nyckel(P.ögon[1],f,skala=1-.34*vk); P.visa(f,'glad'); z0=bas.translation.z; zT=.665-.30*(1-upp)+.045*fj; tl=Vector((TX,TY,zT)); tr=(0,math.radians(20*(1-upp)-4*fj-1.5*(1-upp)),0); nyckel(TF.rot,f,rot=tr,loc=tl); TM=M(tl-Vector((-.02,TY,0)),tr)
    for q,sd in (('v',1),('h',-1)): arm(P,f,bas,q,sd,TM@Vector((-.030,sd*(GY+.012),GZ-.012)))
    P.vind(f,t,0)
    # Sofia håller Alma, flyttar henne bredvid tavlan i samma höjd
    hz=.665+HÄL; ay=-.215+.045*mot; az=hz-.075*(1-mot)+.020*mf*0+.0*sk; ax=BX-.035*(1-mot); roll=8*(1-mot)+1.2*gung
    sb=pose(S,f,-.085,-.315,4*mot,ben=(5+3*(1-mot),5+3*(1-mot)),rygg=(-3+2*mot,3,3*mot),huv=(-5+9*mot-3*gung*.5,3+6*mot+4*(1-upp),34*(1-mot)*st(t,.25,.5)+18*mot*(1-st(t,1.9,2.2))),lock=(-68+8*mot+100*blink(t,.75,2.2),)*2,bryn=((0,0,.014+.016*(1-mot)*st(t,.35,.5)),)*2,blick=(12*(1-mot)*st(t,.25,.5),-8*mot),axel=((0,0,0),)*2); S.visa(f,'liten' if t<.40 else 'oj' if t<.98 else 'glad'); S.vind(f,t,0)
    nyckel(A.rot,f,loc=(ax,ay,az),rot=(math.radians(roll),0,math.radians(2+4*gung)))
    for q,sd in (('v',1),('h',-1)): arm(S,f,sb,q,sd,(ax+.085-.045,ay+.315+sd*.128,az+.262),(-.3,1.0,-.5))
    A.hand(f,'v',(.098,.036,.03+.010*sk)); A.hand(f,'h',(.098,-.036,.02-.010*sk)); nyckel(A.kan.rot,f,rot=(math.radians(6*gung),0,0),loc=(.112,0,-.004+.006*sk)); nyckel(A.huv,f,rot=(math.radians(5*gung),math.radians(-3-5*sk),math.radians(16*mot*(1-st(t,1.5,1.7))))); nyckel(A.hals,f)
    for q,sd in (('v',1),('h',-1)): nyckel(A.ben[q],f,rot=(math.radians(sd*3),math.radians(-4-16*max(0,sd*gung)*1),0))
    A.blunda(f,1. if .62<t<.72 or 2.0<t<2.08 else 0.); A.le(f,t>1.36)
    u=st(t,.9,2.6); D=3.62-.62*u; sikta(k,(D,-.02,.98+.02*u),(0,.005-.01*u,.94+.03*u),f); k.data.dof.focus_distance=D-.2; k.data.dof.keyframe_insert('focus_distance',frame=f)
linjär(); from bpy_extras.object_utils import world_to_camera_view as w2c
for f in range(1,N+1):
    s.frame_set(f); bpy.context.view_layer.update(); r=TF.rot.matrix_world
    ut[f]=[[(lambda c:(c.x*1080,(1-c.y)*1920))(w2c(s,k,Vector((TX+.012,y,(r@Vector((.004,0,z))).z)))) for y in (-.335,.560,.036)] for z in (HJÄ,HÄL)]
json.dump(ut,open(D_+'matt.json','w'))
if __name__=='__main__': kör(s,N,'f')
