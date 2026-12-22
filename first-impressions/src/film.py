"""The film: one shot, 121,980 words. state(t) says where every word is; camera(t) says where you stand."""
import sys, json, os
import numpy as np, numba as nb
from scipy.interpolate import PchipInterpolator
from forms import *
from forms import _lookup

F = load(); T = json.load(open(os.path.join(ROOT, 'assets/lyrics-timing.json'))); BEATS = np.array(T['beats']); DUR = 151.32
PHI = f4(rng(77).random((N, 4))); ORDER = f4(np.arange(N) / N); ONE = np.ones(N, 'f4')
ease = lambda a, b, t: float(sm(a, b, t))
def beat(t, d=.22):
    """1 on each beat, decaying"""
    k = np.searchsorted(BEATS, t) - 1; return float(np.exp(-(t - BEATS[k]) / d)) if k >= 0 else 0.
def hit(t, *ts, d=.3): return float(sum(np.exp(-(t - q) / d) for q in ts if t >= q))

# ------------------------------------------------------------------ living forms
def st(f, **k): o = {q: f[q] for q in 'PRUSDKA'}; o.update(k); return o
def turning(f, t, sp=.10, t0=0.):
    m = f['halo']; P, R, U = f['P'].copy(), f['R'].copy(), f['U'].copy()
    P[m], R[m], U[m] = orbit(f['orb'][m], sp * (t - t0)); return P, R, U

def s_pages(t):
    f = F['pages']; o = st(f)
    if t < 60:
        P, D, S = f['P'].copy(), f['D'].copy(), f['S']
        w = ease(5.0, 5.9, t); D[DARCY] = mix(INK, INDIGO, w)                         # "that boy": every Darcy in the book
        lift = w * (1.2 + 1.6 * PHI[DARCY, 1]) * (1 + .15 * np.sin(t * 3 + PHI[DARCY, 0] * 6)); P[DARCY, 2] += lift; S = S.copy(); S[DARCY] *= 1 + w * (4.5 + 5 * PHI[DARCY, 2] ** 2)
        r = np.hypot(P[:, 0] * .9, P[:, 1] + 3.5); w2 = t - 7.40
        if w2 > 0: q = r - w2 * 17; P[:, 2] += f4(1.5 * np.exp(-(q / 1.5) ** 2) * min(1, w2 * 8))           # "worst" lands like a stone in a pond
        A = np.where(DARCY, 1., 1 - .25 * w); return dict(o, P=P, D=D, S=S, A=f4(A))
    return o
def s_end(t):
    f = F['pages']; i0 = bk.marks['end']; m = np.arange(N); on = (m >= i0) & (m < i0 + 12); w = ease(145.2, 147.2, t)
    A = np.where(on, 1., 1 - .80 * w); D = f['D'].copy(); D[on] = mix(INK, ROSE, ease(145.6, 147.4, t)); return dict(st(f), A=f4(A), D=D)
def s_vortex(t): f = F['vortex']; P, R, U = turning(f, t, .55, 9.); return dict(st(f), P=P, R=R, U=U)

def s_mind(t):
    f = F['mindful']; P, R, U = turning(f, t, .12, 13.); D, A = f['D'].copy(), f['A'].copy(); i1, i2 = f['i1'], f['i2']; h = f['te'][i1]
    hair = sm(.62, .9, h)[:, None]; D[i1] = mix(ROSE * .98, mix(ROSE, INK, .72), hair); D[i2] = mix(mix(ROSE, INK, .72), INDIGO, ease(16.0, 17.3, t))
    A[i1] = A[i1] * (.62 + .38 * sm(.3, .8, h)); w = ease(16.2, 17.75, t); k = sm(0, 1, np.clip(w * 1.6 - PHI[i2, 0] * .6, 0, 1))
    P[i2] = mix(f['Pq'][i2], P[i2], k) + f4(np.sin(np.pi * k)[:, None] * (PHI[i2, 1:4] - .5) * .5); A[i2] *= .9
    c = f4([.10, -.72, 0]); d = P - c; r = np.linalg.norm(d, axis=1); amp = 0                                      # heartbeat, out from the breast
    for q in (20.44, 20.72, 21.55, 21.83, 22.4): 
        if t > q: amp = amp + .13 * np.exp(-((r - (t - q) * 3.6) / .16) ** 2) * np.exp(-(t - q) * 1.6)
    if np.ndim(amp): P += f4(d / np.maximum(r, .2)[:, None] * amp[:, None]); D += f4((ROSE * 1.15 - D) * np.clip(amp * 6, 0, 1)[:, None])
    return dict(st(f), P=P, R=R, U=U, D=D, A=A, S=f['S'] * (1 + (0 if np.ndim(amp) == 0 else f4(2.2 * amp))))

def eye_state(t, b, dil, look, ink, ink_k, sc, bend=0., stripes=1., rev=None):
    f = F['eye']; k, p = f['kind'], f['par']; P, R, U, A = f['P'].copy(), f['R'].copy(), f['U'].copy(), f['A'].copy(); pu0, ir = EY['pupil'], EY['iris']; pu = pu0 * dil
    m = k == 1; q = p[m, 0]; th = p[m, 1]; rr = pu + q * (ir - pu); rr = np.where(p[m, 2] == 9, np.where(q > .5, q * (ir - pu0) + pu0, pu + (q * (ir - pu0))), rr)
    c, s = np.cos(th), np.sin(th); P[m, 0], P[m, 1] = rr * c + look[0], rr * s + look[1]; A[m] *= .75 + .25 * np.sin(th * 7 + q * 5 + t * .6)
    up = lid(P[:, 0], b); lo = lid(P[:, 0], b, 'l'); g = (k == 1) | (k == 3); A[g] *= sm(-.02, .05, up[g] - P[g, 1]) * sm(-.02, .05, P[g, 1] - lo[g])
    m = k == 0; ds = np.maximum(p[m, 0] - sc, 0); P[m, 0] = P[m, 0] * dil + f4(bend * np.sin(t * .9) * ds ** 2) + look[0]; P[m, 1] = P[m, 1] * dil + f4(bend * np.cos(t * .7) * ds ** 2) + look[1]; A[m] *= 1 - ease(.25, .6, b)
    out = ease(-9., 3., camz(t)); D, K, S = f['D'].copy(), f['K'].copy(), f['S'].copy(); fig = ease(1.0, 4., camz(t)) if rev is None else rev
    if out > 0: m = k == 0; S[m] *= 1 + 1.6 * out; A[m] *= 1. if ink is ROSE else 1 - .95 * out
    if fig > 0: j = f['deep']; q = ink is ROSE; nm = 'mD' if q else 'mE'; sz = dil / 1.2 if q else dil / .95; P[j] = f[nm] * sz + f4([look[0], look[1], .16]); R[j] = [1, 0, 0]; U[j] = [0, 1, 0]; S[j] = f[nm + 's'] * sz; A[j] = fig * (1 - ease(.25, .6, b)) * (.95 if q else 1.)
    m = (k >= 4) & (k <= 7); x0, off, side, sp = p[m].T; x = x0 * sp * WIDE(off, k[m]); e = .01; A[m] *= np.where(k[m] == 7, 1 - sm(.55, 1., np.abs(x0) / EY['hw']), 1.)
    def yy(x0):
        w = np.where(side > 0, np.clip(1 - off / .34, 0, 1), 0); bb = b * w; uo = EY['up'] * (1 - np.clip(np.abs(x0) / EY['hw'], 0, 1) ** 2.35) ** .82
        y1 = lid(x0, bb) + off * (1 - .35 * (x0 / EY['hw']) ** 2) * (1 + .3 * np.maximum(off - .4, 0)); y2 = lid(x0, b, 'l') - off * (1 - .3 * (x0 / EY['hw']) ** 2); return np.where(side > 0, y1, y2)
    x0 = np.clip(x0, -EY['hw'] * .998, EY['hw'] * .998); y = yy(x0); dy = (yy(x0 + e) - yy(x0 - e)) / (2 * e); L = np.sqrt(1 + dy * dy); P[m] = f4(np.stack([x, y, .16 + .05 * off * 0], 1)); R[m] = f4(np.stack([1 / L, dy / L, L * 0], 1)); U[m] = f4(np.stack([-dy / L, 1 / L, L * 0], 1))
    m = k == 8; x0, s, lean, side = p[m].T; bb = np.where(side > 0, b, 0); dx, dyy = lean * (1 - .3 * bb), np.where(side > 0, 1 - 1.75 * bb, -1.); cur = s * s * np.where(side > 0, .55 * (1 - 1.8 * bb), -.3); L = np.hypot(dx, dyy); y0 = np.where(side > 0, lid(x0, b) + .09, lid(x0, b, 'l') - .03)
    tx, ty = dx / L, dyy / L + 2 * cur / np.maximum(s, .05) * .5; L2 = np.hypot(tx, ty); P[m] = f4(np.stack([x0 + dx / L * s, y0 + dyy / L * s + cur, s * 0 + .22], 1)); R[m] = f4(np.stack([tx / L2, ty / L2, s * 0], 1)); U[m] = f4(np.stack([-ty / L2, tx / L2, s * 0], 1)); fl = (tx < 0) & 0
    m = k == 1; hz = sm(.02, .55, p[m, 0])[:, None]; gold, goldn = GOLD, GOLD_N
    D[m] = mix(mix(gold, ink, .35), mix(ink, INK, .30), hz); K[m] = mix(goldn, ink_k, hz); m = k == 0; w = f4(.5 + .5 * np.sin(p[m, 1] * 3 + p[m, 0] * .55 - t * .4))[:, None] ** 2 * stripes; D[m] = mix(mix(INK, ink, .25), ink, w); K[m] = mix(mix(ink_k, MOON, .3), ink_k, w)
    if out > 0: D[m] = mix(D[m], mix(INK, ink, .22), .9 * out); pass
    if fig > 0: tn = f[nm + 't'][:, None]; D[j] = np.where(tn > .85, hexc('f7efe0') * .80, hexc('fffaf0')); K[j] = np.where(tn > .85, hexc('ff6f8e'), hexc('ffd3dc'))
    return dict(st(f), P=P, R=R, U=U, A=A, D=D, K=K, S=S)

