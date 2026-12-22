"""Every world the novel's words can settle into. Each form gives all N words a place at once.

A form is a dict: P centre, R direction the text runs, U its up, S em size, D day ink, K night ink, A opacity.
"""
import os, sys, time
import numpy as np, numba as nb
import figures as fg
from solve import *
from scipy.ndimage import gaussian_filter
from PIL import Image

bk = Book(); N = bk.n; W_ = bk.w.astype('f4')
rng = lambda s: np.random.default_rng(s)
f4 = lambda a: np.asarray(a, 'f4')
def mix(a, b, t):
    if np.ndim(t) == 1 and np.shape(a) != np.shape(t) and np.shape(b) != np.shape(t): t = np.asarray(t)[:, None]     # per-word weight on colours or points
    return a + (b - a) * t
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, 'f4') - a) / (b - a), 0, 1))
DARCY = np.isin(bk.norm, ['darcy', "darcy's"]); LIZZY = np.isin(bk.norm, ['elizabeth', "elizabeth's", 'lizzy', 'eliza', "lizzy's"])

def blank():
    return dict(P=np.zeros((N, 3), 'f4'), R=np.tile(f4([1, 0, 0]), (N, 1)), U=np.tile(f4([0, 1, 0]), (N, 1)), S=np.full(N, .05, 'f4'), D=np.tile(INK, (N, 1)), K=np.tile(MOON, (N, 1)), A=np.ones(N, 'f4'))

def cached(name, fn):
    f = B(f'form-{name}.npz')
    if os.path.exists(f): return dict(np.load(f))
    t = time.time(); r = fn(); np.savez(f, **r); print('built', name, round(time.time() - t, 1), 's', flush=True); return r

@nb.njit(cache=True)
def _pack(w, brk, measure, space, indent):
    """greedy line breaking; returns line number, x of the word's left edge, words in line, slack"""
    n = len(w); line = np.zeros(n, np.int64); x = np.zeros(n, np.float32); l = 0; cx = indent; first = 0
    for i in range(n):
        new = i > 0 and brk[i]
        if i > 0 and (new or cx + w[i] > measure):
            if not new and i - first > 1:
                gap = (measure - (cx - space)) / (i - first - 1)
                for j in range(first, i): x[j] += gap * (j - first)
            l += 1; cx = indent if new else 0.; first = i
        line[i] = l; x[i] = cx; cx += w[i] + space
    return line, x

# ---------------------------------------------------------------- the whole novel, typeset
PG = dict(em=.02, measure=25., lines=36, lead=1.36, cols=38, gx=31., gy=57.)
def pages():
    f = blank(); g = PG; brk = np.r_[True, bk.para[1:] != bk.para[:-1]]
    line, x = _pack(W_, brk, g['measure'], .27, 1.2)
    # chapter heads: centred, with air
    pg = line // g['lines']; row = line % g['lines']; col = pg % g['cols']; r = pg // g['cols']; rows = r.max() + 1
    X = (col - (g['cols'] - 1) / 2) * g['gx'] - g['measure'] / 2 + x + W_ / 2; Y = -((r - (rows - 1) / 2) * g['gy'] + (row - g['lines'] / 2) * g['lead'])
    f['P'][:, 0] = X * g['em']; f['P'][:, 1] = Y * g['em']; f['S'][:] = g['em']; f['line'] = line; f['page'] = pg
    return f

# ---------------------------------------------------------------- floor of text (stage for the sculptures)
def floor(idx, y=-.56, em=.075, half=21., pitch=1.55):
    f = {}; w = W_[idx]; line, x = _pack(w, np.zeros(len(idx), bool), 2 * half / em, .3, 0.)
    nl = line.max() + 1; z = (nl / 2 - line) * em * pitch
    P = np.stack([x * em + w * em / 2 - half, np.full(len(idx), y), -z * -1 * -1], 1); P[:, 2] = -(nl / 2 - line) * em * pitch * -1
    P[:, 2] = (line - nl / 2) * em * pitch
    return f4(P), np.tile(f4([1, 0, 0]), (len(idx), 1)), np.tile(f4([0, 0, -1]), (len(idx), 1)), np.full(len(idx), em, 'f4')

