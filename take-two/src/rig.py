"""the skeleton: joints found on the shaped body, skin that follows"""
import json, numpy as np, scipy.sparse as sp, human as H
R = json.load(open(H.X + 'mpfb/data/rigs/standard/rig.default.json')); R = R.get('bones', R); W = json.load(open(H.X + 'mpfb/data/rigs/standard/weights.default.json'))['weights']
ORDER = []
def _add(b):
    if b in ORDER: return
    if R[b].get('parent'): _add(R[b]['parent'])
    ORDER.append(b)
for _b in R: _add(_b)
r_, c_, d_ = [], [], []
for j, b in enumerate(ORDER):
    for i, w in W.get(b, []): r_.append(i); c_.append(j); d_.append(w)
SW = sp.csr_matrix((d_, (r_, c_)), (len(H.BASE), len(ORDER))); _s = np.asarray(SW.sum(1)).ravel(); SW = sp.diags(1 / np.where(_s > 0, _s, 1)) @ SW
_cube = {g: np.unique(H.FACES[H.GROUP == g]) for g in np.unique(H.GROUP) if g.startswith('joint')}
def joint(V, h): return V[_cube[h['cube_name']]].mean(0) if h['strategy'] == 'CUBE' else V[h['vertex_indices']].mean(0) if h['strategy'] == 'MEAN' else V[h['vertex_index']]
def rot(x, y, z):
    x, y, z = np.radians([x, y, z]); c, s = np.cos, np.sin
    return np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]]) @ np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]) @ np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]])
def pose(rest, turns):
    """turns: bone -> degrees about the world's x, y, z. Gives a 3x4 matrix per bone."""
    M = {}
    for b in ORDER:
        p = M.get(R[b].get('parent'), np.eye(4)); t = turns.get(b)
        if t is None: M[b] = p; continue
        h = joint(rest, R[b]['head']); L = np.eye(4); L[:3, :3] = rot(*t); L[:3, 3] = h - L[:3, :3] @ h; M[b] = p @ L
    return M
def skin(V, M, w=None):
    w = SW if w is None else w; A = np.stack([M[b][:3].ravel() for b in ORDER]); B = (w @ A).reshape(-1, 3, 4); return np.einsum('nij,nj->ni', B[:, :, :3], V) + B[:, :, 3]