BL1 = lambda t: max(ease(34.35, 34.47, t) - ease(34.50, 34.68, t), ease(35.62, 35.95, t))
def s_eye1(t): 
    d = 1 + .22 * ease(33.0, 34.0, t) + .03 * np.sin(t * 5); lk = (.035 * np.sin(t * 1.3) * ease(31, 32, t), .02 * np.sin(t * 1.9)); return eye_state(t, BL1(t), d, lk, ROSE, ROSE_N, -camz(t), .010 * (1 - ease(29.5, 31.2, t)))
def s_eye2(t):
    d = .82 + .75 * ease(88.9, 91.4, t); b = max(1 - ease(86.6, 87.3, t), ease(88.42, 88.52, t) - ease(88.55, 88.72, t)); return eye_state(t, b, d, (0, 0), INDIGO, INDIGO_N, -camz(t), .0, rev=ease(87.2, 88., t) * (1 - ease(90.7, 91.2, t)))

def s_words(t):
    f = F['words3']; P, A = f['P'], f['A']; o = st(f); D, K, v = f['D'], f['K'], f['v']; sc = f['sc']; S = f['S']
    if t > 100:                                                             # last chorus: the floor breathes with the band
        P = P.copy(); m = ~sc; r = np.hypot(P[m, 0], P[m, 2]); q = 1 - ease(125.5, 127.5, t); k = np.searchsorted(BEATS, t) - 1; P[m, 1] += f4(q * .10 * np.exp(-((r - (t - BEATS[k]) * 9 - .8) / 1.0) ** 2) * np.exp(-.12 * r))
        w = ease(126, 131, t)
        if w > 0: K = K.copy(); K[sc] = mix(K[sc], mix(hexc('7a0d30'), hexc('a3163f'), f4(v[sc] < .5)), w); K[m] = mix(K[m], hexc('ffd9d2'), w); D = D.copy(); D[sc] = mix(D[sc], mix(ROSE, INDIGO, f4(v[sc] < .5)), ease(126, 128, t)); A = A.copy(); A[m] *= 1 - .55 * ease(132., 134., t)
        if t > 133.9: A = np.where(sc, np.minimum(A * 1.06, 1), A)
    return dict(o, P=P, D=D, K=K, A=f4(A), S=S)

def s_duo(t):
    f = F['duo']; D, K, A, P, S = f['D'].copy(), f['K'].copy(), f['A'].copy(), f['P'], f['S']; m = f['sc']; w = ease(57.0, 58.3, t); hE = sm(.62, .9, f['te'][m])[:, None]; hD = sm(.55, .9, f['td'][m])[:, None]
    v = PHI[m, 0][:, None]; e = mix(mix(ROSE, VIOLET, f4(v < .3) * .6), mix(ROSE, INK, .74), hE); D[m] = mix(e, mix(INDIGO, INK, .6 * hD), w); td = f['td'][m]; dk = mix(INDIGO_N * .58, INDIGO_N * .82, f4(v < .35)); fc = mix(hexc('d9d6ea'), INDIGO_N, f4(v < .25) * .5); K[m] = mix(ROSE_N, np.where((td > .85)[:, None], dk, np.where((td > .3)[:, None], fc, hexc('ffffff'))), w)
    tone = mix(f['te'][m], ONE[m], w); A[m] = A[m] * (.58 + .42 * sm(.3, .8, tone))
    b = hit(t, 61.0, 63.18, d=.34)                                         # rude. mean. he bristles.
    if b > .01: P = P.copy(); c = f4([0, .5, 0]); d = P[m] - c; P[m] += f4(d * (b * .55 * (PHI[m, 1] ** 4))[:, None] * 2.6); S = S.copy(); S[m] *= f4(1 + b * .5 * PHI[m, 1] ** 3)
    if t > 64.6:                                                           # and out it all comes
        P, R, U, S = P.copy(), f['R'].copy(), f['U'].copy(), S.copy(); talk(t, P, R, U, S, D, K, A); return dict(st(f), P=P, R=R, U=U, S=S, D=D, K=K, A=A)
    return dict(st(f), P=P, D=D, K=K, A=A, S=S)

r45 = f4([np.cos(np.pi / 4), 0, -np.sin(np.pi / 4)]); f45 = f4([np.sin(np.pi / 4), 0, np.cos(np.pi / 4)]); MOUTH = r45 * -.40 + f4([0, .44, 0]) + f45 * .1
TAL = np.arange(bk.marks['toler'] - 2, bk.marks['toler'] + 9); NS, SL = 34, 150
TALK = np.arange(bk.marks['letter'] + 440, bk.marks['letter'] + 440 + NS * SL)
def talk(t, P, R, U, S, D, K, A):
    def lay(j, s, ang, em, wob, col, al):
        """distance s along a stream that leaves the mouth to the left, fanning out and coming towards us"""
        s_ = np.maximum(s, 0); g = 1 + 1.5 * s_; x = -s_ * np.cos(ang); y = s_ * np.sin(ang) + wob * np.sin(s_ * 2.6 - t * 2.2) * np.minimum(s_, 1); z = .42 * s_ ** 1.35
        P[j] = f4(MOUTH + x[:, None] * r45 + y[:, None] * f4([0, 1, 0]) + z[:, None] * f45); sl = -np.sin(ang) - wob * 2.6 * np.cos(s_ * 2.6 - t * 2.2) * np.minimum(s_, 1); L = np.sqrt(1 + sl * sl)
        R[j] = f4(norm3(r45 + sl[:, None] * f4([0, 1, 0]) - .25 * f45)); U[j] = f4((f4([0, 1, 0]) - sl[:, None] * r45) / L[:, None]); S[j] = f4(em * g); K[j] = col; D[j] = col * .5; A[j] = f4(al * sm(.0, .18, s) * (1 - sm(3.2, 3.9, s)))
    k = np.arange(NS); ang = np.repeat((k + .5) / NS * 2.3 - 1.05, SL); w = W_[TALK].reshape(NS, SL); em = .017; off = (np.cumsum(w + .3, 1) - w / 2).ravel(); ph = np.repeat(PHI[k, 2] * .5, SL)
    # words further along are bigger, so arc length integrates: s(o) = (exp(1.5 em o) - 1) / 1.5
    fl = .95 * (t - 64.75) - ph * .6; q = fl - off * em; s = np.where(q > 0, (np.exp(1.5 * np.clip(q, 0, 1.6)) - 1) / 1.5, -1); lay(TALK, s, ang, em, .05, mix(INDIGO_N, MOON, .25), .75)
    w = W_[TAL]; em = .044; off = np.cumsum(w + .34) - w / 2; q = .53 * (t - 64.9) - off * em; s = np.where(q > 0, (np.exp(1.5 * np.clip(q, 0, 2)) - 1) / 1.5, -1); lay(TAL, s, np.zeros(len(TAL)) + .06, em, .05, hexc('ffffff'), 1.)

