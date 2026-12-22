"""Painted backgrounds. Built once with numpy, repainted in brush strokes, cached as PNG."""
import math
import os
import sys
import numpy as np
import skia
from scipy.ndimage import gaussian_filter, zoom, map_coordinates
from ink import *

CACHE = os.environ.get('SET_CACHE', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'sets'))


# --------------------------------------------------------------------- noise
def vnoise(w, h, cell, rng, sx=1.0, sy=1.0):
    gw, gh = int(w / (cell * sx)) + 4, int(h / (cell * sy)) + 4
    g = rng.random((gh, gw))
    z = zoom(g, (h / (gh - 3), w / (gw - 3)), order=3, mode='reflect')
    return np.clip(z[:h, :w], 0, 1)


def fbm(w, h, cell, seed, oct=5, gain=.5, sx=1.0, sy=1.0, billow=False):
    rng = np.random.default_rng(seed)
    o = np.zeros((h, w))
    a, s = 1.0, 0.0
    for i in range(oct):
        n = vnoise(w, h, max(cell / 2**i, 2), rng, sx, sy)
        if billow:
            n = 1 - np.abs(n * 2 - 1) if i else n
        o += a * n
        s += a
        a *= gain
    return o / s


def warp(f, dx, dy):
    h, w = f.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    return map_coordinates(f, [yy + dy, xx + dx], order=1, mode='reflect')


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(x, stops):
    """gradient map: [(pos, '#hex'), ...]"""
    p = [s[0] for s in stops]
    c = np.array([rgb(s[1]) for s in stops], float)
    return np.stack([np.interp(x, p, c[:, i]) for i in range(3)], -1)


def over(bg, fg, a):
    return bg * (1 - a[..., None]) + np.asarray(fg, float) * a[..., None]


def to_img(a):
    a = np.clip(a, 0, 255).astype(np.uint8)
    if a.shape[-1] == 3:
        a = np.concatenate([a, np.full(a.shape[:2] + (1,), 255, np.uint8)], -1)
    return skia.Image.fromarray(np.ascontiguousarray(a), skia.kRGBA_8888_ColorType)


def to_arr(img):
    return img.toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(float)


def brushwork(a, sizes=(34, 17, 9), seed=0, keep=.35, dens=1.0):
    """re-lay an image as gouache: strokes follow the contours of the tone"""
    h, w = a.shape[:2]
    rng = np.random.default_rng(seed)
    s = surf(w, h)
    c = s.getCanvas()
    c.drawImage(to_img(gaussian_filter(a, (sizes[0] * .4, sizes[0] * .4, 0))), 0, 0)
    for r in sizes:
        b = gaussian_filter(a, (r * .45, r * .45, 0))
        L = b.mean(-1)
        gy, gx = np.gradient(gaussian_filter(L, r * .8))
        n = int(w * h / (r * r) * .85 * dens)
        xs, ys = rng.random(n) * w, rng.random(n) * h
        for x, y, j, k in zip(xs, ys, rng.normal(0, 1, n), rng.random(n)):
            i, q = int(y), int(x)
            an = math.atan2(gx[i, q], -gy[i, q]) + j * .22
            l = r * (1.3 + 1.8 * k)
            co = b[i, q] * (1 + j * .022)
            p = skia.Paint(AntiAlias=True, Color=col(co, .62), Style=skia.Paint.kStroke_Style, StrokeWidth=r * (.5 + .45 * k), StrokeCap=skia.Paint.kRound_Cap)
            dx, dy = math.cos(an) * l, math.sin(an) * l
            pp = skia.Path()
            pp.moveTo(x - dx, y - dy)
            pp.quadTo(x + dy * .16 * j, y - dx * .16 * j, x + dx, y + dy)
            c.drawPath(pp, p)
    o = to_arr(s.makeImageSnapshot())
    return o * (1 - keep) + a * keep


