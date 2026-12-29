"""Petra hemma. SCEN=b: inbjudan, glädjen och insikten (72 bilder). SCEN=c: letar i lådan (54). SCEN=e: vilken tavla? (56)."""
from hander import *
SC=os.environ.get('SCEN','b'); N={'b':72,'c':54,'e':56}[SC]
s=scen(W,H,FPS,SPP,blur=.45); himmel(s,[(-1,'#B9A58F'),(0,'#F3EADF'),(1,'#DCE6F0')],.6)
rum('#BFDDD4'); matta(.15,0,.66,.92,'#F6B9A2','#FFF3E2'); fönsterljus(s,-.95,5.2,us=(-.62,-.32,-.26,.04)); studioljus(s,1.05)
växt((-.55,.92,0),.95,kruka='#FC4C02',seed=3)
# byrå med pennor och lampa till vänster, små tavlor på väggen
BY=nod('byrå',None,(-.66,-.98,0)); BM=mat('byrå','#FFF6E6',.6); BL=mat('byrålåda','#F6E3C8',.6); obj('by',*låda(.42,.70,.56,.02),BM,BY,(0,0,.36))
for z in (.24,.47): obj('bl',*låda(.02,.62,.20,.012),BL,BY,(.212,0,z)); obj('kn',*klot(.014,.022,.014,12,8),mat('gul','#FFC233'),BY,(.232,0,z))
for sy in (-.28,.28): obj('be',*kapsel(.022,.014,.09,12),mat('ek','#D3A06A',.5),BY,(0,sy,.09))
obj('burk',*ringar([((0,0,0),.045,.045,2),((0,0,.10),.045,.045,2),((0,0,.10),.038,.038,2),((0,0,.02),.038,.038,2)],24),mat('burk','#3A8F88',.5),BY,(.06,.16,.64))
for i,(f,a,b) in enumerate((('#FC4C02',.18,.1),('#FFC233',-.16,.2),('#3E6FE0',.05,-.22),('#F0705F',-.1,-.12))): o=nod('p',BY,(.06,.16,.66)); o.rotation_euler=(a,b,0); obj('pn',*ringar([((0,0,0),.008,.008,2),((0,0,.17),.008,.008,2),((0,0,.195),.001,.001,2)],8),mat('pn'+f,f,.5),o)
obj('lf',*ringar([((0,0,0),.055,.055,2),((0,0,.015),.055,.055,2),((0,0,.02),.012,.012,2),((0,0,.20),.012,.012,2)],24),mat('gul','#FFC233'),BY,(0,-.18,.64)); obj('ls',*ringar([((0,0,.16),.11,.11,2),((0,0,.31),.07,.07,2)],30,False),mat('skärmlampa','#FFE9CF',.8,glöd=.35),BY,(0,-.18,.64))
P=Petra(); P.visa(0,'glad')
def min_(f,m): P.visa(f,m)
k=kamera(s,46,f=7.)
if SC=='b':
    # mobilen med ett riktigt grepp: fingrarna runt kanten, tummen på andra sidan. Handens egen knytnäve göms.
    MB=Mobil(P.rot,glöd=.9); MB.visa(D_+'skarm/las40.jpg'); GH=grepp(MB.rot,-1,underarm=False)
    for o in P.H['h'].children_recursive: o.hide_render=True
    for f in range(0,N+2):
        t=(f-1)/FPS; läs=1-st(t,.30,.45); h1=max(0,math.sin(math.pi*min(1,max(0,(t-.46)/.40)))); h2=max(0,math.sin(math.pi*min(1,max(0,(t-.98)/.40)))); hopp=.17*(h1+h2); upp=st(t,.32,.55)*(1-st(t,1.92,2.12)); dans=st(t,1.40,1.52)*(1-st(t,1.95,2.05)); fr=st(t,2.00,2.14); vg=math.sin((t-1.4)*17)*dans
        land=sum(max(0,1-abs(t-a)/.09) for a in (.46,.88,.98,1.40)); bj=5+20*land+10*dans*abs(math.sin((t-1.4)*17)); ben=(bj+34*h1+10*h2,bj+12*h1+36*h2)
        rygg=(9*vg,-2-5*(h1+h2)+3*läs+2*fr,8*vg); höft=(-7*vg,2*läs,0); huv=(-7*vg+4*math.sin(t*3)*läs+5*fr,25*läs-14*upp-2*fr,-14*läs+8*vg)
        bas=pose(P,f,0,0,0,ben=ben,hopp=hopp,höft=höft,rygg=rygg,huv=huv,lock=(-52*läs-68*(1-läs)-4*fr+100*blink(t,2.62)*fr,)*2,bryn=((-16*fr,0,.016+.012*upp-.002*fr),(16*fr,0,.016+.012*upp-.002*fr)),blick=(-6*läs+6*math.sin((t-2.3)*9)*st(t,2.3,2.4)*(1-st(t,2.7,2.8)),-14*läs+2*fr))
        zz=bas.translation.z
        # mobilens läge och riktning i figurens rum: läser (skärmen mot henne), hoppar (skärmen mot oss), stelnar (ner mot bröstet)
        kv=lambda x,y,z:Euler((math.radians(x),math.radians(y),math.radians(z)),'XYZ').to_quaternion()
        ql=Quaternion((0,0,1),math.pi-.10)@kv(0,-34,0); qu=kv(-9,-4,6); qf=kv(6,-8,26)
        if ql.dot(qu)<0: ql=-ql
        if qf.dot(qu)<0: qf=-qf
        q_=ql.slerp(qu,upp).slerp(qf,fr); mp=Vector((.205,-.015,zz+.335)).lerp(Vector((.085,-.315-.03*vg,zz+.735+.05*vg)),upp).lerp(Vector((.235,-.150,zz+.225)),fr)
        MB.rot.rotation_mode='QUATERNION'; MB.rot.rotation_quaternion=q_; MB.rot.location=mp-Vector((0,0,zz)); MB.rot.keyframe_insert('rotation_quaternion',frame=f); MB.rot.keyframe_insert('location',frame=f)
        hm=mp+q_@Vector((HANDLED[0],-HANDLED[1],HANDLED[2]+.012)); vm=Vector((.10,.20,zz+.10)).lerp(Vector((.05,.30-.03*vg,zz+.66-.05*vg)),upp).lerp(Vector((.12,.09,zz+.475)),fr)
        arm(P,f,bas,'h',-1,hm,(-.3,.9,-.6)); arm(P,f,bas,'v',1,vm,(-.3,.9,-.6)); P.vind(f,t,0)
        min_(f,'oj' if t<.34 else 'glad' if t<2.06 else 'liten' if t<2.36 else 'orolig')
        u=st(t,0,1.9); q=.012*math.exp(-(t-2.06)*9)*math.sin((t-2.06)*60) if t>2.06 else 0; z2=st(t,2.02,2.95); D=3.26-.08*u-.62*z2; sikta(k,(D,-.05+q,1.00+.10*z2),(0,0,.96+.16*z2),f); k.data.dof.focus_distance=D-.15; k.data.dof.keyframe_insert('focus_distance',frame=f)