@nb.njit(cache=True)
def _layers(x, y, hw, hh, order, cell, gw, gh):
    c = np.zeros((gh, gw), np.float32); out = np.zeros(len(x), np.float32)
    for i in order:
        x0, x1 = int((x[i] - hw[i]) / cell), int((x[i] + hw[i]) / cell) + 1; y0, y1 = int((y[i] - hh[i]) / cell), int((y[i] + hh[i]) / cell) + 1
        x0, x1, y0, y1 = max(x0, 0), min(x1, gw), max(y0, 0), min(y1, gh); s = 0.; n = 0
        for a in range(y0, y1):
            for b in range(x0, x1): s += c[a, b]; n += 1; c[a, b] += 1
        out[i] = s / max(n, 1)
    return out
def layers(m, P, S, az, D, cy=0., full=1.6):
    """how many words lie over each word, seen from azimuth az: 0 = uppermost, 1 = well buried"""
    i = np.nonzero(m)[0]; a = np.radians(az); c = Cam(np.array([np.sin(a) * D, cy, np.cos(a) * D]), [0, cy, 0], 1 / D); u, v, z = c.uv(P[i].astype('f8')); k = D / z; u0, v0 = u.min() - .3, v.min() - .3; cell = .012 * (v.max() - v.min()) / 1.2
    o = _layers(u - u0, v - v0, W_[i] * S[i] * .5 * k * np.cos(a), S[i] * .30 * k, np.argsort(z), cell, int((u.max() - u0 + .3) / cell), int((v.max() - v0 + .3) / cell)); r = np.zeros(N, 'f4'); r[i] = np.clip(o / full, 0, 1); return r

LIKE_AZ, HATE_AZ, CD = -45., 45., 4.4
SK = 6200          # words in the three-way sculpture
SK0 = 3000
def words3():
    """the sculpture: one rigid cloud, LIKE from the left, HATE from the right, LOVE from exactly between"""
    H, W = 400, 1200; pic = lambda t, s: (letters_mask(t, 'AlfaSlab.ttf', s, H, W) > 128).astype('f4')
    pics = [pic('LIKE', [(0, .20), (.25, .385), (.435, .725), (.775, 1)]), pic('HATE', [(0, .245), (.28, .505), (.54, .75), (.79, 1)]), pic('LOVE', [(0, .20), (.235, .485), (.50, .765), (.80, 1)])]
    n = SK; idx = np.arange(SK0, SK0 + n); w = W_[idx]; r = rng(5)
    em = np.concatenate([np.full(700, .105), np.full(1300, .078), np.full(1900, .056), np.full(2300, .038)])
    # long words get the smaller sizes so that every one can fit between the letters' edges
    em = np.minimum(em, .34 / w)
    P, ok, rt = sculpt(pics, [LIKE_AZ, HATE_AZ, 0.], CD, 1., w, em, 0., depth=1.7, half_w=[1.32, 1.32, 1.75], tries=4000, soft=5)
    assert ok.mean() > .98, ok.mean()
    f = blank(); f['P'][idx] = P; f['S'][idx] = em; f['A'][idx] = ok * .93
    rest = np.setdiff1d(np.arange(N), idx); f['P'][rest], f['R'][rest], f['U'][rest], f['S'][rest] = floor(rest); f['A'][rest] = .55
    f['sc'] = np.isin(np.arange(N), idx); v = r.random(N)
    f['D'][:] = mix(INK, ROSE, f4(v < .3) * .5); f['K'][:] = mix(hexc('ffffff'), INDIGO_N, f4(v < .3) * .6); f['D'][rest] = mix(INK, PAPER, .12)
    f['v'] = f4(v)
    for k, a in (('ra', LIKE_AZ), ('rb', HATE_AZ), ('rc', 0.)): f[k] = layers(f['sc'], f['P'], f['S'], a, CD)
    return f

@nb.njit(cache=True, fastmath=True)
def _lookup(pic, u, v): 
    n = len(u); o = np.zeros(n, np.float32); H, W = pic.shape
    for i in range(n):
        x = int(u[i] * W); y = int(v[i] * H)
        if 0 <= x < W and 0 <= y < H: o[i] = pic[y, x]
    return o