def cumulus(w, h, seed, cell=300, cover=.52, light=(-.6, -.8), sx=1.6, soft=.05):
    """density + lighting for hard-edged anime clouds"""
    base = fbm(w, h, cell, seed, 3, .5, sx, 1.0)
    puff = fbm(w, h, cell * .42, seed + 5, 5, .55, 1.15, 1.0, billow=True)
    d = base * .62 + puff * .38
    d = (d - d.min()) / (d.max() - d.min())
    g = gaussian_filter(d, 5)
    k = cell * .13
    sh = np.zeros_like(d)
    for i in (1, 2, 3):
        sh += np.roll(g, (int(-light[1] * k * i), int(-light[0] * k * i)), (0, 1))
    lit = np.clip(.5 + (g - sh / 3) * 3.4, 0, 1)
    return step(cover - soft, cover + soft, d), lit, d


# ---------------------------------------------------------------------- sets
def storm(w=2500, h=1450):
    """Golgotha sky: vortex of cloud round a ringed, darkened sun"""
    cx, cy = w * .5, h * .40
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    dx, dy = xx - cx, (yy - cy) * 1.55
    r = np.hypot(dx, dy) + 1
    an = np.arctan2(dy, dx)
    tw = an + 2.6 * np.exp(-r / 620)
    f = fbm(w, h, 330, 11, 6, .55, 1.9, .8)
    b = fbm(w, h, 150, 12, 5, .55, 1.6, .8, billow=True)
    sx, sy = cx + np.cos(tw) * r, cy + np.sin(tw) * r / 1.55
    f = map_coordinates(f * .6 + b * .4, [sy, sx], order=1, mode='reflect')
    f = (f - f.min()) / (f.max() - f.min())
    g = gaussian_filter(f, 4)
    # light radiates from the ringed sun
    gx, gy = np.gradient(g, axis=1), np.gradient(g, axis=0)
    lit = np.clip(.42 + (gx * dx / r + gy * dy / r * .7) * 95, 0, 1)
    tone = .30 * f + .46 * lit + .30 * np.exp(-r / 520) + .12 * step(h * .35, h * .85, yy)
    q = tone * 6.5
    tone = (np.floor(q) + step(.32, .68, q % 1)) / 6.5
    im = ramp(tone, [(0, '#0a0714'), (.22, '#1b1029'), (.40, '#3a1734'), (.56, '#742335'), (.70, '#b8402f'), (.84, '#ee8b45'), (1, '#ffe2a0')])
    im = brushwork(im, (30, 15, 8), 1, .4)
    r = np.hypot(dx, yy - cy)
    ring = np.exp(-((r - 118) / 7) ** 2) + np.exp(-np.clip(r - 118, 0, None) / 90) * .75
    im = im + ring[..., None] * np.array([255, 170, 96]) * .85
    disc = 1 - step(106, 112, r)
    im = over(im, ramp(np.clip((yy - cy) / 220 + .5, 0, 1), [(0, '#2a0d1c'), (1, '#7a2228')]), disc)
    return im


def dawn_sky(w=2700, h=1500):
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    v = yy / h
    sx, sy = w * .5, h * .66
    r = np.hypot(xx - sx, (yy - sy) * 1.15)
    im = ramp(v, [(0, '#2a4f9e'), (.22, '#4a7fc4'), (.42, '#92b4d6'), (.56, '#f3cfae'), (.66, '#ffd98c'), (.74, '#ffb870'), (1, '#e98a63')])
    im += np.exp(-r / 420)[..., None] * np.array([120, 90, 40])
    for seed, cell, cover, sxx, op, y0, y1 in ((31, 520, .58, 2.2, .8, .0, .62), (37, 330, .57, 1.9, 1, .16, .72), (43, 170, .60, 2.6, .9, .46, .80)):
        a, lit, d = cumulus(w, h, seed, cell, cover, (0, .9), sxx, .018)
        a = a * step(y0 - .1, y0 + .06, v) * (1 - step(y1 - .08, y1 + .04, v))
        warm = np.exp(-r / 760)
        q = np.clip(lit * .8 + warm * .32, 0, 1) * 5
        q = (np.floor(q) + step(.3, .7, q % 1)) / 5
        cl = ramp(q, [(0, '#5d6fae'), (.25, '#8f87bb'), (.45, '#d79a9d'), (.65, '#ffc592'), (.85, '#ffeab8'), (1, '#fffbe8')])
        im = over(im, cl, a * op)
    im = brushwork(im, (30, 14, 7), 5, .45)
    im += np.exp(-r / 150)[..., None] * np.array([190, 160, 90])
    return im


