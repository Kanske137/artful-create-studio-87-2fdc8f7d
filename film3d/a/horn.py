"""Räknar ut var tavlans fyra hörn hamnar i varje bild, så att tavlan kan läggas på i full skärpa (skarp.py)."""
import sys, json; sys.argv=['horn']; sys.path.insert(0,'/home/claude/film3d/a')
from hemma import *
from bpy_extras.object_utils import world_to_camera_view as pr
ut={}
for f in range(1,N+1):
    L=[]
    for q in (-.2,-.1,0,.1,.2):
        ff=f+q; s.frame_set(int(math.floor(ff)),subframe=ff-math.floor(ff)); M_=T.matrix_world.copy()
        L.append([(p.x*1080,(1-p.y)*1920) for p in (pr(s,k,M_@Vector((.004,y,z))) for y,z in ((-TW/2,TH/2),(TW/2,TH/2),(TW/2,-TH/2),(-TW/2,-TH/2)))])
    ut[f]=L
json.dump(ut,open('/home/claude/film3d/a/horn.json','w')); print('klart',len(ut),ut[94][2])
