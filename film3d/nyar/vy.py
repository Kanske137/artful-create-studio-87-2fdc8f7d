"""Petras egen vy: hon bläddrar i mobilen, och bakom den smiter hunden ut genom dörren och katten efter."""
from rummet import *
ND=json.load(open(N_+'mobil.json'))['ND']; N=ND; s=scen(W,H,FPS,SPP,blur=.38); himmel(s,[(-1,'#4A3A34'),(0,'#8A7F7C'),(1,'#6F7C92')],.5); s.render.film_transparent=True; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.compression=30
XD=-2.75; DÖ=(-.16,.52,0.,1.36); vägg(XD,[DÖ]); golv(XD,1.4); list_(XD,[(-6,DÖ[0]-.03),(DÖ[1]+.03,6)]); CR=mat('karm','#F6EAD6',.55,coat=.2); karm(XD,DÖ,CR,.07,.16)
# dörrbladet, öppnas utåt
DL=nod('dörr',None,(XD-.06,DÖ[1]-.01,0)); b=DÖ[1]-DÖ[0]-.03; DM=mat('dörrblad','#E2603A',.5,coat=.3); obj('db',*låda(.045,b,1.33,.008,2),DM,DL,(0,-b/2,.675),slät=False)
for z,h in ((.36,.46),(.95,.50)): obj('df',*låda(.055,b-.20,h,.02,3),mat('dörrblad2','#C94F2C',.5,coat=.3),DL,(0,-b/2,z),slät=False)
obj('dh',*klot(.022,.030,.022,14,10),mat('mässing','#C9994A',.35,metall=.6),DL,(.05,-b+.07,.66))
# utanför: snö, gran och lykta
SN=mat('snö','#EEF3FF',.75,sss=.12,sssk=.05); V=[(x,y,-.03+.05*math.sin(x*2+y)*.4+.25*max(0,-x-5.2)*.12) for x in np.linspace(-9,XD-.02,22) for y in np.linspace(-4,4,26)]; obj('utesnö',V,[(i*26+j,(i+1)*26+j,(i+1)*26+j+1,i*26+j+1) for i in range(21) for j in range(25)],SN)
for gx,gy,h in ((-7.4,1.25,2.3),(-8.4,-1.0,2.5)):
    for k in range(5): obj('gran',*ringar([((gx,gy,h*(.12+.16*k)),h*(.30-.05*k),h*(.30-.05*k),2),((gx,gy,h*(.44+.15*k)),.02,.02,2)],16),mat('gran1','#1F5A44',.85)); obj('gsn',*ringar([((gx,gy,h*(.27+.16*k)),h*(.205-.036*k),h*(.205-.036*k),2),((gx,gy,h*(.455+.15*k)),.02,.02,2)],16),SN)
ljus(s,'AREA','ute',70,'#9DB6FF',(-4.4,-.8,2.6),(-4.0,.2,0),storlek=1.6); ljus(s,'POINT','lykta',34,'#FFC274',(-4.3,.95,1.5)).data.shadow_soft_size=.1
# inne: klädkrokar, almanacka, girland, ballonger, matta
import subprocess; subprocess.run(['node','-e',"const {createCanvas,GlobalFonts}=require('/home/claude/insta/node_modules/@napi-rs/canvas');GlobalFonts.registerFromPath('/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf','P');const c=createCanvas(600,760),x=c.getContext('2d');x.fillStyle='#FFFDF7';x.fillRect(0,0,600,760);x.fillStyle='#FC4C02';x.fillRect(0,0,600,190);x.fillStyle='#fff';x.font='84px P';x.textAlign='center';x.fillText('DECEMBER',300,125);x.fillStyle='#16213E';x.font='330px P';x.fillText('31',300,545);x.font='110px P';x.fillText('2026',300,695);require('fs').writeFileSync('/home/claude/film3d/nyar/tyg/almanacka.png',c.toBuffer('image/png'))"],check=True)
def tavlabit(fil,y,z,w,h,rx=0): obj('alm',[(XD+.022,y-w/2,z-h/2),(XD+.022,y+w/2,z-h/2),(XD+.022,y+w/2,z+h/2),(XD+.022,y-w/2,z+h/2)],[(0,1,2,3)],bildmat('alm'+fil,N_+'tyg/'+fil+'.png',.7,.2),uv=[(0,0),(1,0),(1,1),(0,1)],slät=False); obj('almb',*låda(.02,w+.012,h+.012,.002,1),mat('vit','#FFF8EC'),None,(XD+.010,y,z),slät=False)
tavlabit('almanacka',-.50,.93,.30,.38); girland((XD+.05,-1.15,1.72),(XD+.05,.18,1.72),.12,XD); girland((XD+.05,.18,1.72),(XD+.05,1.35,1.72),.12,XD); ballong((XD+.35,.86,1.22),'#F5B52E'); ballong((XD+.42,1.06,1.02),'#FC4C02',.9); ballong((XD+.30,.72,.96),'#FFF3DC',.85)
matta(-1.55,.05,.62,.82,'#F3DFC2','#E2603A')
R=nod('grepprot',None); MB=Mobil(R,glöd=.92); grepp(R,1); PE=pekare(R); utr=lambda q:1-(1-min(1,max(0,q)))**3
TIP=[(1,250,760,1.2),(4,252,742,0),(11,262,500,0),(13,268,470,1),(24,262,700,1.4),(30,250,775,1),(32,250,765,0),(39,262,510,0),(42,270,470,1.2),(50,300,640,2.2),(N+2,320,700,2.6)]
def topp(f):
    if f<=TIP[0][0]: return TIP[0][1:]
    for a,b in zip(TIP,TIP[1:]):
        if a[0]<=f<=b[0]: u=(f-a[0])/(b[0]-a[0]); e=.5*u+.5*u*u*(3-2*u); return [a[i]*(1-e)+b[i]*e for i in (1,2,3)]
    return TIP[-1][1:]
