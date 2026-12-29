"""Provbild på Görans kläder och händerna. python blad.py <0 kläder | 1 händer>"""
from par import *
v=int(sys.argv[1]); s=scen(*( (900,900) if v==0 else (900,700)),24,24,blur=0); himmel(s,[(-1,'#B9A58F'),(0,'#F3EADF'),(1,'#DCE6F0')],.6); rum('#BCD0DE')
if v==0:
    for i,F in enumerate((GöranFin(),GöranFin('#FFF6E8','#FFF6E8',fluga=True),Petra())):
        if i==2: pussmun(F); F.visa(None,'puss')
        pose(F,1,0,(i-1)*.62,vrid=(12,0,-12)[i],axel=((14,4,0),(-14,4,0))); F.vind(1,0,0)
        if i<2: F.slut(1,0); F.visa(None,('puss','glad')[i])
    studioljus(s,1.05); k=kamera(s,50,f=8.); sikta(k,(3.0,0,.95),(0,0,.66)); k.data.dof.focus_distance=2.9
else:
    R=ihopknuten(None); R.location=(0,0,.5); studioljus(s,1.,(0,0,.5)); k=kamera(s,60,f=11.); k.data.clip_start=.01; p=((.42,.10,.62),(.05,.45,.60),(.10,-.02,1.0))[int(sys.argv[2])]; sikta(k,p,(0,0,.5)); k.data.dof.focus_distance=.45
s.frame_start=s.frame_end=1; os.environ['OM']='1'; rendera(s,S_+'prov',[1],f'blad{v}{sys.argv[2] if v else ""}')
