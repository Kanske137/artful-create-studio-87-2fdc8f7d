import sys, os; sys.path.insert(0,'/home/claude/film3d'); sys.path.insert(0,'/home/claude/film3d/a')
from figur3d import *
W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',720),('H',1280),('SPP',14))); FPS=24; N=int(os.environ.get('N',94))
s=scen(W,H,FPS,SPP,blur=.45); himmel(s,[(-1,'#B9A58F'),(0,'#F3E6D6'),(1,'#DCE6F0')],.55)
st=lambda t,a,b:(lambda u:u*u*(3-2*u))(min(1,max(0,(t-a)/(b-a))))
F=Figur(); [n.scale.__setitem__(slice(None),(0.0001,)*3) for n in F.H.values()]
FR=obj('frans',*rör([(.0500*math.cos(math.radians(a)),.0540*math.sin(math.radians(a)),.0005-.004*math.cos(math.radians(a))) for a in range(-72,73,9)],[.0018]+[.0030]*15+[.0018],8),mat('hår','#4A2415',.75),F.lock[1])
# rummet
VG=mat('vägg','#F3E1C8',.92); GO=mat('golvträ','#C98F5E',.55,coat=.15); LI=mat('list','#FFFAF0',.6); XW=-.95
obj('vägg',[(XW,-6,-.1),(XW,6,-.1),(XW,6,6),(XW,-6,6)],[(0,3,2,1)],VG,slät=False); obj('golv',[(XW,-6,0),(9,-6,0),(9,6,0),(XW,6,0)],[(0,1,2,3)],GO,slät=False); obj('list',*låda(.03,12,.13,.006),LI,None,(XW+.015,0,.065),slät=False)
FOG=mat('fog','#A8713F',.7)
for i in range(-12,13): obj('fog',*låda(9,.006,.002,0),FOG,None,(3,i*.19+.05,.0005),slät=False)
V,Fc=ringar([((.12,0,.0),.62,.86,2),((.12,0,.018),.60,.84,2)],64); obj('matta',V,Fc,mat('matta','#2C8C86',.95)); V,Fc=ringar([((.12,0,.0),.50,.72,2),((.12,0,.0195),.50,.72,2)],64); obj('matta2',V,Fc,mat('matta2','#F7E7CB',.95)); V,Fc=ringar([((.12,0,.0),.46,.67,2),((.12,0,.021),.46,.67,2)],64); obj('matta3',V,Fc,mat('matta','#2C8C86',.95))
# växt till vänster i bild (+y är höger för kameran framifrån)
PO=nod('kruka',None,(-.48,-.80,0)); V,Fc=ringar([((0,0,.0),.13,.13,2),((0,0,.02),.145,.145,2),((0,0,.26),.18,.18,2),((0,0,.28),.175,.175,2),((0,0,.265),.15,.15,2)],36); obj('kr',V,Fc,mat('kruka','#FFF6E8',.6),PO); obj('jord',*klot(.155,.155,.03,24,8),mat('jord','#4A3222',.95),PO,(0,0,.255)); rn=random.Random(7); LF=[mat('blad','#3E8656',.5,coat=.2),mat('blad2','#5DA35A',.5,coat=.2)]
for i in range(17):
    a=i*2.4; L=rn.uniform(.35,.80); ut=rn.uniform(.10,.30); q=nod('stjälk',PO,(0,0,.26)); q.rotation_euler=(0,0,a); P=[(0,0,0),(ut*.25,0,L*.55),(ut*.7,0,L*.88),(ut,0,L)]; obj('sj',*rör(P,[.007,.006,.005,.004],8),LF[0],q); obj('bl',*klot(.115,.060,.007,22,10,2),LF[i%2],q,(ut+.085,0,L-.012),(rn.uniform(-.3,.3),.42+rn.uniform(-.2,.3),0))
# pall med vattenflaska och skokartong till höger
BA=nod('bänk',None,(-.52,.84,0)); BT=mat('bänk','#E2B27A',.5); obj('bs',*låda(.36,.62,.04,.012),BT,BA,(0,0,.38))
for hx in (-.13,.13):
    for hy in (-.25,.25): obj('bb',*kapsel(.018,.013,.35,14),BT,BA,(hx,hy,.36))