D=Hund(); K=Katt(); D.klä(False); K.klä(False); DU,KU=XD-.95,XD-.75; k=kamera(s,31.5,f=3.2); k.data.clip_start=.01
for f in range(0,N+2):
    t=(f-1)/FPS; x,y,l=topp(f); Y=(x/390-.5)*MB.sw; Z=(.5-y/865)*MB.sh; ut=max(0,l-1); ytan=1-min(1,l)
    nyckel(PE,f,loc=(MB.BD/2+.0004+.0125*min(1,l)+.012*ut,Y+.012*min(1,l)*.4+.030*ut,Z-.006*min(1,l)-.040*ut),rot=(math.radians(-10*(x/390-.5)+6*ut),math.radians(3*min(1,l)),math.radians(-4*min(1,l))))
    ner=st(f,44,58); v=math.radians(-37-9*ner); d=.335; p=Vector((-d*math.cos(-v),.004,1.0-d*math.sin(-v)-.13*ner)); nyckel(R,f,loc=(p.x+.0014*math.sin(t*2.1),p.y+.0018*math.sin(t*1.5),p.z+.002*math.sin(t*2.2)),rot=(math.radians(.8*math.sin(t*1.7)),v-math.radians(.6*ytan),math.radians(1.2*math.sin(t*1.2)-4*ner)))
    # hunden smyger ut, stannar till i dörren och kikar bakåt, katten hack i häl
    ki=st(f,20,24)*(1-st(f,29,32)); a=st(f,-8,20); ut_=st(f,30,60)**1.5; hx=-1.30+(XD+.42+1.30)*a-2.6*ut_; hy=.92-.74*a-.9*max(0,ut_-.35)**1.4; hv=180+math.degrees(math.atan2(.74*(1-a),1.0))+28*st(ut_,.30,.6); gå=(1.05*a+2.6*ut_)*1.9; smyg(D,f,gå,hx,hy,hv,k=1.,huv=(0,2,66*ki),lock=(-60-4*ki),blick=(14*ki,0),svans=(26*math.sin(t*17),34,8),käke=4+12*ki)
    b_=st(f,10,42); u2=st(f,38,66)**1.4; kx=-1.0+(XD+.10+1.0)*b_-2.1*u2; ky=-.80+.98*b_**.9-.8*max(0,u2-.4)**1.3; kv=180-math.degrees(math.atan2(.70*(1-b_),1.0))+24*st(u2,.35,.7); smyg(K,f,(1.75*b_+2.1*u2)*3.1,kx,ky,kv,k=1.,huv=(0,4,-44*st(f,30,33)*(1-st(f,38,41))),lock=-60,svans=(10*math.sin(t*6),66,-10+6*math.sin(t*5)),käke=2)
    dö=st(f,-4,14)*62+6*math.sin(t*5)*(1-st(f,40,50)); nyckel(DL,f,rot=(0,0,-math.radians(dö+22)))
    # skärpan flyttas från mobilen till djuren
    r=st(f,25,36); C=Vector((0,.004*math.sin(t*1.3),1.0)); sikta(k,C,C+Vector((-math.cos(math.radians(-17+5*ner)),-.02+.05*ner,math.sin(math.radians(-17+5*ner)))),f); k.data.dof.focus_distance=.335*(1-r)+2.35*r; k.data.dof.keyframe_insert('focus_distance',frame=f)
    k.data.dof.aperture_fstop=5.6; k.data.dof.keyframe_insert('aperture_fstop',frame=f)
ljus(s,'AREA','nyckel',44,'#FFE9CC',(.7,-1.5,2.4),(-1.6,0,.4),storlek=1.4); ljus(s,'AREA','fyll',20,'#DCE4FF',(.4,1.8,1.8),(-1.6,0,.6),storlek=1.6); ljus(s,'AREA','nära',1.3,'#FFF3E4',(.10,-.28,1.22),(-.27,0,.8),storlek=.35); ljus(s,'POINT','lampa',10,'#FFC274',(-1.9,-1.15,1.35)).data.shadow_soft_size=.1
if __name__=='__main__':
    linjär(); s.frame_start,s.frame_end=1,N; kamut(k,N,'kam-v.json') if sys.argv[1]=='film' else None; b=range(1,N+1) if sys.argv[1]=='film' else [int(q) for q in sys.argv[1].split(',')]
    for f in b: MB.visa(N_+f'skarm/s{f}.jpg'); png(s,sys.argv[2],[f],'v')
