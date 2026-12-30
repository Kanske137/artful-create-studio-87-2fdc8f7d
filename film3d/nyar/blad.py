"""Provbild på djuren"""
from djur import *
s=scen(*((1000,640) if sys.argv[1]=='b' else (1400,900)),24,10 if sys.argv[1]=='b' else 20,blur=0); himmel(s,[(-1,'#B9A58F'),(0,'#F3EADF'),(1,'#DCE6F0')],.65); rum('#BCD0DE',xw=-2.2); v=sys.argv[1]
H=Hund(); K=Katt()
if v=='a': H.ställ(1,0,-.42,-35,käke=14,svans=(20,-40,14),huv=(0,0,10)); H.tyg.fladdra(1,0,.25); K.ställ(1,.12,.42,-20,svans=(10,-60,-14),huv=(0,4,6)); K.tyg.fladdra(1,1.,.5); p,m=(2.35,-.25,.75),(0,0,.32)
if v=='b': H.galopp(1,float(sys.argv[2]),-.1,-.40,-50); K.galopp(1,float(sys.argv[2]),.2,.46,-50); p,m=(2.5,-.1,.60),(0,.0,.30)
studioljus(s,1.05,(0,0,.4)); k=kamera(s,55,sensor=24,f=9.); sikta(k,p,m); k.data.dof.focus_distance=2.3; s.frame_start=s.frame_end=1; os.environ['OM']='1'; rendera(s,N_+'prov',[1],'djur'+v+(sys.argv[2] if len(sys.argv)>2 else ''))
