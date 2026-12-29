"""Vardagsrummet, ett år senare. SCEN=d: Göran ger tavlan till Petra. SCEN=e: tavlan hänger över soffan, de sitter hand i hand, kameran åker in i tavlans himmel."""
from par import *
import json; from scipy.optimize import least_squares; from bpy_extras.object_utils import world_to_camera_view as w2c
SC=os.environ.get('SCEN','d'); N={'d':132,'e':122}[SC]; XW=-1.12
s=scen(W,H,FPS,SPP,blur=.42); himmel(s,[(-1,'#4A3A34'),(0,'#8A7F7C'),(1,'#6F7C92')],.5)
rum('#2F7072',golv='#C98F5E',list_='#F3E9DA',xw=XW,fog='#A06C3F'); matta(.02,0,.70,1.02,'#F3DFC2','#E2603A')
# ---------- soffan
SO=nod('soffa',None,(XW+.07,0,0)); SM=mat('soffa','#EFAE3C',.92); SM2=mat('soffa2','#E39C2C',.92); BE=mat('sben','#5B3A26',.5)
obj('sbas',*låda(.56,1.34,.13,.035,4),SM2,SO,(.30,0,.125)); 
for sd in (-1,1): obj('sits',*låda(.50,.575,.105,.045,5),SM,SO,(.34,sd*.292,.222)); obj('rygg',*låda(.15,.590,.44,.060,6),SM,SO,(.095,sd*.298,.465),(0,math.radians(-7),0)); obj('arm',*låda(.60,.145,.37,.060,6),SM,SO,(.31,sd*.670,.215))
for a in (.08,.54):
    for b in (-.62,.62): obj('sb',*ringar([((0,0,0),.012,.012,2),((0,0,.07),.020,.020,2)],14),BE,SO,(a,b,0))
def kudde(y,x,z,rot,färg,k=.17): V,F=klot(.055,k,k,24,16,3.2); obj('kudde',V,F,mat('ku'+färg,färg,.95),SO,(x,y,z),rot)
kudde(-.475,.235,.405,(.15,-.32,.10),'#E2603A'); kudde(.480,.235,.405,(-.2,-.32,-.10),'#F6EAD6')
# ---------- lampa till vänster, växt till höger
LA=nod('lampa',None,(XW+.20,-.93,0)); MS=mat('mässing','#C9994A',.35,metall=.6); obj('lf',*ringar([((0,0,0),.11,.11,2),((0,0,.018),.11,.11,2),((0,0,.024),.014,.014,2),((0,0,1.22),.010,.010,2)],28),MS,LA); obj('ls',*ringar([((0,0,1.14),.170,.170,2),((0,0,1.40),.115,.115,2)],40,False),mat('lskärm','#FFE3B4',.8,glöd=1.5),LA); lp=ljus(s,'POINT','lampljus',9.,'#FFC274',(XW+.20,-.93,1.30)); lp.data.shadow_soft_size=.09
växt((XW+.24,.99,0),1.12,kruka='#F6EAD6',seed=3)
# ---------- ljuset
ljus(s,'AREA','nyckel',68,'#FFF0E0',(2.7,-1.7,2.3),(0,0,.8),storlek=1.5); ljus(s,'AREA','fyll',30,'#DCE4FF',(2.5,2.2,1.4),(0,0,.8),storlek=1.9); ljus(s,'AREA','kant',15,'#FFC999',(-.75,.9,2.2),(0,0,1.0),storlek=.7)
# ---------- tavlan
import dop_tavla; T=dop_tavla.Tavla2(S_+'tavlor/tavla-3d.png',ram='#17181C'); HU=mat('hud','#F3B28A'); GY=.25+.020+.022; GZ=-.045
G=GöranFin('#FFF6E8','#FFF6E8',fluga=True); P=Petra(); pussmun(P); LD=42.; k=kamera(s,LD,f=8.); ut={}; WP,CY=1400.,620.
def hörn(f): s.frame_set(int(f),subframe=f-int(f)); bpy.context.view_layer.update(); return [(c.x*1080,(1-c.y)*1920) for c in (w2c(s,k,p) for p in T.hörn())]
def framför(F,wp=WP,cy=CY):
    """avstånd och höjdskillnad från tavlans mitt så att tavlan blir wp pixlar bred med stjärncirkelns mitt på höjden cy"""
    d=F*.50/wp; m=cy+(.5-.3225)*1.4*wp; return d,(m-960)*d/F