obj('fl',*ringar([((0,0,0),.045,.045,2),((0,0,.15),.045,.045,2),((0,0,.19),.024,.024,2),((0,0,.20),.024,.024,2)],28),mat('flaska','#FC4C02',.35,coat=.4),BA,(0,-.16,.40)); obj('fk',*ringar([((0,0,0),.027,.027,2),((0,0,.035),.025,.025,2)],24),mat('vit','#FFF8EC'),BA,(0,-.16,.60))
for i,c in enumerate(('#1D2C5B','#FFC233','#F6B3A6')): obj('bok',*låda(.17,.25,.035,.006),mat('bok%d'%i,c,.7),BA,(0,.12,.418+.037*i),(0,0,.08*(i-1)))
# tavlan
T=nod('tavla'); TW,TH=.50,.6667; obj('bild',[(0,-TW/2,-TH/2),(0,TW/2,-TH/2),(0,TW/2,TH/2),(0,-TW/2,TH/2)],[(0,1,2,3)],bildmat('tavelbild','/home/claude/film3d/tavla/goran.png',.6,.2,.42),T,(.004,0,0),uv=[(0,0),(1,0),(1,1),(0,1)],slät=False)
EK=mat('ek','#D3A06A',.5); r=.020
for sd in (-1,1): obj('li',*låda(.026,r,TH+2*r,.003,2),EK,T,(0,sd*(TW/2+r/2),0),slät=False); obj('li2',*låda(.026,TW,r,.003,2),EK,T,(0,0,sd*(TH/2+r/2)),slät=False)
obj('bak',*låda(.006,TW,TH,0),EK,T,(-.006,0,0),slät=False); HUD=mat('hud','#F3B28A'); GZ=-.045; GY=TW/2+r+.022
for sd in (-1,1):
    obj('handfl',*klot(.036,.030,.054,24,16,2.3),HUD,T,(-.012,sd*GY,GZ))
    for i in range(4): z=GZ+.036-i*.0245; k=1-.06*abs(i-1.2); obj('fing',*rör([(-.010,sd*(GY+.010),z),(.018,sd*(GY+.008),z),(.031,sd*(GY-.014),z),(.0315,sd*(GY-.046*k),z)],[.0125,.0130,.0125,.0118],14),HUD,T)
def M(loc,rot): return Matrix.Translation(loc)@Euler(rot,'XYZ').to_matrix().to_4x4()
def arm(f,bas,q,sd,mål):
    A=bas@Vector((.004,sd*.158,.318)); L1,L2=.165,.155; d=mål-A; D=min(d.length,L1+L2-.002); n=d.normalized(); a=math.acos(max(-1,min(1,(L1*L1+D*D-L2*L2)/(2*L1*D)))); hint=Vector((-.25,sd*1.0,-.35)); pe=(hint-hint.dot(n)*n).normalized(); u=(n*math.cos(a)+pe*math.sin(a)).normalized(); E_=A+u*L1; v=(mål-E_).normalized(); X=(v-v.dot(u)*u).normalized(); Z=-u; Y=Z.cross(X); R=Matrix((X,Y,Z)).transposed(); b=math.acos(max(-1,min(1,u.dot(v))))
    lok=(bas.to_3x3().normalized().inverted()@R).to_quaternion(); t,k,h=F.A[q]; t.rotation_mode='QUATERNION'; 
    if t.get('q0') is not None and Quaternion(t['q0']).dot(lok)<0: lok=-lok
    t['q0']=list(lok); t.rotation_quaternion=lok; t.keyframe_insert('rotation_quaternion',frame=f); nyckel(k,f,(0,-b,0))