elif SC=='c':
    # kartongen
    KA=nod('kartong',None,(.46,0,0)); KM=mat('kartong','#D9A66B',.9); KM2=mat('kartong2','#C08B50',.95); w,d,h=.74,.42,.44
    for sx in (1,-1): obj('ks',*låda(.014,w,h,.003,1),KM,KA,(sx*d/2,0,h/2),slät=False)
    for sy in (1,-1): obj('ks',*låda(d,.014,h,.003,1),KM,KA,(0,sy*w/2,h/2),slät=False)
    obj('kb',*låda(d,w,.01,0),KM2,KA,(0,0,h*.55),slät=False)
    for sy in (1,-1): o=nod('fl',KA,(0,sy*w/2,h)); o.rotation_euler=(math.radians(-sy*118),0,0); obj('kf',*låda(d,.20,.010,.002,1),KM,o,(0,-sy*-.10*-1,0),slät=False)
    o=nod('fl',KA,(d/2,0,h)); o.rotation_euler=(0,math.radians(112),0); obj('kf',*låda(.18,w,.010,.002,1),KM,o,(-.09*-1,0,0),slät=False) if False else None
    import subprocess; subprocess.run(['node','-e',"const {createCanvas,GlobalFonts}=require('/home/claude/insta/node_modules/@napi-rs/canvas');GlobalFonts.registerFromPath('/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf','P');const c=createCanvas(1480,880),x=c.getContext('2d');x.fillStyle='#D9A66B';x.fillRect(0,0,1480,880);x.fillStyle='#C99557';x.fillRect(0,380,1480,120);x.fillStyle='#FFF6E6';x.beginPath();x.roundRect(230,200,1020,480,26);x.fill();x.fillStyle='#16213E';x.font='176px P';x.textAlign='center';x.fillText('BRA ATT',740,420);x.fillText('HA',740,610);require('fs').writeFileSync('/home/claude/film3d/dop/tavlor/kartong.png',c.toBuffer('image/png'))"],check=True)
    obj('kframsida',[(d/2+.0085,-w/2,0),(d/2+.0085,w/2,0),(d/2+.0085,w/2,h),(d/2+.0085,-w/2,h)],[(0,1,2,3)],bildmat('kframsida',D_+'tavlor/kartong.png',.9,.1),KA,uv=[(0,0),(1,0),(1,1),(0,1)],slät=False)
    KK=kaktus(P.rot); ST=strumpa(P.rot,'#7E63B8','#FFC233')
    # saker som flyger ur lådan
    saker=[(anka(),2,(.42,-.10,.46),(-.1,-.55,2.35),(3,5,9),1.5),(strumpa(None,'#FC4C02','#FFF3E2'),6,(.42,.12,.46),(-.2,.62,2.5),(8,4,3),1.4),(anka(),10,(.42,.0,.46),(-.5,.25,2.7),(4,9,2),1.1),(strumpa(None,'#3A8F88','#FFC233'),14,(.42,-.12,.46),(-.3,-.75,2.45),(5,-7,3),1.4),(strumpa(None,'#F0705F','#FFF3E2'),18,(.42,.05,.46),(.1,.95,2.2),(-6,5,4),1.4)]
    for o,f0,p,v,w_,sk in saker: kasta(o,f0,p,v,w_,slut=30,skala=sk)
    for f in range(0,N+2):
        t=(f-1)/FPS; gräv=1-st(t,.86,1.10); ny_=st(t,.90,1.14); studs=math.exp(-(t-1.12)*7)*math.sin((t-1.12)*22) if t>1.12 else 0; g1=math.sin(t*26); a1=st(t,1.30,1.42)*(1-st(t,1.60,1.72)); a2=st(t,1.62,1.74)*(1-st(t,1.90,2.02)); slut=st(t,1.92,2.06)
        bas=pose(P,f,.0,0,0,ben=(8+10*gräv,8+10*gräv),höft=(0,26*gräv,0),rygg=(4*g1*gräv,46*gräv-3*studs,6*g1*gräv),huv=(5*g1*gräv+6*slut,-18*gräv-4*studs-2*slut,-26*a1+26*a2),lock=(-62+18*slut+104*blink(t,2.10),)*2,bryn=((-22*(a1+a2+slut),0,.012-.0*slut),(22*(a1+a2+slut),0,.012)),blick=(-14*a1+14*a2,-4*(a1+a2)))
        z0=bas.translation.z
        gh=Vector((.44,-.12+.05*g1,.36+.05*math.sin(t*31))); gv=Vector((.44,.12+.05*g1,.36-.05*math.sin(t*31))); uh=Vector((.18,-.275,z0+.36+.02*studs-.02*slut)); uv_=Vector((.18,.275,z0+.42+.02*studs-.02*slut))
        arm(P,f,bas,'h',-1,gh.lerp(uh,ny_),(-.3,.9,-.6)); arm(P,f,bas,'v',1,gv.lerp(uv_,ny_),(-.3,.9,-.6)); P.vind(f,t,0)
        for q in 'vh': nyckel(P.H[q],f,rot=(0,math.radians(60*ny_),0))
        hh=gh.lerp(uh,ny_)-Vector((0,0,z0)); hv_=gv.lerp(uv_,ny_)-Vector((0,0,z0)); syns=max(.0001,st(ny_,.05,.4)); nyckel(KK,f,rot=(math.radians(-4*studs*3),0,0),loc=hh+Vector((.034,-.004,.108)),skala=1.45*syns); nyckel(ST,f,rot=(math.radians(16*math.sin(t*6.5)*ny_*(1-.6*st(t,1.6,2.2))+30*studs),0,math.radians(-35)),loc=hv_+Vector((.050,.004,-.080)),skala=1.45*syns)
        min_(f,'liten' if t<1.9 else 'orolig'); D=3.20-.36*st(t,1.0,2.2); sikta(k,(D,-.05,1.04),(0,0,.92+.05*st(t,1.,2.2)),f); k.data.dof.focus_distance=D-.2; k.data.dof.keyframe_insert('focus_distance',frame=f)