def s_colossus(t):
    f = F['colossus']; o = st(f); P = f['P']; m = f['sc'] & ~f['lz']; s = hit(t, 73.12, d=.28)
    if s > .01: P = P.copy(); q = ~f['sc']; r = np.hypot(P[q, 0], P[q, 2]); P[q, 1] += f4(.5 * np.exp(-((r - (t - 73.12) * 14) / 1.2) ** 2)); P[m, 0] *= 1 + .05 * s
    return dict(o, P=P)

def flock_pos(t):
    b = FB; a = t * .9; P = b * f4([5.2, 2.6, 4.4]); lag = t - .35 * b[:, 0]
    x, y, z = P.T; x = x + 1.3 * np.sin(1.1 * y + 1.7 * lag) + .8 * np.sin(1.9 * z - 1.1 * a); y = y + .95 * np.sin(.9 * x + 2.1 * lag) + .5 * np.sin(1.7 * z + a); z = z + 1.2 * np.sin(.8 * x - 1.5 * lag + .7 * y)
    c = 1.3 * np.sin(.55 * x + 1.3 * a); return f4(np.stack([x * .9, y * .85 + .35 * c, z * .9], 1))
FB = (lambda r: f4(norm3(r.normal(size=(N, 3))) * (r.random((N, 1)) ** .75)))(rng(31)); FC = rng(32).random(N)
FCOL = f4(np.select([(FC < .42)[:, None], (FC < .62)[:, None], (FC < .8)[:, None]], [ROSE, GOLD, VIOLET], INDIGO)); FCK = f4(np.select([(FC < .42)[:, None], (FC < .62)[:, None], (FC < .8)[:, None]], [ROSE_N, GOLD_N, VIOLET_N], INDIGO_N))
def flock_ink(t):
    q = np.clip(.5 + .42 * FB[:, 0] + .25 * np.sin(2.2 * FB[:, 1] + t * 1.1) + .10 * (PHI[:, 3] - .5), 0, 1); c = np.where((q < .5)[:, None], mix(ROSE, VIOLET, q * 2), mix(VIOLET, INDIGO, q * 2 - 1)); return f4(np.where((FC > .93)[:, None], GOLD, mix(c, INK, .28 * PHI[:, 0])))
def s_flock(t):
    P = flock_pos(t); V = norm3(flock_pos(t + .04) - P); up = norm3(f4([0, 1, 0]) + .3 * (PHI[:, :3] - .5)); n = norm3(np.cross(V, up)); R = f4(n * -1.); R = np.where((R[:, :1] < 0), -R, R); ph = 2 * np.pi * (t * (4.5 + 2.5 * PHI[:, 0]) + PHI[:, 1]); a = .95 * np.sin(ph); B_ = np.cross(R, up)
    U = f4(np.cos(a)[:, None] * up + np.sin(a)[:, None] * B_); f = F['vortex']; return dict(P=P, R=f4(R), U=U, S=.022 + .042 * PHI[:, 2] ** 3, D=flock_ink(t), K=FCK, A=.9 * ONE)

SX = [-2.55, -.85, .85, 2.55]
def s_sisters(t):
    f = F['sisters']; g = f['g']; P, R, U = turning(f, t, .06, 82.); beats = np.array([81.27, 81.83, 82.38, 82.93, 83.49, 84.07, 84.60, 85.16, 85.7])
    for k in range(4):
        m = g == k; a = 0.
        for i, q in enumerate(beats):
            if t > q and (i % 4 == k or i >= 6): a += (.12 if i < 6 else .15) * (-1 if (k + i) % 2 else 1) * np.sin((t - q) * 8.5) * np.exp(-(t - q) * 2.6)
        c, s = np.cos(a), np.sin(a); piv = 1.35; x, y = P[m, 0], P[m, 1] - piv; P[m, 0], P[m, 1] = c * x - s * y + SX[k], s * x + c * y + piv + .12
        for V in (R, U): x, y = V[m, 0].copy(), V[m, 1].copy(); V[m, 0], V[m, 1] = c * x - s * y, s * x + c * y
    return dict(st(f), P=P, R=R, U=U)

def s_letter(t):
    f = F['letter']; P, R, U = turning(f, t, .13, 104.); m = f['sheet']; x, y = P[m, 0].copy(), P[m, 1].copy(); a = .16 * (1 - .5 * ease(108, 111, t)); P[m, 2] = f4(a * np.sin(1.5 * x + .9 * y + t * 1.9) + .5 * a * np.sin(2.7 * y - t * 1.3)); d = a * 1.5 * np.cos(1.5 * x + .9 * y + t * 1.9); L = np.sqrt(1 + d * d); R[m] = f4(np.stack([1 / L, d * 0, d / L], 1))
    D, K = f['D'].copy(), f['K'].copy(); l = f['line'][m]; fr = np.interp(t, [106.4, 111.5], [-1, l.max() + 1]); w = f4(sm(-.6, .6, fr - l))[:, None]; D[m] = mix(INDIGO, ROSE, w); K[m] = mix(INDIGO_N, hexc('ff9db0'), w); P[m, 2] += f4(.35 * np.exp(-((fr - l) / 1.1) ** 2)); return dict(st(f), P=P, R=R, U=U, D=D, K=K)
def s_facing(t):
    f = F['facing']; P, R, U = turning(f, t, .06, 138.); g = f['g']; a = (1 - ease(137.5, 142.2, t)) * .42; P[g == 1, 0] -= a; P[g == 2, 0] += a; return dict(st(f), P=P, R=R, U=U)

@nb.njit(fastmath=True, cache=True)
def height(x, z, t, storm, lake, pre):
    d = max(-z, 0.); h = 0.
    if storm < 1:
        far = min(d / 30., 1.6); hh = .42 * np.sin(x * .33 + z * .21 + 1.) + .30 * np.sin(x * .19 - z * .43 + 2.2) + .10 * np.sin(x * .9 + z * .7); hh = hh * (1 + 1.5 * far) + .75 * far * far * (1.3 + np.sin(x * .11 + 1.4) + .5 * np.sin(x * .23 + z * .1)) - .25 * np.exp(-(x * .25) ** 2)
        w = .025 * np.sin(x * 2.1 + z * 3.1 + t * 2.) + .018 * np.sin(z * 5.3 - t * 2.6 + x); bank = 1. / (1. + np.exp(-(d - 30.) * 1.4)); wl = w - .42 + bank * (.5 + .9 * min(max(d - 30., 0.) / 12., 1.6) * (1.2 + np.sin(x * .16 + .6) + .4 * np.sin(x * .37)))
        h += (1 - storm) * ((1 - lake) * hh + lake * wl)
    if storm > 0:
        a = x * .22 + z * .62 + t * 2.3 + .7 * np.sin(x * .32 + t * .4); b = x * -.20 + z * .40 + t * 1.7 + 1.; c = x * .85 + z * 1.4 + t * 3.4; e = 1 - abs(np.sin(a * .5)); f = 1 - abs(np.sin(b * .5)); g = 1 - abs(np.sin(c * .5))
        h += storm * (4.4 * e ** 2.2 * (.55 + .45 * np.sin(x * .17 + t * .5)) * (.45 + .55 * min(d / 9., 1.)) + 1.7 * f ** 1.8 + .25 * g - 1.6)
    return h
@nb.njit(fastmath=True, cache=True)
def terrain(X, Z, t, storm, lake, cx, cy, cz):
    n = len(X); H = np.zeros(n, np.float32); V = np.zeros(n, np.float32); T_ = np.zeros(n, np.float32)
    for i in range(n):
        x, z = X[i], Z[i]; h = height(x, z, t, storm, lake, 0.); H[i] = h; T_[i] = (height(x + .15, z, t, storm, lake, 0.) - height(x - .15, z, t, storm, lake, 0.)) / .3
        y = h + .05; v = 1.; dist = cz - z
        if dist > 1.2:
            m = 22
            for k in range(1, m):
                q = 1 - (k / m) ** 1.5 if k < m else 0.
                xx = cx + (x - cx) * q; zz = cz + (z - cz) * q; yy = cy + (y - cy) * q; c = (yy - height(xx, zz, t, storm, lake, 0.)) / (.05 + .012 * dist)
                if c < v: v = c
                if v < -.2: break
        V[i] = min(max(v * 1.2 + .25, 0.), 1.)
    return H, V, T_
