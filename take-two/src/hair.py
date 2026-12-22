"""Regency hair, lock by lock: parted in front, swept up into a knot, ringlets at the temples.
A lock is a tube (which hides what is behind it) with pen lines running along it."""
import numpy as np
from scipy.spatial import cKDTree
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smooth(P, k):
    """resample a control polygon as a Catmull-Rom curve with k points"""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); u = np.linspace(0, len(P) - 1 - 1e-6, k); i = u.astype(int); t = (u - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
class Lock:
    def __init__(s, C, up, a, b, twist, lines, rng, m=14, swing=0, tone=0): s.tone = tone; s.C, s.up, s.a, s.b, s.twist, s.n, s.m, s.swing = np.asarray(C), up, a, b, twist, lines, m, swing; s.ph = np.sort(rng.random(lines)) * 2 * np.pi; s.end = 1 - .25 * rng.random(lines)**2; s.start = .12 * rng.random(lines)**2; s.wt = .75 + .5 * rng.random(lines)
    def build(s):
        K = len(s.C); T = nrm(np.gradient(s.C, axis=0)); up = np.asarray(s.up, float); up = np.broadcast_to(up, s.C.shape); N = nrm(up - (up * T).sum(1, keepdims=True) * T); B = np.cross(T, N); u = np.linspace(0, 1, K)
        prof = np.clip(np.sin(np.pi * np.clip(u * .86 + .13, 0, 1)), 0, 1)**.5; a = (s.a * prof)[:, None, None]; b = (s.b * prof)[:, None, None]
        def ring(th): th = th[None, :] + 0 * u[:, None]; c, q = np.cos(th)[..., None], np.sin(th)[..., None]; return s.C[:, None] + a * c * B[:, None] + b * q * N[:, None], nrm(c * B[:, None] / np.maximum(a, 1e-4) + q * N[:, None] / np.maximum(b, 1e-4))
        P, _ = ring(np.linspace(0, 2 * np.pi, s.m, endpoint=False)); i = np.arange(K - 1)[:, None] * s.m + np.arange(s.m); j = np.arange(K - 1)[:, None] * s.m + (np.arange(s.m) + 1) % s.m; Tq = np.concatenate([np.stack([i, j, j + s.m], -1).reshape(-1, 3), np.stack([i, j + s.m, i + s.m], -1).reshape(-1, 3)])
        th = s.ph[None] + s.twist * u[:, None]; c, q = np.cos(th)[..., None], np.sin(th)[..., None]; L = s.C[:, None] + a * 1.02 * c * B[:, None] + b * 1.02 * q * N[:, None]; Ln = nrm(c * B[:, None] / np.maximum(a, 1e-4) + q * N[:, None] / np.maximum(b, 1e-4))
        w = np.clip((u[:, None] - s.start) / .1, 0, 1) * np.clip((s.end - u[:, None]) / .15, 0, 1) * s.wt; return P.reshape(-1, 3), Tq, L, Ln, w, np.broadcast_to(s.swing * u[:, None]**1.6, w.shape), np.broadcast_to((s.swing * u**1.6)[:, None], (K, s.m)).reshape(-1)
class Hair:
    def __init__(s, skin, eye_y, top, rng=np.random.default_rng(7)):
        """skin: points of the head at rest"""
        s.c = c = np.array([0, eye_y + .33, .22]); d = skin - c; keep = (skin[:, 1] > eye_y - 1.2) & (np.abs(skin[:, 0]) < .80); r = np.linalg.norm(d[keep], axis=1); tree = cKDTree(d[keep] / r[:, None])
        def out(D, lift): D = nrm(D); q, i = tree.query(D, k=12); w = 1 / (q + .02); return c + D * (((r[i] * w).sum(-1) / w.sum(-1))[..., None] + np.asarray(lift)[..., None])
        def ang(az, el): az, el = np.radians([az, el]); return np.array([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)])
        s.locks = []; add = lambda C, up, a, b, tw, n, **k: s.locks.append(Lock(C, up, a, b, tw, n, rng, **k)); KN = ang(180, 58); s.line = lambda az: np.interp(np.abs(az), [0, 25, 42, 54, 64, 78, 92, 105, 125, 180], [33, 31, 23, 9, -7, -15, 2, -8, -26, -36])
        sc = nrm(skin - c); s.scalp = np.degrees(np.arcsin(np.clip(sc[:, 1], -1, 1))) - s.line(np.degrees(np.arctan2(sc[:, 0], sc[:, 2])))
        def sweep(D, lift, a, b, n, k=48, wave=0, **q): D = smooth(D, k); u = np.linspace(0, 1, k); sd_ = nrm(np.cross(np.gradient(D, axis=0), D)); fr = rng.uniform(2.2, 3.0); D = D + sd_ * (wave * np.sin(2 * np.pi * fr * u + rng.random() * 6) * np.sin(np.pi * u)**.7)[:, None]; lift = lift + .5 * wave * np.sin(2 * np.pi * fr * u + rng.random() * 6) * np.sin(np.pi * u); C = out(D, lift * np.sin(np.pi * np.clip(u * .85 + .13, 0, 1))**.6 + b * .3); add(C, C - c, a, b, q.pop('tw', .5), n, **q)
        J = lambda q: rng.uniform(-q, q)
        for sd in (1, -1):
            for az0 in (3, 10, 17, 25, 33, 41, 49, 57, 66, 76, 86):          # up from the hairline and back to the knot
                A = ang(sd * (az0 + J(1.5)), s.line(az0) - 1); om = np.arccos(np.clip(A @ KN, -1, 1)); sl = lambda q: (np.sin((1 - q) * om) * A + np.sin(q * om) * KN) / np.sin(om); g = az0 / 86; sag = np.array([sd * .16 * np.sin(np.pi * g), -.10 * g, 0])
                sweep([A, sl(.10), sl(.28) + sag * .6, sl(.50) + sag, sl(.75) + sag * .5, KN], .115 - .04 * g + J(.02), .088 + J(.018), .066 + J(.012), 30, wave=.030 + J(.012), tone=J(.40), tw=.9 * sd + J(.6))
            for f in np.linspace(0, 1, 8):                          # the back, drawn up from the nape
                sweep([ang(sd * (100 + 78 * f), -10 - 24 * f), ang(sd * (114 + 64 * f), 2 - 12 * f), ang(sd * (138 + 40 * f), 22), KN], .07 + J(.02), .11, .06, 20, wave=.025, tone=J(.3), tw=.5 * sd)
            for f in rng.random(16): sweep([ang(sd * 70 * f, s.line(70 * f) + 1), ang(sd * (75 * f + J(6)), 48 + 14 * f), ang(sd * (92 * f + 20 + J(9)), 66 - 20 * f), KN], .21 + J(.05), .014, .010, 3, wave=.07, tw=1)       # loose hairs
        K0 = out(KN, .16)[()]; ax = nrm(KN * .8 + np.array([0, .6, 0])); e1 = nrm(np.cross(ax, [1, 0, 0])); e2 = np.cross(ax, e1); s.knot = K0
        for R, hh, th, ph, tilt in ((.27, .04, .145, 0, .10), (.23, .20, .150, 2.4, .16), (.10, .32, .135, 4.4, .10)):      # the knot
            t = np.linspace(0, 2 * np.pi * 1.12, 46) + ph; C = K0 + ax * (hh + tilt * .5 * np.sin(t + ph))[:, None] + R * (np.cos(t)[:, None] * e1 + np.sin(t)[:, None] * e2); add(C, C - K0 + ax * .05, th, th, 3.0, 44)
        def curl(p, dirn, L, R, turns, thick, n=11, sw=1., ph=0, bend=0, flat=.42, taper=.35, hand=1, tone=0):
            """a corkscrew: a flat ribbon of hair wound round a falling line"""
            k = int(20 * turns) + 8; t = np.linspace(0, 1, k); dn = nrm(np.array(dirn, float)); a = nrm(np.cross(dn, [0, 0, 1.])); b = np.cross(dn, a); g = ph + hand * 2 * np.pi * turns * (t + .12 * t * t); rr = R * (1 - taper * t) * np.clip(t * 5, .12, 1); C0 = np.asarray(p) + dn * (L * t)[:, None] + a * (bend * np.sin(1.35 * np.pi * t))[:, None]; C = C0 + rr[:, None] * (np.cos(g)[:, None] * a + np.sin(g)[:, None] * b); add(C, C - C0 + 1e-4, thick, thick * flat, .5, n, m=10, swing=sw, tone=tone)
        for sd in (1, -1):
            for az, el, L, R, tu, th, ph, bd in ((57, 2, .66, .044, 3.6, .066, 0, .05), (66, -2, 1.02, .056, 4.6, .078, 2.2, -.04), (77, -2, .86, .050, 4.2, .072, 4.1, .05), (88, 0, .70, .046, 3.6, .068, 1.1, .03)): curl(out(ang(sd * az, el), .07), (sd * (.05 + .10 * (az < 60)), -1, .05), L, R, tu, th, n=12, ph=ph + sd, bend=bd * sd, hand=sd, tone=J(.25))
            for az, el, drop, dx, R, tu, th in ((5, 36, 11, 9, .052, 1.25, .030), (13, 35, 17, 5, .060, 1.6, .034), (21, 35, 13, 12, .056, 1.3, .030), (28, 32, 21, 4, .064, 1.7, .036), (36, 28, 18, 8, .058, 1.5, .032), (43, 23, 24, 3, .062, 1.9, .036), (50, 15, 22, 5, .055, 1.8, .032), (33, 37, 10, 10, .060, 1.2, .034), (17, 41, 9, 10, .058, 1.2, .032)):      # short curls over the edge of the forehead
                k = int(24 * tu) + 6; t = np.linspace(0, 1, k); D = np.stack([ang(sd * (az + J(2) * 0 + dx * u), el - drop * u) for u in t]); C0 = out(D, .055 + R * .9 + 0 * t); nn = nrm(C0 - c); a_ = nrm(np.cross(nn, [0, 1., 0])); g = J(3) + sd * 2 * np.pi * tu * (t + .15 * t * t); rr = R * (1 - .25 * t) * np.clip(t * 4, .2, 1); C = C0 + rr[:, None] * (np.cos(g)[:, None] * a_ + .75 * np.sin(g)[:, None] * nn); add(C, C - C0 + nn * .02, th, th * .5, .5, 7, m=10, swing=.35, tone=J(.35))
        q = [k.build() for k in s.locks]; o = np.cumsum([0] + [len(x[0]) for x in q]); s.V = np.concatenate([x[0] for x in q]); s.T = np.concatenate([x[1] + a for x, a in zip(q, o)]).astype(np.int32); s.Vs = np.concatenate([x[6] for x in q])
        f = lambda A: np.concatenate([A(x).reshape(-1, A(x).shape[-1]) for x in q]); s.A = f(lambda x: x[2][:-1]); s.B = f(lambda x: x[2][1:]); s.NA = f(lambda x: x[3][:-1]); s.wa = np.concatenate([x[4][:-1].ravel() for x in q]); s.wb = np.concatenate([x[4][1:].ravel() for x in q]); s.sa = np.concatenate([x[5][:-1].ravel() for x in q]); s.sb = np.concatenate([x[5][1:].ravel() for x in q]); s.NB = f(lambda x: x[3][1:]); s.tone = np.concatenate([np.full(x[4][1:].size, k.tone) for x, k in zip(q, s.locks)]); s.id = np.concatenate([np.tile(np.arange(x[4].shape[1]) + 97 * k, x[4].shape[0] - 1) for k, x in enumerate(q)])