DN = 11500; D0 = 40000
def duo():
    """one cloud, two people: Elizabeth from the left, Mr Darcy from the right"""
    e, d = fg.elizabeth(1), fg.darcy(1); e, d = [a[40:1180, 80:880] if k == 0 else a[40:1180, 100:900] for k, a in enumerate((e, d))]
    n = DN; idx = np.arange(D0, D0 + n); w = W_[idx]; em = np.concatenate([np.full(900, .066), np.full(2600, .046), np.full(3500, .032), np.full(4500, .022)]); em = np.minimum(em, .2 / w)
    P, ok, rt = sculpt([np.where(e > .02, np.maximum(e, .2), 0), np.where(d > .02, np.where(d > .85, .6, 1.), 0)], [LIKE_AZ, HATE_AZ], CD, 2.05, w, em, 0., depth=1.6, tries=3000, soft=5)
    print('duo ok', ok.mean())
    f = blank(); f['P'][idx] = P + [0, .46, 0]; f['S'][idx] = em; f['A'][idx] = ok * .93
    rest = np.setdiff1d(np.arange(N), idx); f['P'][rest], f['R'][rest], f['U'][rest], f['S'][rest] = floor(rest); f['A'][rest] = .5; f['sc'] = np.isin(np.arange(N), idx)
    # tone of each word in each view, for colour
    for key, az, pic in (('te', LIKE_AZ, e), ('td', HATE_AZ, d)):
        a = np.radians(az); c = Cam(np.array([np.sin(a), 0, np.cos(a)]) * CD, [0, 0, 0], 1 / CD); u, v, _ = c.uv(P); t = np.zeros(N, 'f4'); hw = 2.05 / 2
        t[idx] = _lookup(f4(pic), u / (hw * 800 / 1140) * .5 + .5, .5 - v / hw * .5); f[key] = t; f['r' + key[1]] = layers(f['sc'], f['P'], f['S'], az, CD, .46)
    return f

EN = 15500; E0 = 60000; MN = 4200
def mindful():
    """Elizabeth, with a cameo-shaped clearing in her head where he will not stop being"""
    e = fg.elizabeth(1)[40:1180, 80:880].copy(); H, W = e.shape; yy, xx = np.mgrid[0:H, 0:W]; cx, cy, rx, ry = 356, 398, 118, 146
    oval = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2; hole = oval < 1
    d = fg.darcy(1); s = .213; dd = np.asarray(Image.fromarray((d * 255).astype('u1')).resize((int(1000 * s), int(1200 * s)), Image.LANCZOS), 'f4') / 255
    mini = np.zeros_like(e); y0, x0 = cy - ry + 26, cx - 104; h = min(dd.shape[0], H - y0); mini[y0:y0 + h, x0:x0 + dd.shape[1]] = dd[:h]; mini *= oval < .88
    ew = np.where(hole, 0, e); full_ = e; n1, n2 = EN - MN, MN
    f = blank(); i1 = np.arange(E0, E0 + n1); i2 = np.arange(E0 + n1, E0 + EN); D = 5.2; tw = 2.05
    em1 = np.minimum(np.concatenate([np.full(1000, .066), np.full(2500, .046), np.full(3300, .032), np.full(n1 - 6800, .021)]), .2 / W_[i1])
    P1, o1, _ = sculpt([np.where(ew > .02, ew, 0)], [0.], D, tw, W_[i1], em1, 0., depth=1.7, tries=400, soft=5)
    em2 = np.minimum(np.concatenate([np.full(1200, .013), np.full(n2 - 1200, .0085)]), .05 / W_[i2])
    P2, o2, _ = sculpt([f4(mini > .3)], [0.], D, tw, W_[i2], em2, 0., depth=.12, tries=600, soft=2, seed=2)
    P3, o3, _ = sculpt([np.where(hole, 1., 0.)], [0.], D, tw, W_[i2], np.minimum(np.full(n2, .03), .12 / W_[i2]), 0., depth=1.7, tries=300, soft=5, seed=3)   # before he turns up, it is only hair
    f['P'][i1] = P1; f['S'][i1] = em1; f['A'][i1] = o1 * .92; f['P'][i2] = P2; f['S'][i2] = em2; f['A'][i2] = o2 * .95
    q = np.zeros((N, 3), 'f4'); q[i2] = P3; f['Pq'] = q
    c = Cam([0, 0, D], [0, 0, 0], 1 / D); u, v, _ = c.uv(P1); t = np.zeros(N, 'f4'); t[i1] = _lookup(f4(ew), u / (tw / 2 * W / H) * .5 + .5, .5 - v / (tw / 2) * .5); f['te'] = t
    f['i1'] = np.isin(np.arange(N), i1); f['i2'] = np.isin(np.arange(N), i2); f['sc'] = f['i1'] | f['i2']
    f['r'] = layers(f['sc'], f['P'], f['S'], 0., D); halo(f, ~f['sc'], 7.5, 24., em=(.032, .085), flat=.6, tilt=.3); f['A'][~f['sc']] = .42
    f['P'][:, 1] += .1; f['Pq'][:, 1] += .1; return f