STRIKES = (97.78, -15.5), (98.9, 16.), (99.74, -10.5)
def _fork(r, a, b, amp, n=7):
    """midpoint displacement from a to b"""
    p = np.array([a, b], 'f8')
    for _ in range(n): m = (p[1:] + p[:-1]) / 2; d = p[1:] - p[:-1]; m += np.stack([-d[:, 1], d[:, 0]], 1) * r.normal(0, amp, len(d))[:, None]; q = np.empty((len(p) * 2 - 1, 2)); q[::2] = p; q[1::2] = m; p = q
    return p
def _bolts():
    out = []; j0 = np.nonzero(F['land']['g'] == 2)[0][3000:]
    for s, (t0, x) in enumerate(STRIKES):
        r = rng(40 + s); main = _fork(r, (x + r.normal(0, 2), 19.), (x + 1.5, .5), .20); path = [(main, .62), (main + [.35, 0], .40), (main - [.3, .1], .34)]
        for _ in range(7): k = r.integers(20, 100); a = main[k]; path.append((_fork(r, a, a + [r.normal(0, 4.) , -r.uniform(3, 7)], .2, 6), .30))
        P, R, S = [], [], []; i = 0
        for p, em in path:
            seg = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; w = W_[j0[i:i + 400]]; c = np.cumsum(w + .25) * em - w * em / 2; n = int((c < seg[-1]).sum()); c = c[:n]; i += n; P.append(np.stack([np.interp(c, seg, p[:, 0]), np.interp(c, seg, p[:, 1]), c * 0 - 30.], 1)); e = .5 * w[:n] * em; q = np.stack([np.interp(c + e, seg, p[:, k]) - np.interp(c - e, seg, p[:, k]) for k in (0, 1)] + [c * 0], 1); R.append(norm3(q)); S.append(np.full(n, em))
        R = np.concatenate(R); out.append((t0, j0[:i], f4(np.concatenate(P)), f4(R), f4(np.stack([-R[:, 1], R[:, 0], R[:, 0] * 0], 1)), f4(np.concatenate(S))))
    return out
BOLTS = _bolts()
def bolt(t):
    for t0, j, P, R, U, S in BOLTS:
        d = t - t0
        if 0 <= d < .5: return j, (P, R, U, float(np.exp(-d / .16) * (.55 + .45 * (np.sin(d * 75) > -.3)))), S
    return None, None, None
STORM = lambda t: ease(96.3, 97.7, t) * (1 - ease(100.6, 102.6, t)); LAKE = lambda t: ease(100.2, 102.8, t)
SUNP = lambda t: f4([14.5, mixf(3., 6.8, ease(92, 96, t)), -44.]) if t < 98.5 else f4([11.5, mixf(1.5, 5.4, ease(101, 104, t)), -44.])
mixf = lambda a, b, t: a + (b - a) * t
def s_land(t):
    f = F['land']; g = f['g']; P, R, U, S, D, K, A = [f[q].copy() for q in 'PRUSDKA']; s, l = STORM(t), LAKE(t); c = camera(t).pos; m = g == 0
    H, V, dx = terrain(P[m, 0].astype('f8'), P[m, 2].astype('f8'), t, s, l, *c); P[m, 1] = H; L = np.sqrt(1 + dx * dx); R[m] = np.stack([1 / L, dx / L, L * 0], 1); U[m] = np.stack([-dx / L, 1 / L, L * 0], 1); A[m] = V * .92
    d = -P[m, 2]; gr = hexc('66752b'); far = f4(sm(6, 30, d))[:, None]; v = PHI[m, 0][:, None]; hill = mix(mix(INK, gr, .6 * f4(v < .6)), mix(INDIGO, VIOLET, .5), far * .75); hill = mix(hill, ROSE, f4(v > .97) * (1 - far)); water = mix(mix(INDIGO, INK, .4 * v), GOLD, f4(np.exp(-((P[m, 0] - 11.5 * d / 47) / (.35 + .05 * d)) ** 2) * (PHI[m, 1] < .75))[:, None] * (d[:, None] < 31)); D[m] = mix(hill, water, l * f4(d < 31)[:, None]); cr = f4(sm(.7, 2.6, H))[:, None] ** 1.3; K[m] = mix(mix(INDIGO, INDIGO_N, .35 + .4 * min(1., hit(t, 97.78, 98.9, 99.74, d=.2))), hexc('ffffff'), cr)
    m = g == 1; pq = PHI[m]
    # house words: poppies on the hill, then spray off the crests, then Pemberley
    bl = np.floor(pq[:, 0] * 90); bx = (np.modf(np.sin(bl * 12.9898) * 43758.5)[0]); bz = np.abs(np.modf(np.sin(bl * 78.233) * 12543.1)[0]); x = bx * 13 + (pq[:, 2] - .5) * 2.6 * (.4 + pq[:, 3]); z = 2. - bz ** 1.4 * 24 + (pq[:, 1] - .5) * 2.2 * (.4 + pq[:, 3]); h, v, _ = terrain(x.astype('f8'), z.astype('f8'), t, s, l, *c)
    k = sm(0, 1, np.clip(ease(100.5, 102.9, t) * 1.7 - pq[:, 0] * .7, 0, 1)); w = f4(np.sin(np.pi * k)); p0_ = f4(np.stack([x, h + .07 + s * (.1 + .9 * pq[:, 2] ** 2 * sm(.2, 1., h)), z], 1)); P[m] = mix(p0_, f['P'][m] + f4([-2.2, 1.14, -31.4]), k) + f4(np.stack([w * 0, w * (1.5 + 3 * pq[:, 2]), w * 0], 1)); S[m] = mix(.055 + .05 * pq[:, 3] ** 2, f['S'][m], k)
    A[m] = mix(v * (1 - .3 * s) * mix(.9 * (pq[:, 0] < .55), sm(.1, .8, h), s), f['A'][m], k); D[m] = mix(mix(ROSE, GOLD, f4(pq[:, 2] < .25)), mix(INK, VIOLET, .25), k); K[m] = mix(MOON, GOLD_N, .3 * k)
    m = g == 2; sp = SUNP(t); sun = f['P'][m]; a = t * .05; c_, s_ = np.cos(a), np.sin(a); o = np.stack([sun[:, 0] * c_ - sun[:, 1] * s_, sun[:, 0] * s_ + sun[:, 1] * c_, sun[:, 2]], 1) * 2.1 + sp; pq = PHI[m]; ry = 9 - ((pq[:, 0] * 11 + t * 13) % 11); rn = np.stack([(pq[:, 1] - .5) * 22 + ry * .12, ry - 1.2, c[2] - 1.5 - pq[:, 2] * 14], 1)
    rot = np.stack([f['R'][m][:, 0] * c_ - f['R'][m][:, 1] * s_, f['R'][m][:, 0] * s_ + f['R'][m][:, 1] * c_, pq[:, 0] * 0], 1); w = s; P[m] = f4(mix(o, rn, w)); S[m] = f4(mix(f['S'][m] * 2.1, .06, w)); R[m] = f4(norm3(mix(rot, f4([.12, -1, 0]), w))); U[m] = f4(norm3(np.stack([-R[m][:, 1], R[m][:, 0], pq[:, 0] * 0], 1))); D[m] = mix(GOLD, ROSE, .55 + .45 * f4(pq[:, 0] < .5)[:, None]); K[m] = mix(INDIGO_N, MOON, .5); A[m] = mix(f['A'][m], .5, w)
    j, k, em = bolt(t)
    if j is not None: P[j], R[j], U[j], S[j] = k[0], k[1], k[2], em; A[j] = k[3]; K[j] = 1.
    ex = None
    if l > .5 and s < .5: m = g == 1; Q = P[m].copy(); wl = -.40; Q[:, 1] = 2 * wl - Q[:, 1] + .02; Q[:, 0] += f4(.10 * np.sin(Q[:, 1] * 9 + t * 3)); ex = dict(P=Q, R=R[m], U=-U[m], S=S[m], D=D[m], K=K[m], A=f4(A[m] * .33 * ease(102, 103.2, t)), tid=bk.tid[m])
    return dict(P=P, R=R, U=U, S=S, D=D, K=K, A=A, extra=ex)

