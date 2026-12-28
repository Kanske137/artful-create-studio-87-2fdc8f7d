"""Väggscener till filmernas slut (1,5x av 1080x1920). Skriver bild + tavlans ruta."""
import sys, json, numpy as np, cv2
sys.path.insert(0,'/home/claude/insta')
import vaggar as v, mockup as m
from PIL import Image
K=1.5; W,H=1620,2880
def scen(fil, farg, bild, ram, bredd, cx, cy, fw=0.034, extra=None):
    v.W, v.H = W, H
    bg = v.vagg(farg, 5)
    p = Image.open(bild).convert('RGB') if isinstance(bild,str) else bild
    pw = bredd*K; s = pw/p.width; p = p.resize((round(p.width*s), round(p.height*s)), Image.LANCZOS)
    f = m.framed(p, ram, fw); kant = (f.width-p.width)//2
    x = round(cx*K - f.width/2); y = round(cy*K - f.height/2)
    for (dx,dy,s1,a) in [(34,40,44,.20),(6,8,10,.20)]:
        mask = np.zeros((H,W),np.float32); mask[max(0,y+dy):min(H,y+f.height+dy//2), max(0,x+dx):min(W,x+f.width+dx)] = 1
        bg = bg*(1-a*cv2.GaussianBlur(mask,(0,0),s1))[...,None]
    bg[y:y+f.height, x:x+f.width] = np.asarray(f,np.float32)
    if extra: bg = extra(bg)
    Image.fromarray(np.clip(bg,0,255).astype(np.uint8)).save(f'art/{fil}.jpg', quality=94)
    return dict(x=(x+kant)/K, y=(y+kant)/K, w=p.width/K, h=p.height/K)
if __name__=='__main__':
    B='/home/claude/'; ut={}
    ut['v-stad']=scen('v-stad','#DCE4E6',B+'platser-shop/img/orebro-tavla-stil-akvarell.jpg','ek',700,540,1060)
    ut['v-natt']=scen('v-natt','#5C6B8C','art/p-nyar.jpg','svart',680,540,1050)
    ut['v-tradgard']=scen('v-tradgard','#F0DDD0',B+'blommor-shop/img/fodelseblommor-stil-rad-med-namn.jpg','ek',720,540,1040)
    ut['v-barn']=scen('v-barn','#E6DCCF',B+'insta/ny/huvud.jpg','ek',690,540,1040)
    ut['v-hander']=scen('v-hander','#C9D2D6',B+'insta/ny/hander.jpg','svart',690,540,1050)
    json.dump(ut,open('art/vaggar.json','w'),indent=1); print(ut)
