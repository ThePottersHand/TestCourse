"""Effects and compositing: the 'photography' stage."""
import math
import os
import numpy as np
import skia
from ink import *

FD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')
_tf = {}
PLUS, SCREEN, MULT = skia.BlendMode.kPlus, skia.BlendMode.kScreen, skia.BlendMode.kMultiply


def font(name, size):
    if name not in _tf:
        _tf[name] = skia.Typeface.MakeFromFile(os.path.join(FD, name + '.ttf'))
    f = skia.Font(_tf[name], size)
    f.setEdging(skia.Font.Edging.kSubpixelAntiAlias)
    f.setSubpixel(True)
    return f


def text_w(s, f, track=0):
    return sum(f.measureText(ch) + track for ch in s) - track if track else f.measureText(s)


def text(c, s, x, y, f, color, a=1.0, track=0, center=True, shader=None, blur=0, stroke=0, mode=None):
    p = skia.Paint(AntiAlias=True, Color=col(color, a))
    if shader:
        p.setShader(shader)
        p.setAlphaf(a)
    if blur:
        p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
        p.setStrokeJoin(skia.Paint.kRound_Join)
    if mode is not None:
        p.setBlendMode(mode)
    if center:
        x -= text_w(s, f, track) / 2
    if not track:
        c.drawString(s, x, y, f, p)
        return
    for ch in s:
        c.drawString(ch, x, y, f, p)
        x += f.measureText(ch) + track


# ----------------------------------------------------------------- particles
def embers(c, t, n, seed, box=(0, 0, W, H), v=(12, -90), size=(1.5, 5), color='#ffb04a', a=1.0, life=3.5, sway=30, mode=PLUS):
    x0, y0, x1, y1 = box
    for i in range(n):
        h1, h2, h3, h4 = (hash1(seed + i * k) for k in (1.3, 2.7, 3.9, 5.1))
        ph = (t / life + h3) % 1.0
        cyc = math.floor(t / life + h3)
        x = x0 + (x1 - x0) * hash1(seed + i * 7.7 + cyc) + v[0] * ph * life * (.5 + h4) + sway * math.sin(t * (1 + h2) * 1.6 + i)
        y = y0 + (y1 - y0) * hash1(seed + i * 9.1 + cyc * 3) + v[1] * ph * life * (.5 + h4)
        r = lerp(size[0], size[1], h1**3)
        al = a * math.sin(ph * math.pi) ** .7 * (.6 + .4 * math.sin(t * 11 * h2 + i))
        glow(c, x, y, r * 5, color, al * .5, mode)
        fill(c, skia.Path().addCircle(x, y, r * .8), mix(color, '#ffffff', .6), al, mode=mode)


def petals(c, t, n, seed, v=(-150, 60), size=(8, 20), a=1.0, colors=('#fff4ee', '#ffd9dc', '#ffb9c0'), blur=0, sh='#d98a98'):
    for i in range(n):
        h1, h2, h3 = (hash1(seed + i * k) for k in (1.9, 3.1, 4.3))
        s = lerp(size[0], size[1], h1)
        k = .6 + s / size[1]
        x = (h2 * (W + 300) + v[0] * t * k + 40 * math.sin(t * 1.3 + i)) % (W + 300) - 150
        y = (h3 * (H + 200) + v[1] * t * k + 30 * math.sin(t * 1.9 + i * 2)) % (H + 200) - 100
        fl = math.sin(t * (2 + 2 * h1) + i * 1.7)
        with at(c, x, y, s / 10, t * 70 * (h2 - .5) * 2 + i * 50, .25 + .75 * abs(fl)):
            p = spline([(0, -10), (6, -4), (6, 4), (1.5, 10), (0, 7.5, 1), (-1.5, 10), (-6, 4), (-6, -4)], True)
            fill(c, p, colors[i % len(colors)] if fl > 0 else sh, a, blur=blur)