else:
    TF=Tavla('fodelse'); TN=Tavla('namn'); YT=.405
    for f in range(0,N+2):
        t=(f-1)/FPS; ned=st(t,.0,.16); l1=st(t,.22,.34)*(1-st(t,.60,.70)); r1=st(t,.62,.74)*(1-st(t,1.0,1.10)); l2=st(t,1.02,1.12)*(1-st(t,1.24,1.32)); r2=st(t,1.26,1.34)*(1-st(t,1.46,1.56)); se=r1+r2-l1-l2; ax=st(t,1.50,1.62)*(1-st(t,1.74,1.84)); kr=st(t,1.74,1.92); st_=math.exp(-(t-1.92)*6)*math.sin((t-1.92)*20) if t>1.92 else 0
        for T,sd in ((TF,-1),(TN,1)): nyckel(T.rot,f,rot=(math.radians(-sd*3.0*kr*0+sd*1.2*st_),math.radians(-5),math.radians(-sd*(9-3*kr))),loc=(.10+.04*kr,sd*(YT-.045*kr+.0*st_),.372+.05*kr+.02*st_*1))
        bas=pose(P,f,-.02,0,0,ben=(5+8*max(0,st_)*1,5+8*max(0,st_)),höft=(0,1,4*se),rygg=(5*se*.6,-1-2*kr,4*se),huv=(6*se+4*kr*math.sin(t*5),4*abs(se)-9*kr-3*ax,30*se),lock=(-62-4*kr+100*blink(t,1.52),)*2,bryn=((-4*abs(se),0,.012+.010*abs(se)+.014*ax+.010*kr),(4*abs(se),0,.012+.010*abs(se)+.014*ax+.010*kr)),blick=(12*se,-5*abs(se)))
        z0=bas.translation.z; lyft=.055*ax
        for q,sd in (('h',-1),('v',1)): arm(P,f,bas,q,sd,(.13+.04*kr,sd*(YT-.13-.10*kr),.372+.05*kr+.39+.02*st_+lyft*0),(-.35,1.0,.15))
        min_(f,'liten' if t<1.60 else 'glad'); D=3.34-.10*st(t,0,2.3); sikta(k,(D,.0,.94),(0,0,.875),f); k.data.dof.focus_distance=D-.15; k.data.dof.keyframe_insert('focus_distance',frame=f)
if __name__=='__main__': kör(s,N,SC)
