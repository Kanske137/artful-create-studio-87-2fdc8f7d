"""Vardagsrummet på nyårsafton. SCEN=r: kameran kommer in genom fönstret, Petra sitter i soffan och bläddrar, hunden och katten smyger iväg.
SCEN=b: hon upptäcker det, ropar på Göran och de rusar efter."""
from rummet import *
SC=os.environ.get('SCEN','r'); NR=28; N={'r':NR+44,'b':60}[SC]; s=scen(W,H,FPS,SPP,blur=.42); himmel(s,[(-1,'#4A3A34'),(0,'#8A7F7C'),(1,'#6F7C92')],.5); s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.compression=30
FÖ=(.30,1.04,1.10,1.98); vägg(XW,[FÖ]); golv(XW,9); list_(XW,[(-6,6)]); matta(.02,0,.70,1.02,'#F3DFC2','#E2603A'); CR=mat('karm','#F6EAD6',.55,coat=.2); cx=karm(XW,FÖ,CR,.055,.12); obj('sill',*låda(.20,FÖ[1]-FÖ[0]+.16,.035,.008,2),CR,None,(XW+.03,(FÖ[0]+FÖ[1])/2,FÖ[2]-.03),slät=False); SP=[]
for w,h,y,z in ((.022,FÖ[3]-FÖ[2],(FÖ[0]+FÖ[1])/2,(FÖ[2]+FÖ[3])/2),(.022,None,(FÖ[0]+FÖ[1])/2,FÖ[2]+.56)): o=obj('spröjs',*(låda(.03,w,h,.003,1) if h else låda(.03,FÖ[1]-FÖ[0],w,.003,1)),CR,None,(XW-.03+(.003 if h else 0),y,z),slät=False); SP.append(o)
obj('snökant',*klot(.030,.33,.028,20,10),mat('snö','#EEF3FF',.75,sss=.12,sssk=.05),None,(XW-.06,(FÖ[0]+FÖ[1])/2,FÖ[2]+.005))
# soffan, lampan och växten från stjärnfilmen
SO=nod('soffa',None,(XW+.07,0,0)); SM=mat('soffa','#EFAE3C',.92); SM2=mat('soffa2','#E39C2C',.92); BE=mat('sben','#5B3A26',.5); obj('sbas',*låda(.56,1.34,.13,.035,4),SM2,SO,(.30,0,.125))
for sd in (-1,1): obj('sits',*låda(.50,.575,.105,.045,5),SM,SO,(.34,sd*.292,.222)); obj('rygg',*låda(.15,.590,.44,.060,6),SM,SO,(.095,sd*.298,.465),(0,math.radians(-7),0)); obj('arm',*låda(.60,.145,.37,.060,6),SM,SO,(.31,sd*.670,.215))
for a in (.08,.54):
    for b in (-.62,.62): obj('sb',*ringar([((0,0,0),.012,.012,2),((0,0,.07),.020,.020,2)],14),BE,SO,(a,b,0))
