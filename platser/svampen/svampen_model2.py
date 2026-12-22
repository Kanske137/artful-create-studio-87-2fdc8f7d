import numpy as np
from svampen_model import Camera

class CameraK(Camera):
    """Hålkamera med radiell distorsion k1 (normaliserad med F)."""
    def __init__(self, F, D, hc, phi, psi, cx, cy, k1=0.0):
        super().__init__(F, D, hc, phi, psi, cx, cy)
        self.k1 = k1

    def project(self, P):
        P = np.asarray(P, float)
        vx = P[..., 0] + self.D; vy = P[..., 1]; vz = P[..., 2] - self.hc
        cp, sp = np.cos(self.phi), np.sin(self.phi)
        Xc = -vy; Yc = -sp * vx + cp * vz; Zc = cp * vx + sp * vz
        a = Xc / Zc; b = Yc / Zc
        r2 = a * a + b * b
        k = 1 + self.k1 * r2
        u = self.F * a * k; w = self.F * b * k
        cs, sn = np.cos(self.psi), np.sin(self.psi)
        return np.stack([self.cx + u * cs - w * sn, self.cy - (u * sn + w * cs)], -1)

    def ray(self, u, v):
        du, dv = u - self.cx, -(v - self.cy)
        cs, sn = np.cos(self.psi), np.sin(self.psi)
        uu = du * cs + dv * sn; ww = -du * sn + dv * cs
        a, b = uu / self.F, ww / self.F
        # invertera distorsionen iterativt
        a0, b0 = a, b
        for _ in range(20):
            k = 1 + self.k1 * (a0 * a0 + b0 * b0)
            a0, b0 = a / k, b / k
        cp, sp = np.cos(self.phi), np.sin(self.phi)
        f = np.array([cp, 0, sp]); up = np.array([-sp, 0, cp]); rt = np.array([0, -1.0, 0])
        d = f + rt * a0 + up * b0
        return np.array([-self.D, 0, self.hc]), d / np.linalg.norm(d)
