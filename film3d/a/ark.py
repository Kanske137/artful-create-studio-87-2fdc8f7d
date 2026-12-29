import sys; from PIL import Image
ut,k,*fs=sys.argv[1:]; k=int(k); im=[Image.open(f) for f in fs]; w,h=im[0].size; A=Image.new('RGB',(w*k,h*((len(im)+k-1)//k)))
for i,q in enumerate(im): A.paste(q.resize((w,h)),(w*(i%k),h*(i//k)))
A.save(ut,quality=90)