def rain(c, t, n, seed, a=.4, ang=12, L=90, color='#ffcfb0', sp=2600):
    dx = math.tan(math.radians(ang))
    for i in range(n):
        h1, h2 = hash1(seed + i * 1.7), hash1(seed + i * 3.3)
        d = .4 + .6 * h2
        y = (hash1(seed + i * 5.9) * (H + 300) + t * sp * d) % (H + 300) - 150
        x = (h1 * (W + 500) - y * dx * d) % (W + 500) - 250
        pen(c, A((x, y), (x - dx * L * d, y + L * d)), 1 + 2.0 * d, color, (.6, .1), a * d)


def debris(c, t, n, seed, v=(0, -160), colors=('#3a2430', '#6b4a4a', '#c98a5a'), a=1.0, size=(8, 34), box=(0, 0, W, H)):
    x0, y0, x1, y1 = box
    for i in range(n):
        h1, h2, h3 = (hash1(seed + i * k) for k in (2.1, 3.7, 5.3))
        s = lerp(size[0], size[1], h1 * h1)
        hh = y1 - y0 + 200
        y = y0 + (h3 * hh + v[1] * t * (.5 + h2)) % hh - 100
        x = x0 + h2 * (x1 - x0) + v[0] * t
        m = 5 + i % 3
        pts = [(s * (.6 + .5 * hash1(i * 7 + k)) * math.cos(k / m * 6.283), s * (.6 + .5 * hash1(i * 7 + k)) * math.sin(k / m * 6.283)) for k in range(m)]
        with at(c, x, y, 1, t * 80 * (h1 - .5) * 2 + i * 40):
            fill(c, A(*pts), colors[1], a)
            fill(c, A(pts[0], pts[1], (0, 0)), colors[2], a)
            fill(c, A(pts[2], pts[3], (0, 0)), colors[0], a)
            outline(c, A(*pts), 2, '#0a0610', alpha=a)


# ------------------------------------------------------------- anime graphics
def speed_lines(c, cx, cy, t, n=90, color='#ffffff', a=.8, r0=330, w=26, seed=0, jag=.45):
    k = math.floor(t * FPS / 2) + seed
    R = 1300
    for i in range(n):
        an = (i + hash1(i * 3.1 + k)) / n * 2 * math.pi
        r = r0 * (1 + jag * hash1(i * 5.7 + k * 1.3) * 2)
        wd = w * (.2 + hash1(i * 2.3 + k)) / R
        d = np.array([math.cos(an), math.sin(an)])
        q = np.array([-d[1], d[0]])
        o = np.array([cx, cy])
        fill(c, A(o + d * r, o + d * R + q * wd * R, o + d * R - q * wd * R), color, a)


def streaks(c, t, ang, n=60, color='#ffffff', a=.6, w=14, seed=0, sp=9000):
    k = math.floor(t * FPS / 2)
    with at(c, W / 2, H / 2, 1, ang):
        for i in range(n):
            y = (hash1(i * 1.7 + seed) - .5) * 2300
            x = (hash1(i * 4.1 + seed + k * .37) - .5) * 3000
            L = 500 + 1100 * hash1(i * 2.9 + k)
            pen(c, A((x - L / 2, y), (x + L / 2, y)), w * (.15 + hash1(i * 6.1 + seed)), color, (.7, .5), a * (.3 + .7 * hash1(i + k)))


def ring(c, x, y, r, w, color, a=1.0, sq=1.0, mode=PLUS):
    if a <= 0 or r <= 1:
        return
    c.save()
    c.translate(x, y)
    c.scale(1, sq)
    cs = [col(color, 0), col(color, a * .2), col(color, a), col('#ffffff', a), col(color, 0)]
    r1 = r + w * .4
    f = max(0.0, (r - w) / r1)
    shade(c, skia.Path().addCircle(0, 0, r1), rad((0, 0), r1, cs, [0, f, lerp(f, 1, .62), lerp(f, 1, .8), 1.0]), mode=mode)
    c.restore()


