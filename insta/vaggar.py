"""Slutbilder: inramade tavlor på en färgad vägg, 1080x1350 (texten läggs på i HTML)."""
import sys; sys.path.insert(0, "/home/claude/kemi-shop")
import numpy as np, cv2
from PIL import Image
import mockup as m
m.FRAMES["vit"] = dict(base=(242, 240, 236), contrast=0.22)
W, H = 1080, 1350
def hexf(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def vagg(farg, seed=3):
    a = np.array(hexf(farg), np.float32); bg = m.wall((W, H), tuple(np.minimum(255, a*1.012)), tuple(a*0.975)).astype(np.float32)
    rng = np.random.default_rng(seed); n2 = cv2.GaussianBlur(rng.normal(0,1,(H//8,W//8)).astype(np.float32),(0,0),6); n2 = cv2.resize(n2/np.abs(n2).max(),(W,H))
    n = cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.1)
    bg *= (1+0.004*n+0.010*n2)[...,None]
    mask = np.zeros((H,W),np.uint8)
    for k in range(2):
        x = -260+k*560; cv2.fillConvexPoly(mask, np.array([[x,-40],[x+430,-40],[x+1000,1400],[x+570,1400]],np.int32),255)
    ljus = cv2.GaussianBlur(mask.astype(np.float32)/255,(0,0),46)
    return np.clip(bg*(1+0.028*ljus)[...,None],0,255)
def hang(bg, bild, ram, hojd, cx, topp):
    f = m.framed(bild, ram, 0.034); s = hojd/f.height; f = f.resize((round(f.width*s), round(hojd)), Image.LANCZOS)
    x = int(cx-f.width/2)
    mask = np.zeros((H,W),np.float32); mask[max(0,topp+26):min(H,topp+f.height+16), max(0,x+22):min(W,x+f.width+24)] = 1
    bg = bg*(1-0.20*cv2.GaussianBlur(mask,(0,0),26))[...,None]
    t = np.zeros((H,W),np.float32); t[topp+4:min(H,topp+f.height+5), max(0,x+4):min(W,x+f.width+6)] = 1
    bg = bg*(1-0.20*cv2.GaussianBlur(t,(0,0),6))[...,None]
    a = np.asarray(f,np.float32); y1=min(H,topp+f.height); x0=max(0,x); x1=min(W,x+f.width)
    bg[topp:y1, x0:x1] = a[:y1-topp, x0-x:x1-x]; return bg
def spara(bg, p): Image.fromarray(np.clip(bg,0,255).astype(np.uint8)).save(p, quality=93)
B='/home/claude/'
P = dict(bukett=B+'blommor-shop/img/fodelseblommor-stil-buketten.jpg', landskap=B+'bilder-wt/landskap/landskapsblommor-tavla-stil-tva-landskap.jpg', kemi=B+'molekyl-shop/img/molekyltavla-stil-vi-tva.jpg', hjarta=B+'bilder-wt/anatomi/anatomisk-plansch-stil-akta-farger.jpg', faglar=B+'bilder-wt/fagel/fagelplansch-stil-faglarna-vid-vart-hus.jpg', natt=B+'insta/art/p-natt.jpg')
L = lambda k: Image.open(P[k]).convert('RGB')
if __name__ == '__main__':
    for fil, farg, k, ram in [('02-13','#F3D9CD','bukett','ek'),('04-6','#C9DBE6','landskap','vit'),('08-7','#E9B9B4','kemi','vit'),('09-3','#EFD3C9','hjarta','svart'),('11-6','#EFC457','faglar','vit')]:
        im = L(k); h = 880; spara(hang(vagg(farg), im, ram, h, 540, 400), f'art/{fil}.jpg')
    # tre sätt
    for fil, farg, k, ram in [('12-1','#D5DCE8','natt','svart'),('12-2','#EBCFCB','kemi','vit'),('12-3','#D9E4D4','landskap','ek')]:
        spara(hang(vagg(farg), L(k), ram, 900, 540, 385), f'art/{fil}.jpg')
    bg = vagg('#E8DDCB')
    # hylla
    y = 1060
    mask = np.zeros((H,W),np.float32); mask[y+30:y+96, 40:W-30]=1; bg = bg*(1-0.26*cv2.GaussianBlur(mask,(0,0),20))[...,None]
    for k, ram, cx in [('natt','svart',193),('kemi','vit',540),('landskap','ek',887)]:
        bg = hang(bg, L(k), ram, 432, cx, y-432)
    top = m.wood(W+40, 16, (222,201,168), 11, .8)[:, :W]*1.06; fram = m.wood(W+40, 34, (222,201,168), 12, 1.)[:, :W]*.93; fram[-3:]*=.86
    bg[y:y+16] = np.clip(top,0,255); bg[y+16:y+50] = np.clip(fram,0,255)
    spara(bg, 'art/12-0.jpg')
