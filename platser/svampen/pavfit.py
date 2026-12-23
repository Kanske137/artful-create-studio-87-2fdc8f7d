import numpy as np
from scipy.optimize import least_squares
B=np.array([(2,322),(52,294),(136,261),(249,237),(388,217),(537,203),(699,198),(859,202),(1012,215),(1148,233),(1261,260),(1348,287),(1407,320)],float)
T=np.array([(0,297),(53,263),(137,233),(250,208),(388,186),(540,173),(700,168),(860,172),(1012,183),(1150,203),(1262,228),(1345,256),(1405,288)],float)
R=23.0; Z1,Z2=46.07,47.06
def cam(q):
    f,D,eye,pitch,yaw,roll,ph=q
    def pr(P):
        P=np.atleast_2d(P); x=P[:,0]; y=D-P[:,1]; z=P[:,2]-eye   # y = djup, tornets axel på D, + mot kameran
        c,s=np.cos(yaw),np.sin(yaw); X=c*x-s*y; Y=s*x+c*y
        c,s=np.cos(pitch),np.sin(pitch); d=c*Y+s*z; v=-s*Y+c*z
        u=X/d*f; w=-v/d*f; c,s=np.cos(roll),np.sin(roll)
        return np.c_[662+c*u-s*w, 462+s*u+c*w]   # bildens mitt i utsnittets px: (960-629)*2, (496-265)*2
    return pr
def pts(ph,z):
    a=ph+np.radians(11.25)*(np.arange(13)-6); return np.c_[R*np.sin(a),R*np.cos(a),np.full(13,z)]
def res(q):
    pr=cam(q); return np.r_[(pr(pts(q[6],Z1))-B).ravel(),(pr(pts(q[6],Z2))-T).ravel()]
if __name__=='__main__':
    for eye in (-5,1.7,8):
        r=least_squares(lambda k:res(np.insert(k,2,eye)),[7000,240,0.15,0,0,0],x_scale=[1000,50,.1,.1,.01,.1])
        q=np.insert(r.x,2,eye); print('eye',eye,'f %.0f D %.1f pitch %.2f yaw %.2f roll %.2f fas %.2f' % (q[0],q[1],*np.degrees(q[3:])),'rms %.2f'%np.sqrt((r.fun**2).mean()))
        pr=cam(q)
        zs=np.linspace(44,80,3601); ax=pr(np.c_[0*zs,0*zs,zs])
        def at(y): i=np.abs(ax[:,1]-y).argmin(); return zs[i],ax[i,0]
        s=np.linalg.norm(pr([[.5,0,56]])-pr([[-.5,0,56]]))
        for nm,y,x0,x1 in (('taklist topp',52,672,772),('kant över fönster',63,664,783),('fönster överkant',61,0,0),('fönster underkant',77,0,0),('fönsterband nere',80,659,788),('fot',110,641,806)):
            z,xc=at(y); print('   %-18s z %.2f  r %.2f  mitt %.1f (axel %.1f)'%(nm,z,(x1-x0)/2/s,(x0+x1)/2,xc))