def fist(F,q,f,på): nyckel(F.H[q],f,skala=1. if på else .0001)
if SC=='d':
    for sd in (-1,1):
        obj('handfl',*klot(.036,.030,.054,24,16,2.3),HU,T.rot,(-.012,sd*GY,GZ))
        for i in range(4): z=GZ+.036-i*.0245; kf=1-.06*abs(i-1.2); obj('fing',*rör([(-.010,sd*(GY+.010),z),(.018,sd*(GY+.008),z),(.031,sd*(GY-.014),z),(.0315,sd*(GY-.046*kf),z)],[.0125,.0130,.0125,.0118],14),HU,T.rot)
    T.rosett()
    # bordet med årsdagstårtan: ett ljus
    BO=nod('bord',None,(-.22,.80,0)); BM=mat('bord','#F6EAD6',.5,coat=.2); obj('bs',*ringar([((0,0,.40),.19,.19,2),((0,0,.41),.20,.20,2),((0,0,.425),.20,.20,2),((0,0,.432),.19,.19,2)],44),BM,BO); obj('bb',*ringar([((0,0,0),.12,.12,2),((0,0,.014),.12,.12,2),((0,0,.02),.018,.018,2),((0,0,.41),.018,.018,2)],28),BM,BO)
    GR=mat('grädde','#FFF3E6',.6,sss=.1); RS=mat('trosa','#F0705F',.6); obj('fat',*ringar([((0,0,.434),.12,.12,2),((0,0,.442),.135,.135,2),((0,0,.446),.13,.13,2)],36),mat('fat','#FFC233',.4,coat=.4),BO); obj('tb',*ringar([((0,0,.446),.095,.095,2),((0,0,.525),.095,.095,2),((0,0,.533),.086,.086,2)],40),GR,BO)
    for i in range(12): a=2*math.pi*i/12; obj('tk',*klot(.014,.014,.013,12,8),RS if i%2 else GR,BO,(.082*math.cos(a),.082*math.sin(a),.538)); obj('tk',*klot(.012,.012,.011,12,8),GR if i%2 else RS,BO,(.099*math.cos(a),.099*math.sin(a),.452))
    ET=[(0,-.018,.066),(0,.004,.084),(0,.004,.0)]; obj('etta',*rör([(p[0],p[1],p[2]+.540) for p in ET],[.0085]*3,12),mat('etta','#2F6FE0',.4,coat=.4),BO); obj('eld',*klot(.0065,.0065,.016,12,10),mat('eld','#FFC765',.5,glöd=7.),BO,(0,.004,.646))
    GP,PP=-.33,.375; d0,dz0=framför(LD/36*1920); TX,TZ=.215,.655; T0=Vector((TX,GP,TZ)); C0=Vector((TX+.004+d0,GP,TZ+dz0))
    # kinden: hennes mun möter hans kind
    g=lambda a,k:tuple(math.radians(q)*k for q in a)
    def huvud(y0,rygg,huv,z0=.562): return ryggbas((0,y0,z0),(0,0,0),(0,0,0),rygg)@M((.012,0,.40),g(huv,.4))@M((.01,0,.035),g(huv,.6))@M((0,0,.165),(0,0,0))
    GPK,GRY,GHU=-.255,(-7,0,4),(-5,-3,-6); kind=huvud(GPK,GRY,GHU)@Vector((ytx(.120,-.045)+.004,.128,-.050)); PRY,PHY,PHR=-26,-52,-12
    lös=least_squares(lambda p:(lambda m:[m.x-kind.x,m.y-kind.y,m.z-kind.z])(huvud(PP-.07,(p[0],p[1],PRY),(PHR,p[2],PHY))@Vector((.172,0,-.100))),[12,2,0],bounds=([-5,-25,-25],[30,30,25]),diff_step=.02,x_scale=5.); print('kind',lös.x.round(1),lös.cost)
    for f in range(0,N+2):
        t=(f-1)/FPS; kik=st(t,.55,.95); ge=st(t,1.72,2.22); ta=st(t,2.22,2.36); hem=st(t,2.36,2.86); se=st(t,2.55,2.85)*(1-st(t,3.42,3.62)); lyckl=st(t,3.0,3.15); nära=st(t,3.62,4.06); ut_=st(t,5.0,5.3); st1=math.exp(-(t-2.86)*7)*math.sin((t-2.86)*20) if t>2.86 else 0; t0=2.36
        studs=max(0,math.sin(math.pi*(t-3.02)/.30)) if 3.02<t<3.32 else 0; bou=.012*math.sin((t-.9)*13)*st(t,.9,1.0)*(1-st(t,1.65,1.75)); L=lambda a,b,u:a+(b-a)*u
        # tavlan: Göran håller, sträcker fram, Petra tar emot och drar den till sig
        tl=T0.lerp(Vector((TX+.055,(GP+PP)/2-.01,TZ+.035)),ge).lerp(Vector((TX+.005+.02*nära,PP+.005-.045*nära,TZ-.02-.065*nära)),hem)+Vector((0,0,.05*studs+.010*st1+bou)); tr=(math.radians(-3*math.sin(math.pi*ge)*(1-hem)+2*nära),math.radians(5*se-2*hem),math.radians(10*ge*(1-hem)-4*nära*0)); nyckel(T.rot,f,tr,tl); TM=M(tl,tr)
        # Göran
        gy=L(GP,GPK,nära); blg=max(blink(t,.42,2.0),st(t,4.02,4.12)); glad=st(t,2.5,2.8)
        b1=pose(G,f,0,gy,0,ben=(5+4*math.sin(math.pi*ge)*(1-hem),5+4*math.sin(math.pi*ge)*(1-hem)),rygg=(L(-6*ge*(1-hem),GRY[0],nära),L(3*ge*(1-hem),GRY[1],nära),L(9*kik+6*ge*(1-hem)-0*hem,GRY[2],nära)),huv=(L(4*kik,GHU[0],nära)+1.5*math.sin((t-4.2)*9)*st(t,4.2,4.3)*(1-st(t,5,5.2)),L(-3+2*ge,GHU[1],nära),L(26*kik*(1-ge)+34*ge,GHU[2],nära)),lock=blunda(-62-4*kik*(1-nära),blg),bryn=((0,0,.014+.010*glad),(0,0,.014+.010*glad)),blick=(L(12*kik,0,nära),0),axel=((0,0,0),)*2); G.slut(f,blg); stäng(G,f,blg); stäng(P,f,max(blink(t,1.62),st(t,3.92,4.04)*(1-st(t,4.95,5.05)))); G.vind(f,t*.22,.2,46); G.visa(f,'liten' if t<.60 or t>4.02 else 'glad'); b1=Matrix.Translation((0,gy,0))@b1
        for kk in G.kind: nyckel(kk,f,skala=1+.35*st(t,4.05,4.3))
        for q,sd in (('v',1),('h',-1)):
            gr=TM@Vector((-.030,sd*(GY+.012),GZ-.012)); fri=Vector((.13,gy+sd*(.235 if sd<0 else .215),.545)).lerp(Vector((.165,gy+sd*.038,.835+.012*math.sin(t*16))),st(t,2.55,2.90)*(1-st(t,3.50,3.82))); släpp=st(t,t0,t0+.34); arm(G,f,b1,q,sd,gr.lerp(fri,släpp)+Vector((.03,0,.05))*math.sin(math.pi*släpp)); fist(G,q,f,t>=t0)
        # Petra
        pb=st(t,.95,1.12); blp=max(blink(t,1.62),st(t,3.92,4.04)*(1-st(t,4.95,5.05))); py=PP-.07*nära; ry=(L(-3*pb*(1-hem),lös.x[0],nära),L(-4*pb*(1-ge)+3*ge*(1-hem)+4*se,lös.x[1],nära),L(-24+16*hem,PRY,nära)); hu=(L(3*pb,PHR,nära),L(-2+22*se-4*pb*(1-ge),lös.x[2],nära),L(-34+30*se+4*hem,PHY,nära))
        b2=pose(P,f,0,py,0,ben=(5+14*max(0,.5-abs(t-2.98)/.10)*2*(.9<1),5+14*max(0,.5-abs(t-2.98)/.10)*2),hopp=.055*studs,rygg=ry,huv=hu,lock=blunda(-60-7*pb*(1-hem),blp),bryn=((0,0,.012+.022*pb*(1-se)*(1-nära)+.008*se),)*2,blick=(L(-10+10*se,-4,nära),-14*se),axel=((0,0,0),)*2); P.vind(f,t,0); b2=Matrix.Translation((0,py,0))@b2
        P.visa(f,'liten' if t<.96 else 'oj' if t<2.60 else 'glad' if t<3.80 else 'puss' if t<4.98 else 'glad')
        for q,sd in (('v',1),('h',-1)):
            gr=TM@Vector((-.030,sd*(GY+.012),GZ-.012)); vila=Vector((.13,py+sd*.20,.56)); kind_=b2@Vector((.150,sd*.118,.470)); m_=vila.lerp(kind_,pb).lerp(gr,st(t,1.95,t0)); arm(P,f,b2,q,sd,m_,(-.25,1.0,-.45)); fist(P,q,f,t<t0); nyckel(P.H[q],f,rot=(0,math.radians(0),0))
        # kameran: börjar tätt mot tavlan (samma bild som den ritade) och backar till paret
        u=st(t,.02,1.42); v=st(t,1.6,4.6); C=C0.lerp(Vector((3.42,-.02,.98)),u**1.15).lerp(Vector((3.02,.01,.98)),v); Mål=Vector((T0.x+.004,GP,TZ+dz0)).lerp(Vector((0,.02,.80)),u**.85).lerp(Vector((0,.03,.83)),v); sikta(k,C,Mål,f); k.data.dof.focus_distance=max(.5,(C-Mål).length-.16*u); k.data.dof.keyframe_insert('focus_distance',frame=f)
    hk=huvud(GPK,GRY,GHU).translation; f1=1+int(4.08*24); hjärtan([(f1,(.14,hk.y+.12,hk.z+.20),.034,.05,.26,34),(f1+6,(.13,hk.y+.02,hk.z+.22),.022,-.12,.22,30),(f1+11,(.13,hk.y+.22,hk.z+.18),.025,.14,.27,30),(f1+17,(.14,hk.y+.10,hk.z+.22),.030,-.04,.30,30)],glöd=.35)
