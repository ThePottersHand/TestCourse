"""a plain clay render, for sculpting"""
import ctypes, numpy as np, os, human as H
L = ctypes.CDLL(os.path.join(os.path.dirname(__file__), '..', 'build', 'libtri.so')); P = lambda a, t: a.ctypes.data_as(ctypes.POINTER(t))
def camera(yaw, pitch, dist, target, fov, W, Hh):
    y, p = np.radians([yaw, pitch]); f = -np.array([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)]); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); return np.array(target) - f * dist, np.stack([r, u, f]), .5 * Hh / np.tan(np.radians(fov) / 2)
def project(V, cam, W, Hh): e, R, k = cam[:3]; cx, cy = cam[3] if len(cam) > 3 else (W / 2, Hh / 2); q = (V - e) @ R.T; z = np.maximum(q[:, 2], 1e-3); return np.stack([cx + k * q[:, 0] / z, cy - k * q[:, 1] / z, np.where(q[:, 2] > 1e-2, 1 / z, -1)], 1).astype(np.float32)
def raster(p, T, W, Hh, cull=0):
    z = np.zeros((Hh, W), np.float32); i = np.full((Hh, W), -1, np.int32); b = np.zeros((Hh, W, 2), np.float32); p = np.ascontiguousarray(p, np.float32); T = np.ascontiguousarray(T, np.int32)
    L.raster(P(p, ctypes.c_float), P(T, ctypes.c_int), len(T), W, Hh, P(z, ctypes.c_float), P(i, ctypes.c_int), P(b, ctypes.c_float), cull); return z, i, b
def interp(A, T, i, b): m = i >= 0; t = T[i[m]]; w = b[m]; return m, A[t[:, 0]] * w[:, :1] + A[t[:, 1]] * w[:, 1:] + A[t[:, 2]] * (1 - w.sum(1, keepdims=True))
def clay(parts, cam, W, Hh, key=(-.5, .55, .75)):
    """parts: [(V, T, rgb)]"""
    o = 0; Vs, Ts, Ns, Cs = [], [], [], []
    for V, T, c in parts: Vs.append(V); Ns.append(H.normals(V, T)); Cs.append(np.broadcast_to(np.asarray(c, float), V.shape)); Ts.append(T + o); o += len(V)
    V, T, N, C = map(np.concatenate, (Vs, Ts, Ns, Cs)); p = project(V, cam, W, Hh); z, i, b = raster(p, T, W, Hh); m, n = interp(N, T, i, b); _, c = interp(C, T, i, b); n /= np.linalg.norm(n, axis=1, keepdims=True); k = np.array(key); k = k / np.linalg.norm(k)
    view = -cam[1][2]; s = np.sign(n @ view)[:, None]; n = n * np.where(s == 0, 1, s); d = n @ k; h = (k + view) / np.linalg.norm(k + view)
    lit = .16 + .74 * np.clip(d * .8 + .2, 0, 1)**1.3 + .16 * np.clip(n[:, 1] * .5 + .5, 0, 1) + .10 * np.clip(n @ h, 0, 1)**30; im = np.full((Hh, W, 3), .82); im[m] = c * lit[:, None]; return (np.clip(im, 0, 1)**(1 / 1.9) * 255).astype('u1')