V,F=klot(.055,.17,.17,24,16,3.2); obj('kudde',V,F,mat('ku1','#E2603A',.95),SO,(.235,-.475,.405),(.15,-.32,.10)); 
LA=nod('lampa',None,(XW+.20,-.93,0)); MS=mat('mässing','#C9994A',.35,metall=.6); obj('lf',*ringar([((0,0,0),.11,.11,2),((0,0,.018),.11,.11,2),((0,0,.024),.014,.014,2),((0,0,1.22),.010,.010,2)],28),MS,LA); obj('ls',*ringar([((0,0,1.14),.170,.170,2),((0,0,1.40),.115,.115,2)],40,False),mat('lskärm','#FFE3B4',.8,glöd=1.5),LA); lp=ljus(s,'POINT','lampljus',9.,'#FFC274',(XW+.20,-.93,1.30)); lp.data.shadow_soft_size=.09
växt((XW+.24,.99,0),.95,kruka='#F6EAD6',seed=3)
import dop_tavla; TV=dop_tavla.Tavla2(S_+'tavlor/tavla-3d.png',ram='#17181C'); TV.rot.location=(XW+.022,-.34,1.60); TV.rot.scale=(1,.86,.86)
girland((XW+.05,-1.35,2.16),(XW+.05,.02,2.20),.10,XW); girland((XW+.05,.02,2.20),(XW+.05,1.40,2.16),.10,XW); ballong((XW+.30,-.70,1.30) if False else (XW+.34,-.74,1.02),'#FC4C02',.9); ballong((XW+.30,-.56,1.20) if False else (XW+.42,-1.12,.92),'#F5B52E',.9)
ljus(s,'AREA','nyckel',66,'#FFEFDC',(2.7,-1.7,2.3),(0,0,.8),storlek=1.5); ljus(s,'AREA','fyll',30,'#DCE4FF',(2.5,2.2,1.4),(0,0,.8),storlek=1.9); ljus(s,'AREA','kant',15,'#FFC999',(-.75,.9,2.2),(0,0,1.0),storlek=.7)
P=Petra(); k=kamera(s,43,f=8.); k.data.clip_start=.01; X0=XW+.07+.265; ZS=.352; YP=.02; L=lambda a,b,u:a+(b-a)*u
MB=Mobil(None,glöd=.9); MB.visa(N_+'skarm/s30.jpg'); GH=grepp(MB.rot,-1,underarm=False)
for o in P.H['h'].children_recursive: o.hide_render=True
kv=lambda x,y,z:Euler((math.radians(x),math.radians(y),math.radians(z)),'XYZ').to_quaternion()
QL=Quaternion((0,0,1),math.pi-.22)@kv(0,-34,0); MA=Vector((0,0,1.150)); CA=Vector((3.18,0,1.0))
def mobilhand(f,b2,mp,q_):
    MB.rot.rotation_mode='QUATERNION'; q0=MB.rot.get('q0'); q_=-q_ if q0 is not None and Quaternion(q0).dot(q_)<0 else q_; MB.rot['q0']=list(q_); MB.rot.rotation_quaternion=q_; MB.rot.location=mp; MB.rot.keyframe_insert('rotation_quaternion',frame=f); MB.rot.keyframe_insert('location',frame=f); arm(P,f,b2,'h',-1,mp+q_@Vector((HANDLED[0],-HANDLED[1],HANDLED[2]+.012)),(-.35,1.,-.5))
def kamhåll(f,C,M_): rk=math.atan2(M_.z-C.z,C.x-M_.x); ya=math.atan2(M_.y-C.y,C.x-M_.x); sikta(k,C,C+Vector((-math.cos(rk)*math.cos(ya),math.cos(rk)*math.sin(ya),math.sin(rk))),f)
if SC=='r':
    D=Hund(); K=Katt(); D.klä(False); K.klä(False); yF,zF=(FÖ[0]+FÖ[1])/2,(FÖ[2]+FÖ[3])/2; CF=Vector((XW-.42,.484,1.815)); MF=Vector((XW-2.4,.484,1.815+.72))
    for f in range(0,N+2):
        t=(f-1-NR)/FPS; and_=math.sin(t*2.4); res=st(t,.30,.55); gå=st(t,.78,1.9); ti=st(t,.62,.80)*(1-st(t,1.05,1.2)); bl=blink(t,.35,1.35,-.5)
        b2=sitt(P,f,X0,YP,ZS,0,(0,0,0),(1.2*and_,3,0),(-3+2*and_,22+1.5*and_,-10+3*math.sin(t*1.3)),lock=blunda(-48,bl),bryn=((0,0,.016),)*2,blick=(-5,-12),ben=((-93,86,7,4),(-93,86-7*max(0,math.sin(t*5)),7+7*max(0,math.sin(t*5)),4))); stäng(P,f,bl); P.vind(f,t,0); P.visa(f,'liten' if t<.95 else 'glad')
        mp=Vector((X0+.235,YP-.035,ZS+.340+.004*and_)); mobilhand(f,b2,mp,QL); sv=max(0,math.sin(t*5.2)); arm(P,f,b2,'v',1,mp+Vector((-.030,.075-.012*sv,-.085+.070*sv)),(-.35,1.,-.6)); nyckel(P.H['v'],f,rot=(0,math.radians(-30),0))
        # hunden ligger på mattan, får en idé, reser sig och smyger ut åt vänster. Katten följer efter från soffans arm
        ben={q:tuple(L(a,b,res) for a,b in zip(l,(0,0,0))) for q,l in {'vf':(74,-150,80),'hf':(74,-150,80),'vb':(72,-138,66),'hb':(72,-138,66)}.items()}
        if gå<=0: D.ställ(f,.10,-.46,vrid=L(18,22,res),z=0,lut=L(2,0,res),ben=ben,hals=L(-24,-4,res),huv=(0,L(-6,4,st(t,.05,.25)),L(6,-30*ti,1)*1),käke=4+16*st(t,.10,.30)*(1-res*.5),öron=(12*st(t,.05,.20),-8*st(t,.05,.2)),svans=(30*math.sin(t*20)*st(t,.12,.3),10+26*res,8),lock=L(-34,-64,st(t,.02,.18)),blick=(-10*ti,4*st(t,.05,.2)))
        else: w=gå; smyg(D,f,w*2.6,.10+1.75*w,-.46-.62*w,vrid=L(22,-16,min(1,w*3)),huv=(0,4,-10),käke=14,svans=(26*math.sin(t*18),36,8),lock=-62)
        kg=st(t,.98,1.30); k2=st(t,1.25,2.35); kz=.40*(1-kg)+.10*math.sin(math.pi*kg); kx,ky=L(X0+.02,.30,kg),L(.64,.52,kg)
        if k2<=0: q=1-kg; K.ställ(f,kx,ky,vrid=L(6,-6,kg),z=kz,lut=L(30,0,kg),ben={'vf':(-30*q+30*math.sin(math.pi*kg),0,30*q),'hf':(-30*q+20*math.sin(math.pi*kg),0,30*q),'vb':(L(0,46,q),L(0,-132,q),L(0,56,q)),'hb':(L(0,46,q),L(0,-132,q),L(0,56,q))},hals=-20*q,huv=(0,6,-26*st(t,.5,.7)),käke=0,svans=(14*math.sin(t*3),L(60,10,q),-10),lock=-52,blick=(-12*st(t,.45,.6),0))
        else: smyg(K,f,k2*5.2,kx+1.5*k2,ky-.10*k2,vrid=-6,huv=(0,4,-8),svans=(10*math.sin(t*6),64,-10),lock=-60)
        # kameran: ut genom fönstret i början, sedan tillbaka till hela rummet
        a=1-st(f,1,NR+2) if f<=NR+2 else 0; C=CA.lerp(CF,a**1.25); C.x-=.10*st(t,.2,1.8); M_=MA.lerp(MF,a**.9); kamhåll(f,C,M_ if a>0 else MA); k.data.dof.focus_distance=max(.6,C.x+.45); k.data.dof.keyframe_insert('focus_distance',frame=f)