for f in range(0,N+2):
    t=(f-1)/FPS; up=st(t,.10,.46); fj=0 if t<.46 else math.exp(-(t-.46)*6.5)*math.sin((t-.46)*21); hop=0; 
    for t0 in (1.12,1.52,2.34): 
        if t0<=t<t0+.34: hop=math.sin(math.pi*(t-t0)/.34)
    dz=-.30*(1-up)+.055*fj+.030*hop; ned=1-up; bj=22*ned-6*fj+10*max(0,(.18-abs(t-1.08))/.18 if t<1.12 else 0)+8*max(0,(.10-abs(t-1.49))/.10); bj=max(0,bj); a=math.radians(bj); zh=.02+.245*2*math.cos(a)+.047+.035*hop; lut=16*ned-5*fj; vag=6*math.sin((t-.9)*7.8)*st(t,.9,1.1)*(1-st(t,2.2,2.5))+2.2*math.sin((t-2.2)*2.6)*st(t,2.3,2.7)
    se=st(t,2.30,2.46)*(1-st(t,2.98,3.14)); bl=st(t,3.20,3.27)*(1-st(t,3.42,3.52))
    F.håll(f,loc=(0,0,zh),höft=(0,0,0),rygg=(vag*.35,lut,0),huv=(vag*1.1+7*bl,26*ned-6*st(t,.4,.55)-6*fj-9*se,0),lår=((0,-bj,0),(0,-bj,0)),knä=(2*bj,2*bj),fot=(-bj,-bj),lock=(-64+26*ned-6*se,-64+26*ned-6*se+104*bl),bryn=[(((-6)*(1-ned),0,-.004+.016*(1-ned)+.012*math.sin((t-1.0)*26+i*3.14)*st(t,1.0,1.1)*(1-st(t,1.95,2.05))+.010*se-.014*bl*i)) for i in (0,1)],blick=(0,-16*ned+24*se)); F.vind(f,t*.22,.22,55); nyckel(F.ögon[1],f,skala=1-.32*bl); nyckel(FR,f,skala=1. if bl>.35 else .0001)
    bas=M((0,0,zh),(0,0,0))@M((0,0,0),(math.radians(vag*.35),math.radians(lut),0)); tl=Vector((.185+.05*ned,.006*math.sin(t*3),zh+.095+dz)); tr=(math.radians(vag*.55),math.radians(24*ned-4*fj-2),0); nyckel(T,f,tr,tl); TM=M(tl,tr)
    for q,sd in (('v',1),('h',-1)): arm(f,bas,q,sd,TM@Vector((-.030,sd*(GY+.012),GZ-.012)))
# fönsterljus på väggen
d=Vector((-.62,-.52,-.50)).normalized(); us=[-7,.04,.34,.40,.70,7]; vs=[-6,.98,1.36,1.42,1.80,8]; V=[];Fc=[]
for j in range(5):
    for i in range(5):
        if i in (1,3) and j in (1,3): continue
        b=len(V); V+=[tuple(Vector((XW,y,z))-d*6.4) for y,z in ((us[i],vs[j]),(us[i+1],vs[j]),(us[i+1],vs[j+1]),(us[i],vs[j+1]))]; Fc.append((b,b+1,b+2,b+3))
sk=obj('skärm',V,Fc,mat('svart','#101525'),slät=False); sk.visible_camera=False; sk.visible_diffuse=False; sk.visible_glossy=False
so=ljus(s,'SUN','sol',5.5,'#FFD9A6',vinkel=.012); so.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
ljus(s,'AREA','nyckel',62,'#FFF1DE',(2.7,-1.9,2.3),(0,0,.8),storlek=1.5); ljus(s,'AREA','fyll',22,'#E6EEFF',(2.5,2.2,1.3),(0,0,.8),storlek=1.8); ljus(s,'AREA','kant',16,'#FFC999',(-.6,.9,2.2),(0,0,1.1),storlek=.7)
k=kamera(s,50,f=5.6)
for f in range(0,N+2): t=(f-1)/FPS; u=st(t,.1,2.3); D=3.60-.95*u-.03*max(0,t-2.0); sikta(k,(D,-.12+.12*u,.98-.02*u),(0,0,.90-.01*u),f); k.data.dof.focus_distance=D-.2; k.data.dof.keyframe_insert('focus_distance',frame=f)
linjär(); s.frame_start,s.frame_end=1,N
if __name__=='__main__':
    b=range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]; rendera(s,sys.argv[2],b,'h')
