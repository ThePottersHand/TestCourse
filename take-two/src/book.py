"""Thomson's own drawing, reacting. Nothing is modelled and nobody lip-syncs: his page, a few changed pen marks, and timing.
python3 src/book.py WxH fps outdir t0 t1 [part/parts]"""
import sys, os, time, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as ndi
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets') + '/'
ss = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
PAGE = Image.open(A + 'page-15.jp2').convert('RGB'); PW, PH = PAGE.size; _p = np.asarray(PAGE, np.float32) / 255
_l = np.asarray(PAGE.resize((PW // 8, PH // 8), Image.BOX).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(6)).resize((PW, PH), Image.BICUBIC), np.float32) / 255
INK = np.clip((_l - _p).mean(2) * 1.55 - .05, 0, 1).astype(np.float32); PAPER = _l[::8, ::8]
_r = np.random.default_rng(5); BOIL = [[ndi.gaussian_filter(_r.normal(size=(PH // 8 + 2, PW // 8 + 2)), 2.2) * 7.5 for _ in 'xy'] for _ in range(3)]
def plate(name, x0, y0, x1, y1, q):
    """his line, restored: a thin line scans as a wide grey one, and this turns it back into a thin black one"""
    f = os.path.join(A, '..', 'build', f'plate-{name}.npy')
    if os.path.exists(f): return np.load(f, mmap_mode='r'), x0, y0, q
    g = np.asarray(PAGE.convert('L'), np.float32) / 255; I = np.clip(1 - g / ndi.gaussian_filter(ndi.maximum_filter(g, 15), 9), 0, 1)[y0 - 6:y1 + 6, x0 - 6:x1 + 6]
    U = np.clip(ndi.zoom(I, q, order=3) - .045, 0, 1) / .72; x = U + 1e-3
    for _ in range(40): x = np.minimum(x * ndi.gaussian_filter(U / (ndi.gaussian_filter(x, 1.05 * q) + 1e-3), 1.05 * q), 1)
    x = x[6 * q:-6 * q, 6 * q:-6 * q].astype(np.float32); os.makedirs(os.path.dirname(f), exist_ok=True); np.save(f + f'.{os.getpid()}.npy', x); os.replace(f + f'.{os.getpid()}.npy', f); return x, x0, y0, q
PLATES = [plate('her', 230, 1140, 600, 1540, 4), plate('him', 900, 870, 1380, 1330, 4), plate('all', 150, 640, 1760, 2480, 2)]
# ---- pen marks, in page units ----
def curve(P, n=40):
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); u = np.linspace(0, len(P) - 1 - 1e-6, n); i = u.astype(int); t = (u - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
class Face:
    """where the features sit, and how to draw each one: eyes [(x, y, half width)], tilt in degrees"""
    def __init__(s, eyes, tilt, brow, mouth, wipe, gap, lash): s.eyes, s.tilt, s.brow, s.mouth, s.wipe, s.gap, s.lash = eyes, np.radians(tilt), brow, mouth, wipe, gap, lash
    def at(s, c, P): P = np.asarray(P, float); a = s.tilt; return np.stack([c[0] + P[:, 0] * np.cos(a) - P[:, 1] * np.sin(a), c[1] + P[:, 0] * np.sin(a) + P[:, 1] * np.cos(a)], 1)
    def marks(s, eye='rest', gaze=(0, 0), brow=(0, 0), mouth='rest'):
        """pen strokes [(points, widths)], filled shapes, holes; what is 'rest' is left as Thomson drew it"""
        S, F = [], []; tap = lambda n, w, p=.6: w * np.sin(np.pi * np.linspace(.06, .94, n))**p
        if eye != 'rest':
            for k, (x, y, w) in enumerate(s.eyes):
                top, bot, r = dict(open=(-4.6, 4.6, 3.7), side=(-4.4, 4.4, 3.7), wide=(-7.6, 6.6, 3.5), roll=(-5.8, 5.2, 3.7), flat=(-1.6, 4.8, 4.2), down=(.6, 4.8, 3.6), shut=(3.2, 3.2, 0))[eye]; gx, gy = gaze; m = 1 if k else -1; q = np.linspace(-1, 1, 30)
                lid = (lambda u: top * (1 - np.abs(u)**(2.2 if eye != 'flat' else 5)) + 1.2 * np.abs(u)**3) if eye != 'shut' else (lambda u: 3.4 * (1 - u**2) - .5)
                S.append((s.at((x, y), np.stack([q * w * 1.05, lid(q)], 1)), tap(30, 2.9 if eye in ('flat', 'shut', 'down') else 2.5) + .5))
                if eye == 'shut': S += [(s.at((x, y), [(u * w, lid(u)), (u * w * 1.16, lid(u) + 3.2)]), np.array([1.2, .5])) for u in (-.75, -.35, .1, .5, .85)]; continue
                if s.lash: S += [(s.at((x, y), [(m * w * u, lid(u)), (m * w * (u + .26), lid(u) - 2.6)]), np.array([1.3, .4])) for u in (.72, .95)]
                th = np.linspace(0, 2 * np.pi, 40); cx, cy = gx * w * .50, gy * 3.4 + (.0 if eye != 'down' else 1.6); P = np.stack([cx + r * .92 * np.cos(th), cy + r * 1.08 * np.sin(th)], 1); P[:, 1] = np.maximum(P[:, 1], lid(np.clip(P[:, 0] / w, -1, 1))); F.append((s.at((x, y), P), 1))
                if eye != 'down': g = np.stack([cx - 1.1 + 1.05 * np.cos(th), max(cy - 1.4, lid(cx / w) + 1.9) + 1.05 * np.sin(th)], 1); F.append((s.at((x, y), g), 0))
                q = np.linspace(-.62, .66, 20); S.append((s.at((x, y), np.stack([q * w, bot * (1 - .35 * q**2)], 1)), tap(20, 1.0)))
        if brow != 'rest':
            for k, (x, y, w) in enumerate(s.brow):
                up, ang = brow[k] if isinstance(brow[0], tuple) else brow; m = 1 if k else -1; S.append((s.at((x, y - up), curve([(-w, 2.2 + m * ang * -w * -.0 + (ang * 2.4 if k else -ang * .6)), (-w * .3, -1.4 + (ang * .9 if k else 0)), (w * .4, -1.5 + (0 if k else ang * .9)), (w, 1.6 + (-ang * .6 if k else ang * 2.4))], 26)), tap(26, s.gap) + .5))
        x, y, w = s.mouth
        if mouth == 'press': S += [(s.at((x, y), curve([(-w, .6), (-w * .3, 0), (w * .4, .3), (w, 0)], 20)), tap(20, 2.3) + .4), (s.at((x, y), [(-w * .3, 4.6), (w * .35, 4.4)]), np.array([1., .8]))]
        if mouth == 'smile': S += [(s.at((x, y), curve([(-w * 1.25, -2.6), (-w * .7, .5), (0, 1.5), (w * .6, .7), (w * 1.05, -1.6)], 26)), tap(26, 2.3) + .5), (s.at((x, y), [(-w * 1.45, -3.9), (-w * 1.1, -2.0)]), np.array([.6, 1.4])), (s.at((x, y), [(-w * .3, 5.6), (w * .3, 5.5)]), np.array([1., .8]))]
        if mouth == 'oh': th = np.linspace(0, 2 * np.pi, 30); F += [(s.at((x, y + 1), np.stack([3.6 * np.cos(th), 3.0 * np.sin(th)], 1)), 1)]; S += [(s.at((x, y), curve([(-w * .7, -1.4), (-w * .25, -3.2), (0, -2.4), (w * .25, -3.2), (w * .7, -1.6)], 20)), tap(20, 1.6) + .3)]
        W = (s.wipe['eyes'] if eye != 'rest' else []) + (s.wipe['brows'] if brow != 'rest' else []) + (s.wipe['mouth'] if mouth != 'rest' else []); return S, F, W
LIZZY = Face([(391.0, 1317.0, 10.5), (433.0, 1304.5, 9.5)], -16, [(386.5, 1305.0, 14.5), (430.0, 1291.0, 11.5)], (426.2, 1350.4, 8.0), dict(eyes=[(391, 1318, 14, 8.6), (433.5, 1305.5, 12.3, 7.6)], brows=[(386, 1305.5, 17, 5.2), (431, 1291.5, 14, 5.4)], mouth=[(427, 1351.6, 13.5, 8.2), (437, 1343.8, 7, 2.6)]), 1.6, True)
DARCY = Face([(1137.0, 1011.5, 9.5), (1175.5, 1009.0, 10.5)], -2, [(1132.5, 988.0, 9), (1184.5, 988.5, 16)], (1165, 1056, 10), dict(eyes=[(1138.5, 1013, 13.5, 9.5), (1177, 1009, 15.5, 9.5)], brows=[(1134, 990, 11, 5), (1183, 990, 18, 6.5)], mouth=[(1165, 1056, 14, 10)]), 3.2, False)
# ---- the performance: held drawings that change on a beat ----
FLAT = dict(eye='flat', brow=((-1, 0), (3.5, -.4)), mouth='press')
HER = [(0, {}), (4.95, dict(eye='shut')), (5.08, dict(eye='side', gaze=(1, .1))), (6.10, dict(eye='shut')), (6.22, {}), (7.44, dict(eye='shut', brow=(3, 0))), (7.54, dict(eye='roll', gaze=(-.5, -1.0), brow=(5.5, 0))), (7.71, dict(eye='roll', gaze=(.1, -1.35), brow=(6.5, 0))), (7.88, dict(eye='roll', gaze=(.8, -.9), brow=(5.5, 0))), (8.04, dict(eye='shut', brow=(2, 0), mouth='press')), (8.17, FLAT),
    (8.60, {}), (10.70, dict(eye='side', gaze=(1, .1))), (11.80, dict(eye='side', gaze=(1, .1), brow=(3, .6))), (12.36, dict(eye='side', gaze=(1.0, .1), brow=(4, .7), mouth='smile')), (13.52, dict(eye='wide', gaze=(0, 0), brow=(7.5, .3), mouth='oh')), (14.16, dict(eye='wide', gaze=(-1.05, .5), brow=(7, 1.0), mouth='press')), (14.75, dict(eye='shut', brow=(4, 1.2), mouth='press'))]
HIM = [(0, {}), (10.18, dict(brow=((0, 0), (6.5, 0)))), (10.70, {}), (13.10, dict(eye='open', gaze=(-1.0, .5))), (13.32, dict(eye='open', gaze=(-1.0, .5), brow=((0, 0), (6.5, 0))))]
TILT = [(0, 0), (5.02, 0), (5.16, 2.2), (6.10, 2.2), (6.24, 0), (7.46, 0), (7.62, -3.5), (7.9, -1.0), (8.10, 3.0), (8.5, 3.0), (8.6, 0), (11.80, 1.2), (12.4, 3.2), (13.51, 3.2), (13.56, -3.0), (14.12, -2.5), (14.3, -4.2), (20, -4.2)]
BLUSH = [(0, 0), (11.70, 0), (12.9, .62), (13.5, .62), (13.62, .9), (14.1, 1.25), (20, 1.4)]
# shots: start, camera from, camera to (page x, page y, scale at 1080 lines), vignette ellipse or None
SHOTS = [(0, (950, 2700, 1.03), (950, 2700, 1.075), None), (1.12, (950, 2700, 1.075), (1120, 1130, 1.55), None), (1.82, (1090, 1068, 3.0), (1104, 1062, 3.25), 1), (2.94, (497, 1312, 3.75), (490, 1311, 4.05), 0), (8.51, (806, 1232, 1.50), (809, 1230, 1.53), None), (9.86, (1100, 1058, 3.5), (1108, 1054, 3.7), 1), (10.70, (809, 1230, 1.53), (812, 1228, 1.56), None), (11.29, (494, 1311, 3.95), (482, 1310, 4.35), 0), (12.96, (1096, 1062, 3.25), (1108, 1056, 3.5), 1), (13.52, (440, 1306, 4.35), (436, 1306, 4.55), 0), (15.4, None, None, None)]
SAID = [(1000, 2668, 1830, 2742), (80, 2752, 1078, 2830)]
W1 = [["And", 8.78], ["he’s", 9.86], ["the", 10.46], ["worst", 10.7]]
CAPS = [(3.18, 8.45, 'right', [["I", 3.18], ["swear", 4.3], ["that", 4.74], ["boy", 5.36]], [["is", 5.94], ["just", 6.54], ["the", 6.92], ["worst", 7.44]]), (8.78, 9.86, 'foot', W1, []), (9.86, 10.70, 'left', W1[:2], []), (10.70, 11.29, 'foot', W1, []), (11.29, 12.96, 'right', [["to", 11.2], ["think", 11.5]], [["about", 11.82]])]
at = lambda K, t: [v for q, v in K if q <= t + 1e-6][-1]; lin = lambda K, t: float(np.interp(t, [k[0] for k in K], [k[1] for k in K]))
NECK = np.array([432., 1400.])
def cut(P, soft): m = Image.new('L', (PW // 2, PH // 2)); ImageDraw.Draw(m).polygon([(x / 2, y / 2) for x, y in P], fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(soft)), np.float32) / 255
ALONE = [cut([(314, 1172), (345, 1164), (440, 1176), (470, 1222), (477, 1258), (472, 1272), (473, 1345), (462, 1376), (449, 1392), (446, 1413), (462, 1437), (488, 1455), (520, 1470), (548, 1500), (540, 1560), (262, 1560), (270, 1462), (322, 1441), (349, 1417), (364, 1401), (378, 1381), (366, 1361), (343, 1337), (326, 1312), (320, 1288), (314, 1240)], .6), cut([(1085, 1000), (1110, 930), (1180, 905), (1260, 930), (1285, 1010), (1268, 1078), (1330, 1130), (1352, 1300), (900, 1300), (940, 1200), (1080, 1090), (1100, 1070)], 2.5)]
def headw(X, Y): return ss(1.35, .95, np.hypot((X - 398) / 84, (Y - 1290) / 104)) * ss(1398, 1372, Y)
def stroke(d, P, w, k):
    n = max(2, int(np.abs(np.diff(P, axis=0)).sum() / 2)); u = np.linspace(0, 1, len(P)); q = np.linspace(0, 1, n); x, y, r = np.interp(q, u, P[:, 0]), np.interp(q, u, P[:, 1]), np.interp(q, np.linspace(0, 1, len(w)), w) * k / 2
    for a, b, c in zip(x, y, r): d.ellipse([a - c, b - c, a + c, b + c], fill=255)
class Book:
    def __init__(s, W, H): s.W, s.H = W, H; s.gr = np.random.default_rng(1).normal(size=(H, W, 1)).astype(np.float32); s.yy, s.xx = np.mgrid[0:H, 0:W].astype(np.float32)
    def frame(s, t):
        W, H = s.W, s.H; i = [k for k, q in enumerate(SHOTS) if q[0] <= t + 1e-6][-1]; t0, a, b, vig = SHOTS[i]; q = (t - t0) / (SHOTS[i + 1][0] - t0); q = ss(0, 1, q) if i == 1 else q; a, b = np.array(a, float), np.array(b, float); c = a * (1 - q) + b * q; z = c[2] * H / 1080; T = np.floor(t * 12 + 1e-6) / 12; n = int(round(T * 12)); sd = (n // 2) % 3
        X = (s.xx - W / 2) / z + c[0]; Y = (s.yy - H / 2) / z + c[1]; bx, by = (ndi.map_coordinates(B, [Y / 8, X / 8], order=1, mode='nearest') for B in BOIL[sd]); am = .55; ang = np.radians(lin(TILT, T)); hw = headw(X, Y) if i > 1 else 0; ca, sa = np.cos(-ang), np.sin(-ang); dx, dy = X - NECK[0], Y - NECK[1]
        Xs = X + bx * am + hw * (dx * (ca - 1) - dy * sa); Ys = Y + by * am + hw * (dx * sa + dy * (ca - 1))
        jobs = [(LIZZY, at(HER, T), True), (DARCY, at(HIM, T), False)] if i > 1 else []; ov = Image.new('L', (2 * W, 2 * H)); d = ImageDraw.Draw(ov); jit = np.random.default_rng(sd + 11)
        def put(P, head):
            P = np.asarray(P, float)
            if head: r = P - NECK; P = NECK + np.stack([r[:, 0] * np.cos(ang) - r[:, 1] * np.sin(ang), r[:, 0] * np.sin(ang) + r[:, 1] * np.cos(ang)], 1)
            return np.stack([(P[:, 0] - c[0]) * z + W / 2, (P[:, 1] - c[1]) * z + H / 2], 1) * 2
        wipe = np.ones((H, W), np.float32)
        for f, state, head in jobs:
            S, F, Wp = f.marks(**{**dict(eye='rest', brow='rest', mouth='rest'), **state})
            for x, y, rx, ry in Wp: ta = f.tilt; u, v = Xs - x, Ys - y; uu, vv = u * np.cos(ta) + v * np.sin(ta), -u * np.sin(ta) + v * np.cos(ta); wipe *= 1 - ss(1.10, .95, np.hypot(uu / rx, vv / ry)).astype(np.float32)
            for P, w in S: stroke(d, put(P + jit.normal(size=2) * .22, head), np.asarray(w, float), 2 * z)
            for P, on in F: d.polygon([tuple(p) for p in put(P, head)], fill=255 if on else 0)
        pl = PLATES[vig if vig is not None else 2]
        if i > 1: v, x0, y0, m = pl; ink = ndi.map_coordinates(v, [(Ys - y0) * m, (Xs - x0) * m], order=1, mode='constant'); e = .36 if vig is not None else .62; ink = np.clip((ink - .5) / e + .5, 0, 1)
        else: ink = ss(.12, .62, ndi.map_coordinates(INK, [Ys, Xs], order=1, mode='nearest'))
        if i == 0 or (i == 1 and q < .5): m = np.maximum.reduce([ss(-14, 6, np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y))) for x0, y0, x1, y1 in SAID]); ink = ink * (1 - .68 * ss(.10, .45, t) * (1 - ss(0, .3, q if i else 0)) * (1 - m))
        ink = ink * wipe
        if vig is not None: ink = ink * ndi.map_coordinates(ALONE[vig], [Ys / 2, Xs / 2], order=1, mode='nearest') * (1 - ss(*((1452, 1500) if vig == 0 else (1190, 1262)), Y + 5 * np.sin(X / 9)))
        ink = np.maximum(ink, np.asarray(ov.resize((W, H), Image.BOX), np.float32) / 255)
        if i in (4, 6): ink = ink * (1 - ss(.80, .87, s.yy / H))
        # blush: rose pen strokes, spreading
        rose = np.zeros((H, W), np.float32); bl = lin(BLUSH, T) if i > 1 else 0
        if bl > 0:
            rl = Image.new('L', (2 * W, 2 * H)); dr = ImageDraw.Draw(rl); rg = np.random.default_rng(2)
            for (x, y), rx, ry in (((383, 1341), 17, 10), ((447, 1326), 9, 9)):
                g = 1 + .35 * max(0, bl - .6)
                for k, u in enumerate(np.linspace(-1, 1, 12 if rx > 12 else 7)):
                    on = ss(abs(u) * .8, abs(u) * .8 + .35, bl * 1.15); h = np.sqrt(max(0, 1 - u * u * .85)) * ry * g * (.8 + .3 * rg.random()) * on
                    if on > .02: xx = x + u * rx * g; P = np.array([(xx + h * .55, y - h), (xx + .6, y), (xx - h * .55, y + h)]) + jit.normal(size=(3, 2)) * .25; stroke(dr, put(curve(P, 16), True), np.array([.4, 1.35, 1.25, .3]) * (.6 + .5 * min(bl, 1)), 2 * z)
            rose = np.asarray(rl.resize((W, H), Image.BOX), np.float32) / 255 * .85; hx, hy = np.cos(ang) * dx + np.sin(ang) * dy + NECK[0], -np.sin(ang) * dx + np.cos(ang) * dy + NECK[1]
            for (x, y), rx, ry in (((383, 1341), 24, 15), ((447, 1326), 13, 13)): rose = np.maximum(rose, .30 * min(bl, 1.3) * ss(1.25, .1, np.hypot((hx - x) / rx, (hy - y) / ry)))
            flood = ss(.95, 1.25, bl) * .15 * ss(1.04, .74, np.hypot((hx - 412) / 47, (hy - 1318) / 62)); rose = np.maximum(rose, flood)
        # captions
        u = H / 1080
        for a0, a1, lay, r1, r2 in CAPS:
            if not a0 - .01 <= t < a1: continue
            wide = lay == 'foot'; f = ImageFont.truetype(A + 'Baskervville-500i.ttf', int((66 if wide else 92) * u)); im = Image.new('L', (W, H)); dd = ImageDraw.Draw(im); sp = (19 if wide else 25) * u; rows = [r for r in (r1, r2) if r]; cx, y = (W * .5, H * .875) if wide else (W * (.725 if lay == 'right' else .25), H * (.42 if len(rows) > 1 else .47))
            for r in rows:
                w = [f.getlength(k[0]) for k in r]; x = cx - (sum(w) + sp * (len(r) - 1)) / 2
                for (k, tk), wk in zip(r, w): dd.text((x, y), k, font=f, fill=int(255 * ss(tk - .04, tk + .08, t))); x += wk + sp
                y += 112 * u
            tx = np.asarray(im, np.float32) / 255; ink = np.maximum(ink, tx)
        pap = np.stack([ndi.map_coordinates(PAPER[..., k], [Y / 8, X / 8], order=1, mode='nearest') for k in range(3)], -1); dark = np.array([.115, .085, .085]); rc = np.array([.88, .25, .33]); col = pap * (1 - rose[..., None]) + (pap * rc * 1.08) * rose[..., None]; ink = (ink[..., None] * (.955 + .035 * s.gr.clip(-1, 1))).clip(0, 1); im = col * (1 + .011 * s.gr) * (1 - ink) + dark * ink
        v = 1 - .19 * (((s.xx / W - .5) / .72)**2 + ((s.yy / H - .5) / .72)**2)**1.4; return (np.clip(im * v[..., None], 0, 1) * 255 + .5).astype('u1')
if __name__ == '__main__':
    W, H = map(int, sys.argv[1].split('x')); fps = float(sys.argv[2]); out = sys.argv[3]; os.makedirs(out, exist_ok=True); t0, t1 = map(float, sys.argv[4:6]); p, n = (int(a) for a in sys.argv[6].split('/')) if len(sys.argv) > 6 else (0, 1); a = time.time(); s = Book(W, H); ks = range(round(t0 * fps), round(t1 * fps))[p::n]
    for k in ks: f = f'{out}/{k:05d}.jpg'; Image.fromarray(s.frame(k / fps)).save(f + '.tmp', 'JPEG', quality=95, subsampling=0); os.replace(f + '.tmp', f)
    print('done', p, len(ks), 'frames', round(time.time() - a), 's')