else:
    G=GöranFin('#FFF6E8','#FFF6E8',fluga=True); HT=partyhatt(G); BR=nod('bricka',G.rot); obj('br',*ringar([((0,0,0),.15,.15,2),((0,0,.010),.165,.165,2),((0,0,.018),.165,.165,2),((0,0,.012),.15,.15,2)],36),mat('mässing','#C9994A',.35,metall=.6),BR); GL=mat('champ','#FFD98A',.15,coat=1.,glöd=.15)
    for a in (0,2.1,4.2): q=nod('glas',BR,(.075*math.cos(a),.075*math.sin(a),.018)); obj('gf',*ringar([((0,0,z),r,r,2) for z,r in ((0,.024),(.004,.024),(.007,.004),(.045,.004),(.060,.017),(.115,.021),(.116,.017))],18),mat('glas','#E9F2F8',.08,coat=1.,alfa=.55),q); obj('gv',*ringar([((0,0,z),r,r,2) for z,r in ((.058,.012),(.064,.0155),(.100,.0185),(.101,.017))],18),GL,q)
    for f in range(0,N+2):
        t=(f-1)/FPS; oj=st(t,.10,.22); res=st(t,.34,.62); rop=st(t,.70,.84)*(1-st(t,1.38,1.52)); spr=st(t,1.50,1.72); gå=max(0,t-1.55); hp=.10*max(0,math.sin(math.pi*(t-.36)/.30)) if .36<t<.66 else 0; vib=math.sin(t*46)*rop
        sx,sy=L(X0,.14,res),L(YP,.10,res)
        if spr<.5:
            ben=((L(-93,-6,res),L(86,12,res),L(7,-6,res),4),(L(-93,-6,res),L(86,12,res),L(7,-6,res),4)); zz=L(ZS,.563,res)+hp; ry=(0,L(L(3,-6,oj),L(-3,-9,rop),res),L(0,-16,res)*(.4+.6*rop)); hu=(3*vib*.4,L(L(22,-4,oj),L(2,-12,rop),res),L(-8*(1-oj),-30,rop)*1.)
            b2=sitt(P,f,sx,sy,zz,0,(0,0,0),ry,hu,lock=blunda(L(-48,-70,oj),blink(t,.05)),bryn=((0,0,.016+.020*oj),)*2,blick=(L(-5,0,oj)-8*rop,L(-12,2,oj)),ben=ben)
        else:
            c=gå*2.3; språng_=1; from by import språng
            språng(P,f,c,.14+2.3*gå**1.35,.10-.62*st(gå,0,.7),vrid=-10,k=min(1,gå*4+.4),huv=(0,4,0),lock=-68,bryn=((-8,0,.022),(8,0,.022))); b2=ryggbas((.14+2.3*gå**1.35,.10-.62*st(gå,0,.7),.563),(0,0,-10),(0,12,0),(0,6,0))
        P.vind(f,t,0); P.visa(f,'liten' if t<.10 else 'oj' if t<.72 else 'glad' if t<1.42 else 'oj'); stäng(P,f,blink(t,.05))
        # mobilen: sänks, följer med i handen, trattar med den andra
        m0=Vector((X0+.235,YP-.035,ZS+.340)); m1=Vector((sx+.20,sy-.21,zz+.10)) if spr<.5 else b2@Vector((.20,-.24,.16)); mp=m0.lerp(m1,st(t,.16,.42)); q_=QL.slerp((lambda q:-q if q.dot(QL)<0 else q)(kv(4,-10,20)),st(t,.16,.42)); mobilhand(f,b2,mp,q_)
        ned=Vector((sx+.10,sy+.22,zz+.06)) if spr<.5 else b2@Vector((.16,.22,.12)); mun_=b2@Vector((.225,.085,.485)); hak=b2@Vector((.17,.12,.40)); arm(P,f,b2,'v',1,ned.lerp(hak,oj*(1-res)).lerp(mun_,rop),(-.3,1.,-.45)); nyckel(P.H['v'],f,rot=(0,0,0))
        # Göran kommer in från vänster med brickan, tvärnitar, släpper den i soffan och springer efter
        inn=min(1,max(0,(t-.92)/.52)); fr=1-(1-inn)**2; gx,gy=L(.10,.30,fr),L(-2.1,-.56,fr); g2=max(0,t-1.74); hopp=.08*max(0,math.sin(math.pi*(t-1.46)/.22)) if 1.46<t<1.68 else 0
        if g2<=0:
            gång_=1-st(t,1.34,1.48); vr=L(78,14,st(t,1.34,1.52)); 
            if gång_>.05: from by import språng; språng(G,f,(t-.92)*2.2,gx,gy,vrid=vr,k=.75*gång_+.1,lut=6,huv=(0,2,0),lock=-64,bryn=((0,0,.016),)*2); b1=ryggbas((gx,gy,.563),(0,0,vr),(0,6,0),(0,3,0))
            else: b1=pose(G,f,gx,gy,vr,ben=(6,6),hopp=hopp,rygg=(0,-3,0),huv=(0,-2,24*(1-st(t,1.62,1.74))-10*st(t,1.62,1.74)),lock=-72,bryn=((0,0,.034),)*2,axel=((0,0,0),)*2); b1=M((gx,gy,0),(0,0,math.radians(vr)))@b1
            for q,sd in (('v',1),('h',-1)): arm(G,f,b1,q,sd,b1@Vector((.235,sd*.15,.215)),(-.3,1.,-.4))
            R_=M((gx,gy,0),(0,0,math.radians(vr))).inverted()@b1; bp=R_@Vector((.27,0,.255)); z_=(G.rot.location.z); nyckel(BR,f,loc=(bp.x,bp.y,bp.z-z_),rot=(0,0,0),skala=1.)
        else:
            from by import språng; språng(G,f,g2*2.3+.3,gx+2.4*g2**1.25,gy-.10*g2,vrid=-4,k=min(1,g2*4+.4),huv=(0,4,0),lock=-68,bryn=((-8,0,.022),(8,0,.022))); u=min(1,g2/.45); wp=Vector((gx,gy,0)).lerp(Vector((.02,-.62,0)),u); GX,GY=gx+2.4*g2**1.25,gy-.10*g2; lv=M((GX,GY,.563),(0,0,math.radians(-4))).inverted()@Vector((L(gx+.27,X0+.06,u),L(gy+.04,-.28,u),L(.82,.315,u)+.24*math.sin(math.pi*u))); nyckel(BR,f,loc=lv,rot=(0,0,-6.28*u+math.radians(4)))
        G.visa(f,'glad' if t<1.42 or t>1.95 else 'liten'); G.slut(f,0); stäng(G,f,0); G.vind(f,t*.6,.5,40*(1-min(1,g2*3))); nyckel(HT,f,rot=(math.radians(-9+4*math.sin(t*13)),math.radians(-10),0))
        z2=st(t,.12,.95); D_x=3.08-.30*z2+.34*st(t,.95,1.5); kamhåll(f,Vector((D_x,.0+.0*z2,1.0)),Vector((0,-.10*st(t,.9,1.3),L(1.15,1.13,z2)))); k.data.dof.focus_distance=D_x-.05; k.data.dof.keyframe_insert('focus_distance',frame=f)
if __name__=='__main__': linjär(); s.frame_start,s.frame_end=1,N; kamut(k,N,f'kam-{SC}.json') if sys.argv[1]=='film' or len(sys.argv)>3 else None; png(s,sys.argv[2],range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')],SC)
