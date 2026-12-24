"""Produktbilderna för födelsetavlan med linjeteckningen (2000x2000)."""
import sys; sys.path.insert(0,'/home/claude/kemi-shop')
import numpy as np, cv2
from PIL import Image
import mockup as m
B="/home/claude/fodelse-nytt/bilder/"; UT="/home/claude/fodelse-nytt/produkt/"
import os; os.makedirs(UT, exist_ok=True)
m.FRAMES["vit"]=dict(base=(242,240,236), contrast=0.22)
S=2000
o=lambda f: Image.open(B+f+".jpg").convert("RGB")
def spara(bg, namn): Image.fromarray(np.clip(bg,0,255).astype(np.uint8)).save(UT+namn+".jpg", quality=91)
def ram(poster, kind, namn, fill=0.8, fw=0.021):
    f=m.framed(poster, kind, fw); sc=fill*S/max(f.size)
    f=f.resize((round(f.width*sc), round(f.height*sc)), Image.LANCZOS)
    bg=m.wall((S,S)); spara(m.place_with_shadow(bg, f, (S-f.width)//2, int((S-f.height)/2-S*0.012)), namn)
def ark(files, cols, namn, gap=84, margin=128, bgc=(240,234,224)):
    ims=[o(f) for f in files]; rows=(len(ims)+cols-1)//cols; ar=ims[0].width/ims[0].height
    cw=min((S-2*margin-(cols-1)*gap)/cols, ((S-2*margin-(rows-1)*gap)/rows)*ar); ch=cw/ar
    x0=(S-(cols*cw+(cols-1)*gap))/2; y0=(S-(rows*ch+(rows-1)*gap))/2
    bg=m.wall((S,S),bgc,bgc)
    for i,im in enumerate(ims):
        r,c=divmod(i,cols); im=im.resize((round(cw),round(ch)),Image.LANCZOS)
        bg=m.place_with_shadow(bg, im, round(x0+c*(cw+gap)), round(y0+r*(ch+gap)), soft=0.7)
    spara(bg, namn)
if __name__=="__main__":
    ram(o("huvud"),"ek","fodelsetavla-skala-1-1-linje")
    ark(["s1","s2","s3","s4","s5","s6"],3,"fodelsetavla-skala-1-1-stilar")
    ram(o("tvilling"),"vit","fodelsetavla-skala-1-1-tvillingar")
    ark(["p1","p2","p3","p4"],2,"fodelsetavla-skala-1-1-stallningar",gap=90,margin=120)
    ram(o("akvarell"),"ek","fodelsetavla-skala-1-1-akvarell")
    ram(o("liggande"),"vit","fodelsetavla-skala-1-1-liggande",fill=0.84)
