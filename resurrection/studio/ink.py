"""Ink-and-paint engine: splines, tapered pen strokes, cel fills, light passes.

Everything is drawn from point lists so a shape can be bent by wind, breath or
head-turn before it is inked. Skia does the rasterising.
"""
import math
import numpy as np
import skia

W, H, FPS = 1920, 1080, 24


# ---------------------------------------------------------------- small maths
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def lerp(a, b, t):
    return a + (b - a) * t


def ss(a, b, x):
    """smoothstep of x between a and b"""
    t = clamp((x - a) / (b - a)) if a != b else float(x >= a)
    return t * t * (3 - 2 * t)


def ease_out(t, p=3):
    return 1 - (1 - clamp(t)) ** p


def ease_in(t, p=3):
    return clamp(t) ** p


def back_out(t, s=1.7):
    t = clamp(t) - 1
    return t * t * ((s + 1) * t + s) + 1


def hash1(n):
    return (math.sin(n * 127.1 + 311.7) * 43758.5453) % 1.0


def wob(t, seed=0.0):
    """smooth pseudo-random wobble in -1..1"""
    return (math.sin(t * 1.7 + seed * 5.1) + math.sin(t * 2.9 + seed * 9.7) * .6
            + math.sin(t * 5.3 + seed * 3.3) * .3) / 1.9


def on_twos(t, n=2):
    """hold drawings for n frames, the way cel animation is shot"""
    return math.floor(t * FPS / n + 1e-6) * n / FPS


# -------------------------------------------------------------------- colour
def col(h, a=1.0):
    if isinstance(h, str):
        h = h.lstrip('#')
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    else:
        r, g, b = h[:3]
    return skia.Color(int(clamp(r, 0, 255)), int(clamp(g, 0, 255)),
                      int(clamp(b, 0, 255)), int(clamp(a) * 255))


def rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    a = rgb(a) if isinstance(a, str) else a
    b = rgb(b) if isinstance(b, str) else b
    return tuple(lerp(x, y, clamp(t)) for x, y in zip(a, b))


def mix_pal(p, q, t):
    return {k: mix(p[k], q[k], t) for k in p}


# ------------------------------------------------------------------ geometry
def A(*pts):
    return np.array(pts, dtype=float)


def spline(pts, closed=False, n=14):
    """Centripetal-ish Catmull-Rom. A third value of 1 on a point = hard corner."""
    P = [tuple(p) for p in pts]
    xy = np.array([p[:2] for p in P], float)
    hard = [len(p) > 2 and bool(p[2]) for p in P]
    m = len(P)
    out = []
    segs = m if closed else m - 1
    u = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(segs):
        p1, p2 = xy[i], xy[(i + 1) % m]
        p0 = xy[(i - 1) % m] if (closed or i > 0) else p1
        p3 = xy[(i + 2) % m] if (closed or i + 2 < m) else p2
        d = np.linalg.norm(p2 - p1) + 1e-6
        t1 = np.zeros(2) if hard[i] else (p2 - p0) * d / (d + np.linalg.norm(p1 - p0) + 1e-6)
        t2 = np.zeros(2) if hard[(i + 1) % m] else (p3 - p1) * d / (d + np.linalg.norm(p3 - p2) + 1e-6)
        h00 = 2 * u**3 - 3 * u**2 + 1
        h10 = u**3 - 2 * u**2 + u
        h01 = -2 * u**3 + 3 * u**2
        h11 = u**3 - u**2
        out.append(h00 * p1 + h10 * t1 + h01 * p2 + h11 * t2)
    if not closed:
        out.append(xy[-1:])
    return np.concatenate(out)


def mirror(a):
    b = np.array(a, float).copy()
    b[:, 0] *= -1
    return b[::-1]


def path(a, closed=True):
    p = skia.Path()
    a = np.asarray(a, float)
    p.addPoly([skia.Point(float(x), float(y)) for x, y in a], closed)
    return p


def normals(a):
    d = np.gradient(a, axis=0)
    l = np.hypot(d[:, 0], d[:, 1]) + 1e-9
    return np.stack([-d[:, 1] / l, d[:, 0] / l], 1)


def resample(a, n):
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(a, axis=0).T))])
    u = np.linspace(0, s[-1], n)
    return np.stack([np.interp(u, s, a[:, 0]), np.interp(u, s, a[:, 1])], 1)


# --------------------------------------------------------------------- paint
def fill(c, a, color, alpha=1.0, blur=0, mode=None, closed=True):
    pt = skia.Paint(AntiAlias=True, Color=color if isinstance(color, int) else col(color, alpha))
    if blur:
        pt.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if mode is not None:
        pt.setBlendMode(mode)
    c.drawPath(a if isinstance(a, skia.Path) else path(a, closed), pt)