# ------------------------------------------------------------------ order of play: name, form, transition from..to, how
SC = [('pages', s_pages, -9, -8, {}), ('vortex', s_vortex, 7.55, 10.3, dict(by='ripple', amp=1.6, tum=1.2)), ('mind', s_mind, 11.9, 14.3, dict(by='rand', amp=.9, tum=1.)), ('eye1', s_eye1, 21.75, 23.7, dict(by='rand', amp=.5, tum=.6)),
      ('words', s_words, 35.75, 37.25, dict(by='rand', amp=1.3, tum=2.2, grow=1.2)), ('duo', s_duo, 50.3, 55.6, dict(by='rise', amp=1.5, tum=1.2, w=.35, grow=.6)), ('colossus', s_colossus, 68.55, 71.3, dict(by='height', amp=1.4, tum=2.)), ('flock', s_flock, 74.45, 75.9, dict(by='burst', amp=1.2, tum=1.5)),
      ('sisters', s_sisters, 79.9, 81.75, dict(by='rand', amp=1., tum=1.5)), ('eye2', s_eye2, 85.55, 87.1, dict(by='rand', amp=.8, tum=1.2)), ('land', s_land, 91.0, 92.9, dict(by='rand', amp=.6, tum=1.)), ('letter', s_letter, 103.7, 105.9, dict(by='rand', amp=1.8, tum=1.6, grow=.8)),
      ('words', s_words, 112.2, 115.2, dict(by='rand', amp=1.7, tum=1.8, grow=1.6)), ('facing', s_facing, 137.0, 140.6, dict(by='rand', amp=.9, tum=1.1)), ('end', s_end, 142.2, 145.2, dict(by='order', amp=1.5, tum=1.2, w=.45))]
def delay(how, a, b):
    if how == 'order': return ORDER * .8 + PHI[:, 0] * .2
    if how == 'ripple': r = np.hypot(a['P'][:, 0] * .9, a['P'][:, 1] + 3.5); return np.clip(r / 13, 0, 1) * .75 + .25 * PHI[:, 0]
    if how == 'height': return np.clip((b['P'][:, 1] + .56) / 6.4, 0, 1) * .8 + .2 * PHI[:, 0]
    if how == 'rise': return np.clip((b['P'][:, 1] + .56) / 2.05, 0, 1) * .8 + .2 * PHI[:, 0]
    if how == 'burst': return np.clip(1 - a['P'][:, 1] / 6, 0, 1) * .5 + .5 * PHI[:, 0]
    return PHI[:, 0]
@nb.njit(fastmath=True, cache=True)
def _blend(aP, aR, aU, aS, bP, bR, bU, bS, p, amp, tum, t, phi, P, R, U, S):
    for i in range(len(p)):
        q = p[i]
        if q <= 0:
            P[i] = aP[i]; R[i] = aR[i]; U[i] = aU[i]; S[i] = aS[i]; continue
        if q >= 1:
            P[i] = bP[i]; R[i] = bR[i]; U[i] = bU[i]; S[i] = bS[i]; continue
        e = q * q * q * (q * (q * 6 - 15) + 10); b = np.sin(np.pi * e); x = aP[i, 0] + (bP[i, 0] - aP[i, 0]) * e; y = aP[i, 1] + (bP[i, 1] - aP[i, 1]) * e; z = aP[i, 2] + (bP[i, 2] - aP[i, 2]) * e
        k = b * amp; f = .9; P[i, 0] = x + k * (np.sin(f * y + 1.3 * t) + .6 * np.cos(1.7 * f * z - t)); P[i, 1] = y + k * (np.sin(f * z + 1.1 * t + 2) + .6 * np.cos(1.7 * f * x + t)); P[i, 2] = z + k * (np.sin(f * x + .9 * t + 4) + .6 * np.cos(1.7 * f * y - t))
        r = np.zeros(3); u = np.zeros(3)
        for c in range(3): r[c] = aR[i, c] + (bR[i, c] - aR[i, c]) * e; u[c] = aU[i, c] + (bU[i, c] - aU[i, c]) * e
        r[0] += 1e-4; u[1] += 1e-4; an = b * tum * (phi[i, 1] * 2 - 1) * 2.2; ax = phi[i, 2] * 6.283; k0, k1, k2 = np.cos(ax) * .6, .55 + .3 * np.sin(ax), np.sin(ax) * .6; n = np.sqrt(k0 * k0 + k1 * k1 + k2 * k2); k0 /= n; k1 /= n; k2 /= n; c, s = np.cos(an), np.sin(an)
        for V, O in ((r, R), (u, U)):
            d = (k0 * V[0] + k1 * V[1] + k2 * V[2]) * (1 - c); o0 = V[0] * c + (k1 * V[2] - k2 * V[1]) * s + k0 * d; o1 = V[1] * c + (k2 * V[0] - k0 * V[2]) * s + k1 * d; o2 = V[2] * c + (k0 * V[1] - k1 * V[0]) * s + k2 * d; m = np.sqrt(o0 * o0 + o1 * o1 + o2 * o2) + 1e-6; O[i, 0] = o0 / m; O[i, 1] = o1 / m; O[i, 2] = o2 / m
        S[i] = np.exp(np.log(aS[i]) * (1 - e) + np.log(bS[i]) * e)
_dl = {}
def state(t):
    k = max(i for i, s in enumerate(SC) if t >= s[2]); nm, fn, t0, t1, o = SC[k]; b = fn(t)
    if t >= t1: return b
    a = SC[k - 1][1](t)
    if k not in _dl: _dl[k] = f4(delay(o['by'], SC[k - 1][1](t0), fn(t1)))
    w = o.get('w', .5); p = np.clip(((t - t0) / (t1 - t0) - _dl[k] * (1 - w)) / w, 0, 1).astype('f4'); P, R, U, S = np.empty((N, 3), 'f4'), np.empty((N, 3), 'f4'), np.empty((N, 3), 'f4'), np.empty(N, 'f4'); c = lambda v: np.ascontiguousarray(v, 'f4')
    _blend(c(a['P']), c(a['R']), c(a['U']), c(a['S']), c(b['P']), c(b['R']), c(b['U']), c(b['S']), p, o['amp'], o['tum'], t, PHI, P, R, U, S); e = p * p * (3 - 2 * p); S *= 1 + o.get('grow', 0.) * f4(np.sin(np.pi * e)); D, K = mix(a['D'], b['D'], e), mix(a['K'], b['K'], e)
    A = np.maximum(mix(a['A'], b['A'], e), f4(np.sin(np.pi * e) * .75 * np.minimum(1, a['A'] + b['A']))); ex = b.get('extra') or a.get('extra')
    if a.get('extra'): ex = dict(ex, A=f4(ex['A'] * (1 - ease(t0, t0 + .7, t))))
    return dict(P=P, R=R, U=U, S=S, D=f4(D), K=f4(K), A=f4(A), extra=ex)

