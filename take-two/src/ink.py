"""a posed figure, drawn with a pen"""
import ctypes, os, numpy as np, human as H, clay as C, lizzy as Z, hair
L = ctypes.CDLL(os.path.join(os.path.dirname(__file__), '..', 'build', 'libink.so')); F = ctypes.POINTER(ctypes.c_float); nrm = hair.nrm
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def strokes(A, B, wa, wb, cam, W, Hh, zb, cov, bias=.0011, jit=0, seed=0):
    p, q = C.project(A, cam, W, Hh), C.project(B, cam, W, Hh)
    if jit:
        def j(X): return jit * np.stack([np.sin(X @ np.array([9.1, 13.7, 5.3]) + seed * 2.1) + np.sin(X @ np.array([-23.1, 7.9, 15.1]) + seed * 4.7) * .5, np.sin(X @ np.array([12.3, -8.7, 7.7]) + seed * 3.3) + np.sin(X @ np.array([6.1, 25.9, -14.3]) + seed * 1.3) * .5], 1)
        p[:, :2] += j(A); q[:, :2] += j(B)
    s = np.ascontiguousarray(np.concatenate([p, np.asarray(wa, np.float32)[:, None], q, np.asarray(wb, np.float32)[:, None]], 1), np.float32); L.ink(s.ctypes.data_as(F), len(s), W, Hh, zb.ctypes.data_as(F) if zb is not None else None, ctypes.c_float(bias), cov.ctypes.data_as(F))
class Lines:
    """where planes f = const cut a mesh at rest: pen lines that stay on the skin as it moves"""
    def __init__(s, V, T, f, step):
        q = f / step; a, b, w, u, lv = [], [], [], [], []; t = q[T]; lo, hi = np.ceil(t.min(1)), np.floor(t.max(1)); base = np.arange(len(T))
        for k in range(int((hi - lo).max()) + 1):
            m = lo + k <= hi; tt, g, l = T[m], t[m], (lo + k)[m]; x = []
            for e in range(3): p, r = tt[:, e], tt[:, (e + 1) % 3]; gp, gr = g[:, e], g[:, (e + 1) % 3]; d = np.where(gr == gp, 1, gr - gp); y = (l - gp) / d; x.append((p, r, y, (y >= 0) & (y < 1) & (gr != gp)))
            ok = np.stack([z[3] for z in x], 1); two = ok.sum(1) == 2; first = ok.argmax(1); last = 2 - ok[:, ::-1].argmax(1); ix = np.nonzero(two)[0]
            P, R_, Y = (np.stack([z[i] for z in x], 1) for i in range(3)); a.append(np.stack([P[ix, first[ix]], R_[ix, first[ix]]], 1)); w.append(Y[ix, first[ix]]); b.append(np.stack([P[ix, last[ix]], R_[ix, last[ix]]], 1)); u.append(Y[ix, last[ix]]); lv.append(l[ix])
        s.a, s.w, s.b, s.u, s.k = np.concatenate(a), np.concatenate(w)[:, None], np.concatenate(b), np.concatenate(u)[:, None], np.concatenate(lv).astype(int)
    def at(s, X): X = X if X.ndim > 1 else X[:, None]; return X[s.a[:, 0]] * (1 - s.w) + X[s.a[:, 1]] * s.w, X[s.b[:, 0]] * (1 - s.u) + X[s.b[:, 1]] * s.u
def contours(V, N, T, eye):
    """where the surface turns away from us"""
    g = ((eye - V) * N).sum(1); t = g[T]; m = (t.min(1) < 0) & (t.max(1) > 0); T, t = T[m], t[m]; odd = np.where((t > 0).sum(1) == 1, (t > 0).argmax(1), (t <= 0).argmax(1)); i = np.arange(len(T)); o, p, q = T[i, odd], T[i, (odd + 1) % 3], T[i, (odd + 2) % 3]; go = g[o]
    a = (go / (go - g[p]))[:, None]; b = (go / (go - g[q]))[:, None]; return V[o] * (1 - a) + V[p] * a, V[o] * (1 - b) + V[q] * b
