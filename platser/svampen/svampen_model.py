"""Svampen (Örebro) som rotationskropp + kameramodell för att passa silhuetter
uppmätta i flera foton. Enheter: meter. z uppåt från marken vid tornets fot,
tornets axel längs z. Hattens diameter 46 m (Structurae) sätter skalan.
"""
import json
import numpy as np

R_CAP = 23.0  # hattens radie (diameter 46 m)
W2 = 0.12     # mjukt hörn mellan undersida och kantband (m)


def softplus(t):
    return np.logaddexp(0.0, t)


def sigmoid(t):
    return 0.5 * (1.0 + np.tanh(0.5 * t))


class Profile:
    """r(z): skaft (radie RS) -> avrundning (bredd w) -> kon (lutning s = dr/dz)
    -> kantband (vertikalt, radie R) från Z1 till Z2 = Z1 + hf."""

    def __init__(self, RS, s, zc, w, hf, R=R_CAP):
        self.RS, self.s, self.zc, self.w, self.hf, self.R = RS, s, zc, w, hf, R
        # Z1: där konen når R (lös numeriskt)
        lo, hi = zc - 5 * w, zc + 200
        for _ in range(80):
            mid = 0.5 * (lo + hi)
            if self.cone(mid) < R:
                lo = mid
            else:
                hi = mid
        self.Z1 = 0.5 * (lo + hi)
        self.Z2 = self.Z1 + hf

    def cone(self, z):
        return self.RS + self.s * self.w * softplus((z - self.zc) / self.w)

    def dcone(self, z):
        return self.s * sigmoid((z - self.zc) / self.w)

    def r(self, z):
        c = self.cone(z)
        return self.R - W2 * softplus((self.R - c) / W2)

    def dr(self, z):
        c = self.cone(z)
        return sigmoid((self.R - c) / W2) * self.dcone(z)

    def zs(self):
        a = np.linspace(0, max(0.5, self.zc - 6 * self.w), 40)
        b = np.linspace(max(0.5, self.zc - 6 * self.w), self.Z1 - 0.6, 900)
        c = np.linspace(self.Z1 - 0.6, self.Z1 + 0.6, 300)
        d = np.linspace(self.Z1 + 0.6, self.Z2, 60)
        return np.unique(np.concatenate([a, b, c, d]))


class Camera:
    """Hålkamera på (-D, 0, hc) som tittar mot axeln, lutning phi uppåt,
    rotation psi i bildplanet, brännvidd F px, huvudpunkt (cx, cy)."""

    def __init__(self, F, D, hc, phi, psi, cx, cy):
        self.F, self.D, self.hc, self.phi, self.psi, self.cx, self.cy = F, D, hc, phi, psi, cx, cy

    def project(self, P):
        P = np.asarray(P, float)
        vx = P[..., 0] + self.D
        vy = P[..., 1]
        vz = P[..., 2] - self.hc
        cp, sp = np.cos(self.phi), np.sin(self.phi)
        Xc = -vy
        Yc = -sp * vx + cp * vz
        Zc = cp * vx + sp * vz
        u = self.F * Xc / Zc
        w = self.F * Yc / Zc
        cs, sn = np.cos(self.psi), np.sin(self.psi)
        u2 = u * cs - w * sn
        w2 = u * sn + w * cs
        return np.stack([self.cx + u2, self.cy - w2], -1)


def contour(prof, cam):
    """Siluettkurvor (vänster, höger) + kantbandets överkant som polylinjer i bilden."""
    z = prof.zs()
    r = prof.r(z)
    dr = prof.dr(z)
    ct = (dr * (z - cam.hc) - r) / cam.D
    ok = np.abs(ct) <= 1
    z, r, ct = z[ok], r[ok], ct[ok]
    th = np.arccos(ct)
    P1 = np.stack([r * np.cos(th), r * np.sin(th), z], -1)
    P2 = np.stack([r * np.cos(th), -r * np.sin(th), z], -1)
    a = cam.project(P1)
    b = cam.project(P2)
    t = np.linspace(0, 2 * np.pi, 721)
    top = cam.project(np.stack([prof.R * np.cos(t), prof.R * np.sin(t), np.full_like(t, prof.Z2)], -1))
    return [a, b, top]


def row_extents(polys, ys):
    """För varje rad y: minsta och största x där någon polylinje skär raden."""
    L = np.full(len(ys), np.nan)
    Rr = np.full(len(ys), np.nan)
    ys = np.asarray(ys, float)[:, None]
    for p in polys:
        x0, y0 = p[:-1, 0][None], p[:-1, 1][None]
        x1, y1 = p[1:, 0][None], p[1:, 1][None]
        cross = (y0 - ys) * (y1 - ys) <= 0
        dy = np.where(np.abs(y1 - y0) < 1e-9, 1e-9, y1 - y0)
        x = x0 + (ys - y0) * (x1 - x0) / dy
        xm = np.where(cross, x, np.inf)
        xM = np.where(cross, x, -np.inf)
        lo = xm.min(1)
        hi = xM.max(1)
        lo[~np.isfinite(lo)] = np.nan
        hi[~np.isfinite(hi)] = np.nan
        L = np.fmin(L, lo)
        Rr = np.fmax(Rr, hi)
    return L, Rr


def load_rows(path, y0, y1, step=1):
    d = json.load(open(path))
    if "rows" in d:
        rows = np.array(d["rows"], float)
    else:
        n = len(d["L"])
        ys = d["y0"] + d["step"] * np.arange(n)
        rows = np.stack([ys, d["L"], d["R"]], 1).astype(float)
    m = (rows[:, 0] >= y0) & (rows[:, 0] <= y1)
    return rows[m][::step]