# ------------------------------------------------------------------ where you stand: t, target x y z, azimuth, elevation, distance, tan(half fov), roll, aperture
p0 = F['pages']['P']; a0 = f4([p0[:60, 0].min() + .235, p0[4, 1], 0]); aE = p0[bk.marks['end'] + 5]
KEY = [
 (0.0, a0[0], a0[1] - .055, 0, 0, 0, .52, .29, 0, .0), (1.1, a0[0], a0[1] - .06, 0, 0, 0, .56, .29, 0, 0), (1.75, a0[0] + .5, a0[1] - .3, 0, 0, 3, 1.5, .29, 0, 0), (3.0, 0, -.8, 0, 0, 0, 25.5, .29, 0, 0), (5.0, 0, -1.2, 0, -5, 2, 24., .29, 0, 0), (7.3, 0, -1.0, 0, 10, 6, 21., .29, 0, 0), (9.2, 0, 0, 0, 40, 16, 13., .30, .05, .002), (11.8, 0, .1, 0, 74, 10, 7.4, .30, .06, .004),
 (13.4, .06, .08, 0, 44, 5, 6., .27, .0, .004), (15.1, .30, .0, 0, 2, .5, 5.3, .238, 0, .001), (16.6, .18, .05, 0, -1.2, 0, 5.2, .222, 0, .001), (18.2, .06, .2, 0, 1, 0, 5.1, .188, 0, .001), (19.6, .2, 0, 0, 2.5, 0, 5.2, .218, 0, .001), (21.3, .14, -.40, 0, 0, 0, 4.7, .20, 0, .001), (22.6, .04, -.4, 0, 0, 0, 1.2, .30, .0, .004), (23.8, 0, 0, -3., 0, 0, .9, .36, .25, .003),
 (27.0, 0, 0, -17., 0, 0, .9, .40, .9, .002), (30.0, 0, 0, -27.5, 0, 0, .9, .40, 1.25, .002), (30.8, 0, 0, -26., 0, 0, .9, .38, 1.15, .002), (32.35, 0, .05, -1.2, 0, 0, 1.6, .33, .35, .002), (33.5, .0, .46, 0, 0, 0, 7.3, .28, 0, .0), (35.85, 0, .36, 0, -.5, 0, 6.5, .28, 0, 0),
 (36.5, 0, .05, 0, -78, 14, 6.2, .29, -.05, .006), (37.35, 0, .0, 0, -45, 0, CD, .29, 0, .001), (39.0, 0, 0, 0, -43.6, .4, 4.3, .29, 0, .001), (41.72, 0, 0, 0, 45, 0, CD, .29, 0, .001), (43.6, 0, 0, 0, 43.8, .4, 4.3, .29, 0, .001), (46.15, 0, 0, 0, -45, 0, CD, .29, 0, .001), (47.9, 0, .02, 0, -44., .6, 4.35, .29, 0, .001),
 (50.9, 0, .25, 0, -108, 34, 5.6, .29, .04, .006), (53.4, 0, .22, 0, -72, 12, 5.2, .29, 0, .004), (55.55, 0, .19, 0, -45, .5, 4.4, .308, 0, .001), (56.8, 0, .20, 0, -44, .5, 4.4, .302, 0, .001), (58.7, 0, .24, 0, 44, .5, 4.4, .297, 0, .001), (61.0, 0, .27, 0, 45, .5, 4.4, .285, 0, .001), (63.4, 0, .28, 0, 45.3, .5, 4.4, .276, 0, .001), (65.0, -.32, .26, .32, 45, .5, 4.4, .305, 0, .001), (68.2, -.36, .26, .36, 45.5, .5, 4.4, .312, 0, .001),
 (69.6, .3, .25, 0, 12, -3, 4.2, .33, 0, .004), (71.2, .35, 3.7, 0, 9, -16, 7.6, .33, 0, .002), (73.0, .5, 2.55, 0, -4, -4, 12.0, .30, 0, .0005), (74.4, .45, 2.5, 0, -9, -2, 11.4, .30, 0, .0005), (76.4, 0, .3, 0, 8, 4, 8.4, .33, .10, .004), (78.4, 0, .1, 0, 40, 8, 5.6, .36, -.08, .006), (80.2, 0, 0, 0, 24, 4, 7.2, .31, 0, .004),
 (81.9, 0, .1, 0, 4, 1, 7.6, .27, 0, .002), (85.2, 0, .1, 0, -4, 0, 7.2, .27, 0, .002), (87.0, 0, .46, 0, 0, 0, 7.6, .28, 0, 0), (89.0, 0, .40, 0, 0, 0, 6.2, .28, 0, 0), (90.6, 0, .1, 0, 0, 0, 3.0, .29, .05, .0), (91.7, 0, 0, -5, 0, 0, 2., .34, .3, .002), (92.3, 0, .9, -7., 0, 0, 12., .36, .1, .001),
 (93.3, .8, 1.15, -8, 0, 3, 13.2, .33, 0, .0004), (96.2, .6, 1.2, -9, -2, 3.5, 13., .33, 0, .0004), (97.8, .2, 2.5, -9, 2, -4.5, 12.6, .40, .10, .0004), (99.4, 0, 2.4, -9.5, 0, -3., 12.6, .40, -.09, .0004), (101.2, .3, 1.1, -10, 0, 2.5, 13, .34, .02, .0004), (103.4, .6, 1.12, -12, 0, 2.2, 14., .28, 0, .0004),
 (105.2, 0, .3, 0, 40, 12, 6.4, .30, .06, .006), (107.4, -.1, .15, 0, 17, 3, 4.4, .30, .02, .008), (111.4, .1, -.12, 0, -13, -2, 4.0, .30, -.02, .008), (113.2, 0, 0, 0, -100, 20, 6.6, .30, -.05, .006), (115.75, 0, 0, 0, -45, 0, CD, .29, 0, .001), (117.4, 0, 0, 0, -44, .4, 4.3, .29, 0, .001), (120.2, 0, 0, 0, 45, 0, CD, .29, 0, .001), (121.9, 0, 0, 0, 44, .4, 4.3, .29, 0, .001), (124.7, 0, 0, 0, -45, 0, CD, .29, 0, .001), (126.2, 0, 0, 0, -44, 0, 4.35, .29, 0, .001),
 (128.6, 0, -.1, 0, -104, 46, 6.4, .29, .05, .004), (130.6, 0, -.05, 0, -62, 40, 6.6, .29, .02, .004), (132.6, 0, 0, 0, -22, 14, 5.6, .29, 0, .004), (134.05, 0, 0, 0, 0, 0, CD, .29, 0, .001), (137.2, 0, 0, 0, 0, 0, 4.12, .29, 0, .001), (139.2, 0, .05, 0, 26, 6, 5.8, .27, 0, .004), (141.3, 0, .0, 0, 1, 0, 5.6, .235, 0, .002), (142.5, 0, 0, 0, 0, 0, 5.6, .235, 0, .002),
 (144.4, aE[0] * .5, aE[1] * .5, 0, 0, 0, 17., .27, 0, 0), (146.9, aE[0], aE[1], 0, 0, 0, .74, .29, 0, 0), (151.4, aE[0] + .005, aE[1], 0, 0, 0, .60, .29, 0, 0)]
KK = np.array(KEY, 'f8'); KK[:, 6] = np.log(KK[:, 6]); _pc = PchipInterpolator(KK[:, 0], KK[:, 1:])
def camz(t): v = _pc(t); return v[2] + np.exp(v[5])
def camera(t):
    x, y, z, az, el, ld, tan, roll, _ = _pc(np.clip(t, 0, 151.3)); d = np.exp(ld); a, e = np.radians(az), np.radians(el); lk = 1 if abs(t - 135.6) < 1.6 else 0; w = .004 * (1 - lk) * min(1, d / 4)
    p = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]) * d + [x, y, z] + d * w * np.array([np.sin(t * 1.1), np.sin(t * 1.45 + 1), 0]); return Cam(p, [x, y, z], tan, roll)
def aperture(t): return float(_pc(np.clip(t, 0, 151.3))[8]) * 2.2

# ------------------------------------------------------------------ ink floods: t0, seconds, to (1 = dark), centre u v
FL = [(40.35, 1.15, 1, .6, .1), (44.55, 1.2, 0, -.5, 0), (57.35, .95, 1, .5, .1), (69.2, 1.5, 0, .1, -.9), (85.75, 1.2, 1, 0, .1), (91.25, .8, 0, 0, 0), (96.35, 1.2, 1, .2, 1.), (100.8, 1.4, 0, .5, .3), (118.8, 1.15, 1, .6, .1), (123.0, 1.2, 0, -.5, 0), (133.55, .75, 1, 0, 0), (137.6, 2.4, 0, 0, .1)]
GH, GW = 135, 240; _v, _u = np.mgrid[0:GH, 0:GW]; _u = (_u + .5) / GW * 2 * 16 / 9 - 16 / 9; _v = 1 - (_v + .5) / GH * 2; _n = gaussian_filter(rng(5).standard_normal((GH, GW)), 9, mode='wrap'); _n = _n / _n.std() * .10 + (lambda q: q / q.std() * .035)(gaussian_filter(rng(6).standard_normal((GH, GW)), 2.5))
def nightmask(t):
    M = np.zeros((GH, GW), 'f4')
    for t0, d, to, cu, cv in FL:
        if t < t0: break
        p = (t - t0) / d; r = np.hypot(_u - cu, _v - cv); far = 2.6; w = 1. if p >= 1 else sm(-.10, .10, (p ** 1.5) * (far + .4) - r + _n * (.35 + .35 * r) - .12); M = M + (to - M) * w
    return f4(M)
ROSEBG = lambda t: 126 < t < 141

