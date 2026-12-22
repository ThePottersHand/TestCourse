"""the performance: what her mouth, eyes, brows and head do, and when. Times are the song's."""
import numpy as np
M = dict(  # mouth shapes
    rest={}, m=dict(press=.75), ah=dict(open=.50, part=.15), eh=dict(open=.30, wide=.35, part=.2), ih=dict(open=.16, wide=.38, part=.25), ee=dict(wide=.60, part=.30, open=.08), uh=dict(open=.30, part=.15), er=dict(open=.24, pucker=.45, funnel=.2),
    oh=dict(open=.36, pucker=.60), oo=dict(pucker=.90, purse=.25, open=.08), w=dict(pucker=.95, purse=.45), s=dict(wide=.30, part=.38), th=dict(part=.35, open=.12), n=dict(part=.25, open=.08, wide=.1), sh=dict(pucker=.45, funnel=.30, part=.25), f=dict(lipup=.2, press=.2, part=.15), tight=dict(press=.85, frown=.12))
def words(*a): return [(t, M[k] if isinstance(k, str) else k) for t, k in a]
MOUTH = words((0, 'rest'), (3.02, 'rest'), (3.20, 'ah'), (3.75, 'ah'), (4.02, 'ee'), (4.22, 'ih'), (4.32, 's'), (4.40, 'w'), (4.52, 'eh'), (4.66, 'er'), (4.76, 'th'), (4.92, 'ah'), (5.18, 'eh'), (5.28, 'n'), (5.36, 'm'), (5.48, 'oh'), (5.66, 'oh'), (5.84, 'ee'), (5.96, 'ih'), (6.30, 'ih'), (6.44, 's'), (6.55, 'sh'), (6.66, 'uh'), (6.80, 's'), (6.92, 'th'), (7.06, 'uh'), (7.30, 'uh'),
    (7.46, 'w'), (7.60, 'er'), (7.86, 'er'), (7.98, 's'), (8.12, 'n'), (8.34, 'tight'), (8.66, 'tight'), (8.80, 'ah'), (9.40, 'eh'), (9.62, 'n'), (9.86, 'ee'), (10.22, 'ee'), (10.36, 's'), (10.47, 'th'), (10.58, 'uh'), (10.71, 'w'), (10.84, 'er'), (11.02, 'er'), (11.10, 's'), (11.20, 'n'), (11.30, 'oo'), (11.44, 'oo'), (11.51, 'th'), (11.62, 'ih'), (11.74, 'n'), (11.84, 'uh'), (11.95, 'm'), (12.06, 'ah'), (12.28, 'oo'), (12.44, 'n'), (12.62, 'rest'), (20, 'rest'))
FACE = [(0, {}), (2.2, dict(browR=.1)), (3.0, dict(browR=.25, shut=.08)), (4.1, dict(browin=.15, brow=.15)), (4.9, dict(browR=.35, browdownL=.2, shut=.14)), (5.45, dict(browR=.45, browdownL=.35, squint=.18, shut=.10, nosewing=.15)), (6.4, dict(browR=.35, browdownL=.2, shut=.1)), (7.3, dict(brow=.45, browin=.30)), (7.80, dict(brow=.60, browin=.35, wideeye=.15)), (8.35, dict(browR=.75, browdownL=.35, shut=.30, squint=.1)), (8.75, dict(browR=.70, browdownL=.30, shut=.26)),
    (9.7, dict(browR=.35, browin=.1, shut=.12)), (10.7, dict(browdown=.25, shut=.1)), (11.2, dict(browin=.10, shut=.08)), (11.9, dict(browin=.42, brow=.15, smile=.10)), (12.5, dict(browin=.50, brow=.20, smile=.34, lips=.15, shut=.10)), (13.15, dict(browin=.50, brow=.20, smile=.44, lips=.18, shut=.12)), (13.32, dict(brow=.85, wideeye=.75, lips=.12)), (13.82, dict(brow=.85, wideeye=.75, press=.25)), (14.08, dict(browin=.80, brow=.20, press=.60, frown=.45)), (20, dict(browin=.80, brow=.20, press=.60, frown=.45))]