def halo(f, m, r0, r1, seed=8, em=(.05, .16), flat=.5, tilt=.32):
    """sentences on orbits: each run of ~26 words shares a ring, so lines of prose stay lines of prose"""
    i = np.nonzero(m)[0]; n = len(i); run = (np.arange(n) // 26); k = run.max() + 1; r = rng(seed)
    rad = (r0 + (r1 - r0) * r.random(k) ** .8)[run]; e = np.interp(rad, [r0, r1], em); inc = r.normal(0, tilt, (k, 2))[run]; ph = (r.random(k) * 2 * np.pi)[run]; hgt = (r.normal(0, flat, k) * 1.)[run] * rad * .45
    c = np.cumsum(W_[i] + .35); c0 = np.zeros(k); s0 = np.searchsorted(run, np.arange(k)); c0 = (c[s0] - W_[i][s0] - .35)[run]; s = (c - c0 - W_[i] / 2) * e
    f.setdefault('orb', np.zeros((N, 6), 'f4')); f['orb'][i] = np.stack([rad, ph + s / rad, hgt, inc[:, 0], inc[:, 1], (.5 + .5 * r.random(k))[run]], 1); f['S'][i] = e; f['halo'] = m
    p, rr, uu = orbit(f['orb'][i], 0.); f['P'][i] = p; f['R'][i] = rr; f['U'][i] = uu

def orbit(o, ang):
    """positions on the rings after they have all turned by ang (inner rings faster)"""
    rad, ph, h, ix, iz, sp = o.T; a = ph + ang * sp * (3.4 / rad) ** .7; c, s = np.cos(a), np.sin(a)
    P = np.stack([rad * s, h + rad * (c * ix + s * iz), rad * c], 1); R = np.stack([c, (-s * ix + c * iz), -s], 1); R /= np.linalg.norm(R, axis=1, keepdims=True)
    return f4(P), f4(R), np.tile(f4([0, 1, 0]), (len(o), 1))

def vortex():
    f = blank(); halo(f, np.ones(N, bool), 1.3, 19., seed=4, em=(.055, .26), flat=.11, tilt=.075); q = f['orb'][:, 0], f['orb'][:, 1]; f['A'][:] = .16 + .84 * (.5 + .5 * np.sin(2 * q[1] - 4.2 * np.log(q[0]))) ** 1.6; f['A'][DARCY | LIZZY] = 1.; f['S'][DARCY | LIZZY] *= 1.25
    f['D'][DARCY] = INDIGO; f['D'][LIZZY] = ROSE; f['K'][DARCY] = INDIGO_N; f['K'][LIZZY] = ROSE_N; return f

# ---------------------------------------------------------------- the eye, and the tunnel behind its pupil
EY = dict(pupil=.40, iris=1.06, hw=2.35, up=1.22, lo=.86)
def lid(x, b=0., which='u'):
    q = np.clip(np.abs(x) / EY['hw'], 0, 1); sk = .10 * x
    if which == 'u': o = EY['up'] * (1 - q ** 2.35) ** .82 + sk * .9 * (1 - q); c = -EY['lo'] * .82 * (1 - q ** 2.1) ** .9; return o + (c - o) * b
    return -EY['lo'] * (1 - q ** 2.1) ** .9 + sk * .5 * (1 - q) + .06 * b
WIDE = lambda off, k: 1 + np.where(k == 7, .62, .16) * off      # how far a contour of the skin runs past the corners of the eye
def eye():
    f = blank(); r = rng(21); P, R, U, S, A = f['P'], f['R'], f['U'], f['S'], f['A']; kind = np.zeros(N, 'i4'); par = np.zeros((N, 4), 'f4'); i = 0
    def run(n_words, em, fn, k, tone=1., space=.3):
        """lay the next n words along a curve given by fn(arc length) -> pos, tangent, normal, extra"""
        nonlocal i
        j = np.arange(i, min(i + n_words, N)); i += len(j); s = (np.cumsum(W_[j] + space) - W_[j] / 2 - space) * em
        p, t, u, ex = fn(s); P[j], R[j], U[j] = p, t, u; S[j] = em; kind[j] = k; A[j] = tone; par[j] = ex; return j
    # 1 iris: radial lines of prose running into the pupil (text direction inwards)
    pu, ir = EY['pupil'], EY['iris']
    for lay in range(5):
        m = 150 + 22 * lay; em = [.030, .026, .022, .019, .034][lay]
        for k in range(m):
            th = 2 * np.pi * (k + r.random() * .5 + lay * .37) / m; a, b = [(1., .0), (1., .34), (.72, 0.), (.42, 0.), (1., .62)][lay]; a -= .06 * r.random(); L = (a - b) * (ir - pu)
            c, s_ = np.cos(th), np.sin(th); n = 1; est = int(L / (em * 2.75)) + 1
            def fn(s, a=a, b=b, c=c, s_=s_, th=th):
                q = np.clip(a - s / (ir - pu), -.02, 1); rr = pu + q * (ir - pu); return np.stack([rr * c, rr * s_, .0 * rr + .10 * q + .02 * lay], 1), np.tile([-c, -s_, 0], (len(s), 1)), np.tile([s_, -c, 0], (len(s), 1)), np.stack([q, np.full(len(s), th), s * 0 + lay, s * 0], 1)
            run(est, em, fn, 1, .55 + .45 * r.random())
    # 2 limbal ring and pupil edge
    for rr0, em, t in [(1.075, .036, 1.), (1.052, .034, 1.), (1.03, .03, .95), (1.005, .026, .7), (.985, .024, .45), (.415, .026, 1.), (.40, .026, 1.), (.43, .02, .8)]:
        fn = lambda s, rr0=rr0: (lambda a: (np.stack([rr0 * np.sin(a), rr0 * np.cos(a), a * 0 + .12], 1), np.stack([np.cos(a), -np.sin(a), a * 0], 1), np.stack([np.sin(a), np.cos(a), a * 0], 1), np.stack([a * 0 + (rr0 - pu) / (ir - pu), np.pi / 2 - a, a * 0 + 9, a * 0], 1)))(s / rr0)
        run(int(2 * np.pi * rr0 / em / 2.75), em, fn, 1, t)
    # 3 white of the eye: thin, quiet lines
    for y in np.linspace(-1.0, 1.25, 40):
        fn = lambda s, y=y: (np.stack([s - EY['hw'], s * 0 + y + .10 * np.cos((s - 2.35) * .8), s * 0 - .02], 1), np.tile([1., 0, 0], (len(s), 1)), np.tile([0, 1., 0], (len(s), 1)), np.stack([s * 0] * 4, 1))
        run(int(4.7 / .05 / 2.75), .05, fn, 3, .24)
    # 4 upper rim, 5 lower rim, 6 crease, 7 skin contours: parameter = (x, offset, side)
    xs = np.linspace(-1, 1, 400) * EY['hw']
    def contour(off, em, k, tone, span=1., which='u'):
        x = xs * span * WIDE(off, k); y = lid(xs, 0, which); seg = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]
        fn = lambda s: (np.zeros((len(s), 3)), np.tile([1., 0, 0], (len(s), 1)), np.tile([0, 1., 0], (len(s), 1)), np.stack([np.interp(s, seg, xs), s * 0 + off, s * 0 + (1 if which == 'u' else -1), s * 0 + span], 1))
        run(int(seg[-1] / em / 2.72), em, fn, k, tone)
    for lay in range(3):
        for o in np.linspace(0, .10, 6): contour(o + .004 * lay, .045 - .006 * lay, 4, 1.)
    for o in np.linspace(0, .035, 3): contour(o, .03, 5, .8, which='l')
    for o in (.30, .315, .33, .35): contour(o, .034, 6, .85)
    for k, o in enumerate(np.linspace(.14, .29, 6)): contour(o, .036, 6, .30)
    for k, o in enumerate(np.r_[np.linspace(.42, 1.0, 12), np.linspace(1.1, 3.4, 24)]): contour(o, .045 + .02 * o, 7, max(.38 - .05 * o, .1))
    for k, o in enumerate(np.r_[np.linspace(.12, 1.0, 14), np.linspace(1.1, 3.2, 22)]): contour(o, .042 + .02 * o, 7, max(.34 - .05 * o, .1), which='l')
    # 8 lashes, 9 brow
    for k in range(120):
        x0 = np.interp(k / 119, [0, 1], [-2.25, 2.3]) + r.normal(0, .012); L = (.36 + .34 * abs(np.sin(k * 1.7))) * (.7 + .5 * (k / 119)); lean = x0 / 2.35 * .95 + .15
        run(int(L / .036 / 2.75) + 2, .036, lambda s, x0=x0, lean=lean: (np.zeros((len(s), 3)), np.tile([1., 0, 0], (len(s), 1)), np.tile([0, 1., 0], (len(s), 1)), np.stack([s * 0 + x0, s, s * 0 + lean, s * 0 + 1], 1)), 8, 1.)
    for k in range(66):
        x0 = np.interp(k / 65, [0, 1], [-1.9, 2.15]) + r.normal(0, .015); L = .16 + .12 * r.random()
        run(int(L / .024 / 2.75) + 1, .024, lambda s, x0=x0: (np.zeros((len(s), 3)), np.tile([1., 0, 0], (len(s), 1)), np.tile([0, 1., 0], (len(s), 1)), np.stack([s * 0 + x0, s, s * 0 + x0 / 2.35 * .8, s * 0 - 1], 1)), 8, .75)
    for k in range(420):
        q = r.random(); x0 = -2.3 + 4.9 * q; base = 2.12 + .42 * np.sin(np.pi * min(q * .92 + .12, 1)) - .10 * q; th = .26 * (1 - q) ** .55 * (q + .06) ** .15; y0 = base + (r.random() - .5) * th * 1.5; a = np.interp(q, [0, .3, 1], [1.05, .35, -.32]) + r.normal(0, .08); L = .42 + .25 * r.random()
        c, s_ = np.cos(a), np.sin(a); run(int(L / .042 / 2.75) + 1, .042, lambda s, x0=x0, y0=y0, c=c, s_=s_: (np.stack([x0 + s * c, y0 + s * s_ - .18 * s * s, s * 0 + .2], 1), np.tile([c, s_, 0], (len(s), 1)), np.tile([-s_, c, 0], (len(s), 1)), np.stack([s * 0] * 4, 1)), 9, .95)
    print('eye uses', i)
    # 0 tunnel: everything left, in long lines down the pupil
    m = 104; rest = N - i; per = rest // m; deep = np.concatenate([np.arange(i + (k + 1) * per - 50, i + (k + 1) * per) for k in range(m)])
    for k in range(m):
        th = 2 * np.pi * k / m; c, s_ = np.cos(th), np.sin(th); em = .034
        run(per if k < m - 1 else N - i, em, lambda s, th=th, c=c, s_=s_: (np.stack([pu * c + s * 0, pu * s_ + s * 0, -s], 1), np.tile([0, 0, -1.], (len(s), 1)), np.tile([s_, -c, 0], (len(s), 1)), np.stack([s, s * 0 + th, s * 0, s * 0], 1)), 0, .9)
    for key, a, seed in (('mD', fg.darcy(1)[60:1180, 60:940], 1), ('mE', fg.elizabeth(1)[60:1180, 60:940], 2)):
        n = 5200; j = deep; em = np.minimum(np.concatenate([np.full(500, .013), np.full(1700, .0085), np.full(3000, .0055)]), .045 / W_[j]); Q, ok, _ = sculpt([np.where(a > .02, np.maximum(a, .35), 0)], [0.], 7., .56, W_[j], em, 0., depth=.03, tries=400, soft=4, seed=seed)
        f[key] = f4(Q); f[key + 's'] = f4(em); f[key + 't'] = _lookup(f4(a), f4(Q[:, 0] / (.56 * 880 / 1120) + .5), f4(.5 - Q[:, 1] / .56))
    f['deep'] = deep; f['kind'] = kind; f['par'] = par; return f

