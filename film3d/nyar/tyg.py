"""Tygerna: hermelinmanteln till hunden, kappan till katten, tassmärket. Egna mönster."""
from PIL import Image, ImageDraw, ImageFilter; import random, math
rn=random.Random(3); S=1200
# u uppåt i bilden = framkant (halsen), nedåt = släpet
im=Image.new('RGB',(S,S),'#A8361F'); d=ImageDraw.Draw(im)
for i in range(60): x=rn.uniform(0,S); d.line([(x,0),(x+rn.uniform(-60,60),S)],fill=('#B8452B','#96301B')[i%2],width=int(rn.uniform(6,26)))
im=im.filter(ImageFilter.GaussianBlur(9)); d=ImageDraw.Draw(im); B=150
def flik(cx,cy,r): # hermelinsvans: liten svart droppe
    d.ellipse([cx-r*.62,cy-r,cx+r*.62,cy+r*.8],fill='#1B1716'); d.polygon([(cx-r*.5,cy),(cx+r*.5,cy),(cx,cy+r*2.1)],fill='#1B1716')
for r_ in ([0,0,B,S],[S-B,0,S,S],[0,S-B-20,S,S]): d.rectangle(r_,fill='#FBF5E9')
for q in (B,S-B-14): d.rectangle([q,0,q+14,S-B-20],fill='#E2A63A')
d.rectangle([B,S-B-34,S-B,S-B-20],fill='#E2A63A')
for i in range(9): flik(B*.34 if i%2 else B*.68,70+i*118,17); flik(S-(B*.34 if i%2 else B*.68),70+i*118,17)
for i in range(9): flik(170+i*108,S-B*.62 if i%2 else S-B*.30-20,17)
for i in range(3):
    for j in range(4): cx,cy=310+i*290+(j%2)*70,170+j*235; d.polygon([(cx,cy-26),(cx+16,cy),(cx,cy+26),(cx-16,cy)],fill='#E2A63A')
im.save('tyg/mantel.png')
im=Image.new('RGB',(S,S),'#FC4C02'); d=ImageDraw.Draw(im)
for i in range(50): x=rn.uniform(0,S); d.line([(x,0),(x+rn.uniform(-50,50),S)],fill=('#FF6320','#EA4300')[i%2],width=int(rn.uniform(6,24)))
im=im.filter(ImageFilter.GaussianBlur(9)); d=ImageDraw.Draw(im); w=54
for r_ in ([0,0,w,S],[S-w,0,S,S],[0,S-w,S,S]): d.rectangle(r_,fill='#FFC233')
im.save('tyg/kappa.png')
# märket: vit tass i orange rund med gul kant, eget märke
im=Image.new('RGB',(600,600),'#FFC233'); d=ImageDraw.Draw(im); d.ellipse([22,22,578,578],fill='#FC4C02')
d.ellipse([190,290,410,480],fill='#FFFFFF')
for x,y,a,b in ((150,250,44,60),(248,175,46,64),(352,175,46,64),(450,250,44,60)): d.ellipse([x-a,y-b,x+a,y+b],fill='#FFFFFF')
im.save('tyg/tass.png')
