"""Elizabeth, in pen and ink"""
import numpy as np, scipy.sparse as sp, scipy.ndimage as ndi, human as H, lizzy as Z, rig, clay as C, hair, ink as I
from ink import ss, nrm
from scipy.spatial import cKDTree
ARMS = {'upperarm01.L': (4, 0, -40), 'upperarm01.R': (4, 0, 40), 'clavicle.L': (0, 0, -9), 'clavicle.R': (0, 0, 9)}
class Lady:
    def __init__(s, shape=Z.LIZZY, low=2.2):
        s.rest = R = H.BASE + H.morph(shape); s.eyeL, s.eyeR = [H.joint_ for H.joint_ in (rig.joint(R, {'strategy': 'CUBE', 'cube_name': 'joint-l-eye'}), rig.joint(R, {'strategy': 'CUBE', 'cube_name': 'joint-r-eye'}))]; ey = s.ey = s.eyeL[1]
        s.D = Z.Head(shape, low=low, lev=2); s.S = s.D.skin; s.R0 = s.S(R); s.N0 = H.normals(s.R0, s.S.T); s.chin = None
        jaw = rig.SW[:, [rig.ORDER.index('head')]].toarray().ravel(); s.headw = s.S(jaw[:, None])[:, 0]
        hd = s.R0[(s.R0[:, 1] > ey - .9) & (np.abs(s.R0[:, 0]) < 1)]; s.hair = hair.Hair(hd, ey, hd[:, 1].max()); sc = nrm(s.R0 - s.hair.c); s.scalp = ss(4, 11, np.degrees(np.arcsin(np.clip(sc[:, 1], -1, 1))) - s.hair.line(np.degrees(np.arctan2(sc[:, 0], sc[:, 2])))) * (s.R0[:, 1] > ey - .9) * (np.abs(s.R0[:, 0]) < .74)
        x, y, z = s.R0.T; f = s.face = ss(.35, .75, s.N0[:, 2] * .5 + z * .5) * (y > ey - 1.35)
        s.LA = I.Lines(s.R0, s.S.T, s.R0 @ np.array([.26, .80, .54]), .0135); s.LB = I.Lines(s.R0, s.S.T, s.R0 @ np.array([-.72, .42, .55]), .0150)
        # what is where on the face, at rest
        m0 = R[H.FACES[np.isin(H.GROUP, ['helper-upper-teeth', 'helper-lower-teeth'])]].reshape(-1, 3); s.mouth = np.array([0, m0[:, 1].mean(), m0[:, 2].max()])
        s.cheek = sum(np.exp(-(((x - sd * .43) / .20)**2 + ((y - (ey - .37)) / .15)**2)) for sd in (1, -1)) * (z > .55); s.nosetip = np.exp(-((x / .1)**2 + ((y - ey + .42) / .09)**2)) * (z > 1.1)
        s.openT = s.S.T; s.lowT = s.S.T[(s.headw[s.S.T] < .5).all(1)]; t0 = Z.TEETH.fit(R); s.toothup = (t0[:, 1:2] > s.mouth[1]).astype(float); s.dress(); s.brows(); s.lashes(); s.lips()
    def inside(s):
        """1 for the lining of the mouth: skin you only reach through the lips"""
        f = H.FACES[H.GROUP == 'body']; R = s.rest; m = s.mouth; n = H.normals(R, np.concatenate([f[:, :3], f[:, [0, 2, 3]]])); near = (np.abs(R[:, 1] - m[1]) < .46) & (R[:, 2] < m[2] + .05); rad = np.hypot(R[:, 0], R[:, 2]); at_ = np.stack([np.arctan2(R[:, 0], R[:, 2]), R[:, 1]], 1); body = np.unique(f); tr = cKDTree(at_[body]); front = np.array([rad[body[i]].max() if len(i) else 0 for i in tr.query_ball_point(at_, .09)]); s.deep = deep = near & (rad < front - .16) & (np.abs(R[:, 0]) < .62) & (R[:, 2] > -.4)      # deep: there is skin in front of it
        ok = deep | (near & (np.abs(R[:, 0]) < .42) & (np.abs(R[:, 1] - m[1]) < .42) & (R[:, 2] > m[2] - .45) & (n[:, 2] < .22))
        seed = ok & (R[:, 2] < m[2] - .12) & (((m - np.array([0, 0, .35]) - R) * n).sum(1) > 0) & (np.abs(R[:, 0]) < .15); e_ = np.concatenate([f[:, [i, (i + 1) % 4]] for i in range(4)]); e_ = e_[ok[e_].all(1)]; q = seed.copy()
        for _ in range(60): q[e_[q[e_[:, 0]], 1]] = True; q[e_[q[e_[:, 1]], 0]] = True
        q &= deep | (R[:, 2] > m[2] - .22); q |= deep & (np.abs(R[:, 1] - m[1] + .13) < .19) & (R[:, 2] < .75) & (np.abs(R[:, 0]) < .54) & (((np.array([0, m[1] - .13, .55]) - R) * n).sum(1) > 0); s.leak = q & ~deep & (rad > front - .03) & (R[:, 2] < m[2] - .15); return s.S(q[:, None].astype(float))[:, 0]
    def dress(s):
        """a low-necked muslin gown with puffed sleeves and a ribbon under the bust, cut from her own shape"""
        R, ey = s.rest, s.ey; J = lambda n: rig.joint(R, {'strategy': 'CUBE', 'cube_name': n}); sh, el = J('joint-l-shoulder'), J('joint-l-elbow'); s.sh = sh; m = np.array([1, 0, 0]); f = H.FACES[H.GROUP == 'body']; f = f[(R[f][:, :, 1] > 1.2).all(1) & (R[f][:, :, 1] < sh[1] + .75).all(1) & (np.abs(R[f][:, :, 0]) < el[0]).all(1)]
        def arm(P): sd = np.where(P[:, :1] > 0, 1, -1); Q = P * np.concatenate([sd, 0 * sd + 1, 0 * sd + 1], 1); ax = nrm(el - sh); d = Q - sh; t = d @ ax; r = d - t[:, None] * ax; return t, r, sd, ax
        def cut(P):
            t, *_ = arm(P); a, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; yc = sh[1] + .55; h = np.where(z > .1, .80, .74); neck = ((a / 1.12)**2.8 + (np.abs(np.minimum(y - yc, 0)) / h)**2.8)**(1 / 2.8) - 1; neck = np.where(y > yc, (a / 1.12) - 1, neck); return np.where(a > sh[0] - .1, np.minimum(neck, .78 - t), neck)
        n = H.normals(R, np.concatenate([f[:, :3], f[:, [0, 2, 3]]])); t, r, sd, ax = arm(R); on = ss(sh[0] - .45, sh[0] + .05, np.abs(R[:, 0])); pf = np.sin(np.pi * np.clip((t + .30) / 1.12, 0, 1))**.7 * on
        s.G0 = R + n * (.03 + .22 * pf)[:, None]; s.G0[:, 1] += .05 * pf; s.GS = H.Smooth(len(R), f, 2); s.GR = s.GS(R); G = s.GS(s.G0); g = cut(s.GR); s.GT = s.GS.T; s.GS.T = s.GS.T[(g[s.GS.T] > 0).any(1)]; s.gcut = g
        t, r, sd, ax = arm(s.GR); e1 = nrm(np.cross(ax, [0, 0, 1.])); e2 = np.cross(ax, e1); tha = np.arctan2(r @ e1, r @ e2); s.slv = on_ = ss(sh[0] - .35, sh[0] - .05, np.abs(s.GR[:, 0])); th = np.arctan2(s.GR[:, 0], s.GR[:, 2] + .2); s.under = sh[1] - 1.42; y = s.GR[:, 1]
        sel = lambda m: s.GS.T[m[s.GS.T].all(1)]; s.GL = I.Lines(s.GR, sel(on_ < .5), th + .06 * np.sin(y * 4 + th * 9), .040); s.GA = I.Lines(s.GR, sel(on_ >= .5), tha + .10 * np.sin(t * 5 + tha * 7), .125); s.GX = I.Lines(s.GR, s.GS.T, s.GR @ np.array([.45, .75, .30]), .024)
        s.HM = I.Lines(s.GR, s.GT, g, 1e3); s.HM2 = I.Lines(s.GR, s.GT, g - .035, 1e3); s.RB = [I.Lines(s.GR, sel(on_ < .5), y - s.under - k, 1e3) for k in (0, .13)]; s.t_ = t
        s.gath = np.where(on_ < .5, np.exp(-np.maximum(y - s.under - .13, 0) / .22) * (y > s.under + .13) + np.exp(-np.maximum(s.under - y, 0) / .5) * (y < s.under) + .55 * np.exp(-np.maximum(g, 0) / .10) * (y > s.under + .13), .95 * np.exp(-np.maximum(.78 - t, 0) / .16) + .9 * np.exp(-np.maximum(t + .28, 0) / .16)) * (1 - ss(.02, .3, on_) * (1 - ss(.7, .98, on_)))
    def pin(s, P): t = cKDTree(s.R0); d, i = t.query(P, k=4); w = 1 / (d + 1e-3); w /= w.sum(1, keepdims=True); return i, w, P - (s.R0[i] * w[..., None]).sum(1)
    def pinned(s, pin, X): i, w, d = pin; return (X[i] * w[..., None]).sum(1) + d @ s.Rh.T
    def brows(s):
        rng = np.random.default_rng(3); A, B, T, w = [], [], [], []; e = s.eyeL
        cv = hair.smooth([(-.135, .150, 0), (-.05, .200, 0), (.06, .222, 0), (.16, .185, 0), (.235, .120, 0)], 60)
        for _ in range(230):
            u = rng.random(); p = cv[int(u * 59)]; h = .030 * (1 - u)**.35 * (.55 + .45 * np.sin(np.pi * min(1, u * 1.1 + .1))); q = p + [0, rng.uniform(-1, 1) * h, 0]; t = np.array([.55 + u * .6, .75 - 1.35 * u, 0]); t /= np.linalg.norm(t); l = .052 * (1 - .35 * u) * rng.uniform(.7, 1.2); A.append(q); T.append(q + t * l); w.append(rng.uniform(.6, 1.1))
        A, T = np.array(A), np.array(T); out = []
        fr = s.R0[:, 2] > .6; tr = cKDTree(s.R0[fr][:, :2]); fz = s.R0[fr][:, 2]
        def drop(P): d, i = tr.query(P[:, :2], k=4); P = P.copy(); P[:, 2] = fz[i].mean(1) + .008; return P
        PA, PB = [], []
        for sd in (1, -1): PA.append(drop(A * [sd, 1, 1] + [sd * e[0], e[1], 0])); PB.append(drop(T * [sd, 1, 1] + [sd * e[0], e[1], 0]))
        s.browA, s.browB, s.browW = s.pin(np.concatenate(PA)), s.pin(np.concatenate(PB)), np.tile(w, 2)
    def lashes(s):
        """the lash cards give the line of each lid"""
        L0 = Z.LASH.fit(s.rest); s.lid = []; F = Z.LASH.f; nb = sp.csr_matrix((np.ones(F.size), (F.ravel(), np.roll(F, 1, 1).ravel())), (len(L0),) * 2); _, lab = sp.csgraph.connected_components(nb, directed=False)
        for l in range(lab.max() + 1):
            ix = np.nonzero(lab == l)[0]; P = L0[ix]; c = s.eyeL if P[:, 0].mean() > 0 else s.eyeR; r = np.linalg.norm(P - c, axis=1); o = np.argsort(P[:, 0]); up = P[:, 1].mean() > c[1] - .0; ro = ix[np.argsort(r)[:len(ix) // 2]]; s.lid.append((ro[np.argsort(L0[ro, 0])], up, P[:, 0].mean() > 0))
        s.L0 = L0
    def lips(s):
        x, y, z = s.R0.T; m = s.mouth; fr = z > m[2] - .25; w = np.exp(-(x / .20)**4); s.CK = I.Lines(s.R0, s.S.T, s.R0 @ np.array([.62, .66, .20]), .0185); s.lipm = fr * np.exp(-(x / .205)**6) * np.exp(-((y - m[1] + .016) / .056)**4); s.inm = s.inside(); s.openT = s.S.T[(s.inm[s.S.T] < .6).any(1)]; s.lipt = fr * w * (.42 * np.exp(-((y - m[1] - .045 + .05 * (x / .2)**2) / .040)**2) + .16 * np.exp(-((y - m[1] + .075 - .05 * (x / .2)**2) / .035)**2))
    # ---------------------------------------------------------------- a moment
    def pose(s, face={}, gaze=(0, 0), body={}, swing=(0, 0, 0)):
        V, eyes = s.D.pose(gaze=gaze, **face); M = rig.pose(s.rest, {**ARMS, **body}); s.Mh = M['head']; s.Rh = M['head'][:3, :3]; hd = lambda P: P @ s.Rh.T + s.Mh[:3, 3]; s.hd = hd
        VP = rig.skin(V, M); s.V = s.S(VP); s.N = H.normals(s.V, s.S.T); s.eyes = [(hd(v), T, hd(c), r, s.Rh @ a) for v, T, c, r, a in eyes]
        s.G = s.GS(rig.skin(s.G0, M)); s.GN = H.normals(s.G, s.GS.T); sw = np.asarray(swing, float); h = s.hair; dn = lambda P, k: hd(P) + k[:, None] * sw
        s.HV, s.HA, s.HB, s.HN = dn(h.V, h.Vs), dn(h.A, h.sa), dn(h.B, h.sb), h.NA @ s.Rh.T; s.LV = hd(Z.LASH.fit(V)); tv = Z.TEETH.fit(V); tv += s.toothup * np.array([0, -.055, .015]); s.TV = hd(s.D.teeth(tv)); return s
    def gape(s, tid, bc, cam, tv0):
        """the pixels that look into the open mouth"""
        e = cam[0]; q = tid.ravel(); hole = q >= tv0; ix = np.nonzero((q >= 0) & (q < len(s.openT)))[0]; t3 = s.openT[q[ix]]; ce = s.V[t3].mean(1); fn = np.cross(s.V[t3[:, 1]] - s.V[t3[:, 0]], s.V[t3[:, 2]] - s.V[t3[:, 0]]); d = np.abs(ce - s.hd(np.array([s.mouth]))[0]); w3 = bc.reshape(-1, 2)[ix]; im_ = s.inm[t3[:, 0]] * w3[:, 0] + s.inm[t3[:, 1]] * w3[:, 1] + s.inm[t3[:, 2]] * (1 - w3.sum(1))
        hole[ix[((fn * (e - ce)).sum(1) < 0) & (d[:, :2].max(1) < 1.0) | (im_ > .30) & (d.max(1) < 1.0)]] = True; hole = hole.reshape(tid.shape); s.allholes = hole; Hh, W = hole.shape; c = C.project(s.hd(np.array([s.mouth])), cam, W, Hh)[0]; r = cam[2] / 16; yy, xx = np.ogrid[:Hh, :W]; return hole & (np.abs(xx - c[0]) < .42 * r) & (yy > c[1] - .16 * r) & (yy < c[1] + .45 * r)          # not the nostrils
    def whole(s, hole, k):
        """one clean shape: small gaps closed, stray specks dropped"""
        big = lambda h: (lambda lb, nl: lb == 1 + np.argmax(ndi.sum(h, lb, range(1, nl + 1))))(*ndi.label(h)); n = 12; hole = big(ndi.binary_fill_holes(ndi.binary_closing(np.pad(hole, n), iterations=max(2, int(k / 1500))))[n:-n, n:-n]); return big(np.maximum.accumulate(hole, 0) & np.maximum.accumulate(hole[::-1], 0)[::-1])
    def draw(s, cam, W, Hh, key=(-.55, .60, .62), seed=0, scale=1., blush=0., aon=30):
        u = scale * Hh / 1080; e, Rc, k = cam[:3]; view = -Rc[2]; key = nrm(np.array(key, float))
        parts = [(s.V, s.openT), (s.G, s.GS.T), (s.HV, s.hair.T)] + [(v, T) for v, T, *_ in s.eyes] + [(s.TV, s.D.teeth.T)]; o = np.cumsum([0] + [len(p[0]) for p in parts]); VV = np.concatenate([p[0] for p in parts]); TT = np.concatenate([p[1] + a for p, a in zip(parts, o)]); zb, tid, bc = C.raster(C.project(VV, cam, W, Hh), TT, W, Hh)
        keepT = tid; no = np.ones(len(TT), bool); no[len(s.openT) + len(s.GS.T) + len(s.hair.T):len(TT) - len(s.D.teeth.T)] = False; ze, _, _ = C.raster(C.project(VV, cam, W, Hh), TT[no], W, Hh)
        # light: a key with a soft shadow, and how closed-in every point is
        def lit(P, N, d, half=2.0, res=700, bias=.03, c=s.hd(np.array([[0, s.ey - .6, .2]]))[0]):
            z = d; x = nrm(np.cross([0, 1, 0.01], z)); y = np.cross(z, x); pr = lambda Q: np.stack([((Q - c) @ x / half * .5 + .5) * res, ((Q - c) @ y / half * .5 + .5) * res, (Q - c) @ z * .1 + 1], 1).astype(np.float32); m, _, _ = C.raster(pr(VV), TT, res, res); q = pr(P + N * .012); i = np.clip(q[:, 0], 0, res - 1).astype(int); j = np.clip(q[:, 1], 0, res - 1).astype(int); return (q[:, 2] + bias * .1 > m[j, i]).astype(np.float32)
        g = np.random.default_rng(5); sh = np.mean([lit(s.V, s.N, nrm(key + g.normal(size=3) * .055)) for _ in range(6)], 0); gsh = np.mean([lit(s.G, s.GN, nrm(key + g.normal(size=3) * .055)) for _ in range(4)], 0)
        i = np.arange(aon) + .5; ph = np.arccos(1 - 2 * i / aon); ga = np.pi * (1 + 5**.5) * i; dirs = np.stack([np.cos(ga) * np.sin(ph), np.cos(ph), np.sin(ga) * np.sin(ph)], 1); num = np.zeros(len(s.V)); den = np.zeros(len(s.V))
        for d in dirs: w = np.clip(s.N @ d, 0, 1); num += w * lit(s.V, s.N, d, res=360, bias=.05); den += w
        ao = num / np.maximum(den, 1e-6); nl = s.N @ key; light = np.clip(nl * .75 + .30, 0, 1) * (.35 + .65 * sh); tone = 1 - np.clip(light * 1.30 + .02, 0, 1); tone = np.clip(tone * .80 + ss(.72, .22, ao) * .60 * ss(.2, .7, s.headw) + s.lipt + .9 * s.scalp, 0, 1); s.tone, s.ao = tone, ao
        cov = np.zeros((Hh, W), np.float32); ws = u * k / 4600 * (1080 / Hh)                       # pen width follows the size of the drawing a little
        pen = lambda A, B, wa, wb, jit=.5, z=None, **q: I.strokes(A, B, np.asarray(wa) * ws, np.asarray(wb) * ws, cam, W, Hh, zb if z is None else z, cov, jit=jit * u, seed=seed, **q); s.ze = ze
        lid = ss(.0, .25, np.min([np.linalg.norm(s.R0 - c, axis=1) for c in (s.eyeL, s.eyeR)], 0) - .16)
        # shading on the skin: one set of lines round the form, a second crossing it in the darks
        noise = lambda P: .5 + .5 * np.sin(P @ np.array([17., 9., 5.]) + 1.7 * np.sin(P @ np.array([-7., 21., 11.])))
        vf = ss(.02, .10, (nrm(e - s.V) * s.N).sum(1))
        for L, lo, hi, wd in ((s.LA, .30, .95, 3.6), (s.LB, .52, 1.0, 3.0)):
            A, B = L.at(s.V); fa, fb = L.at(vf); ta, tb = L.at(tone); na, nb = L.at(s.R0); ev = np.where(L.k % 2 == 0, 0, .14)[:, None]
            wa = ss(lo + ev, hi, ta + (noise(na)[:, None] - .5) * .10); wb = ss(lo + ev, hi, tb + (noise(nb)[:, None] - .5) * .10); f = lambda w: (np.where(w > .015, .9 + w * wd, 0))[:, 0]; pen(A, B, f(wa * (fa > .5)), f(wb * (fb > .5)), jit=.7)
        # outlines
        def outline(V, N, T, w, bi=.0022):
            A, B = I.contours(V, N, T, e); q = np.clip(.75 - (nrm(A - A.mean(0)) @ key) * .5, .35, 1.3) * w; pa, pb = C.project(A, cam, W, Hh), C.project(B, cam, W, Hh); d_ = pb[:, :2] - pa[:, :2]; d_ = np.stack([-d_[:, 1], d_[:, 0]], 1) / (np.linalg.norm(d_, axis=1, keepdims=True) + 1e-6) * 4 * u; m_ = (pa[:, :2] + pb[:, :2]) / 2; zz = [1 / np.maximum(zb[np.clip(o_[:, 1], 0, Hh - 1).astype(int), np.clip(o_[:, 0], 0, W - 1).astype(int)], 1e-3) for o_ in (m_ + d_, m_ - d_)]; q = q * ss(.015, .06, np.abs(zz[0] - zz[1])); pen(A, B, q, q, jit=1.0, bias=bi)
        outline(s.V, s.N, s.S.T, 5.0, bi=.0014); outline(s.V, s.N, s.lowT, 4.6, bi=.012); outline(s.G, s.GN, s.GS.T, 4.6, bi=.0034)
        # muslin: gathers at the neckline, the ribbon and the cuffs, and a little shade
        vg = ss(.02, .10, (nrm(e - s.G) * s.GN).sum(1)) * (s.gcut > 0); gn = s.GN @ key; gt = 1 - np.clip((np.clip(gn * .7 + .42, 0, 1)) * (.4 + .6 * gsh) * 1.5, 0, 1); rg = lambda L: np.random.default_rng(1).uniform(.5, 1.25, 4000)[L.k % 4000]
        for L in (s.GL, s.GA): A, B = L.at(s.G); a_, b_ = L.at(s.gath * .8 + gt * .30); fa, fb = L.at(vg); q = rg(L); f = lambda w, v: np.where((w[:, 0] * q > .30) & (v[:, 0] > .5), 1 + 3.0 * (w[:, 0] * q - .30), 0); pen(A, B, f(a_, fa), f(b_, fb), jit=1.2)
        A, B = s.GX.at(s.G); a_, b_ = s.GX.at(gt); fa, fb = s.GX.at(vg); f = lambda w, v: np.where((w[:, 0] > .40) & (v[:, 0] > .5), .8 + 4 * (w[:, 0] - .40), 0); pen(A, B, f(a_, fa), f(b_, fb), jit=.9)
        for L, w in ((s.HM, 4.4), (s.HM2, 2.0), (s.RB[0], 3.2), (s.RB[1], 3.2)): A, B = L.at(s.G + s.GN * .006); n_, _ = L.at((nrm(e - s.G) * s.GN).sum(1)); w = np.where(n_[:, 0] > -.05, w, 0); pen(A, B, w, w, bias=.0022)
        # hair: dark where it turns from the light, paper-white along the shine
        T = nrm(s.HB - s.HA); hh = nrm(key + view); sp_ = np.sqrt(np.clip(1 - (T @ hh)**2, 0, 1)); few = np.random.default_rng(4).random(9000)[s.hair.id % 9000]
        def hw(P, N): fr = np.clip(N @ key, -1, 1); vw = (nrm(e - P) * N).sum(1); shine = ss(.72, .99, sp_) * ss(-.25, .55, fr); dk = np.clip(.98 + s.hair.tone - 1.05 * shine - .22 * np.clip(fr, 0, 1) + .75 * ss(.66, .10, vw), 0, 1.35); w = np.maximum(3.7 * dk, 1.15 * (few < .45)); return np.where(w < .45, 0, w) * (vw > 0)
        pen(s.HA, s.HB, hw(s.HA, s.HN) * s.hair.wa, hw(s.HB, s.hair.NB @ s.Rh.T) * s.hair.wb, jit=.4, bias=.0012); outline(s.HV, H.normals(s.HV, s.hair.T), s.hair.T, 3.0, bi=.0010)
        # the open mouth: a dark shape with one clean strip of upper teeth
        q = tid.ravel(); hole = s.gape(tid, bc, cam, len(TT) - len(s.D.teeth.T)); s.hole = hole
        if hole.sum() > 12:
            hole = s.hole = s.whole(hole, k); ys, xs = np.nonzero(hole); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; M = hole[y0:y1, x0:x1]; top = M.argmax(0).astype(float); ht = M.sum(0); xq = np.linspace(-1, 1, len(top)); top = np.polyval(np.polyfit(xq, top, min(6, max(1, len(top) - 1)), w=np.sqrt(ht + .1)), xq); px = k / 16; r = np.arange(M.shape[0])[:, None] - top[None]; kern = np.ones(min(len(ht), max(3, int(px * .05)))); hs = np.convolve(ht, kern / kern.sum(), 'same'); th = np.clip(hs - px * .030, 0, None) * .62; th = np.minimum(th, px * .062); u_ = (np.arange(M.shape[1]) + .5) / M.shape[1]; th = th * ss(.02, .22, u_) * ss(.02, .22, 1 - u_)
            tooth = np.clip(th[None] + px * .006 - r, 0, 1) * (r > px * .006); cov[y0:y1, x0:x1] = np.where(M, 1 - tooth, cov[y0:y1, x0:x1])
        sk = (q >= 0) & (q < len(s.openT)); ix = np.nonzero(sk)[0]; t3 = s.openT[q[ix]]; w3 = bc.reshape(-1, 2)[ix]; f_ = lambda A: A[t3[:, 0]] * w3[:, 0] + A[t3[:, 1]] * w3[:, 1] + A[t3[:, 2]] * (1 - w3.sum(1)); s.wash = np.zeros(Hh * W, np.float32); s.wash[ix] = f_(s.cheek) + .55 * f_(s.nosetip); s.lipmap = np.zeros(Hh * W, np.float32); s.lipmap[ix] = f_(s.lipm); s.wash, s.lipmap = s.wash.reshape(Hh, W), s.lipmap.reshape(Hh, W); s.solid = (tid >= 0)
        if blush > 0:
            rc = np.zeros_like(cov); ck = s.cheek + .42 * s.nosetip; a_, b_ = s.CK.at(s.V); ca, cb = s.CK.at(ck); wd = lambda v: 2.5 * blush**.6 * np.clip((v - .50 + .40 * blush) / .75, 0, 1)**.9; m = np.maximum(ca, cb).ravel() > .02; I.strokes(a_[m], b_[m], wd(ca.ravel()[m]) * ws, wd(cb.ravel()[m]) * ws, cam, W, Hh, zb, rc, jit=.5 * u, seed=seed, bias=.0011); s.rose = rc
        # brows
        X = s.V; a, b = s.pinned(s.browA, X), s.pinned(s.browB, X); m = (a + b) / 2; pen(a, m, 1.5 * s.browW, 3.7 * s.browW, bias=.004); pen(m, b, 3.7 * s.browW, .8 * s.browW, bias=.004)
        s.eyework(pen, cam, W, Hh, tid, zb, cov, e, key, ws); return cov, zb, tid, bc, o, TT
    def eyework(s, pen, cam, W, Hh, tid, zb, cov, e, key, ws):
        for (ix, up, left) in s.lid:
            root = s.LV[ix]; c = s.eyes[0 if left else 1][2]; tt = np.linspace(-1, 1, len(root)); t6 = np.linspace(-1, 1, 60); cv = np.stack([np.polyval(np.polyfit(tt, root[:, q_], 4), t6) for q_ in range(3)], 1); cv = cv + nrm(cv - c) * .008; u = np.linspace(0, 1, 60); u = u if left else 1 - u
            w = (2.8 + 5.2 * np.sin(np.pi * np.clip(u * .85 + .18, 0, 1))**1.2) if up else (1.0 + 2.2 * u); pen(cv[:-1], cv[1:], w[:-1], w[1:], bias=.004, jit=.3)
            if up:
                rg = np.random.default_rng(2); n = 34; t = np.sort(rg.random(n)); i = (t * 59).astype(int); uu = u[i]; b0 = cv[i]; out = nrm(b0 - c); lat = nrm(np.gradient(cv, axis=0))[i] * (1 if left else -1); l = (.035 + .075 * uu**1.3) * rg.uniform(.75, 1.15, n); tip = b0 + (out * .75 + (.60 - 1.15 * ss(.25, -.45, ((b0 - c) @ (s.Rh @ np.array([0, 1., 0]))) / np.linalg.norm(b0 - c, axis=1)))[:, None] * (s.Rh @ np.array([0, 1., 0])) + lat * (.75 * (uu - .25))[:, None]) * l[:, None]; mid = (b0 + tip) / 2 - s.Rh @ np.array([0, .010, 0]); pen(b0, mid, np.full(n, 2.6), np.full(n, 1.7), bias=.006, jit=0); pen(mid, tip, np.full(n, 1.7), np.full(n, .4), bias=.006, jit=0)
        # the eye itself: a ring, a pupil, rays between, and a window of light left as paper
        up_ = s.Rh @ np.array([0, 1, 0]); 
        for v, T, c, r, ax in s.eyes:
            x = nrm(np.cross(up_, ax)); y = np.cross(ax, x); at = lambda th, a: c + (r * 1.004) * (np.sin(a)[..., None] * (np.cos(th)[..., None] * x + np.sin(th)[..., None] * y) + np.cos(a)[..., None] * ax); D = np.radians
            hl = nrm(nrm(key * [1, 1, 1] + nrm(e - c)) + 0) ; hp = c + r * nrm(nrm(e - c) * 1.0 + (-.24 * np.cross(nrm(e - c), up_) * -1 if False else 0) + key * .42); keep = lambda P: np.linalg.norm(P - hp, axis=-1) > r * .25
            th = np.linspace(0, 2 * np.pi, 73); P = at(th, np.full(73, D(29.5))); w = 2.6 + 2.2 * np.clip(np.sin(th), 0, 1); m = keep(P[:-1]); pen(P[:-1][m], P[1:][m], w[:-1][m], w[1:][m], bias=.0005, jit=.2, z=s.ze)
            for a0 in np.arange(1.2, 11.5, 1.7): P = at(th, np.full(73, D(a0))); m = keep(P[:-1]); pen(P[:-1][m], P[1:][m], np.full(m.sum(), 6.), np.full(m.sum(), 6.), bias=.0005, jit=0, z=s.ze)
            rg = np.random.default_rng(11); n = 96; t = np.linspace(0, 2 * np.pi, n, endpoint=False) + rg.uniform(-.02, .02, n); lo = D(29 - rg.uniform(4, 9, n) - 9 * np.clip(np.sin(t) + .15, 0, 1)); st = np.linspace(0, 1, 5)
            for j in range(4): A_, B_ = at(t, D(29) + (lo - D(29)) * st[j]), at(t, D(29) + (lo - D(29)) * st[j + 1]); m = keep(A_) & keep(B_); wq = 1.9 * (1 - .5 * st[j]) * (1 + .7 * np.clip(np.sin(t), 0, 1)); pen(A_[m], B_[m], wq[m], wq[m] * .85, bias=.0005, jit=0, z=s.ze)
            lo2 = D(11) + D(rg.uniform(2, 6, n)); A_, B_ = at(t, np.full(n, D(11))), at(t, lo2); m = keep(A_) & keep(B_); pen(A_[m], B_[m], np.full(m.sum(), 1.5), np.full(m.sum(), .6), bias=.0005, jit=0, z=s.ze)