else:
    T.rot.location=(XW+.022,0,1.645); T.lampa=None; HV=ihopknuten(None); YS=.262; ZS=.352; X0=XW+.07+.265
    for F,q in ((G,'v'),(P,'h')):
        for o in F.H[q].children_recursive: o.hide_render=True
    TIN,TSL=(N-24)/FPS,(N-1)/FPS; LENS=43.; F_=LENS/36*1920; dS,dzS=framför(F_); CS=Vector((XW+.022+.004+dS,0,1.645+dzS)); CA=Vector((3.18,0,.98)); MA=Vector((0,0,1.104))
    for f in range(0,N+2):
        t=(f-1)/FPS; a_=math.sin(t*2.4); titt=st(t,.35,.75); svar=st(t,.70,1.05); ner=st(t,2.25,2.65); blg=blink(t,.55,2.42); blp=blink(t,.86,2.36,3.3); vk=st(t,2.95,3.05)*(1-st(t,3.40,3.50)); ben=((-93,86,7,4),(-93,86,7,4)); benp=((-94,84-6*max(0,math.sin(t*5)),10,4),(-94,84-6*max(0,-math.sin(t*5)),10,4))
        rg=(-3-2*titt*(1-ner)+.6*a_,-9+.5*a_,7*titt*(1-ner)); hg=(3*titt*(1-ner)+5*vk,-4-4*(1-titt),(-4*(1-titt)+48*titt)*(1-ner)); rp=(3+3*svar+.6*a_,-9-.5*a_,-7*svar*(1-ner)); hp=(-3*svar*(1-ner)+9*ner,-4-4*(1-svar),(4*(1-svar)-48*svar)*(1-ner)-6*ner)
        b1=sitt(G,f,X0,-YS,ZS,0,(0,0,0),rg,hg,lock=(blunda(-63,max(blg,vk)),blunda(-63,blg)),bryn=((0,0,.014-.010*vk),(0,0,.014+.012*vk)),blick=(13*titt*(1-ner),0),ben=ben); b2=sitt(P,f,X0,YS,ZS,0,(0,0,0),rp,hp,lock=blunda(-62,blp),bryn=((0,0,.016),)*2,blick=(-13*svar*(1-ner),0),ben=benp)
        G.slut(f,(1. if vk>.5 or blg>.5 else 0.,blg)); stäng(G,f,(max(blg,vk),blg)); stäng(P,f,blp); G.vind(f,t*.22,.2,46); P.vind(f,t,0); G.visa(f,'glad'); P.visa(f,'liten' if t<.9 else 'glad')
        hp_=Vector((X0+.215,0,ZS+.118+.004*a_)); hr=(math.radians(2*a_),math.radians(16),0); nyckel(HV,f,hr,hp_); HM=M(hp_,hr); arm(G,f,b1,'v',1,HM@Vector((-.092,-.047,.0)),(-.55,.55,-.5)); arm(P,f,b2,'h',-1,HM@Vector((-.092,.047,.0)),(-.55,.55,-.5))
        arm(G,f,b1,'h',-1,Vector((X0+.205,-YS-.105,ZS+.098)),(-.35,1.0,-.35)); arm(P,f,b2,'v',1,Vector((X0+.205,YS+.105,ZS+.098)),(-.35,1.0,-.35))
        # sist: rakt in i tavlans himmel, snabbare och snabbare
        w_=min(1,max(0,(t-TIN)/(TSL-TIN)))**2.2; d1=(CA-CS).length+dS; C=CA.lerp(Vector((2.98,0,1.0)),st(t,.0,3.6)); 
        if w_>0: d=(C.x-(XW+.026))*(dS/(C.x-(XW+.026)))**w_; q=(C.x-(XW+.026)-d)/(C.x-(XW+.026)-dS); C=Vector((XW+.026+d,0,C.z+(CS.z-C.z)*q))
        rk=math.atan2(MA.z-C.z,C.x-0)*(1-st(w_,.0,.75)); sikta(k,C,C+Vector((-math.cos(rk),0,math.sin(rk))),f); k.data.lens=LENS; k.data.dof.focus_distance=max(.4,C.x-(-.55)) if w_<=0 else max(.4,(C.x-(-.55))*(1-w_)+dS*w_); k.data.dof.keyframe_insert('focus_distance',frame=f)
linjär()
for f in range(1,N+1): ut[f]=[hörn(f-.21),hörn(f+.21)]
json.dump(ut,open(S_+f'horn-{SC}.json','w')); print('hörn',[tuple(map(round,p)) for p in hörn(1 if SC=='d' else N)])
if __name__=='__main__': kör(s,N,SC)
