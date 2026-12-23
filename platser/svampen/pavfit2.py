# Kameran för Svampen1.JPG med fri huvudpunkt, axeln låst till paviljongens mitt, och innertakets profil ur silhuetten.
import numpy as np
from scipy.optimize import least_squares
from pavfit import B, T, R, Z1, Z2, pts
def cam(q):
    f,D,eye,pitch,yaw,roll,ph,cx,cy=q
    def pr(P):
        P=np.atleast_2d(P); x=P[:,0]; y=D-P[:,1]; z=P[:,2]-eye
        c,s=np.cos(yaw),np.sin(yaw); X=c*x-s*y; Y=s*x+c*y
        c,s=np.cos(pitch),np.sin(pitch); d=c*Y+s*z; v=-s*Y+c*z
        u=X/d*f; w=-v/d*f; c,s=np.cos(roll),np.sin(roll)
        return np.c_[cx+c*u-s*w, cy+s*u+c*w]
    return pr
def res(q):
    pr=cam(q); r=[(pr(pts(q[6],Z1))-B).ravel(),(pr(pts(q[6],Z2))-T).ravel()]
    ax=pr(np.array([[0,0,55.3],[0,0,57.2],[0,0,58.0]])); r.append((ax[:,0]-np.array([723.5,722,723]))/1.0)
    # springans ändar (r = 11): lika långt från axeln
    r.append(np.array([(cx_reg(q))])); return np.concatenate([np.ravel(k) for k in r])
def cx_reg(q): return (q[7]-662)/150
if __name__=='__main__':
    for eye in (1.7,8):
        f=lambda k:res(np.insert(k,2,eye)); r=least_squares(f,[6000,187,0.2,0,0,0,662,462],x_scale=[1000,50,.1,.1,.01,.1,100,100],loss='soft_l1'); q=np.insert(r.x,2,eye)
        print('eye',eye,'f %.0f D %.1f'%(q[0],q[1]),'pitch %.2f yaw %.2f roll %.2f fas %.2f'%tuple(np.degrees(q[3:7])),'pp',q[7:].round(0),'rms %.2f'%np.sqrt((f(r.x)**2).mean()))
        pr=cam(q); print(' hörn rest', (pr(pts(q[6],Z1))-B).round(1).tolist())
