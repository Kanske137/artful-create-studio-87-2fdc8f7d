from par import *
class Tavla2(Tavla):
    """stjärnhimmelstavlan i svart ram, med eller utan presentrosett"""
    def __init__(s,fil,far=None,ram='#17181C',r=.020,glöd=.10):
        s.rot=nod('tavla',far); T=s.rot; TW,TH=s.BW,s.BH; m=bildmat('stjärntavla',fil,.55,.2,glöd); obj('bild',[(0,-TW/2,-TH/2),(0,TW/2,-TH/2),(0,TW/2,TH/2),(0,-TW/2,TH/2)],[(0,1,2,3)],m,T,(.004,0,0),uv=[(0,0),(1,0),(1,1),(0,1)],slät=False); EK=mat('ram'+ram,ram,.35,coat=.3)
        for sd in (-1,1): obj('li',*låda(.030,r,TH+2*r,.003,2),EK,T,(0,sd*(TW/2+r/2),0),slät=False); obj('li2',*låda(.030,TW,r,.003,2),EK,T,(0,0,sd*(TH/2+r/2)),slät=False)
        obj('bak',*låda(.006,TW,TH,0),EK,T,(-.006,0,0),slät=False)
    def rosett(s):
        """band runt övre högra hörnet med rosett"""
        FL=mat('band2','#FC4C02',.38,coat=.35); B=nod('rosett',s.rot,(.026,.232,.322)); B.rotation_euler=(math.radians(-45),0,0)
        obj('bd',*låda(.004,.215,.022,.001,1),FL,B,(-.006,0,0),slät=False)
        for sd in (1,-1):
            pts=[(0,0,0),(.022,sd*.030,.016),(.030,sd*.062,.020),(.018,sd*.074,.002),(.012,sd*.058,-.012),(.004,sd*.026,-.006),(0,0,0)]
            from scipy.interpolate import CubicSpline
            c=CubicSpline(range(len(pts)),np.array(pts)); P_=[c(u) for u in np.linspace(0,len(pts)-1,30)]; V=[tuple(p+np.array((0,0,d))*(.45+.55*min(1,abs(p[1])/.045))) for p in P_ for d in (-.017,.017)]; o=obj('ögla',V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(29)],FL,B); so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.003
            V=[(.004,sd*.006,-.004),(.004,sd*.022,-.004),(.010,sd*.046,-.066),(.010,sd*.022,-.074),(.012,sd*.036,-.060)]; o=obj('svans',V,[(0,1,2,4),(0,4,3)],FL,B,slät=False); so=o.modifiers.new('t','SOLIDIFY'); so.thickness=.003
        obj('knut',*klot(.014,.016,.016,18,12,2.6),FL,B,(.012,0,0))
