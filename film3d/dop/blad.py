from figurer import *
W,H,SPP=(int(os.environ.get(k,d)) for k,d in (('W',1000),('H',760),('SPP',8)))
s=scen(W,H,24,SPP,blur=0); himmel(s,[(-1,'#EADFD2'),(0,'#FBF3E8'),(1,'#F4F6FA')],.75); BG=mat('fond','#DCE8D8',.95); V=[];F=[]
prof=[(6,0),(-1.2,0)]+[(-1.2-.9*math.sin(a),.9-.9*math.cos(a)) for a in np.linspace(.1,math.pi/2,10)]+[(-2.1,7)]
for x,z in prof: V+=[(x,-9,z),(x,9,z)]
for i in range(len(prof)-1): F.append((2*i,2*i+1,2*i+3,2*i+2))
obj('fond',V,F,BG)
def stå(F,y,v,**k): bj=4; F.håll(1,loc=(0,y,.02+.49*math.cos(math.radians(bj))+.047),rot=(0,0,v),lår=((-3,-bj,0),(3,-bj,0)),knä=(2*bj,2*bj),fot=(-bj,-bj),lock=-64,bryn=((0,0,.012),(0,0,.012)),**k); F.vind(1,0,0,55)
a=Sofia(); stå(a,-.62,20,huv=(3,-3,4),axel=((10,6,0),(-10,0,0)),armb=((0,-22,0),(0,-20,0))); arm(a,1,Matrix.Identity(4),'h',-1,(.10,-.36,.56),(-.3,.9,-.6))
b=Sofia(); stå(b,.72,-125,axel=((8,14,0),(-8,-12,0)),armb=((0,-24,0),(0,-30,0)))
A=Alma(); A.rot.location=(.35,.05,0); A.armar(1,((-14,-62,28),-58),((14,-58,-28),-62))
A2=Alma(); A2.rot.location=(.35,.36,0); A2.rot.rotation_euler=(0,0,-.9); A2.blunda(1,1.); A2.le(1,False); A2.armar(1,((-14,-62,28),-58),((14,-58,-28),-62))
k=kamera(s,62,sensor=24); sikta(k,(4.9,0,.95),(0,.05,.66))
ljus(s,'AREA','nyckel',150,'#FFF1DE',(3.4,-2.4,3.0),(0,0,.8),storlek=1.8); ljus(s,'AREA','fyll',60,'#E9F0FF',(3.2,2.8,1.8),(0,0,.8),storlek=2.4); ljus(s,'AREA','kant',50,'#FFD9B4',(-1.2,1.6,2.8),(0,0,1.),storlek=1.0); ljus(s,'AREA','kant2',36,'#FFE9D6',(-1.2,-1.8,2.6),(0,0,1.),storlek=1.0)
s.frame_start=s.frame_end=1; os.environ['OM']='1'; rendera(s,'/home/claude/film3d/dop/prov',[1],'blad')