# ---------------------------------------------------------------- Darcy, twelve feet tall; Elizabeth at his boots
CN = 41000; C0 = 20000; CH = 6.4
def colossus():
    d = fg.full('d', 1); f = blank(); n1 = CN - 8600; i1 = np.arange(C0, C0 + n1); H, W = d.shape; r = rng(3)
    em = np.minimum(np.concatenate([np.full(2600, .15), np.full(6000, .10), np.full(9000, .068), np.full(n1 - 17600, .046)]), .42 / W_[i1])
    P, ok, _ = sculpt([np.where(d > .02, np.maximum(d, .15), 0)], [0.], 26., CH, W_[i1], em, 0., depth=.42, tries=400, soft=5); P[:, 1] += CH / 2 - .56
    f['P'][i1] = P; f['S'][i1] = em; f['A'][i1] = ok * .94
    e = fg.full('e', 1); i2 = np.arange(C0 + n1, C0 + CN); em2 = np.minimum(np.concatenate([np.full(1200, .030), np.full(2600, .018), np.full(4800, .011)]), .075 / W_[i2]); eh = 2.1
    P, ok, _ = sculpt([f4(e > .3)], [0.], 26., eh, W_[i2], em2, 0., depth=.1, tries=400, soft=5); P += [2.35, eh / 2 - .56, .5]
    f['P'][i2] = P; f['S'][i2] = em2; f['A'][i2] = ok * .95; f['lz'] = np.isin(np.arange(N), i2); f['sc'] = np.isin(np.arange(N), np.r_[i1, i2])
    f['r'] = layers(f['sc'], f['P'], f['S'], 0., 26., CH / 2 - .56); rest = np.nonzero(~f['sc'])[0]; f['P'][rest], f['R'][rest], f['U'][rest], f['S'][rest] = floor(rest); f['A'][rest] = .5
    c = Cam([0, 0, 26.], [0, 0, 0], 1 / 26.); u, v, _ = c.uv(f['P'][i1] - f4([0, CH / 2 - .56, 0])); tn = _lookup(f4(d), u / (CH / 2 * W / H) * .5 + .5, .5 - v / (CH / 2) * .5); f['A'][i1] *= .8 + .2 * sm(.45, .8, tn); f['D'][i1] = mix(mix(hexc('b98a45'), hexc('8a5a34'), f4(r.random(n1))), mix(INDIGO, INK, f4(r.random(n1)) * .9), f4(sm(.45, .8, tn))); f['K'][i1] = mix(INDIGO_N, MOON, f4(r.random(n1))); f['D'][i2] = ROSE; f['K'][i2] = ROSE_N; return f