# ------------------------------------------------------------------ the sung words, lifted out of the page and put back
KEYW = {'boy': 'i', 'worst': 'i', 'mind': 'v', 'heart': 'r', 'crime': 'v', 'eyes': 'v', 'like': 'r', 'hate': 'i', 'rude': 'i', 'mean': 'i', 'tall': 'g', 'strong': 'g', 'feel': 'r', 'wrong': 'i', 'good': 'r', 'art': 'v', 'says': 'i'}
CL = dict(i=(INDIGO, INDIGO_N), r=(ROSE, ROSE_N), v=(VIOLET, VIOLET_N), g=(GOLD * .92, GOLD_N)); SUB = {'swear': ['say', 'declare'], "he's": ['he'], "that's": ['that'], 'crime': ['guilt', 'fault', 'offence'], 'staring': ['looking', 'gazing'], 'maybe': ['may', 'perhaps'], "it's": ['it'], 'appreciate': ['admire', 'value'], 'stuff': ['nonsense'], "shouldn't": ['should'], "i'm": ['i'], "don't": ["don't", 'not']}
# line index: (centre u, first baseline v, em, break before word n)
LAY = {i: (0, -.74, .155, None) for i in range(27)}
LAY.update({0: (0, -.60, .20, None), 1: (0, -.70, .17, None), 2: (.98, .30, .165, (4, 6)), 3: (1.02, .20, .165, (4,)), 4: (0, -.66, .175, None), 9: (0, -.80, .155, None), 10: (0, -.62, .150, (4,)), 11: (0, -.80, .165, None), 13: (-1.02, .25, .16, (4,)), 14: (0, -.76, .17, None), 15: (0, -.80, .165, None), 21: (0, -.62, .150, (4,)), 26: (0, -.62, .150, (4,)), 20: (0, -.80, .155, None), 12: (0, -.80, .165, None)})
CH1 = {6, 7, 8, 22, 23, 24}; CH2 = {17, 18, 19}
def _layout():
    out = []
    for li, l in enumerate(T['lines']):
        u0, v0, em, br = LAY[li]; ws = l['w']; end = ws[-1][2] + .35; nxt = T['lines'][li + 1]['s'] if li + 1 < len(T['lines']) else 999; end = min(end, nxt - .12) if nxt - ws[-1][2] < .6 else end
        if li in CH1:
            pre = [w for w in ws if w[0] not in ('like', 'hate', 'him')]; wd = [bk.adv[bk.lyr[w[0]]] for w in pre]; x = -(sum(wd) + .28 * (len(wd) - 1)) / 2 * .19
            for w, d in zip(pre, wd): out.append([li, w[0], w[1], end, x + d * .19 / 2, .66, .19]); x += (d + .28) * .19
            out.append([li, 'him', ws[-1][1], end, 0, -.70, .19]); continue
        if li in CH2:
            for w in ws:
                pass
            row = [(w, .155 if w[0] not in ('like', 'hate') else .50) for w in ws]; tot = sum(bk.adv[bk.lyr[w[0]]] * e + .05 for w, e in row); x = -tot / 2
            for w, e in row: d = bk.adv[bk.lyr[w[0]]] * e; out.append([li, w[0], w[1], end, x + d / 2, (.50 if li != 18 else .50) + (.0 if e > .3 else .0), e]); x += d + .05
            continue
        cuts = [0] + list(br or ()) + [len(ws)]
        for r in range(len(cuts) - 1):
            seg = ws[cuts[r]:cuts[r + 1]]; es = [em * (1.22 if w[0] in KEYW else 1.) for w in seg]; ds = [bk.adv[bk.lyr[w[0]]] * e for w, e in zip(seg, es)]; x = u0 - (sum(ds) + .27 * em * (len(ds) - 1)) / 2
            for w, e, d in zip(seg, es, ds): out.append([li, w[0], w[1], end, x + d / 2, v0 - r * em * 1.22, e]); x += d + .27 * em
    return out
LYR = _layout()
def pix(cam, P, W, H): u, v, z = cam.uv(P); return W / 2 + u * H / 2, H / 2 - v * H / 2, z
def sources():
    f = B('sources.json'); 
    if os.path.exists(f): return json.load(open(f))
    out, used = [], set(); r = rng(4); cache = {}
    for li, w, s, e, u, v, em in LYR:
        n = w.lower(); c = [i for q in ([n] if (bk.norm == n).any() else SUB.get(n, ['the'])) for i in np.nonzero(bk.norm == q)[0]]; c = np.array([i for i in c if i not in used] or c); tt = round(max(s - .45, 0), 1)
        if tt not in cache: cache[tt] = (state(tt), camera(tt))
        o, cam = cache[tt]; uu, vv, z = cam.uv(o['P'][c].astype('f8')); sz = o['S'][c] / np.maximum(z, .1) / cam.tan; ok = (z > .3) & (np.abs(uu) < 1.72) & (np.abs(vv) < .96) & (o['A'][c] > .1); d = np.hypot(uu - u, vv - v); sc = np.where(ok, 0, 50) + np.abs(d - .7) + .15 * r.random(len(c)) + np.clip(.02 - sz, 0, 1) * 20 + (sz > .6) * 5
        k = int(c[np.argmin(sc)]); used.add(k); out.append(k)
    json.dump(out, open(f, 'w')); return out
SRC = sources()
def lyrics(t, o, cam, M, W, H):
    """returns quads for the sung words now in flight or at rest, the words they borrow, and the clearings"""
    g, c, tid, hide, boxes = [], [], [], [], {}
    for (li, w, s, e, u, v, em), src in zip(LYR, SRC):
        fl = .42 if s > .5 else .1; p = ease(s - fl, s + .04, t); q = ease(e, e + .55, t); a = p * (1 - q)
        if t < s - fl or t > e + .55: continue
        P = o['P'][src].astype('f8')[None]; x, y, z = [float(k[0]) for k in pix(cam, P, W, H)]; F_ = H / 2 / cam.tan / max(z, .2); R, U, S = o['R'][src], o['U'][src], float(o['S'][src]); seen = z > .2 and -.2 * W < x < 1.2 * W and -.2 * H < y < 1.2 * H
        A0 = np.array([F_ * S * (R @ cam.r), -F_ * S * (R @ cam.u), F_ * S * (U @ cam.r), -F_ * S * (U @ cam.u)]) if seen else np.array([.2, 0, 0, -.2]) * em * H / 2
        if not seen: x, y = W / 2 + u * H / 2, H * 1.1
        px = em * H / 2; X, Y = W / 2 + u * H / 2, H / 2 - v * H / 2; k = a; arc = np.sin(np.pi * k); A1 = np.array([px, 0, 0, -px]); A_ = A0 + (A1 - A0) * k; A_ = A_ * (1 + .35 * arc); pop = 1 + .10 * np.exp(-max(t - s, 0) * 9) * (t >= s)
        cx, cy = x + (X - x) * k - .06 * H * arc, y + (Y - y) * k - .05 * H * arc; g.append([cx, cy, *(A_ * pop)]); m = M[int(np.clip(Y / H * GH, 0, GH - 1)), int(np.clip(X / W * GW, 0, GW - 1))]
        kc = CL.get(KEYW.get(w, ''), None); day, ngt = kc if kc else (INK, hexc('ffffff')); 
        if ROSEBG(t) and t > 133.4: ngt = hexc('fff3e2')
        c.append([*(day + (ngt - day) * m), min(1, .35 + 1.2 * k) if q == 0 else 1 - ease(.55, 1, q)]); tid.append(bk.lyr[w]); hide.append(src)
        b = boxes.setdefault((li, round(v, 3)), [9, -9, v, em, 0]); hw = bk.adv[bk.lyr[w]] * em / 2; b[0] = min(b[0], u - hw); b[1] = max(b[1], u + hw); b[4] = max(b[4], a); b[3] = max(b[3], em)
    cl = [((b[0] + b[1]) / 2, b[2] + .02, (b[1] - b[0]) / 2 + .16, b[3] * .62 + .03, (.95 + .048 * ease(31.3, 31.7, t) * (1 - ease(32.7, 33.0, t))) * b[4]) for b in boxes.values()]; return np.array(g), np.array(c), tid, hide, cl

