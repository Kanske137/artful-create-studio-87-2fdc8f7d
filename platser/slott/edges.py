import numpy as np, cv2, json
def edge(im, y, x0, x1, sgn=0, s=2.0):
    """subpixelläge för starkaste kanten i rad y mellan x0 och x1 (Lab-färgavstånd)"""
    g = im[y-2:y+3, x0-8:x1+8].mean(0); g = cv2.GaussianBlur(g.reshape(1,-1,3), (0,0), s).reshape(-1,3)
    d = np.linalg.norm(g[2:]-g[:-2], axis=1); i = np.arange(len(d)); m = (i+1 >= 8)&(i+1 < len(g)-8); d2 = np.where(m, d, 0); k = int(d2.argmax())
    if k <= 0 or k >= len(d)-1: return None, 0
    a,b,c = d[k-1],d[k],d[k+1]; off = 0.5*(a-c)/(a-2*b+c) if (a-2*b+c) != 0 else 0; return x0-8+k+1+off, d[k]
if __name__ == '__main__':
    out = {}
    for nm in ('W','N'):
        im = cv2.cvtColor(cv2.imread(nm+'.png'), cv2.COLOR_BGR2LAB).astype(np.float32); out[nm] = {}
        S = dict(W=[('nv_v',(480,910),lambda y:(228-(y-480)*18/430,16)),('nv_h',(545,905),lambda y:(695,12)),('sv_h',(700,930),lambda y:(949+692+(y-700)*7/240,14)),('sv_v',(700,840),lambda y:(949+366,14))],
                 N=[('nv_v',(520,1010),lambda y:(478-(y-520)*12/490,14)),('nv_h',(560,1000),lambda y:(949+27+(y-560)*8/440,14)),('sv_h',(780,1010),lambda y:(949+757+(y-780)*4/230,14)),('sv_v',(700,900),lambda y:(949+468,14))])[nm]
        for key,(a,b),f in S:
            r = []
            for y in range(a,b,10):
                x,w = f(y); e,g = edge(im,y,int(x-w),int(x+w)); r.append((y, None if e is None else round(float(e),1), round(float(g),1)))
            out[nm][key] = r; xs = [q[1] for q in r]; print(nm,key,' '.join('%s/%.0f'%(q[1],q[2]) for q in r[::3]))
    json.dump(out, open('edges.json','w'))