AWAY = 27
GAZE = [(0, (4, -4)), (2.35, (4, -4)), (2.55, (0, 0)), (5.02, (0, 0)), (5.16, (AWAY, 3)), (6.42, (AWAY, 3)), (6.56, (0, 0)), (7.36, (0, 0)), (7.50, (-8, 24)), (7.72, (12, 34)), (7.92, (28, 24)), (8.08, (22, 4)), (8.22, (0, 0)), (11.40, (0, 0)), (11.62, (10, -3)), (11.86, (AWAY, 2)), (13.14, (AWAY, 2)), (13.24, (0, 1)), (13.86, (0, 1)), (13.98, (-17, -13)), (20, (-17, -13))]
HEAD = [(0, (4, -4, -4)), (2.2, (4, -4, -4)), (2.9, (0, 2, 0)), (4.3, (-2, 0, 2)), (5.4, (1, 10, 3)), (6.4, (2, 8, 2)), (6.9, (-1, 0, -1)), (7.6, (-11, 2, 4)), (7.95, (-8, 9, 7)), (8.4, (2, -3, -5)), (8.75, (2, -3, -5)), (9.6, (-1, 0, -1)), (10.9, (3, -4, -3)), (11.5, (1, 2, 0)), (12.4, (-1, 13, 5)), (13.12, (-1, 15, 6)), (13.40, (-4, 0, 0)), (13.84, (-4, 0, 0)), (14.2, (5, -7, -3)), (20, (5, -7, -3))]
BLINK = [2.46, 6.49, 8.15, 9.75, 11.50, 13.19]
BLUSH = [(0, 0), (11.7, 0), (13.1, .80), (13.9, 1.0), (20, 1)]
ez = lambda x: x * x * (3 - 2 * x)
def key(K, t):
    i = max(0, np.searchsorted([k[0] for k in K], t, 'right') - 1)
    if i >= len(K) - 1: return K[-1][1]
    (a, A), (b, B) = K[i], K[i + 1]; q = ez(np.clip((t - a) / (b - a), 0, 1))
    if isinstance(A, dict): return {k: A.get(k, 0) * (1 - q) + B.get(k, 0) * q for k in {*A, *B}}
    return np.asarray(A, float) * (1 - q) + np.asarray(B, float) * q
def sides(d): 
    o = {}
    from lizzy import MUSCLE
    for k, v in d.items():
        for n in ([k] if k in MUSCLE else [k + 'L', k + 'R']): o[n] = o.get(n, 0) + v
    return o
def moment(t):
    f = sides(key(FACE, t))
    for k, v in sides(key(MOUTH, t + .03)).items(): f[k] = f.get(k, 0) + v
    b = max([float(np.clip(1 - abs(t - c) / (.075 if t < c else .13), 0, 1)) for c in BLINK] + [0]); g = key(GAZE, t)
    for s in 'LR': f['shut' + s] = min(1, f.get('shut' + s, 0) * (1 - b) + b); f['wideeye' + s] = f.get('wideeye' + s, 0) * (1 - b)
    g = g + .35 * np.array([np.sin(t * 7.1) * np.sin(t * 1.3), np.sin(t * 5.3 + 1)]); h = key(HEAD, t) + np.array([.5 * np.sin(t * 1.9), .8 * np.sin(t * 1.27 + 1), .6 * np.sin(t * 1.61)]) + np.array([1.1, 0, 0]) * np.sin(2 * np.pi * (t - .151) * 107.7 / 60)
    br = .5 + .5 * np.sin(t * 1.7); return f, tuple(g), {'head': tuple(h * .55), 'neck02': tuple(h * .30), 'neck01': tuple(h * .15), 'spine01': (-.6 * br, 0, 0)}
def swing(ts, dt=1 / 48):
    """ringlets lag behind the head: a damped spring, run from the start"""
    x = v = np.zeros(3); out = {}; t = 0; prev = None; want = sorted(ts); i = 0
    while i < len(want):
        h = np.asarray(key(HEAD, t)); p = np.array([h[1] * .012 - h[2] * .016, 0, -h[0] * .012]); prev = p if prev is None else prev; a = -(p - prev) / dt * 5.5 - 62 * x - 6.5 * v; v = v + a * dt; x = x + v * dt; prev = p
        while i < len(want) and want[i] <= t + 1e-9: out[want[i]] = np.clip(x, -.35, .35); i += 1
        t += dt
    return out