# ---------------------------------------------------------------- the sisters, in their frames
def sisters():
    f = blank(); names = ['jane', 'mary', 'kitty', 'lydia']; per = 9000; g = np.zeros(N, 'i4') - 1; i = 2000; hue = [ROSE, INK, VIOLET, GOLD]; hun = [ROSE_N, MOON, VIOLET_N, GOLD_N]
    for k, nm in enumerate(names):
        a = fg.sister(nm)[0:1200, 40:860]; a = a[:, ::-1] if k >= 2 else a; j = np.arange(i, i + per); em = np.minimum(np.concatenate([np.full(1200, .045), np.full(2600, .031), np.full(per - 3800, .021)]), .16 / W_[j])
        P, ok, _ = sculpt([np.where(a > .02, a, 0)], [0.], 7., 1.52, W_[j], em, 0., depth=.10, tries=300, soft=5, seed=k); f['P'][j] = P + [0, -.02, 0]; f['S'][j] = em; f['A'][j] = ok * .93; g[j] = k; f['D'][j] = mix(INK, hue[k], .55); f['K'][j] = mix(MOON, hun[k], .5); i += per
        for rr, e, t in [(1.0, .05, 1.), (1.055, .06, 1.), (1.115, .05, 1.), (1.165, .036, .8), (.955, .03, .6)]:      # the frame: prose running round an oval
            th = np.linspace(0, 2 * np.pi, 800); x, y = .72 * rr * np.sin(th), .93 * rr * np.cos(th); seg = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]; n = int(seg[-1] / e / 2.72); j = np.arange(i, i + n); i += n
            s = (np.cumsum(W_[j] + .3) - W_[j] / 2) * e; s *= seg[-1] / (s[-1] + W_[j[-1]] * e * .5 + .3 * e); q = np.interp(s, seg, th); f['P'][j] = np.stack([.72 * rr * np.sin(q), .93 * rr * np.cos(q), q * 0 + .06], 1); R = norm3(np.stack([.72 * np.cos(q), -.93 * np.sin(q), q * 0], 1)); f['R'][j] = R; f['U'][j] = np.stack([-R[:, 1], R[:, 0], q * 0], 1); f['S'][j] = e; f['A'][j] = t; g[j] = k; f['D'][j] = GOLD * .8; f['K'][j] = GOLD_N
    f['g'] = g; f['sc'] = g >= 0; f['r'] = layers(f['sc'], f['P'] + np.stack([g * 2.2, g * 0, g * 0], 1), f['S'], 0., 40.); halo(f, g < 0, 10.5, 26., em=(.04, .10), flat=.6, tilt=.3); f['A'][g < 0] = .42; f['P'][g < 0, 2] -= 0; return f

