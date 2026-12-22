"""The Art of Making Up My Mind, inside Hugh Thomson's Pride and Prejudice (1894).
Every picture is his. One small thing changes in each: an eye, a lid, the scales.
python3 src/film.py WxH fps outdir t0 t1 [part/parts]      python3 src/film.py plates [part/parts]"""
import sys, os, json, time, numpy as np
from numba import njit
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as ndi
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets') + '/'; CACHE = A + '../build/plates/'
LINES = [l['w'] for l in json.load(open(A + 'lyrics-timing.json'))['lines']]
def ss(a, b, x): q = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return q * q * (3 - 2 * q)
# ---- his pages -------------------------------------------------------------------------------------------------
def restore(page, x0, y0, x1, y1, q):
    """a thin pen line scans as a wide grey one; this turns it back into a thin black one"""
    g = np.asarray(Image.open(f'{A}pages/{page}.jp2').convert('L').crop((x0 - 26, y0 - 26, x1 + 26, y1 + 26)), np.float32) / 255
    I = np.clip(1 - g / ndi.gaussian_filter(ndi.maximum_filter(g, 15), 9), 0, 1)[20:-20, 20:-20]; U = np.clip(ndi.zoom(I, q, order=3) - .045, 0, 1) / .72; x = U + 1e-3
    for _ in range(40 if q > 2 else 24): x = np.minimum(x * ndi.gaussian_filter(U / (ndi.gaussian_filter(x, 1.05 * q) + 1e-3), 1.05 * q), 1)
    return x[6 * q:-6 * q, 6 * q:-6 * q]
#        page   x0    y0    x1    y1   detail
PLATE = {'dance': (47, 150, 640, 1760, 2100, 2), 'her': (47, 230, 1140, 600, 1540, 4), 'him': (47, 900, 870, 1380, 1330, 4), 'words': (47, 40, 2250, 1960, 3200, 2),
         'letter': (6, 260, 860, 1840, 1760, 3), 'door': (253, 60, 380, 1960, 1960, 2), 'doorhim': (253, 1290, 430, 1840, 900, 4), 'doorher': (253, 280, 720, 700, 1130, 4),
         'justice': (285, 60, 220, 1700, 1640, 2), 'scales': (285, 560, 440, 1040, 800, 4), 'judge': (285, 880, 262, 1580, 720, 4), 'silent': (56, 440, 840, 1700, 1760, 2),
         'sisters': (127, 90, 300, 1840, 1320, 2), 'park': (260, 380, 260, 1640, 1000, 3), 'propose': (267, 20, 500, 1800, 1500, 2), 'reply': (267, 1200, 860, 1560, 1290, 4), 'eyes': (371, 60, 560, 1760, 1480, 3)}