def pen(c, a, w, color, taper=(0.25, 0.35), alpha=1.0, blur=0, mode=None, lo=0.12):
    """Tapered brush-pen stroke. taper = fraction of length thinned at each end."""
    a = np.asarray(a, float)
    if len(a) < 2:
        return
    n = len(a)
    u = np.linspace(0, 1, n)
    prof = np.ones(n)
    if taper[0] > 0:
        prof = np.minimum(prof, lo + (1 - lo) * np.sin(np.clip(u / taper[0], 0, 1) * np.pi / 2))
    if taper[1] > 0:
        prof = np.minimum(prof, lo + (1 - lo) * np.sin(np.clip((1 - u) / taper[1], 0, 1) * np.pi / 2))
    nn = normals(a) * (w * prof / 2)[:, None]
    fill(c, np.concatenate([a + nn, (a - nn)[::-1]]), color, alpha, blur, mode)


def outline(c, a, w, color, closed=True, alpha=1.0):
    pt = skia.Paint(AntiAlias=True, Color=col(color, alpha), Style=skia.Paint.kStroke_Style,
                    StrokeWidth=w, StrokeJoin=skia.Paint.kRound_Join, StrokeCap=skia.Paint.kRound_Cap)
    c.drawPath(a if isinstance(a, skia.Path) else path(a, closed), pt)


def lin(p0, p1, colors, pos=None):
    return skia.GradientShader.MakeLinear([skia.Point(*map(float, p0)), skia.Point(*map(float, p1))], colors, pos)


def rad(p, r, colors, pos=None):
    return skia.GradientShader.MakeRadial(skia.Point(float(p[0]), float(p[1])), float(max(r, .01)), colors, pos)


def shade(c, a, shader, alpha=1.0, mode=None, blur=0):
    pt = skia.Paint(AntiAlias=True, Shader=shader)
    pt.setAlphaf(clamp(alpha))
    if mode is not None:
        pt.setBlendMode(mode)
    if blur:
        pt.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if a is None:
        c.drawPaint(pt)
    else:
        c.drawPath(a if isinstance(a, skia.Path) else path(a), pt)


def glow(c, x, y, r, color, a=1.0, mode=skia.BlendMode.kPlus, core=0.0):
    cs = [col(color, a), col(color, a * .38), col(color, a * .1), col(color, 0)]
    shade(c, None if r > 4000 else skia.Path().addCircle(x, y, r), rad((x, y), r, cs, [core, core + (1 - core) * .3, core + (1 - core) * .62, 1.0]), mode=mode)


class clip:
    """with clip(canvas, shape): ... paints only inside the shape"""

    def __init__(self, c, a):
        self.c, self.p = c, a if isinstance(a, skia.Path) else path(a)

    def __enter__(self):
        self.c.save()
        self.c.clipPath(self.p, skia.ClipOp.kIntersect, True)

    def __exit__(self, *e):
        self.c.restore()


class at:
    """with at(canvas, x, y, scale, rot_degrees, sx): local coordinates"""

    def __init__(self, c, x=0, y=0, s=1.0, r=0.0, sx=1.0):
        self.c, self.v = c, (x, y, s, r, sx)

    def __enter__(self):
        x, y, s, r, sx = self.v
        self.c.save()
        self.c.translate(x, y)
        if r:
            self.c.rotate(r)
        self.c.scale(s * sx, s)

    def __exit__(self, *e):
        self.c.restore()


class layer:
    """with layer(canvas, alpha, blur, mode): composite a group as one cel"""

    def __init__(self, c, alpha=1.0, blur=0, mode=None, cf=None):
        self.c = c
        self.p = skia.Paint()
        self.p.setAlphaf(clamp(alpha))
        if blur:
            bx, by = blur if isinstance(blur, tuple) else (blur, blur)
            self.p.setImageFilter(skia.ImageFilters.Blur(bx, by))
        if mode is not None:
            self.p.setBlendMode(mode)
        if cf is not None:
            self.p.setColorFilter(cf)

    def __enter__(self):
        self.c.saveLayer(None, self.p)

    def __exit__(self, *e):
        self.c.restore()


def surf(w=W, h=H):
    s = skia.Surface(int(w), int(h))
    s.getCanvas().clear(0)
    return s


def cel(draw, w=W, h=H):
    """run draw(canvas) on a transparent cel and return the image"""
    s = surf(w, h)
    draw(s.getCanvas())
    return s.makeImageSnapshot()


def tint(color, a=1.0):
    return skia.ColorFilters.Blend(col(color, a), skia.BlendMode.kSrcIn)


def paste(c, img, x=0, y=0, alpha=1.0, mode=None, blur=0, cf=None):
    p = skia.Paint(AntiAlias=True)
    p.setAlphaf(clamp(alpha))
    if mode is not None:
        p.setBlendMode(mode)
    if blur:
        bx, by = blur if isinstance(blur, tuple) else (blur, blur)
        p.setImageFilter(skia.ImageFilters.Blur(bx, by))
    if cf is not None:
        p.setColorFilter(cf)
    c.drawImage(img, x, y, skia.SamplingOptions(skia.FilterMode.kLinear), p)