# ---------------------------------------------------------------- the two of them, face to face
def facing():
    e, d = fg.elizabeth(1)[40:1180, 60:900], fg.darcy(1)[40:1180, 100:960]; f = blank(); r = rng(9); g = np.zeros(N, 'i4')
    for k, (a, i0, cx) in enumerate(((e, 60000, -1.12), (d, 80000, 1.12))):
        n = 17000; j = np.arange(i0, i0 + n); em = np.minimum(np.concatenate([np.full(2400, .056), np.full(5000, .038), np.full(n - 7400, .025)]), .2 / W_[j]); P, ok, _ = sculpt([np.where(a > .02, np.maximum(a, .12), 0)], [0.], 5.6, 2.05, W_[j], em, 0., depth=1.3, tries=400, soft=5, seed=k)
        # shift in the picture plane, along each word's own line of sight
        P[:, 0] += cx * (5.6 - P[:, 2]) / 5.6; f['P'][j] = P; f['S'][j] = em; f['A'][j] = ok * .93; g[j] = k + 1; c = [(ROSE, ROSE_N), (INDIGO, INDIGO_N)][k]; q = f4(r.random(n) < .5); f['D'][j] = mix(c[0], INK, q * .6); f['K'][j] = mix(c[1], MOON, q * .5)
    f['g'] = g; f['sc'] = g > 0; f['r'] = layers(f['sc'], f['P'], f['S'], 0., 5.6); halo(f, g == 0, 8., 24., em=(.034, .09), flat=.6, tilt=.3); f['A'][g == 0] = .42; return f