def predawn_sky(w=2500, h=1400):
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    v = yy / h
    im = ramp(v, [(0, '#0b1238'), (.3, '#1b2c63'), (.55, '#41508c'), (.72, '#8a6e9a'), (.84, '#d98f8a'), (1, '#f0b088')])
    rng = np.random.default_rng(4)
    for seed, cell, cover in ((61, 420, .60), (67, 240, .60)):
        a, lit, d = cumulus(w, h, seed, cell, cover, (.2, .9), 2.8, .03)
        a *= step(.12, .3, v) * (1 - step(.84, .95, v))
        im = over(im, ramp(lit * .55 + v * .5, [(0, '#111a46'), (.4, '#35407c'), (.65, '#80659a'), (.85, '#e09a92'), (1, '#ffcfa2')]), a * .85)
    im = brushwork(im, (30, 14, 7), 6, .45)
    s = surf(w, h)
    c = s.getCanvas()
    c.drawImage(to_img(im), 0, 0)
    for i in range(420):
        x, y, k = rng.random() * w, rng.random() ** 1.5 * h * .62, rng.random()
        glow(c, x, y, 3 + 9 * k**5, '#dfe8ff', (.35 + .65 * k) * (1 - y / (h * .7)))
    return to_arr(s.makeImageSnapshot())


def rockwall(w, h, seed, stops, cell=240, light=(-.5, -.7), brush=(26, 13, 7)):
    """faceted cliff: cellular planes, each lit as one brush of tone"""
    rng = np.random.default_rng(seed)
    n = int(w * h / (cell * cell) * 1.7)
    px, py = rng.random(n) * w, rng.random(n) * h
    nx, ny = rng.normal(0, 1, n), rng.normal(0, 1, n)
    yy, xx = np.mgrid[0:h:2, 0:w:2].astype(float)
    wx = (fbm(w, h, 160, seed + 1, 4)[::2, ::2] - .5) * cell * .42
    wy = (fbm(w, h, 160, seed + 2, 4)[::2, ::2] - .5) * cell * .42
    from scipy.spatial import cKDTree
    d, i = cKDTree(np.stack([px, py * 1.35], 1)).query(np.stack([(xx + wx).ravel(), ((yy + wy) * 1.35).ravel()], 1), k=2)
    d, i = d.reshape(xx.shape + (2,)), i.reshape(xx.shape + (2,))
    k = i[..., 0]
    # each facet is a tilted plane, so tone runs across it like a brushed slab
    lam = np.clip((nx * light[0] + ny * light[1])[k], -1.5, 1.5) * .085 + .46
    lam += ((xx - px[k]) * light[0] + (yy - py[k]) * light[1] * 1.2) / cell * -.10 * -1
    edge = step(0, 7, d[..., 1] - d[..., 0])
    strata = fbm(w, h, 120, seed + 9, 5, .6, 3.4, .32)[::2, ::2]
    lam += (strata - .5) * .55
    lam += (fbm(w, h, 70, seed + 3, 4)[::2, ::2] - .5) * .22
    lam -= (1 - edge) * .20
    lam += np.exp(-((d[..., 1] - d[..., 0] - 14) / 7) ** 2) * .10
    lam = zoom(lam, 2, order=1)[:h, :w]
    return brushwork(ramp(np.clip(lam, 0, 1), stops), brush, seed, .4)


