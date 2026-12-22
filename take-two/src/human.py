"""MakeHuman's CC0 base mesh as a character: a face shaped by sliders, moved by muscles, smoothed by subdivision."""
import gzip, os, re, functools, numpy as np, scipy.sparse as sp
X = os.path.join(os.path.dirname(__file__), '..', 'assets', 'mh') + '/'; T = X + 'mpfb/data/targets/'

def obj(path):
    v, f, g, cur = [], [], [], ''
    for l in open(path, errors='replace'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(q) for q in p[1:4]])
        elif p[0] == 'g': cur = p[1] if len(p) > 1 else ''
        elif p[0] == 'f': q = [int(s.split('/')[0]) - 1 for s in p[1:]]; f.append(q if len(q) == 4 else q + [q[2]]); g.append(cur)
    return np.array(v), np.array(f), np.array(g)
BASE, FACES, GROUP = obj(X + 'mpfb/data/3dobjs/base.obj')

@functools.lru_cache(None)
def target(name):
    d = np.zeros_like(BASE)
    with gzip.open(T + name + '.target.gz', 'rt', errors='replace') as h:
        for l in h:
            p = l.split()
            if len(p) == 4 and p[0].isdigit(): d[int(p[0])] = [float(q) for q in p[1:]]
    return d
def morph(w): return sum((target(k) * v for k, v in w.items() if v), np.zeros_like(BASE))

class Proxy:
    """eyes, lashes, teeth: a mesh pinned to three vertices of the base mesh each"""
    def __init__(s, path):
        s.v0, s.f, _ = obj(path + '.obj'); s.i, s.w, s.d = [], [], []; s.sc = {}; on = False
        for l in open(path + '.mhclo', errors='replace'):
            p = l.split()
            if not p or p[0].startswith('#'): continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): s.sc['xyz'.index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == 'verts': on = True
            elif on and re.fullmatch(r'\d+', p[0]):
                if len(p) == 1: s.i.append([int(p[0])] * 3); s.w.append([1, 0, 0]); s.d.append([0, 0, 0])
                elif len(p) >= 6: s.i.append([int(q) for q in p[:3]]); s.w.append([float(q) for q in p[3:6]]); s.d.append([float(q) for q in p[6:9]] if len(p) >= 9 else [0, 0, 0])
            elif on: on = False
        s.i, s.w, s.d = np.array(s.i), np.array(s.w), np.array(s.d); assert len(s.i) == len(s.v0), (path, len(s.i), len(s.v0))
    def fit(s, V):
        k = np.array([abs(V[a, x] - V[b, x]) / d if x in s.sc else 1 for x in range(3) for a, b, d in [s.sc.get(x, (0, 0, 1))]])
        return np.einsum('ni,nij->nj', s.w, V[s.i]) + s.d * k

def subdivide(n, F):
    """one Catmull-Clark step as a matrix: new points = M @ points"""
    F = np.asarray(F); tri = F[:, 2] == F[:, 3]; nf = len(F); fw = np.where(tri[:, None], np.array([[1/3, 1/3, 1/3, 0]]), .25)
    fp = sp.csr_matrix((fw.ravel(), (np.repeat(np.arange(nf), 4), F.ravel())), (nf, n))
    ea, eb, ef = [], [], []
    for k in range(4):
        a, b = F[:, k], F[:, (k + 1) % 4]; m = a != b; ea.append(a[m]); eb.append(b[m]); ef.append(np.nonzero(m)[0])
    ea, eb, ef = map(np.concatenate, (ea, eb, ef)); lo, hi = np.minimum(ea, eb), np.maximum(ea, eb); key, inv = np.unique(lo * n + hi, return_inverse=True); ne = len(key); u, v = key // n, key % n
    cnt = np.bincount(inv, minlength=ne); E2F = sp.csr_matrix((np.ones(len(inv)), (inv, ef)), (ne, nf)); mid = sp.csr_matrix((np.full(2 * ne, .5), (np.tile(np.arange(ne), 2), np.r_[u, v])), (ne, n)); inner = cnt == 2
    ep = sp.diags(np.where(inner, .5, 1)) @ mid + sp.diags(np.where(inner, .25, 0)) @ (E2F @ fp)
    val = np.bincount(np.r_[u, v], minlength=n).astype(float); bd = np.zeros(n, bool); bd[u[~inner]] = bd[v[~inner]] = True
    V2E = sp.csr_matrix((np.ones(2 * ne), (np.r_[u, v], np.tile(np.arange(ne), 2))), (n, ne)); V2F = sp.csr_matrix((np.ones(F[:, :3].size + (~tri).sum()), (np.r_[F[:, :3].ravel(), F[~tri, 3]], np.r_[np.repeat(np.arange(nf), 3), np.nonzero(~tri)[0]])), (n, nf))
    nfv = np.maximum(np.asarray(V2F.sum(1)).ravel(), 1); val1 = np.maximum(val, 1); I = sp.identity(n, format='csr')
    vin = sp.diags(1 / (nfv * val1)) @ (V2F @ fp) + sp.diags(2 / val1**2) @ (V2E @ mid) + sp.diags((val1 - 3) / val1) @ I
    eb_ = sp.diags((~inner).astype(float)); vb = .75 * I + sp.diags(np.full(n, .125)) @ (V2E @ eb_ @ mid) * 2 - .25 * I
    vb = sp.diags(np.full(n, .5)) @ I + .25 * (V2E @ eb_ @ mid)
    vp = sp.diags((~bd).astype(float)) @ vin + sp.diags(bd.astype(float)) @ vb; vp = vp + sp.diags((val == 0).astype(float)) @ (I - sp.diags(np.ones(n)) @ vp) if (val == 0).any() else vp
    M = sp.vstack([vp, ep, fp]).tocsr(); el = {}; en = np.zeros((nf, 4), int); en[ef, np.concatenate([np.full(((F[:, k] != F[:, (k + 1) % 4])).sum(), k) for k in range(4)])] = inv
    q = np.arange(nf) + n + ne; out = []
    for k in range(4):
        m = ~tri if k == 3 else np.ones(nf, bool); prev = np.where(tri & (k == 0), 2, (k - 1) % 4)
        out.append(np.stack([F[m, k], n + en[m, k], q[m], n + en[np.arange(nf), prev][m]], 1))
    return M, np.concatenate(out)

class Smooth:
    """part of the base mesh (or a proxy), subdivided `lev` times, ready to be posed by one matrix product"""
    def __init__(s, n, F, lev):
        used = np.unique(F); re_ = np.full(n, -1); re_[used] = np.arange(len(used)); s.F = re_[F]; s.used = used; s.M = sp.identity(len(used), format='csr')
        for _ in range(lev): m, s.F = subdivide(s.M.shape[0], s.F); s.M = m @ s.M
        s.T = np.concatenate([s.F[:, [0, 1, 2]], s.F[:, [0, 2, 3]]]).astype(np.int32); s.T = s.T[(s.T[:, 0] != s.T[:, 1]) & (s.T[:, 1] != s.T[:, 2]) & (s.T[:, 0] != s.T[:, 2])]
    def __call__(s, V): return s.M @ V[s.used]
def normals(V, T):
    a = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); n = np.stack([np.bincount(T.ravel(), np.repeat(a[:, k], 3), len(V)) for k in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