_soft = {}


def _a8(w, h):
    s = skia.Surface.MakeRaster(skia.ImageInfo.MakeA8(int(w), int(h)))
    s.getCanvas().clear(0)
    return s


def _masks(img, soft):
    """alpha-only silhouette plus a half-size softened copy, shared by every rim pass"""
    k = (img.uniqueID(), round(soft, 1))
    if k not in _soft:
        while len(_soft) > 5:
            _soft.pop(next(iter(_soft)))
        w, h = img.width(), img.height()
        f = _a8(w, h)
        f.getCanvas().drawImage(img, 0, 0)
        f = f.makeImageSnapshot()
        s, z = _a8(w // 2, h // 2), _a8(w // 2, h // 2)
        s.getCanvas().drawImageRect(f, skia.Rect.MakeWH(w // 2, h // 2), skia.SamplingOptions(skia.FilterMode.kLinear), skia.Paint())
        z.getCanvas().drawImage(s.makeImageSnapshot(), 0, 0, skia.SamplingOptions(), skia.Paint(ImageFilter=skia.ImageFilters.Blur(soft / 2, soft / 2)))
        _soft[k] = f, z.makeImageSnapshot()
    return _soft[k]


def rim(c, img, dx, dy, color, a=1.0, soft=0.8, mode=skia.BlendMode.kScreen):
    """Rim light from the cel's own silhouette: alpha minus shifted alpha."""
    if a <= 0:
        return
    f, h = _masks(img, soft)
    w, t = img.width(), img.height()
    m = _a8(w, t)
    k = m.getCanvas()
    k.drawImage(f, 0, 0)
    k.drawImageRect(h, skia.Rect.MakeXYWH(dx, dy, w, t), skia.SamplingOptions(skia.FilterMode.kLinear), skia.Paint(BlendMode=skia.BlendMode.kDstOut))
    c.drawImage(m.makeImageSnapshot(), 0, 0, skia.SamplingOptions(skia.FilterMode.kLinear), skia.Paint(Color=col(color, a), BlendMode=mode))


def _mp(mode, a):
    p = skia.Paint()
    p.setBlendMode(mode)
    p.setAlphaf(clamp(a))
    return p


# ------------------------------------------------------------- hair and cloth
def ribbon(a, w, root=.35, peak=.3, tip=0.0):
    """polygon for a tapering lock along centreline a"""
    n = len(a)
    u = np.linspace(0, 1, n)
    prof = np.where(u < peak, root + (1 - root) * np.sin(u / peak * np.pi / 2),
                    tip + (1 - tip) * np.clip(np.cos((u - peak) / (1 - peak) * np.pi / 2), 0, 1) ** .8)
    nn = normals(a) * (w * prof / 2)[:, None]
    return a + nn, a - nn


def wind(a, t, amp=18, k=5.0, speed=3.2, phase=0.0, push=(0, 0), start=0.0, pw=1.5):
    """travelling wave along a strand, growing toward the tip"""
    n = len(a)
    u = np.linspace(0, 1, n)
    g = np.clip((u - start) / (1 - start), 0, 1) ** pw
    off = np.sin(k * u - speed * t + phase) * amp * g + np.sin(k * 1.9 * u - speed * 1.63 * t + phase * 2.1) * amp * .35 * g
    nn = normals(a)
    return a + nn * off[:, None] + np.outer(g, np.array(push, float))


def lock(c, a, w, pal, lw=3.0, seed=0, root=.35, peak=.3, side=1, hi=True, key='hair'):
    """one clump of anime hair: base, shadow half, gloss streaks, ink"""
    L, R = ribbon(a, w, root, peak)
    poly = np.concatenate([L, R[::-1]])
    fill(c, poly, pal[key])
    S, B = (L, R) if side > 0 else (R, L)
    n = len(a)
    u = np.linspace(0, 1, n)
    edge = a + (S - a) * (0.15 + .28 * np.sin(u * 7 + seed * 2.3))[:, None]
    fill(c, np.concatenate([S, edge[::-1]]), pal[key + '_sh'])
    if hi:
        for j in range(2):
            i0 = int(n * (.16 + .1 * hash1(seed + j) + .03 * j))
            i1 = int(n * (.36 + .16 * hash1(seed * 3 + j)))
            f = -.18 - .34 * j
            pen(c, (a + (S - a) * f)[i0:i1], w * (.11 - .035 * j), pal[key + '_hi'], (.5, .5), .85)
    pen(c, L, lw, pal['line'], (.12, .1), lo=.3)
    pen(c, R, lw, pal['line'], (.12, .1), lo=.3)