# ---------------------------------------------------------------- his letter
LN = 420
def letter():
    f = blank(); i0 = bk.marks['letter']; j = np.arange(i0, i0 + LN); em = .1; line, x = _pack(W_[j], np.zeros(LN, bool), 27., .3, 2.); f['P'][j] = np.stack([(x + W_[j] / 2 - 13.5) * em, -(line - line.max() / 2) * em * 1.55, line * 0.], 1); f['S'][j] = em
    f['sheet'] = np.isin(np.arange(N), j); f['line'] = np.zeros(N, 'f4'); f['line'][j] = line + x / 27.; halo(f, ~f['sheet'], 8., 24., seed=12, em=(.034, .09), flat=.7, tilt=.35); f['A'][~f['sheet']] = .42; return f

# ---------------------------------------------------------------- hills that turn into sea that turns into a lake
PN = 13000; SN = 7500
def land():
    f = blank(); g = np.zeros(N, 'i4'); a = fg.pemberley(); r = rng(6); j = np.arange(90000, 90000 + PN); em = np.minimum(np.concatenate([np.full(3000, .12), np.full(PN - 3000, .085)]), .3 / W_[j])
    P, ok, _ = sculpt([np.where(a > .02, a, 0)], [0.], 60., 3.1, W_[j], em, 0., depth=.15, tries=500, soft=4); f['P'][j] = P; f['S'][j] = em; f['A'][j] = ok * .95; g[j] = 1
    j = np.arange(90000 + PN, 90000 + PN + SN); i = 0                      # sun: rings of prose
    rr = .07
    while i < SN and rr < 14:
        core = rr < 2.3; e = .085 if core else .13 + .02 * (rr - 2.3); n = max(3, int(2 * np.pi * rr / e / 2.9)); k = j[i:i + n]; s = (np.cumsum(W_[k] + .4) - W_[k] / 2) * e; s *= 2 * np.pi * rr / (s[-1] + e * 2); q = s / rr + rr * 40; f['P'][k] = np.stack([rr * np.sin(q), rr * np.cos(q), q * 0], 1); f['R'][k] = np.stack([np.cos(q), -np.sin(q), q * 0], 1); f['U'][k] = np.stack([np.sin(q), np.cos(q), q * 0], 1); f['S'][k] = e * (1.5 if core else 1.); f['A'][k] = 1. if core else max(.75 - .062 * (rr - 2.3), .05); i += n; rr += e * (.62 if core else 2.3)
    f['A'][j[i:]] = 0; f['P'][j[i:]] = [0, 0, 0]
    g[j] = 2; rest = np.nonzero(g == 0)[0]; m = len(rest); rows = 460; z = 3. - np.arange(rows) * .115 * (1 + np.arange(rows) / 330.); w = W_[rest]; em = .115
    # rows get wider with distance; words are dealt to them in reading order
    half = 5 + np.abs(z - 3) * .95; tot = np.cumsum(2 * half); c = np.cumsum((w + .3) * em); c *= tot[-1] / c[-1]; row = np.minimum(np.searchsorted(tot, c), rows - 1); x = c - np.r_[0, tot[:-1]][row] - half[row]; st = tot[-1] / ((w + .3).sum() * em)
    f['P'][rest] = np.stack([x, x * 0, z[row]], 1); f['S'][rest] = em * min(st, 1.25); f['g'] = g; f['rnd'] = f4(r.random((N, 3))); return f

ALL = dict(pages=pages, vortex=vortex, mindful=mindful, eye=eye, words3=words3, duo=duo, colossus=colossus, sisters=sisters, facing=facing, letter=letter, land=land)
def load(names=None): return {k: cached(k, ALL[k]) for k in (names or ALL)}
if __name__ == '__main__': load(sys.argv[1:] or None)