def bolt(c, p0, p1, seed, w=8, color='#dff6ff', halo='#7ac8ff', a=1.0, dev=.18, forks=3):
    P = [np.array(p0, float), np.array(p1, float)]
    for it in range(6):
        Q = [P[0]]
        for i in range(len(P) - 1):
            d = P[i + 1] - P[i]
            m = (P[i] + P[i + 1]) / 2 + np.array([-d[1], d[0]]) * (hash1(seed + it * 13 + i * 1.7) - .5) * dev * 2
            Q += [m, P[i + 1]]
        P = Q
    q = np.array(P)
    pen(c, q, w * 7, halo, (0, .7), .35 * a, blur=w * 3, mode=PLUS)
    pen(c, q, w * 2.2, halo, (0, .7), .8 * a, blur=w * .6, mode=PLUS)
    pen(c, q, w, color, (0, .8), a)
    for k in range(forks):
        i = int(len(q) * (.25 + .2 * k))
        d = q[-1] - q[0]
        b = d * .3 + np.array([-d[1], d[0]]) * (.24 if hash1(seed + k) > .5 else -.24)
        bolt(c, q[i], q[i] + b, seed + k + 77, w * .5, color, halo, a * .8, dev, 0)


def shaft(c, x, y, ang, w0, w1, L, color, a, blur=26, mode=SCREEN):
    d = np.array([math.sin(math.radians(ang)), math.cos(math.radians(ang))])
    n = np.array([d[1], -d[0]])
    o = np.array([x, y], float)
    q = A(o + n * w0, o + d * L + n * w1, o + d * L - n * w1, o - n * w0)
    shade(c, q, lin(o, o + d * L, [col(color, a), col(color, a * .5), col(color, 0)], [0, .45, 1]), mode=mode, blur=blur)


def burst_rays(c, x, y, t, n, color, a, r0=0, r1=1500, seed=0, w=.5, spin=4, blur=6, mode=PLUS):
    cs = [col(color, a), col(color, a * .45), col(color, 0)]
    p = skia.Path()
    for i in range(n):
        an = (i + .7 * hash1(i * 3.7 + seed)) / n * 2 * math.pi + math.radians(spin * t) * (1 if i % 2 else -.6)
        wd = (.25 + hash1(i * 1.9 + seed)) * w / n * 2 * math.pi * (.8 + .2 * math.sin(t * 2.3 + i))
        L = r1
        p.moveTo(x + r0 * math.cos(an), y + r0 * math.sin(an))
        p.lineTo(x + L * math.cos(an - wd), y + L * math.sin(an - wd))
        p.lineTo(x + L * math.cos(an + wd), y + L * math.sin(an + wd))
        p.close()
    shade(c, p, rad((x, y), r1, cs, [0, .4, 1]), mode=mode, blur=blur)


def nimbus(c, x, y, r, t, a=1.0, color='#ffd98a'):
    """cross halo: ring, inner cross, fine rays"""
    if a <= 0:
        return
    glow(c, x, y, r * 2.4, color, .55 * a)
    burst_rays(c, x, y, t, 48, color, .30 * a, r * 1.05, r * 2.2, 3, .55, 5, 3)
    shade(c, skia.Path().addCircle(x, y, r), rad((x, y), r, [col('#fff6d8', .10 * a), col('#ffe6a0', .22 * a), col('#fff2c4', .5 * a)], [0, .7, 1]), mode=SCREEN)
    for an in (0, 90, 180, 270):
        with at(c, x, y, 1, an):
            q = spline([(-r * .10, -r * .3), (-r * .13, -r * .7), (-r * .23, -r * .97, 1), (r * .23, -r * .97, 1), (r * .13, -r * .7), (r * .10, -r * .3)], True)
            fill(c, q, '#fff3c8', .75 * a)
            outline(c, q, 2.5, '#e8a646', alpha=.8 * a)
    outline(c, skia.Path().addCircle(x, y, r), 7, '#fff0bc', alpha=a)
    outline(c, skia.Path().addCircle(x, y, r * .955), 2.4, '#e8a646', alpha=.9 * a)
    outline(c, skia.Path().addCircle(x, y, r * 1.06), 2.4, '#ffd98a', alpha=.7 * a)
    for k in range(24):
        an = math.radians(k * 15 + t * 6)
        fill(c, skia.Path().addCircle(x + r * 1.11 * math.cos(an), y + r * 1.11 * math.sin(an), 3.2), '#fff0bc', a)


