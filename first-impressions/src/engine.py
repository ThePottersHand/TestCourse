"""Word atlas, camera and frame compositor (thin numpy layer over raster.c)."""
import os, ctypes, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import book
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = lambda *p: os.path.join(ROOT, 'build', *p)
FONT = lambda n: os.path.join(ROOT, 'assets/fonts', n)
MAXMIP = 10
TEX = np.dtype([('off', 'i8', MAXMIP), ('w', 'i4', MAXMIP), ('h', 'i4', MAXMIP), ('n', 'i4'), ('em', 'f4'), ('ax', 'f4'), ('ay', 'f4')], align=True)
lib = ctypes.CDLL(B('libraster.so'))
_p = lambda a: a.ctypes.data_as(ctypes.c_void_p)

def norm3(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

def _tex(word, font, em):
    asc, desc = int(em * .86), int(em * .30)
    l = font.getlength(word); pad = max(2, int(em * .08))
    w, h = int(np.ceil(l)) + 2 * pad, asc + desc
    im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).text((pad, asc), word, fill=255, font=font, anchor='ls')
    return np.asarray(im, 'f4'), w / 2, asc - em * .24, l / em

def build_atlas(em=44, hero_em=230):
    """tex 0..V-1: every printed form in the book (roman or italic); then the large hero cuts."""
    words, para, ital, chap = book.load()
    key, tid, forms = {}, np.zeros(len(words), 'i4'), []
    for i, w in enumerate(words):
        k = (w, ital[i])
        if k not in key: key[k] = len(forms); forms.append(k)
        tid[i] = key[k]
    recs, chunks, off = [], [], 0
    fonts = {(0, 0): ImageFont.truetype(FONT('Baskervville-600.ttf'), em), (1, 0): ImageFont.truetype(FONT('Baskervville-600i.ttf'), em),
             (0, 1): ImageFont.truetype(FONT('Baskervville-500.ttf'), hero_em), (1, 1): ImageFont.truetype(FONT('Baskervville-500i.ttf'), hero_em)}
    adv = []
    def add(w, it, big):
        nonlocal off
        e = hero_em if big else em
        a, ax, ay, l = _tex(w, fonts[(int(it), big)], e)
        r = np.zeros((), TEX); r['em'] = e; r['ax'] = ax; r['ay'] = ay; n = 0
        while n < MAXMIP:
            h, wd = a.shape
            r['off'][n], r['w'][n], r['h'][n] = off, wd, h; n += 1
            u = np.clip(a + .5, 0, 255).astype('u1'); chunks.append(u.ravel()); off += u.size
            if h <= 2: break
            a = np.pad(a, ((0, h & 1), (0, wd & 1))); a = (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
        r['n'] = n; recs.append(r); adv.append(l); return len(recs) - 1
    for w, it in forms: add(w, it, 0)
    # hero cuts: the passages the camera reads closely, and the sung words
    hero = {}
    def heroes(rng):
        for i in rng:
            k = (words[i], ital[i])
            if k not in hero: hero[k] = add(k[0], k[1], 1)
            tid[i] = hero[k]
    s = ' '.join(words); at = lambda q: s[:s.index(q)].count(' ')
    marks = {'end': at('I was in the middle before'), 'toler': at('tolerable: but not handsome'), 'letter': at('“Be not alarmed, madam, on receiving'), 'moment': at('Till this moment, I never')}
    heroes(range(0, 420)); heroes(range(marks['end'] - 260, marks['end'] + 260)); heroes(range(marks['toler'] - 4, marks['toler'] + 28)); heroes(range(marks['letter'], marks['letter'] + 420))
    timing = json.load(open(os.path.join(ROOT, 'assets/lyrics-timing.json')))
    lyr = {}
    for ln in timing['lines']:
        for w, *_ in ln['w']:
            if (w, 1) not in lyr: lyr[(w, 1)] = add(w, True, 1)
    for w in ['The', 'Art', 'of', 'Making', 'Up', 'My', 'Mind', 'may', 'be', 'LIKE', 'HATE', 'LOVE']:
        if (w, 1) not in lyr: lyr[(w, 1)] = add(w, True, 1)
    np.save(B('blob.npy'), np.concatenate(chunks)); np.save(B('tex.npy'), np.array(recs, TEX))
    np.savez(B('words.npz'), tid=tid, adv=np.array(adv, 'f4'), para=np.array(para), chap=np.array(chap), ital=np.array(ital))
    json.dump({'words': words, 'marks': marks, 'lyr': {k[0]: v for k, v in lyr.items()}}, open(B('words.json'), 'w'))
    print(len(words), 'words', len(recs), 'textures', off / 1e6, 'MB')

class Book:
    def __init__(s):
        z = np.load(B('words.npz')); j = json.load(open(B('words.json')))
        s.tid, s.adv, s.para, s.chap = z['tid'], z['adv'], z['para'], z['chap']; s.words = j['words']; s.marks = j['marks']; s.lyr = j['lyr']
        s.n = len(s.words); s.w = s.adv[s.tid]          # printed width of each word, in em
        s.norm = np.array([''.join(c for c in w.lower().replace('’', "'") if c.isalpha() or c == "'").strip("'") for w in s.words])

class Cam:
    """Position, look-at, vertical half-angle tangent."""
    def __init__(s, pos, tgt, tan=.32, roll=0., up=(0, 1, 0)):
        s.pos = np.asarray(pos, 'f8'); s.f = norm3(np.asarray(tgt, 'f8') - s.pos)
        r = norm3(np.cross(s.f, np.asarray(up, 'f8'))); u = np.cross(r, s.f)
        c, n = np.cos(roll), np.sin(roll); s.r, s.u = c * r + n * u, c * u - n * r; s.tan = tan
    def uv(s, P):
        """normalised device coords: v in -1..1 over the height, u in the same units"""
        d = P - s.pos; z = d @ s.f
        return d @ s.r / z / s.tan, d @ s.u / z / s.tan, z

class Raster:
    def __init__(s, W, H):
        s.W, s.H = W, H; s.blob = np.load(B('blob.npy'), mmap_mode='r'); s.tex = np.load(B('tex.npy'))
        s.buf = np.zeros((H, W, 3), 'f4'); s.acc = np.zeros((H, W, 3), 'f4'); s.out = np.zeros((H, W, 3), 'u1'); s.day, s.night, s.rose = papers(W, H)
        s.px = 0
    def background(s, M, rose=False):
        M = np.ascontiguousarray(M, 'f4'); lib.background(_p(s.buf), _p(s.day), _p(s.rose if rose else s.night), _p(M), M.shape[1], M.shape[0], s.W, s.H)
    def words(s, cam, P, R, U, col, alpha, tid, focus=None, aper=0., near=.25, haze=None, maxem=1.0, extra_blur=None, K=None, M=None, clear=None, rel=None, td=None, tk=None):
        """P centre, R/U half-basis (world units per em along the text and up), col n x 3."""
        d = P - cam.pos; z = d @ cam.f
        ok = np.nonzero((z > near * .5) & (alpha > .004))[0]
        if not len(ok): return
        d, z = d[ok], z[ok]; F = s.H / 2 / cam.tan / z
        x, y = d @ cam.r * F, d @ cam.u * F
        cx, cy = s.W / 2 + x, s.H / 2 - y
        Rr, Uu = R[ok], U[ok]
        rf, uf = Rr @ cam.f, Uu @ cam.f
        g = np.empty((len(ok), 6), 'f4'); g[:, 0] = cx; g[:, 1] = cy
        g[:, 2] = F * (Rr @ cam.r) - x / z * rf; g[:, 3] = -(F * (Rr @ cam.u) - y / z * rf)
        g[:, 4] = F * (Uu @ cam.r) - x / z * uf; g[:, 5] = -(F * (Uu @ cam.u) - y / z * uf)
        em = np.hypot(g[:, 4], g[:, 5]) + 1e-6; t = tid[ok]
        half = np.maximum(np.hypot(g[:, 2], g[:, 3]) * (s.tex['w'][t, 0] / s.tex['em'][t]) * .5, em)
        a = alpha[ok].astype('f4') * np.clip((z - near * .5) / (near * .5), 0, 1)
        a = a * np.clip((maxem * s.H - em) / (s.H * .5), 0, 1)
        bl = np.zeros(len(ok), 'f4')
        if focus is not None and aper: bl = np.minimum(np.abs(1 - focus / z) * aper * s.H, s.H * .05).astype('f4')
        if extra_blur is not None: bl = bl + extra_blur[ok] * s.H
        if haze is not None: a = a * np.exp(-np.maximum(z - haze[0], 0) / haze[1])
        vis = (cx + half + bl > 0) & (cx - half - bl < s.W) & (cy + half + bl > 0) & (cy - half - bl < s.H) & (a > .004)
        for (qx, qy, hw, hh, amt) in (clear or ()):       # leave a pool of clean paper behind the sung words
            u, v = np.abs((cx - s.W / 2) / (s.H / 2) - qx) / hw, np.abs((s.H / 2 - cy) / (s.H / 2) - qy) / hh
            a = a * (1 - amt * np.exp(-(u ** 4 + v ** 4)).astype('f4'))
        k = np.nonzero(vis & (a > .004))[0]
        if not len(k): return
        o = k[np.argsort(-z[k])].astype('i4')
        # keep the total ink constant as a word defocuses past its own size
        c = np.empty((len(ok), 4), 'f4'); c[:, :3] = col[ok]; c[:, 3] = a
        if K is not None:
            mm = M[np.clip((cy / s.H * M.shape[0]).astype('i4'), 0, M.shape[0] - 1), np.clip((cx / s.W * M.shape[1]).astype('i4'), 0, M.shape[1] - 1)][:, None]
            c[:, :3] += (K[ok] - c[:, :3]) * mm
            if rel is not None:                           # covered words sink into one flat tone, so the uppermost can be read
                w = rel[ok][:, None].astype('f4'); pick = lambda q: q[ok] if np.ndim(q) == 2 else q; b0 = pick(td); b0 = b0 + (pick(tk) - b0) * mm; c[:, :3] += (b0 - c[:, :3]) * w
        g = np.ascontiguousarray(g); t = np.ascontiguousarray(t, 'i4'); bl = np.ascontiguousarray(bl, 'f4')
        lib.draw(len(o), _p(o), _p(g), _p(c), _p(bl), _p(t), _p(s.tex), _p(s.blob), _p(s.buf), s.W, s.H); s.px += len(o)
    def flat(s, g, col, tid):
        """screen-space words (the lyric), already in pixels"""
        n = len(tid); o = np.arange(n, dtype='i4'); g = np.ascontiguousarray(g, 'f4'); col = np.ascontiguousarray(col, 'f4'); t = np.ascontiguousarray(tid, 'i4'); bl = np.zeros(n, 'f4')
        lib.draw(n, _p(o), _p(g), _p(col), _p(bl), _p(t), _p(s.tex), _p(s.blob), _p(s.buf), s.W, s.H)
    def clear(s): s.acc[:] = 0
    def add(s, w): lib.accum(_p(s.acc), _p(s.buf), ctypes.c_float(w), s.W * s.H * 3)
    def finish(s, glow=0., thresh=.45, flash=0., flashc=(1, 1, 1), fade=0., fadec=(1, 1, 1), seed=0, grain=2.0):
        fc, dc = np.array(flashc, 'f4'), np.array(fadec, 'f4')
        lib.finish(_p(s.acc), _p(s.out), s.W, s.H, ctypes.c_float(glow), ctypes.c_float(thresh), ctypes.c_float(flash), _p(fc), ctypes.c_float(fade), _p(dc), ctypes.c_uint32(seed + 1), ctypes.c_float(grain))
        return s.out

def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], 'f4')
PAPER, NIGHT = hexc('f3ead9'), hexc('0f1330')
INK, ROSE, INDIGO, GOLD, VIOLET = hexc('231c1f'), hexc('c4224f'), hexc('26368f'), hexc('b57a16'), hexc('6d2f86')
MOON, ROSE_N, INDIGO_N, GOLD_N, VIOLET_N = hexc('e9e4da'), hexc('ff7d97'), hexc('8fa4ff'), hexc('ffd27a'), hexc('d6a0ff')