ROCK_NIGHT = [(0, '#0d1230'), (.35, '#252c55'), (.55, '#434a78'), (.75, '#7a7299'), (1, '#c39aa6')]
ROCK_DARK = [(0, '#050409'), (.4, '#120e1c'), (.62, '#241c33'), (.82, '#433650'), (1, '#7a6070')]
ROCK_HADES = [(0, '#04050c'), (.35, '#0c1424'), (.55, '#172a40'), (.75, '#28506a'), (1, '#5a9db0')]
ROCK_DAWN = [(0, '#4a3350'), (.35, '#8a5a62'), (.55, '#c08a70'), (.75, '#e9b98a'), (1, '#fff0c8')]


def hades(w=2600, h=1700):
    """cavern of drowned light; the far layer behind Death"""
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    r = np.hypot((xx - w / 2) / 1.05, yy - h * .42)
    f = fbm(w, h, 380, 71, 6, .55, 1.0, 1.7)
    f = (f - f.min()) / (f.max() - f.min())
    tone = .62 * np.exp(-r / 560) + .42 * f * np.exp(-r / 1100) + .04
    q = tone * 8
    tone = (np.floor(q) + step(.2, .8, q % 1)) / 8
    im = ramp(tone, [(0, '#04040b'), (.2, '#0a1020'), (.4, '#122840'), (.6, '#1f5468'), (.8, '#4a9aa0'), (1, '#b8ecd8')])
    s = surf(w, h)
    c = s.getCanvas()
    c.drawImage(to_img(im), 0, 0)
    rng = np.random.default_rng(8)
    for L, (tint_, y0, n) in enumerate((('#173a50', .60, 20), ('#0e2438', .72, 16), ('#071321', .84, 12))):
        for k in range(n):            # stalagmites and stalactites, layered in fog
            x = rng.random() * w
            wd = rng.uniform(60, 150) * (1 + L * .5)
            ht = rng.uniform(250, 720) * (1 + L * .25) * (.5 + abs(x - w / 2) / w * 1.8)
            for up in (0, 1):
                hh = ht * (1 if not up else rng.uniform(.4, .9))
                b = h * y0 + 260 if not up else -40
                sg = -1 if not up else 1
                p = spline([(x - wd, b), (x - wd * .5, b + sg * hh * .4), (x - wd * .16, b + sg * hh * .8), (x + rng.normal(0, 14), b + sg * hh, 1), (x + wd * .2, b + sg * hh * .7), (x + wd * .55, b + sg * hh * .35), (x + wd, b)], True)
                fill(c, p, tint_)
                sd = 1 if x < w / 2 else -1
                with clip(c, p):
                    pen(c, spline([(x + sd * wd * .7, b), (x + sd * wd * .36, b + sg * hh * .4), (x + sd * 4, b + sg * hh)]), wd * .16, mix(tint_, '#8fe0d8', .42), (.0, .7), .8, blur=2)
        shade(c, None, lin((0, h * y0 - 60), (0, h * y0 + 330), [col('#2a7a86', 0), col('#2a7a86', .30 - .07 * L), col('#0a1826', .5)]))
    im = brushwork(to_arr(s.makeImageSnapshot()), (26, 13, 7), 9, .5)
    return im