def flare(c, x, y, a=1.0, s=1.0, color='#ffd9a0', ghosts=True, streak=1.0):
    if a <= 0:
        return
    glow(c, x, y, 420 * s, color, .5 * a)
    glow(c, x, y, 120 * s, '#ffffff', .8 * a)
    L = 1100 * s * streak
    shade(c, spline([(x - L, y), (x, y - 5 * s), (x + L, y), (x, y + 5 * s)], True), rad((x, y), L, [col('#ffffff', a), col(color, .6 * a), col(color, 0)], [0, .25, 1]), mode=PLUS, blur=2.5 * s)
    for an in (35, 90, 145):
        with at(c, x, y, 1, an):
            l = 260 * s
            shade(c, spline([(-l, 0), (0, -3.5 * s), (l, 0), (0, 3.5 * s)], True), rad((0, 0), l, [col('#ffffff', a), col(color, 0)]), mode=PLUS, blur=1.5)
    if ghosts:
        for k, (f, r, cc) in enumerate([(.35, 34, '#ffb070'), (.62, 62, '#ff8a70'), (1.35, 90, '#ffd9a0'), (1.62, 40, '#9ad0ff'), (1.9, 130, '#ffb890')]):
            gx, gy = x + (W / 2 - x) * f * 1.0, y + (H / 2 - y) * f
            shade(c, skia.Path().addCircle(gx, gy, r * s), rad((gx, gy), r * s, [col(cc, .03 * a), col(cc, .06 * a), col(cc, .16 * a), col(cc, 0)], [0, .7, .93, 1]), mode=PLUS)


def chain(c, a, s=1.0, pal=('#5a6480', '#262b42', '#aab8d0', '#070812'), start=0):
    """links along a polyline"""
    L = 46 * s
    d = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(a, axis=0).T))])
    n = max(2, int(d[-1] / (L * .74)))
    q = resample(a, n)
    for i in range(n - 1):
        m, v = (q[i] + q[i + 1]) / 2, q[i + 1] - q[i]
        an = math.degrees(math.atan2(v[1], v[0]))
        link(c, m[0], m[1], s, an, (i + start) % 2, pal)


def link(c, x, y, s, an, edge, pal=('#5a6480', '#262b42', '#aab8d0', '#070812')):
    with at(c, x, y, s, an):
        if edge:
            r = skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(-27, -6, 54, 12), 6, 6)
            p = skia.Path()
            p.addRRect(r)
            fill(c, p, pal[1])
            pen(c, A((-20, -2), (20, -2)), 3, pal[2], (.3, .3))
            outline(c, p, 2.6, pal[3])
        else:
            p = skia.Path()
            p.addRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(-27, -16, 54, 32), 16, 16))
            q = skia.Path()
            q.addRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(-17, -7, 34, 14), 7, 7))
            p = skia.Op(p, q, skia.kDifference_PathOp)
            fill(c, p, pal[0])
            with clip(c, p):
                fill(c, A((-40, 3), (40, 3), (40, 30), (-40, 30)), pal[1])
                pen(c, A((-20, -12), (18, -12)), 4, pal[2], (.3, .3))
            outline(c, p, 2.6, pal[3])


def puff(c, x, y, r, t, seed, cols=('#3a3550', '#6a6488', '#b0a8c8'), a=1.0, light=(-.4, -.7)):
    """cel smoke: one billowing silhouette, shaded in three flat tones"""
    ds = [(x, y, r * .74)]
    for k in range(13):
        an = k / 13 * 6.283 + hash1(seed + k) * .9
        d = r * (.50 + .34 * hash1(seed * 2 + k))
        q = r * (.26 + .30 * hash1(seed * 3 + k)) * (1 + .06 * math.sin(t * 3 + k))
        ds.append((x + d * math.cos(an + t * .3), y + d * .78 * math.sin(an + t * .3), q))

    def union(sh, sc, pick=lambda k: True):
        p = skia.Path()
        for k, (px, py, q) in enumerate(ds):
            if pick(k):
                p.addCircle(px + light[0] * q * sh, py + light[1] * q * sh, q * sc)
        return p

    base = union(0, 1)
    with layer(c, a):
        fill(c, base, cols[0])
        with clip(c, base):
            fill(c, union(.42, .92), cols[1])
            c.save()
            c.translate(light[0] * r * .34, light[1] * r * .34)
            fill(c, union(.30, .72, lambda k: k % 3 != 1), cols[2], .8, blur=r * .04)
            c.restore()