def papers(W, H):
    f = B(f'paper-{W}x{H}.npz')
    if os.path.exists(f): z = np.load(f); return z['d'], z['n'], z['r']
    from scipy.ndimage import gaussian_filter as G
    r = np.random.default_rng(3); k = H / 1080
    n = lambda s: (lambda a: a / a.std())(G(r.standard_normal((H, W)).astype('f4'), np.multiply(s, k), mode='wrap'))
    fib = n((.7, 5)) * .5 + n((5, .7)) * .5; mot = n(60) * .6 + n(200)
    yy, xx = np.mgrid[0:H, 0:W].astype('f4'); u, v = (xx / W - .5) * 2, (yy / H - .5) * 2
    vig = np.clip((u * u * .8 + v * v * .7), 0, 2)
    laid = np.sin(yy / k * 2 * np.pi / 7.3) * .5
    day = PAPER[None, None] * (1 + .006 * fib + .010 * mot + .003 * laid + .018 * (-u - v) * .5)[..., None]
    day = day * (1 - vig[..., None] * np.array([.055, .075, .115], 'f4'))
    neb = np.clip(.5 + .35 * n(150) - .55 * vig, 0, 1)[..., None]
    night = NIGHT[None, None] * (1 + .03 * fib)[..., None] * (.55 + .8 * neb) + neb * np.array([.018, .012, .045], 'f4')
    rose = hexc('a3163f')[None, None] * (1 + .02 * fib)[..., None] * (.62 + .62 * neb) + neb * np.array([.05, .0, .01], 'f4')
    day, night = np.clip(day, 0, 1).astype('f4'), np.clip(night, 0, 1).astype('f4'); rose = np.clip(rose, 0, 1).astype('f4'); np.savez(f, d=day, n=night, r=rose); return day, night, rose

if __name__ == '__main__': build_atlas()
