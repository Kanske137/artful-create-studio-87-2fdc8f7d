import sys; from PIL import Image
ut,k,b,h,*f=sys.argv[1:]; k,b,h=int(k),int(b),int(h); A=Image.new('RGB',(k*b,((len(f)+k-1)//k)*h),'grey')
for i,x in enumerate(f): q=Image.open(x).convert('RGB'); q.thumbnail((b-8,h-8)); A.paste(q,(b*(i%k)+4,h*(i//k)+4))
A.save(ut,quality=90)