TT = [('The', -.62, .22, .12), ('Art', -.36, .22, .30), ('of', -.10, .22, .45), ('Making', .32, .22, .60), ('Up', -.42, -.10, 1.05), ('My', -.08, -.10, 1.3), ('Mind', .34, -.10, 1.55)]
def title(t, W, H):
    """0:01.2 .. 0:03.1"""
    if t > 3.4: return None
    g, c, tid = [], [], []; ws = [['The', 'Art', 'of', 'Making'], ['Up', 'My', 'Mind']]; em = .30; t0 = dict(zip(['The', 'Art', 'of', 'Making', 'Up', 'My', 'Mind'], [1.22, 1.30, 1.40, 1.50, 1.76, 1.92, 2.08]))
    for r, row in enumerate(ws):
        ds = [bk.adv[bk.lyr[w]] * em for w in row]; x = -(sum(ds) + .25 * em * (len(ds) - 1)) / 2
        for w, d in zip(row, ds):
            a = ease(t0[w] - .16, t0[w] + .14, t); q = ease(2.95, 3.35, t); px = em * H / 2 * (1 + 1.6 * (1 - a) ** 2 + .3 * q)
            if a > 0: g.append([W / 2 + (x + d / 2) * H / 2 * (1 + .12 * q), H / 2 - (.12 - .36 * r) * H / 2, px, 0, 0, -px]); c.append([*(ROSE if w == 'Mind' else INK), a * (1 - q)]); tid.append(bk.lyr[w])
            x += d + .25 * em
    return (np.array(g), np.array(c), tid, [(0, -.03, 1.35, .42, .93 * ease(1.1, 1.5, t) * (1 - ease(2.95, 3.3, t)))]) if g else None

# ------------------------------------------------------------------ one frame
LIFT = lambda c, k: mix(c, PAPER, k)
def relief(nm, t):
    """how far each word is buried under others from here, and the flat tone (day, night) it sinks into"""
    if nm == 'words':
        f = F['words3']; az = float(np.clip(_pc(t)[3], -45, 45)); wa, wb, wc = [max(0., 1 - abs(az - q) / 45.) for q in (-45, 45, 0)]; n = max(wa + wb + wc, 1e-3); r = (f['ra'] * wa + f['rb'] * wb + f['rc'] * wc) / n * min(1, n)
        if ROSEBG(t): return .92 * r, LIFT(ROSE, .10), hexc('ffeadb')
        return .92 * r, LIFT(ROSE, .10), mix(INDIGO, INDIGO_N, .42)
    if nm == 'duo':
        f = F['duo']; w = ease(57.0, 58.3, t); h = f4(sm(.62, .9, f['te']))[:, None]; hd = f4(sm(.55, .9, f['td']))[:, None]; e = mix(LIFT(ROSE, .30), mix(ROSE, INK, .45), h)
        return .85 * mix(f['re'], f['rd'], w), mix(e, mix(INDIGO, INK, .3 * hd), w), mix(mix(hexc('e9e4f4'), INDIGO_N, .35) * .92, mix(INDIGO, INDIGO_N, .38), f4(sm(.80, .88, f['td']))[:, None])
    if nm == 'mind': f = F['mindful']; h = f4(sm(.62, .9, f['te']))[:, None]; e = mix(LIFT(ROSE, .30), mix(ROSE, INK, .48), h); e[f['i2']] = o_mind(t); return .85 * f['r'], e, e
    if nm == 'facing': f = F['facing']; e = np.where((f['g'] == 1)[:, None], LIFT(ROSE, .16), LIFT(INDIGO, .16)); return .88 * f['r'], f4(e), f4(e)
    if nm in ('colossus', 'sisters'): f = F[nm]; e = LIFT(f['D'], .22); return .6 * f['r'], e, mix(f['K'], NIGHT, .45)
    return None, None, None
o_mind = lambda t: mix(mix(ROSE, INK, .48), INDIGO, ease(16.0, 17.3, t))
HAZE = dict(words=(4., 6.5), duo=(4., 6.5), colossus=(12., 13.), vortex=(7., 14.), mind=(6., 11.), letter=(5., 13.), facing=(7., 10.), sisters=(9., 12.), land=(16., 55.), flock=(6., 9.), eye1=(3., 14.))
def look(k, t):
    """haze start and length, nearest visible distance, relief"""
    nm = SC[k][0]; hz = HAZE.get(nm, (30., 60.)); near = dict(vortex=1.6, mind=2.4, duo=2.2, flock=1.8, sisters=2.6, facing=2.6, letter=2.6, land=1.2, end=.05, pages=.05 if t < 2.6 else .25).get(nm, .25)
    if nm == 'eye1': q = ease(31.3, 32.5, t); hz = (3. + 27 * q, 14. * 4 ** q)
    if nm == 'words': near = 1.7 - 1.45 * ease(SC[k][3] - .5, SC[k][3] + .2, t)
    if nm == 'mind': near = 2.4 - 2.1 * ease(21.2, 21.9, t)
    if nm == 'duo': near = 2.2 - 1.95 * ease(55, 56, t)
    return np.array([hz[0], np.log(hz[1]), np.log(near)]), relief(nm, t)
def atmosphere(t):
    k = max(i for i, s in enumerate(SC) if t >= s[2]); v, r = look(k, t); q = ease(SC[k][2], SC[k][2] + .7 * (SC[k][3] - SC[k][2]), t)
    if q < 1:
        v0, r0 = look(k - 1, t); v = mix(v0, v, q)
        if r0[0] is not None or r[0] is not None:
            z = (np.zeros(N, 'f4'), PAPER, NIGHT); r, r0 = (z if x[0] is None else x for x in (r, r0)); w0, w1 = r0[0] * (1 - q), r[0] * q; w = w0 + w1; m = f4(w1 / np.maximum(w, 1e-4))[:, None]; r = (f4(w), r0[1] + (r[1] - r0[1]) * m, r0[2] + (r[2] - r0[2]) * m)
    return (float(v[0]), float(np.exp(v[1]))), float(np.exp(v[2])), r
def paint(ra, t, clear=True):
    cam = camera(t); M = nightmask(t); o = state(t); g, c, tid, hide, cl = lyrics(t, o, cam, M, ra.W, ra.H); A = o['A']
    ti = title(t, ra.W, ra.H); cl = cl + (ti[3] if ti else [])
    if hide: A = A.copy(); A[hide] = 0
    ra.background(M, ROSEBG(t)); foc = np.exp(_pc(np.clip(t, 0, 151.3))[5]); hz, near, (rl, td, tk) = atmosphere(t)
    kw = dict(rel=rl, td=td, tk=tk, focus=foc, aper=aperture(t), near=near, haze=hz, M=M, clear=cl)
    if o.get('extra'): e = o['extra']; ra.words(cam, e['P'], e['R'] * e['S'][:, None], e['U'] * e['S'][:, None], e['D'], e['A'], e['tid'], K=e['K'], **kw)
    ra.words(cam, o['P'], o['R'] * o['S'][:, None], o['U'] * o['S'][:, None], o['D'], A, bk.tid, K=o['K'], **kw)
    if len(tid): ra.flat(g, c, tid)
    if ti: ra.flat(ti[0], ti[1], ti[2])
def motion(t, sh, H):
    k = slice(0, None, 61); a, b = state(t), state(t + sh); c0, c1 = camera(t), camera(t + sh); u0, v0, z0 = c0.uv(a['P'][k].astype('f8')); u1, v1, z1 = c1.uv(b['P'][k].astype('f8')); ok = (z0 > .3) & (z1 > .3) & (np.abs(u0) < 1.8) & (np.abs(v0) < 1); return float(np.percentile(np.hypot(u1 - u0, v1 - v0)[ok], 80) * H / 2) if ok.any() else 0.
def frame(ra, t, fps=30, sub=None, shutter=.5):
    sh = shutter / fps; n = sub or int(np.clip(np.ceil(motion(t, sh, ra.H) / 2.2), 2, 12)); ra.clear()
    for k in range(n): paint(ra, min(max(t + (k + .5) / n * sh - sh / 2, 0), DUR)); ra.add(1. / n)
    m = float(nightmask(t).mean()); fl = .30 * hit(t, 61.0, 63.18, d=.06) + .20 * hit(t, 97.78, 98.9, 99.74, d=.10) * (t < 100.5); lv = np.exp(-max(t - 134.02, 0) / .3) * (t >= 134.02) * .30
    fade = ease(150.0, 151.25, t); return ra.finish(glow=(.34 if ROSEBG(t) else .62) * m, thresh=.62 if ROSEBG(t) else .42, flash=float(fl + lv), flashc=((.93, .93, 1.) if t < 90 else (.55, .62, 1.)) if t < 130 else (1, .93, .88), fade=fade, fadec=PAPER, seed=int(t * 1000), grain=1.6)
