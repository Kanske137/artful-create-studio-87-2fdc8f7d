"""Räknar ut var tavlorna hamnar i varje bild, för skarp.py. python horn.py e|f|g"""
import sys, os, json; Q=sys.argv[1]; sys.argv=['horn']; os.environ.setdefault('W','720'); os.environ.setdefault('H','1280')
if Q=='e': os.environ['SCEN']='e'; from hem import *; T={'fodelse':TF,'namn':TN}
if Q=='f': from dopet import *; T={'fodelse':TF}
if Q=='g': from barnrum import *; T={'fodelse':TF,'namn':TN}
from bpy_extras.object_utils import world_to_camera_view as w2c
linjär(); 
for o in bpy.data.objects:   # tunga former behövs inte för hörnen
    for m in o.modifiers: m.show_viewport=False
ut={}
def h(t,q): s.frame_set(math.floor(q),subframe=q-math.floor(q)); bpy.context.view_layer.update(); return [(c.x*1080,(1-c.y)*1920) for c in (w2c(s,k,p) for p in t.hörn())]
for f in range(1,N+1): ut[f]={n:[h(t,f-.21),h(t,f+.21)] for n,t in T.items()}
json.dump(ut,open(D_+f'horn-{Q}.json','w')); print('klart',Q,len(ut))