def poly(shape, x0, y0, q, P, soft): m = Image.new('L', shape[::-1]); ImageDraw.Draw(m).polygon([((x - x0) * q, (y - y0) * q) for x, y in P], fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(soft * q)), np.float32) / 255
ARM = [(560, 440), (770, 440), (770, 499), (801, 499), (801, 503), (912, 503), (912, 440), (1040, 440), (962, 518), (912, 521), (801, 521), (796, 615), (770, 615), (770, 521), (560, 521)]; PAN = [(565, 521), (660, 519), (760, 700), (760, 790), (565, 790)]
RIGHT = [[(924, 521), (944, 521), (944, 556), (924, 556)], [(860, 790), (860, 640), (918, 612), (931, 581), (940, 592), (962, 611), (1010, 650), (1010, 790)]]
def levels(x, q):
    """the plate, then smaller and smaller copies of it for wider shots"""
    L = [(np.uint8(np.clip(x, 0, 1) * 255 + .5), float(q))]; y = np.clip((x - .5) / .5 + .5, 0, 1)
    while q > .5: h, w = (n // 2 * 2 for n in y.shape); y = y[:h, :w].reshape(h // 2, 2, w // 2, 2).mean((1, 3)); q /= 2; L.append((np.uint8(y * 255 + .5), float(q)))
    return L
_mem = {}; SPECKS = {285: [(1566, 524, 26)], 6: [(1067, 1216, 11)]}      # dirt on the scan
def plate(n):
    if n in _mem: return _mem[n]
    base = {'beam': 'scales', 'pan': 'scales', 'balance': 'justice'}.get(n, n); page, x0, y0, x1, y1, q = PLATE[base]; f = f'{CACHE}{base}.npy'
    if not os.path.exists(f): x = restore(page, x0, y0, x1, y1, q).astype(np.float16); os.makedirs(CACHE, exist_ok=True); np.save(f'{f}.{os.getpid()}.npy', x); os.replace(f'{f}.{os.getpid()}.npy', f)
    x = np.load(f).astype(np.float32); m = lambda P: poly(x.shape, x0, y0, q, P, .5)
    if n == 'beam': x = x * m(ARM)
    if n == 'pan': x = x * m(PAN)
    if n == 'balance': x = x * (1 - m([(0, 0), (572, 0), (572, 1700), (0, 1700)]))      # her and the scales, without the sword
    if n in ('justice', 'judge', 'balance'):
        for P in (ARM, PAN, *RIGHT): x = x * (1 - m(P))
    for X, Y, r in SPECKS.get(page, []): x = x * (1 - m([(X - r, Y - r), (X + r, Y - r), (X + r, Y + r), (X - r, Y + r)]))
    _mem[n] = levels(x, q), x0, y0; return _mem[n]
_p = Image.open(A + 'pages/47.jp2').convert('RGB'); PAPER = np.asarray(_p.resize((_p.width // 8, _p.height // 8), Image.BOX), np.float32) / 255; _w = ndi.minimum_filter(PAPER.mean(2), 9); _w = ((_w > np.percentile(_w, 55)) & (_w > .80)).astype(np.float32); _g = lambda a: ndi.gaussian_filter(a, 26)
PAPER = np.stack([_g(PAPER[..., k] * _w) / (_g(_w) + 1e-4) for k in range(3)], -1).astype(np.float32)      # the bare paper between the lines, smoothed
_r = np.random.default_rng(5); BOIL = np.stack([[ndi.gaussian_filter(_r.normal(size=(400, 256)), 2.2) * 7.5 for _ in 'xy'] for _ in range(3)]).astype(np.float32)
# where a close-up has something behind it, only the figure is kept
CUT = {'her': ([(314, 1172), (345, 1164), (440, 1176), (470, 1222), (477, 1258), (472, 1272), (473, 1345), (462, 1376), (449, 1392), (446, 1413), (462, 1437), (488, 1455), (520, 1470), (548, 1500), (540, 1560), (262, 1560), (270, 1462), (322, 1441), (349, 1417), (364, 1401), (378, 1381), (366, 1361), (343, 1337), (326, 1312), (320, 1288), (314, 1240)], .6),
       'him': ([(1085, 1000), (1110, 930), (1180, 905), (1260, 930), (1285, 1010), (1268, 1078), (1330, 1130), (1352, 1300), (900, 1300), (940, 1200), (1080, 1090), (1100, 1070)], 2.5),
       'doorhim': ([(1432, 480), (1474, 467), (1500, 462), (1575, 462), (1645, 495), (1648, 560), (1630, 610), (1665, 665), (1760, 710), (1840, 900), (1290, 900), (1335, 790), (1372, 722), (1400, 700), (1424, 688), (1441, 668), (1443, 650), (1434, 606), (1444, 575), (1432, 540)], 1.),
       'doorher': ([(280, 1130), (285, 1035), (362, 1000), (372, 950), (340, 900), (340, 735), (470, 735), (565, 800), (565, 1000), (600, 1075), (615, 1130)], 3.), 'doorfull': ([(1160, 380), (1960, 380), (1960, 1960), (1160, 1960)], 5.),
       'reply': ([(1272, 960), (1400, 925), (1490, 930), (1490, 1070), (1424, 1120), (1404, 1152), (1462, 1186), (1482, 1290), (1232, 1290), (1240, 1192), (1288, 1165), (1300, 1122), (1283, 1088), (1272, 1050), (1284, 1012)], 1.)}
def cutout(n):
    k = 'cut-' + n
    if k not in _mem: P, soft = CUT[n]; X = np.array(P); x0, y0 = X.min(0) - 30; x1, y1 = X.max(0) + 30; _mem[k] = np.uint8(255 * poly((int(y1 - y0) * 2, int(x1 - x0) * 2), x0, y0, 2, P, soft)), float(x0), float(y0)
    return _mem[k]
@njit(cache=True, fastmath=True)
def look(im, q, x0, y0, z, cx, cy, M, bx, by, am, e, tilt, W, H, out, mul):
    """sample a plate through the camera; M carries the page to the layer; tilt leans her head about the neck; the lines breathe a little"""
    h, w = im.shape; ca, sa = np.cos(tilt) - 1, -np.sin(tilt)
    for j in range(H):
        for i in range(W):
            X = (i + .5 - W / 2) / z + cx; Y = (j + .5 - H / 2) / z + cy; fx = min(max(X / 8, 0.), 254.); fy = min(max(Y / 8, 0.), 398.); a = int(fx); b = int(fy); u = fx - a; v = fy - b
            g00 = (1 - u) * (1 - v); g10 = u * (1 - v); g01 = (1 - u) * v; g11 = u * v; Xs = X + am * (bx[b, a] * g00 + bx[b, a + 1] * g10 + bx[b + 1, a] * g01 + bx[b + 1, a + 1] * g11); Ys = Y + am * (by[b, a] * g00 + by[b, a + 1] * g10 + by[b + 1, a] * g01 + by[b + 1, a + 1] * g11)
            if tilt != 0:
                r = np.sqrt(((X - 398) / 84)**2 + ((Y - 1290) / 104)**2); s = min(max((1.35 - r) / .40, 0.), 1.); t = min(max((1398 - Y) / 26, 0.), 1.); hw = s * s * (3 - 2 * s) * t * t * (3 - 2 * t); dx = X - 432; dy = Y - 1400; Xs += hw * (dx * ca - dy * sa); Ys += hw * (dx * sa + dy * ca)
            U = ((M[0, 0] * Xs + M[0, 1] * Ys + M[0, 2]) - x0) * q - .5; V = ((M[1, 0] * Xs + M[1, 1] * Ys + M[1, 2]) - y0) * q - .5
            if U < 0 or V < 0 or U >= w - 1 or V >= h - 1:
                if mul: out[j, i] = 0.
                continue
            a = int(U); b = int(V); u = U - a; v = V - b; k = (im[b, a] * (1 - u) * (1 - v) + im[b, a + 1] * u * (1 - v) + im[b + 1, a] * (1 - u) * v + im[b + 1, a + 1] * u * v) / 255.
            if e > 0: k = min(max((k - .5) / e + .5, 0.), 1.)
            if mul: out[j, i] *= k
            elif k > out[j, i]: out[j, i] = k
@njit(cache=True, fastmath=True)
def lay(pap, gr, ink, rose, z, cx, cy, W, H, out):
    ph, pw = pap.shape[:2]; dark = (.115, .085, .085); rc = (.95, .27, .356)
    for j in range(H):
        for i in range(W):
            fx = min(max(((i - W / 2) / z + cx) / 8, 0.), pw - 1.001); fy = min(max(((j - H / 2) / z + cy) / 8, 0.), ph - 1.001); a = int(fx); b = int(fy); u = fx - a; v = fy - b; g = gr[j, i]; r = rose[j, i]; k = ink[j, i] * (.955 + .035 * min(max(g, -1.), 1.)); vg = 1 - .17 * (((i / W - .5) / .72)**2 + ((j / H - .5) / .72)**2)**1.4
            for c in range(3): p = pap[b, a, c] * (1 - u) * (1 - v) + pap[b, a + 1, c] * u * (1 - v) + pap[b + 1, a, c] * (1 - u) * v + pap[b + 1, a + 1, c] * u * v; p = p * (1 - r) + p * rc[c] * r; out[j, i, c] = int(min(max((p * (1 + .011 * g) * (1 - k) + dark[c] * k) * vg, 0.), 1.) * 255 + .5)
# ---- a few pen marks -------------------------------------------------------------------------------------------
def curve(P, n):
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); u = np.linspace(0, len(P) - 1 - 1e-6, n); i = u.astype(int); t = (u - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3)
class Face:
    """eyes [(x, y, half width, tilt)]; wipes [(x, y, rx, ry)] clear what he drew before a new eye goes in"""
    def __init__(s, eyes, wipes, lash=1, mouth=None, scale=1.): s.eyes, s.wipes, s.lash, s.mouth, s.k = eyes, wipes, lash, mouth, scale
    def marks(s, eye=None, gaze=(0, 0), smile=0):
        S, F, W = [], [], []; tap = lambda n, w: w * np.sin(np.pi * np.linspace(.06, .94, n))**.6; q = np.linspace(-1, 1, 30); th = np.linspace(0, 2 * np.pi, 40)
        if eye:
            W += s.wipes
            for i, (x, y, w, a) in enumerate(s.eyes):
                a = np.radians(a); k = s.k; m = 1 if i else -1
                def at(P): P = np.asarray(P, float) * [1, k]; return np.stack([x + P[:, 0] * np.cos(a) - P[:, 1] * np.sin(a), y + P[:, 0] * np.sin(a) + P[:, 1] * np.cos(a)], 1)
                top, bot, r = dict(open=(-4.5, 4.6, 3.7), flat=(-1.7, 4.8, 4.0), down=(0, 0, 0), shut=(0, 0, 0))[eye]; lid = (lambda u: 3.2 * (1 - u**2) + (.6 if eye == 'down' else -.5)) if eye in ('shut', 'down') else (lambda u: top * (1 - np.abs(u)**(5 if eye == 'flat' else 2.2)) + 1.2 * np.abs(u)**3)
                S.append((at(np.stack([q * w * 1.05, lid(q)], 1)), (tap(30, dict(open=2.5, flat=2.7).get(eye, 1.9)) + .5) * k))
                if s.lash: S += [(at([(m * w * u, lid(u)), (m * w * (u + (.18 if eye in ('shut', 'down') else .26)), lid(u) + (2.6 if eye in ('shut', 'down') else -2.6))]), np.array([1.3, .4]) * k) for u in (.72, .95)]
                if eye in ('shut', 'down'): continue
                cx, cy = gaze[0] * w * .5, gaze[1] * 3.4 ; P = np.stack([cx + r * .92 * k * np.cos(th), cy + r * 1.08 * np.sin(th)], 1); P[:, 1] = np.maximum(P[:, 1], lid(np.clip(P[:, 0] / w, -1, 1))); F.append((at(P), 1))
                F.append((at(np.stack([cx + (-1.1 + 1.05 * np.cos(th)) * k, max(cy - 1.4, lid(cx / w) + 1.9) + 1.05 * np.sin(th)], 1)), 0))
                u = np.linspace(-.62, .66, 20); S.append((at(np.stack([u * w, bot * (1 - .35 * u**2)], 1)), tap(20, 1.) * k))
        if smile:      # the same small mouth, its corners a pen's width higher
            x, y, a = s.mouth; a = np.radians(a); R = np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]); W += [(x + .4, y + 2.0, 15.0, 8.0), (x + 11.6, y - 5.4, 6.4, 2.6)]
            S += [(curve([(-8.6, -2.1), (-6.4, .2), (-3, .1), (-.4, 1.0), (2.4, 0), (5.6, .1), (8.0, -2.3)], 40) @ R + [x, y], np.array([.6, 1.3, 1.7, 2.2, 2.4, 2.2, 1.7, 1.2, .5])), (curve([(-3.2, 4.4), (0, 5.4), (3.2, 4.2)], 14) @ R + [x, y], np.array([.5, 1.9, 1.9, .5]))]
        return S, F, W
LIZZY = Face([(391, 1317, 10.5, -16), (433, 1304.5, 9.5, -16)], [(391, 1318, 14, 8.6), (433.5, 1305.5, 12.3, 7.6)], mouth=(425.6, 1350.6, -16)); DARCY = Face([(1137, 1011.5, 9.5, -2), (1175.5, 1009, 10.5, -2)], [(1138.5, 1013, 13.5, 9.5), (1177, 1009, 15.5, 9.5)], lash=0, scale=.88)
READER = Face([(953, 1220, 10, -14)], [(953.5, 1222, 14, 10)], lash=0, scale=.9); WRITER = Face([(509, 896, 9.5, 0)], [(508.5, 896, 11.8, 8.6)], lash=0, scale=.8); JUDGE = Face([(1324, 412.5, 11.5, 10)], [(1325, 414, 15, 9.6)], lash=0, scale=.85); LADY = Face([(817, 1174, 11, -4), (869, 1168.5, 9.5, -4)], [(817, 1175, 15, 10), (870, 1170, 13, 10.5)], lash=0, scale=.8)
CALLER = Face([(1480, 583, 13, 8)], [(1481, 583, 17, 11)], lash=0, scale=.9); LISTENER = Face([(1321, 1033, 10.5, 16)], [(1320.5, 1033, 15, 9)], lash=0, scale=.85)
SHUT = dict(eye='shut'); SIDE = dict(eye='open', gaze=(1, .1)); blink = lambda t, then={}, before={}: [(t, SHUT), (t + .125, then)]
# what changes, and when: anything not listed is left exactly as he drew it
ACT = {'lizzy': [(0, {}), *blink(4.49), *blink(5.50, SIDE), *blink(6.90), *blink(7.68, dict(eye='flat')), (8.51, {}), (10.75, SIDE), *blink(12.60), *blink(75.20), *blink(77.25, dict(eye='down')), (78.05, dict(eye='down', smile=1)), (82, {}), *blink(127.2), *blink(128.86), *blink(134.45, SIDE), *blink(141.2, SIDE), (142.30, dict(eye='open', gaze=(1, .1), smile=1))],
       'darcy': [(0, {}), *blink(137.75, dict(eye='open', gaze=(-.85, .4)))],
       'reader': [(0, dict(eye='down')), *blink(17.30, dict(eye='open', gaze=(.5, -.1))), (20, dict(eye='down')), *blink(105.85, dict(eye='open', gaze=(.5, -.1)))], 'writer': [(0, dict(eye='down')), *blink(22.05), *blink(34.7)], 'caller': [(0, {}), *blink(32.0)],
       'judge': [(0, {}), *blink(27.6), *blink(39.3), *blink(43.2), *blink(46.0, dict(eye='open', gaze=(.25, .05))), *blink(47.55), *blink(52.8), *blink(56.15), *blink(109.3), *blink(117.7), *blink(121.7)], 'lady': [(0, dict(eye='open', gaze=(-.1, 0))), *blink(61.05, {}), *blink(63.2, dict(eye='open', gaze=(-.1, 0)))],
       'listener': [(0, {}), *blink(98.6), *blink(102.0), (103.0, dict(eye='down'))]}
LEAN = [(0, 0), (5.5, 0), (5.7, .9), (6.9, .9), (7.1, 0), (77.2, 0), (77.6, 1.3), (82, 1.3), (82.1, 0), (141, 0), (142.6, 1.2), (160, 1.2)]
WARM = [(0, 0), (76.4, 0), (78.6, 1), (82, 1), (82.1, 0), (141.4, 0), (143.6, 1.15), (160, 1.15)]
# ---- shots: start, fade in, plate, camera from and to (page x, page y, scale at 1080 lines), figure cut-out, faces ----------
SHOTS = [(0, 0, 'words', (950, 2715, 1.03), (950, 2712, 1.07), None, []), (1.776, 0, 'him', (1092, 1068, 3.0), (1098, 1065, 3.12), 'him', []), (2.90, 0, 'her', (497, 1312, 3.75), (491, 1311, 3.98), 'her', ['lizzy']), (8.51, 0, 'dance', (908, 1214, 1.35), (908, 1211, 1.39), None, ['lizzy']), (11.33, 0, 'her', (497, 1312, 3.75), (494, 1311, 3.86), 'her', ['lizzy']),
         (13.25, .45, 'letter', (1012, 1320, 1.60), (1006, 1306, 1.74), None, ['reader']), (19.0, .5, 'door', (640, 1010, 1.45), (1080, 880, 1.05), None, ['writer']), (24.4, .6, 'justice', (880, 885, .80), (884, 878, .84), None, ['judge']), (30.05, 0, 'doorhim', (1396, 590, 3.2), (1403, 588, 3.36), 'doorhim', ['caller']), (32.55, 0, 'doorher', (588, 912, 3.3), (582, 911, 3.42), 'doorher', ['writer']),
         (35.95, 0, 'balance', (1078, 607, 1.60), (1072, 611, 1.70), None, ['judge']), (44.55, 0, 'judge', (1238, 470, 2.9), (1244, 468, 3.05), None, ['judge']), (48.0, 0, 'balance', (1078, 607, 1.60), (1060, 616, 1.72), None, ['judge']), (57.85, .7, 'silent', (1080, 1288, 1.30), (1076, 1276, 1.40), None, ['lady']), (64.5, 0, 'words', (950, 2800, 1.03), (950, 2797, 1.07), None, []), (69.0, 0, 'door', (1200, 1590, 1.75), (1200, 748, 1.75), 'doorfull', []),
         (74.35, 0, 'her', (497, 1312, 3.75), (490, 1311, 4.03), 'her', ['lizzy']), (81.05, .4, 'sisters', (930, 790, 1.18), (936, 786, 1.25), None, []), (85.70, 0, 'eyes', (880, 1090, 1.18), (838, 1005, 1.72), None, []), (91.90, 0, 'park', (1002, 602, 1.74), (1008, 598, 1.84), None, []), (96.0, 0, 'propose', (905, 985, 1.18), (912, 980, 1.24), None, ['listener']), (100.5, 0, 'reply', (1212, 1052, 3.0), (1218, 1050, 3.14), 'reply', ['listener']),
         (103.95, .3, 'letter', (1008, 1308, 1.70), (1006, 1304, 1.76), None, ['reader']), (107.0, 0, 'balance', (808, 660, 2.42), (802, 662, 2.56), None, []), (113.3, .5, 'balance', (1078, 607, 1.60), (1068, 612, 1.69), None, ['judge']), (122.73, 0, 'balance', (812, 668, 2.42), (816, 670, 2.52), None, []), (126.3, 0, 'her', (497, 1312, 3.75), (493, 1311, 3.88), 'her', ['lizzy']), (129.55, 0, 'dance', (908, 1214, 1.35), (900, 1208, 1.41), None, ['lizzy']), (136.72, 0, 'him', (1096, 1066, 3.12), (1102, 1063, 3.26), 'him', ['darcy']),
         (140.06, 0, 'her', (497, 1312, 3.80), (491, 1311, 4.0), 'her', ['lizzy']), (144.5, .9, 'words', (950, 2752, 1.04), (668, 2752, 1.44), None, []), (152, 0, None, (0, 0, 1), (0, 0, 1), None, [])]
GLIDE = {19.0: (20.6, 23.4), 69.0: (69.4, 73.4), 85.70: (86.0, 91.0), 144.5: (147.6, 151.6)}      # shots whose camera waits, then moves
SAID = [(1010, 2668, 1840, 2742), (80, 2752, 1080, 2830)]; GONE = (1246, 2664, 1850, 2746)
# ---- the scales: tips in degrees (right side down), then the words in the pans --------------------------------------
TIPS = [(24.9, .8), (25.5, 0), (37.45, 4.6), (41.98, 0), (54.3, 1.8), (54.95, -1.6), (55.72, 0), (110.25, 2.6), (110.95, -1.2), (111.7, 1.6), (113.35, 0), (115.86, 4.6), (120.42, 4.35), (120.8, 4.6), (124.88, 7.6)]
WORDS = [(35.9, 58.55, 'like', 1, 37.24, 0), (35.9, 58.55, 'hate', -1, 41.78, 0), (106.5, 113.8, 'like', 1, 0, 0), (106.5, 113.8, 'hate', -1, 0, 0), (113.8, 126.5, 'like', 1, 115.66, 124.68), (113.8, 126.5, 'hate', -1, 120.22, -122.6)]
def tip(t):
    a = p = 0.
    for te, v in TIPS:
        if t > te: u = t - te; w = 2 * np.pi / 1.15; k = 2.3; a += (v - p) * (1 - np.exp(-k * u) * (np.cos(w * u) + k / w * np.sin(w * u)))
        p = v
    return np.radians(a + .16 * np.sin(t * 1.7))
CAPS = [(3.1, 8.51, 'right', [(0, 0, 4), (0, 4, 8)]), (8.6, 11.33, 'foot', [(1, 0, 4)]), (11.33, 13.35, 'right', [(1, 4, 6), (1, 6, 7)]), (13.5, 18.9, 'foot', [(2, 0, 8)]), (19.2, 24.3, 'foot', [(3, 0, 7)]), (25, 30.05, 'foot', [(4, 0, 9)]), (30.2, 32.55, 'left', [(5, 0, 3), (5, 3, 4)]), (32.55, 35.95, 'right', [(5, 4, 7)]), (36, 39.9, 'foot', [(6, 0, 5)]), (40.3, 44.55, 'foot', [(7, 0, 5)]), (44.9, 48.0, 'left', [(8, 0, 2), (8, 2, 5)]), (48.2, 50.7, 'foot', [(9, 0, 8)]), (50.9, 57.6, 'foot', [(10, 0, 11)]),
        (58.7, 64.5, 'foot', [(11, 0, 8)]), (64.9, 69.0, 'foot', [(12, 0, 7)]), (69.3, 74.35, 'left', [(13, 0, 4), (13, 4, 8)]), (74.7, 80.9, 'right', [(14, 0, 5), (14, 5, 8)]), (81.6, 85.70, 'foot', [(15, 0, 7)]), (86.1, 91.9, 'foot', [(16, 0, 7)]), (92.1, 96.0, 'foot', [(17, 0, 5)]), (96.3, 100.5, 'foot', [(18, 0, 5)]), (100.8, 103.95, 'left', [(19, 0, 2), (19, 2, 5)]), (104, 107.0, 'foot', [(20, 0, 8)]), (107.0, 113.2, 'foot', [(21, 0, 11)]),
        (113.8, 118.4, 'foot', [(22, 0, 5)]), (118.8, 123.0, 'foot', [(23, 0, 5)]), (123.2, 126.3, 'foot', [(24, 0, 5)]), (126.4, 129.55, 'right', [(25, 0, 4), (25, 4, 8)]), (129.55, 136.4, 'foot', [(26, 0, 11)])]
FOOT = [any(w == 'foot' and a < b1 and b > b0 for a, b, w, _ in CAPS) for (b0, *_), (b1, *_) in zip(SHOTS, SHOTS[1:])]
HIGH = {44.9: .20}      # captions that sit higher than usual
lin = lambda K, t: float(np.interp(t, [k[0] for k in K], [k[1] for k in K]))
def stroke(d, P, w, k):
    n = max(2, int(np.abs(np.diff(P, axis=0)).sum() / 2)); u = np.linspace(0, 1, len(P)); q = np.linspace(0, 1, n); x, y, r = np.interp(q, u, P[:, 0]), np.interp(q, u, P[:, 1]), np.interp(q, np.linspace(0, 1, len(w)), w) * k / 2
    for a, b, c in zip(x, y, r): d.ellipse([a - c, b - c, a + c, b + c], fill=255)
WHO = dict(lizzy=LIZZY, darcy=DARCY, reader=READER, writer=WRITER, caller=CALLER, judge=JUDGE, lady=LADY, listener=LISTENER); font = {}
def type_(px):
    if px not in font: font[px] = ImageFont.truetype(A + 'Baskervville-500i.ttf', px)
    return font[px]
class Film:
    def __init__(s, W, H): s.W, s.H = W, H; s.gr = np.random.default_rng(1).normal(size=(H, W)).astype(np.float32); s.yy, s.xx = np.mgrid[0:H, 0:W].astype(np.float32); s.foot = (1 - ss(.80, .87, s.yy / H)).astype(np.float32)
    def shot(s, i, t):
        """the ink and the rose of one shot"""
        W, H = s.W, s.H; t0, _, name, a, b, cutn, who = SHOTS[i]; q = ss(*GLIDE[t0], t) if t0 in GLIDE else (t - t0) / (SHOTS[i + 1][0] - t0); c = np.array(a, float) * (1 - q) + np.array(b, float) * q; z = c[2] * H / 1080; T = np.floor(t * 12 + 1e-6) / 12; sd = int(round(T * 12)) // 3 % 3
        ink = np.zeros((H, W), np.float32); rose = np.zeros((H, W), np.float32); lean = np.radians(lin(LEAN, T)) if name == 'her' else 0.; I = np.array([[1., 0, 0], [0, 1., 0]])
        def draw(n, M, out, tilt=0.): L, x0, y0 = plate(n); k = [j for j, l in enumerate(L) if l[1] >= z * .95] or [0]; im, qq = L[k[-1]]; look(im, qq, float(x0), float(y0), z, c[0], c[1], M, BOIL[sd, 0], BOIL[sd, 1], .20, (.36 if z > 2.4 else .5) if k[-1] == 0 else 0., tilt, W, H, out, False)
        def put(P, k=2):
            P = np.asarray(P, float)
            if lean: r = P - [432, 1400]; P = np.stack([432 + r[:, 0] * np.cos(lean) - r[:, 1] * np.sin(lean), 1400 + r[:, 0] * np.sin(lean) + r[:, 1] * np.cos(lean)], 1)
            return np.stack([(P[:, 0] - c[0]) * z + W / 2, (P[:, 1] - c[1]) * z + H / 2], 1) * k
        draw(name, I, ink, lean)
        ov = Image.new('L', (2 * W, 2 * H)); d = ImageDraw.Draw(ov); jit = np.random.default_rng(sd + 11); drawn = False; X = (s.xx - W / 2) / z + c[0]; Y = (s.yy - H / 2) / z + c[1]
        if name in ('justice', 'judge', 'balance'):
            th = tip(t); ca, sa = np.cos(th), np.sin(th); px, py = 787, 508
            draw('beam', np.array([[ca, sa, px - ca * px - sa * py], [-sa, ca, py + sa * px - ca * py]]), ink)
            for side, hx in ((-1, 648), (1, 933)):
                dx, dy = hx - px, 517 - py; ex, ey = px + dx * ca - dy * sa, py + dx * sa + dy * ca; f = -.35 * (tip(t - .10) - tip(t - .22)) * 3 - .10 * th; cf, sf = np.cos(f), np.sin(f)      # a pan hangs from its hook and lags a little
                R = np.array([[cf, sf, -cf * ex - sf * ey], [-sf, cf, sf * ex - cf * ey]]); R[0] *= -side; draw('pan', R + [[0, 0, 648], [0, 0, 517]], ink)
                for a0, a1, word, sd_, on, end in WORDS:
                    if sd_ != side or not a0 <= t < a1 or t < on - .02: continue
                    u = ss(on - .02, on + .16, t); fall = 13 * (1 - ss(on - .02, on + .24, t)); al = u * (1 - ss(-end, -end + 1.6, t) if end < 0 else 1) * (1 - ss(a1 - .5, a1, t) if a1 < 120 else 1); f0 = type_(int(37 * z * 2)); w = f0.getlength(word); lx, ly = side * 6, 184 - fall; x, y = ex + lx * cf - ly * sf, ey + lx * sf + ly * cf; im = Image.new('L', (2 * W, 2 * H)); ImageDraw.Draw(im).text(((x - c[0]) * z * 2 + W - w / 2, (y - c[1]) * z * 2 + H), word, font=f0, fill=int(255 * al), anchor='ls')
                    w_ = np.asarray(im.resize((W, H), Image.BOX), np.float32) / 255; pink = ss(end + .1, end + 1.2, t) if end > 0 else 0; ink = np.maximum(ink, w_ * (1 - pink)); rose = np.maximum(rose, w_ * pink * .95)
        for n in who:
            st = [v for q_, v in ACT[n] if q_ <= T + .02][-1]; SS, F, wp = WHO[n].marks(**st)
            if not SS: continue
            drawn = True
            for x, y, rx, ry in wp: x, y = put([(x, y)], 1)[0]; r = max(rx, ry) * z * 1.3; a0, a1, b0, b1 = max(0, int(x - r)), min(W, int(x + r)), max(0, int(y - r)), min(H, int(y + r)); an = -lean + np.radians(16 if n == 'lizzy' else 0); u, v = s.xx[b0:b1, a0:a1] - x, s.yy[b0:b1, a0:a1] - y; ink[b0:b1, a0:a1] *= ss(.95, 1.10, np.hypot((u * np.cos(an) - v * np.sin(an)) / rx / z, (u * np.sin(an) + v * np.cos(an)) / ry / z))
            for P, w in SS: stroke(d, put(P + jit.normal(size=2) * .14), np.asarray(w, float), 2 * z)
            for P, on in F: d.polygon([tuple(p) for p in put(P)], fill=255 if on else 0)
        if cutn: m, x0, y0 = cutout(cutn); look(m, 2., x0, y0, z, c[0], c[1], I, BOIL[sd, 0], BOIL[sd, 1], 0., 0., 0., W, H, ink, True)
        if name in ('her', 'him'): ink *= (1 - ss(*((1452, 1500) if name == 'her' else (1190, 1262)), Y + 5 * np.sin(X / 9))).astype(np.float32)
        if drawn: ink = np.maximum(ink, np.asarray(ov.resize((W, H), Image.BOX), np.float32) / 255)
        if name == 'words':
            box = lambda B: ss(-5, 3, np.minimum(np.minimum(X - B[0], B[2] - X), np.minimum(Y - B[1], B[3] - Y))); m = np.maximum(box(SAID[0]), box(SAID[1])); rest = 1 - .80 * ss(.15, .7, t) if i == 0 else .13 if t < 100 else .13 * (1 - ss(145.4, 146.6, t)); ink = ink * (rest + (1 - rest) * m)
            if t > 100: ink = ink * (1 - box(GONE) * ss(146.55, 148.0, t))
        wm = lin(WARM, T) if name == 'her' else 0
        if wm > 0:
            for (x, y), rx, ry in (((384, 1341), 25, 15), ((447, 1326), 13, 13)): x, y = put([(x, y)], 1)[0]; g = np.exp(-1.6 * (((s.xx - x) / rx / z)**2 + ((s.yy - y) / ry / z)**2)); rose = np.maximum(rose, (.15 * wm * g).astype(np.float32))
        if FOOT[i]: ink = ink * s.foot      # the picture stops short of a caption that runs beneath it
        return ink, rose, c, z
    def frame(s, t):
        W, H = s.W, s.H; i = [k for k, q in enumerate(SHOTS) if q[0] <= t + 1e-6][-1]; ink, rose, c, z = s.shot(i, t); fade = SHOTS[i][1]; u = ss(0, fade, t - SHOTS[i][0]) if fade else 1.
        if u < 1: i0, r0, *_ = s.shot(i - 1, t); ink = i0 * (1 - u) + ink * u; rose = r0 * (1 - u) + rose * u
        for a0, a1, where, rows in CAPS:
            if not a0 <= t < a1 + .25: continue
            cutaway = any(abs(q[0] - a1) < .02 and not q[1] for q in SHOTS); out = (1 if t < a1 else 0) if cutaway else 1 - ss(a1 - .1, a1 + .25, t)
            if not out: continue
            foot = where == 'foot'; f = type_(int((64 if foot else 86) * H / 1080)); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); sp = f.getlength(' ') * 1.15; cx, y = (W * .5, H * .878) if foot else (W * (.735 if where == 'right' else .235), H * HIGH.get(a0, .41 if len(rows) > 1 else .46))
            for l, a, b in rows:
                w = [(k[0].replace("'", '’'), k[1]) for k in LINES[l][a:b]]; x = cx - (sum(f.getlength(k) for k, _ in w) + sp * (len(w) - 1)) / 2
                for k, tk in w: d.text((x, y), k, font=f, fill=int(255 * out * ss(tk - .05, tk + .12, t))); x += f.getlength(k) + sp
                y += 106 * H / 1080
            ink = np.maximum(ink, np.asarray(im, np.float32) / 255)
        ink = ink * (1 - ss(150.5, 151.25, t)); o = np.empty((H, W, 3), np.uint8); lay(PAPER, s.gr, ink.astype(np.float32), rose.astype(np.float32), z, c[0], c[1], W, H, o); return o
if __name__ == '__main__':
    part = lambda k: tuple(int(a) for a in sys.argv[k].split('/')) if len(sys.argv) > k else (0, 1); a = time.time()
    if sys.argv[1] == 'plates':
        p, n = part(2); names = sorted(PLATE, key=lambda k: -(PLATE[k][3] - PLATE[k][1]) * (PLATE[k][4] - PLATE[k][2]) * PLATE[k][5]**2)[p::n]
        for k in names: plate(k); _mem.clear()
        print('plates', p, names, round(time.time() - a), 's'); sys.exit()
    W, H = map(int, sys.argv[1].split('x')); fps = float(sys.argv[2]); out = sys.argv[3]; os.makedirs(out, exist_ok=True); t0, t1 = map(float, sys.argv[4:6]); p, n = part(6); s = Film(W, H); ks = range(round(t0 * fps), round(t1 * fps))[p::n]
    for k in ks: f = f'{out}/{k:05d}.jpg'; Image.fromarray(s.frame(k / fps)).save(f + '.tmp', 'JPEG', quality=95, subsampling=0); os.replace(f + '.tmp', f)
    print('done', p, len(ks), 'frames', round(time.time() - a), 's')
