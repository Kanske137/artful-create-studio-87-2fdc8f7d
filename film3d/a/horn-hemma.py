# var tavlan sitter i bild i scenen hemma, för den mjuka övergången
from hemma import *
from bpy_extras.object_utils import world_to_camera_view as w2c
ut={}
for f in (*range(10,20),94):
    s.frame_set(f); m=T.matrix_world; ut[f]=[(lambda c:(c.x*1080,(1-c.y)*1920))(w2c(s,k,m@Vector((.004,y*TW/2,z*TH/2)))) for y,z in ((-1,1),(1,1),(1,-1),(-1,-1))]
import json; json.dump(ut,open('/home/claude/film3d/a/horn-hemma.json','w')); print(ut[12])