def smoke(w=1920, h=1080, seed=91, cell=330):
    """tileable-ish drifting mist, returned as alpha in all channels"""
    f = fbm(w, h, cell, seed, 5, .52, 1.8, 1.0)
    f = (f - f.min()) / (f.max() - f.min())
    a = step(.42, .82, f)
    e = min(260, w // 6)
    u = np.ones(w)
    r = np.linspace(0, 1, e)
    a2 = a.copy()
    a2[:, :e] = a[:, :e] * r + a[:, -e:] * (1 - r)
    a2 = a2[:, : w - e]
    a2 = np.concatenate([a2, a2[:, : e]], 1)
    v = np.linspace(0, 1, h)[:, None]
    a2 = a2 * step(0, .38, v) * (1 - step(.62, 1, v)) * 1.15          # no hard edge top or bottom
    g = (np.clip(a2, 0, 1) * 255).astype(np.uint8)
    return np.stack([g, g, g, g], -1)


def tomb_front(w=2300, h=1350):
    """cliff with a hewn doorway; the round stone is a separate cel"""
    im = rockwall(w, h, 51, ROCK_NIGHT, 230, (-.3, -.8))
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    im *= (1 - .45 * step(h * .45, h * .95, yy))[..., None] * .5 + .5
    return im


def stone_disc(r=330, stops=ROCK_NIGHT, seed=53):
    d = 2 * r
    im = rockwall(d, d, seed, stops, 120, (-.6, -.7), (18, 9, 5))
    s = surf(d, d)
    c = s.getCanvas()
    with clip(c, skia.Path().addCircle(r, r, r - 3)):
        c.drawImage(to_img(im), 0, 0)
        shade(c, None, rad((r * .72, r * .66), r * 1.5, [col('#ffffff', .10), col('#000000', 0), col('#04061a', .72)], [0, .45, 1]))
        for k in range(26):           # chisel marks round the rim
            a = k / 26 * 2 * math.pi
            p0, p1 = r + (r - 12) * np.array([math.cos(a), math.sin(a)]), r + (r - 46) * np.array([math.cos(a + .03), math.sin(a + .03)])
            pen(c, A(p0, p1), 7, stops[0][1], (0, .8), .7)
        outline(c, skia.Path().addCircle(r, r, r - 56), 5, stops[0][1], alpha=.55)
        outline(c, skia.Path().addCircle(r - 3, r - 3, r - 60), 3, stops[-1][1], alpha=.35)
    outline(c, skia.Path().addCircle(r, r, r - 5), 6, '#070818')
    return np.asarray(s.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType))


def dissolve(w=1920, h=1380):
    """burn-away map: noise biased so the figure is eaten from below"""
    f = fbm(w, h, 210, 77, 6, .6)
    f = (f - f.min()) / (f.max() - f.min())
    v = np.linspace(1, 0, h)[:, None]
    g = (np.clip(f * .62 + v * .38, 0, 1) * 255).astype(np.uint8)
    return np.stack([g, g, g, g], -1)


SETS = dict(
    dissolve=dissolve,
    storm=storm, dawn=dawn_sky, predawn=predawn_sky, hades=hades, smoke=smoke, smoke2=lambda: smoke(1920, 1080, 97, 190),
    cliff=tomb_front, cave=lambda: rockwall(2300, 1350, 57, ROCK_DARK, 260, (0, -.8)),
    cliff_dawn=lambda: rockwall(2300, 1350, 51, ROCK_DAWN, 230, (.3, -.8)),
    stone=stone_disc, stone_dark=lambda: stone_disc(330, ROCK_DARK, 53), stone_dawn=lambda: stone_disc(330, ROCK_DAWN, 53),
    hades_rock=lambda: rockwall(2300, 900, 59, ROCK_HADES, 210, (0, -.9)),
)
_mem = {}


def load(name):
    if name not in _mem:
        f = os.path.join(CACHE, name + '.png')
        if not os.path.exists(f):
            build(name)
        _mem[name] = skia.Image.open(f).makeRasterImage()
    return _mem[name]


def build(name):
    os.makedirs(CACHE, exist_ok=True)
    a = SETS[name]()
    img = to_img(a) if a.shape[-1] == 3 else skia.Image.fromarray(np.ascontiguousarray(a), skia.kRGBA_8888_ColorType)
    img.save(os.path.join(CACHE, name + '.png'))
    print('painted', name, flush=True)


if __name__ == '__main__':
    from multiprocessing import Pool
    want = sys.argv[1:] or [k for k in SETS if not os.path.exists(os.path.join(CACHE, k + '.png'))]
    with Pool(4) as p:
        p.map(build, want, chunksize=1)