# --------------------------------------------------------------- compositing
_noise = None


def _grain():
    global _noise
    if _noise is None:
        rng = np.random.default_rng(1)
        _noise = []
        for k in range(6):
            n = np.clip(128 + rng.normal(0, 26, (H // 2 + 40, W // 2 + 40)), 0, 255)
            n = (n + np.roll(n, 1, 0) + np.roll(n, 1, 1)) / 3
            n = np.clip(128 + (n - n.mean()) * 1.3, 0, 255).astype(np.uint8)
            _noise.append(skia.Image.fromarray(np.ascontiguousarray(np.stack([n, n, n, np.full_like(n, 255)], -1)), skia.kRGBA_8888_ColorType))
    return _noise


def _down(img, w, h):
    s = surf(w, h)
    c = s.getCanvas()
    c.drawImageRect(img, skia.Rect.MakeWH(w, h), skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear))
    return s.makeImageSnapshot()


def _up(c, img, a, mode, w=W, h=H):
    p = skia.Paint()
    p.setAlphaf(clamp(a))
    p.setBlendMode(mode)
    c.drawImageRect(img, skia.Rect.MakeWH(w, h), skia.SamplingOptions(skia.FilterMode.kLinear), p)


def _thresh(k=2.2, th=.55):
    o = -th * k
    return skia.ColorFilters.Matrix([k, 0, 0, 0, o, 0, k, 0, 0, o, 0, 0, k, 0, o, 0, 0, 0, 1, 0])


def godrays(img, cx, cy, spread=.9, th=.5):
    """light shafts from the frame itself: repeated zoom-blend of the bright parts"""
    w, h = W // 4, H // 4
    s = surf(w, h)
    s.getCanvas().clear(skia.ColorBLACK)
    p = skia.Paint(ColorFilter=_thresh(1.9, th))
    s.getCanvas().drawImageRect(img, skia.Rect.MakeWH(w, h), skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear), p)
    cur = s.makeImageSnapshot()
    st = spread / 32
    for i in range(5):
        o = surf(w, h)
        c = o.getCanvas()
        c.clear(skia.ColorBLACK)
        c.drawImage(cur, 0, 0)
        q = skia.Paint()
        q.setAlphaf(.5)
        k = 1 + st
        c.translate(cx / 4, cy / 4)
        c.scale(k, k)
        c.translate(-cx / 4, -cy / 4)
        c.drawImage(cur, 0, 0, skia.SamplingOptions(skia.FilterMode.kLinear), q)
        cur = o.makeImageSnapshot()
        st *= 2
    return cur


SUB_STYLE = dict(
    voice=('Cormorant-SemiBold', 58, '#fff7e6', '#1a0e08'),
    narr=('Cormorant-SemiBoldItalic', 54, '#f4eee4', '#0a0a14'),
    death=('Cormorant-SemiBoldItalic', 60, '#ffd3c8', '#3a0608'),
)


def subtitle(c, s, who, a, bars=0.0):
    """sits inside the lower letterbox bar when there is one"""
    fn, sz, co, sh = SUB_STYLE[who]
    f = font(fn, sz)
    lines = s.split('\n')
    y = H - lerp(92, 50, clamp(bars)) - (len(lines) - 1) * sz * 1.12
    for ln in lines:
        text(c, ln, W / 2, y + 2, f, sh, a * .85, blur=9, stroke=8, track=.6)
        text(c, ln, W / 2, y, f, sh, a * .9, stroke=6, track=.6)
        text(c, ln, W / 2, y, f, co, a, track=.6)
        y += sz * 1.12


def finish(s, fr, bloom=.5, th=.62, diff=.12, vig=.55, ca=0.0, grain=.10, rays=None, bars=0.0, sub=None, wash=None, flash=0.0,
           flash_color='#ffffff', black=0.0, tone=None, blur=0, bw=0.0):
    img = s.makeImageSnapshot()
    o = surf()
    c = o.getCanvas()
    if blur:
        paste(c, img, blur=blur)
        img = o.makeImageSnapshot()
        o = surf()
        c = o.getCanvas()
    if ca > .2:                       # lens split on hits
        for m, dx in (([1, 0, 0], -ca), ([0, 1, 0], 0), ([0, 0, 1], ca)):
            cf = skia.ColorFilters.Matrix([m[0], 0, 0, 0, 0, 0, m[1], 0, 0, 0, 0, 0, m[2], 0, 0, 0, 0, 0, 1, 0])
            with at(c, W / 2 + dx, H / 2, 1 + 2.2 * ca / W):     # overscan hides the shifted edge
                paste(c, img, -W / 2, -H / 2, mode=PLUS, cf=cf)
    else:
        c.drawImage(img, 0, 0)
    half = _down(img, W // 2, H // 2)
    q = _down(half, W // 4, H // 4)
    # every glow is screened together at quarter size, then laid over once
    gl = surf(W // 4, H // 4)
    g_ = gl.getCanvas()
    g_.clear(skia.ColorBLACK)
    if bloom > 0:
        b = surf(W // 4, H // 4)
        b.getCanvas().clear(skia.ColorBLACK)
        paste(b.getCanvas(), q, cf=_thresh(1 / (1 - th) * .9, th))
        bi = b.makeImageSnapshot()
        for r, a in ((3, .55), (11, .6), (34, .55)):
            paste(g_, bi, alpha=a * bloom, mode=SCREEN, blur=r)
    if diff > 0:
        paste(g_, q, alpha=diff, mode=SCREEN, blur=5)
    if rays:
        x, y, a, sp = rays[:4]
        paste(g_, godrays(img, x, y, sp, rays[4] if len(rays) > 4 else .5), alpha=a, mode=SCREEN)
    _up(c, gl.makeImageSnapshot(), 1, SCREEN)
    if wash:                          # graded light wash: (p0, p1, c0, a0, c1, a1, mode)
        p0, p1, c0, a0, c1, a1, md = wash
        shade(c, None, lin(p0, p1, [col(c0, a0), col(c1, a1)]), mode=md)
    if vig > 0:
        v = [col('#ffffff'), col('#ffffff'), col(mix('#ffffff', '#05030c', vig))]
        c.save()
        c.translate(W / 2, H / 2)
        c.scale(1, .72)
        shade(c, skia.Path().addRect(skia.Rect.MakeLTRB(-W, -W, W, W)), rad((0, 0), W * .66, v, [0, .48, 1]), mode=MULT)
        c.restore()
    if bw > 0:
        im = o.makeImageSnapshot()
        l = [.45, .45, .2, 0, 0]
        c.clear(0)
        paste(c, im, cf=skia.ColorFilters.Matrix(l + l + l + [0, 0, 0, 1, 0]))
    if flash > 0:
        c.drawColor(col(flash_color, flash), skia.BlendMode.kSrcOver)
    if grain > 0:
        g = _grain()[fr % 6]
        p = skia.Paint()
        p.setAlphaf(grain)
        p.setBlendMode(skia.BlendMode.kOverlay)
        c.save()
        c.translate(-(fr * 13 % 40), -(fr * 29 % 40))
        c.scale(2, 2)
        c.drawImage(g, 0, 0, skia.SamplingOptions(skia.FilterMode.kLinear), p)
        c.restore()
    if black > 0:
        c.drawColor(col('#000000', black), skia.BlendMode.kSrcOver)
    if bars > 0:
        b = 138 * bars
        for y in (0, H - b):
            c.drawRect(skia.Rect.MakeXYWH(0, y, W, b), skia.Paint(Color=skia.ColorBLACK))
    if sub and sub[2] > 0:
        subtitle(c, *sub, bars)
    return o
