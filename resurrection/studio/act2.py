"""ACT II - the reaping stroke, the pierced hand, the shattered scythe, the glory."""
from ink import *
from fx import *
import sets
from cast_jesus import *
from cast_death import *
from act1 import sub, set_paint, mist, abyss_bg, BAR


def grip(p, r, h, s, sx=1):
    """scythe placement so the shaft passes through a fist at p"""
    a = math.radians(r)
    return (p[0] + h * s * math.sin(a), p[1] - h * s * math.cos(a), r, s, sx)


# ------------------------------------------------------------------ the swing
def reap(c, t, d, fr):
    T = on_twos(t)
    w = ss(0, 1.05, T)                       # wind-up
    g = ease_in(clamp((T - 1.42) / 1.1), 2.2)     # lunge
    hold = math.exp(-((t - 1.30) / .10) ** 2)
    shade(c, None, lin((0, 0), (0, H), [col(mix('#0c2434', '#5a0a14', g)), col(mix('#04060e', '#14020a', g))]))
    set_paint(c, 'hades', W / 2, H / 2, 1.3 + .8 * g, -6 - 6 * g, .6, blur=6 + 10 * g, cf=skia.ColorFilters.Blend(col(mix('#ffffff', '#d05060', g)), skia.BlendMode.kModulate))
    speed_lines(c, 1050, 470, t, 90, mix('#8ae0e4', '#ff5a44', g), .10 + .42 * g, 520 - 120 * g, 26)
    z = lerp(.50, .54, w) * (1 + 1.5 * g)
    rot = lerp(-3, -40, w) + 128 * g
    p = np.array([lerp(-520, -400, w) + 420 * g, lerp(-60, -190, w) + 210 * g])
    ra = math.radians(rot)
    q = p + np.array([-math.sin(ra), math.cos(ra)]) * 520 * w + (1 - w) * np.array([1000, 330])
    sh = 5 * w + 12 * g

    def dth(k):
        with at(k, W / 2 + 70 - 60 * g + sh * math.sin(t * 83), 800 + 150 * g + sh * math.cos(t * 71), z, lerp(0, 7, w) - 20 * g):
            death_full(k, dict(R=((-640, lerp(180, 60, w) + 60 * g), tuple(p)), L=((lerp(640, 420, w), lerp(260, 420, w)), tuple(q)), scythe=grip(p, rot, 440, 1.15), jaw=lerp(.15, 1, ss(.7, 1.3, T)), eye=1.2, light=1,
                               wx=-420 * g + 160 * w, grip=.5, headtilt=-8 * w + 14 * g, heady=20 * g), PAL_DEATH, T * 1.6, 5.5)

    im = cel(dth)
    paste(c, im)
    rim(c, im, 8, 5, mix('#74e6e6', '#ff8a5a', g), .85, 1.6)
    rim(c, im, -6, 4, '#ff3a30', .6, 1.6)
    if hold > .05:
        flare(c, 905, 235, hold, .8, '#e8ffff', True, 1.4)
    embers(c, t * 1.8, 60, 14, (0, 0, W, H), (-300, -120), (1.5, 5), '#ff5a3a', .9, 1.6)
    if g > .25:
        streaks(c, t, -34, 40, '#ffd0c0', .35 * g, 14, 3)
    return dict(bloom=.8, vig=.75, bars=1, ca=3 + 14 * g, flash=(1 - ss(0, .1, t)) * .5 + .9 * ss(d - .09, d, t), flash_color='#ffffff')


# ------------------------------------------------------- key pose of the film
HAND = (690, 1000, 2.12)
TIP = (752, 742)


def wound_xy():
    x, y, s = HAND
    return x - 4 * s, y - 118 * s


def stand_off(k, pal, metal, push=0.0, crack=0.0, scy=True, flat=None):
    """the pierced hand and the point of the scythe"""
    x, y, s = HAND
    if flat:
        pal = {q: flat for q in pal}
        metal = {q: flat for q in metal}
    with at(k, x, y, s, -4):
        sl = spline([(-118, 60), (-60, 26), (0, 36), (66, 22), (122, 60), (190, 260), (-190, 260)], True)
        hand(k, pal, 2.6, 1.05, 0, 1, 1, 1)
        fill(k, sl, pal['robe'])
        with clip(k, sl):
            fill(k, spline([(-140, 80), (-30, 60), (-50, 260), (-200, 260)], True), pal['robe_sh'])
            for i in range(5):
                pen(k, spline([(-80 + 40 * i, 24), (-90 + 46 * i, 90), (-110 + 56 * i, 200)]), 11, pal['robe_dp'], (.4, .1), .7)
        pen(k, spline([(-118, 60), (-60, 26), (0, 36), (66, 22), (122, 60)]), 7, pal['sash_hi'], (0, 0))
        outline(k, sl, 2.6, pal['line'])
    if scy:
        sc = 1.62
        r = 9
        a = math.radians(r)
        vx, vy = -806 * sc, 262 * sc
        ox = TIP[0] + push - (vx * math.cos(a) - vy * math.sin(a))
        oy = TIP[1] - push * .5 - (vx * math.sin(a) + vy * math.cos(a))
        with at(k, ox, oy, sc, r, -1):
            scythe(k, metal, 3.4)
            if crack > 0:
                with clip(k, BLADE):
                    blade_cracks(k, crack)


def blade_cracks(k, a):
    """fracture running back from the point"""
    spine = spline([(800, 256), (716, 128), (590, 26), (430, -46), (270, -50), (120, -20), (20, 10)], n=10)
    n = max(3, int(len(spine) * a))
    q = spine[:n].copy()
    q += np.stack([(np.array([hash1(i * 3.7) for i in range(n)]) - .5) * 26, (np.array([hash1(i * 5.1) for i in range(n)]) - .5) * 34], 1)
    pen(k, q, 30, '#ff9a2a', (0, .5), .65, blur=9, mode=PLUS)
    pen(k, q, 9, '#ffe9a0', (0, .6))
    pen(k, q, 4, '#ffffff', (0, .6))
    for i in range(2, n - 2, 3):
        sg = 1 if i % 2 else -1
        L = 40 + 60 * hash1(i * 2.2)
        nn = normals(q)[i] * sg
        b = np.array([q[i], q[i] + nn * L * .5 + [10 * sg, 8], q[i] + nn * L + [-14, 10 * sg]])
        pen(k, b, 14, '#ff9a2a', (0, .8), .5, blur=5, mode=PLUS)
        pen(k, b, 5, '#ffe9a0', (0, .9))


def strike(c, t, d, fr):
    # drawn as individual ink frames, two or three film frames each
    if fr < 9:                               # the arc
        u = fr / 8
        c.clear(col('#0a0208'))
        streaks(c, t, -30, 60, '#ff3a30', .55, 26, 8)
        streaks(c, t, -30, 40, '#ffffff', .35, 9, 3)
        R0, cx, cy = 1180, 1500, -260
        a1 = lerp(20, 178, ease_out(u, 2))
        a0 = max(16, a1 - 118)
        th = np.radians(np.linspace(a0, a1, 60))
        v = np.linspace(0, 1, 60)
        for wd, co, al, bl in ((330, '#ff2a20', .8, 26), (230, '#ff8a5a', .9, 8), (150, '#ffffff', 1, 2)):
            o = np.stack([cx + R0 * np.cos(th), cy + R0 * np.sin(th)], 1)
            i = np.stack([cx + (R0 - wd * v ** 1.4) * np.cos(th), cy + (R0 - wd * v ** 1.4) * np.sin(th)], 1)
            fill(c, np.concatenate([o, i[::-1]]), co, al, blur=bl, mode=PLUS)
        return dict(bloom=.9, vig=.4, bars=1, ca=16, grain=.14)
    wx, wy = wound_xy()
    k = [(9, '#ffffff', '#0a0408'), (12, '#0a0408', '#ffffff'), (14, '#c8101a', '#0a0408'), (16, '#ffffff', '#0a0408'), (19, '#0a0408', '#ffcf6a'), (21, '#fff3d0', '#7a1408')]
    bg, fg = [x[1:] for x in k if fr >= x[0]][-1]
    sh = 26 * (1 - (fr - 9) / 23)
    c.clear(col(bg))
    c.translate(sh * math.sin(fr * 9.1), sh * math.cos(fr * 7.3))
    speed_lines(c, wx, wy, t, 120, fg, 1, 420, 58, fr // 2, .7)
    im = cel(lambda q: stand_off(q, PAL_GOLD, PAL_DEATH, 30, flat=fg))
    ed = cel(lambda q: stand_off(q, dict(PAL_GOLD, **{z: bg for z in ('skin', 'skin_hi', 'robe')}, **{z: fg for z in ('line', 'skin_sh', 'skin_dp', 'robe_sh', 'robe_dp', 'sash_hi')}),
                                 dict({z: fg for z in PAL_DEATH}, metal=bg, metal_hi=bg), 30))
    paste(c, im, 0, 0)
    paste(c, ed, 0, 0)
    n = 18                                   # hand-inked impact star
    pts = []
    for i in range(n * 2):
        an = i / n * math.pi + fr * .4
        r = (330 if i % 2 == 0 else 74) * (.55 + .7 * hash1(i * 3.3 + fr)) * (1 + .3 * (fr > 18))
        pts.append((wx + 40 + r * math.cos(an), wy + r * math.sin(an)))
    fill(c, A(*pts), bg)
    outline(c, A(*pts), 7, fg)
    if fr >= 21:
        glow(c, wx, wy, 1300, '#ffd070', ss(21, 31, fr))
    return dict(bloom=.25, diff=0, vig=0, bars=1, ca=10 if fr < 21 else 4, grain=.16, flash=.95 * ss(25, 31, fr), flash_color='#fff6dc')


def standoff_bg(c, t, g):
    wx, wy = wound_xy()
    shade(c, None, rad((wx, wy), 1500, [col(mix('#7a3a1a', '#d07a2a', g)), col('#3a1424'), col('#0a0814')], [0, .42, 1]))
    burst_rays(c, wx, wy, t, 30, '#ffc060', .30 + .2 * g, 120, 1900, 6, .5, 3, 10)
    mist(c, 'smoke', t, 40, 120, 1.3, '#a04a2a', .30, SCREEN)


def stayed(c, t, d, fr):
    T = on_twos(t)
    wx, wy = wound_xy()
    cr = ease_in(clamp((t - 1.5) / 2.2), 1.6)
    beat = 1 + .12 * math.sin(t * 9)
    z = 1.02 + .10 * ss(0, d, t)
    sh = 7 * math.exp(-t * 2.4) + 5 * cr
    with at(c, wx + sh * math.sin(t * 77), wy + sh * math.cos(t * 63), z):
        c.translate(-wx, -wy)
        standoff_bg(c, t, cr)
        push = 3 * math.sin(T * 31) + 3
        glow(c, wx, wy, 560, '#ffd27a', .5 * beat)
        im = cel(lambda q: stand_off(q, PAL_GOLD, PAL_DEATH_LIT, 14 + push, cr))
        paste(c, im)
        rim(c, im, -7, 4, '#fff0b8', .9, 2)
        rim(c, im, 5, -4, '#ff9a4a', .5, 2)
        # the mark in His palm, burning
        w = spline([(-5, -148), (9, -128), (5, -106), (-5, -88), (-15, -109), (-16, -131)], True)
        with at(c, HAND[0], HAND[1], HAND[2], -4):
            fill(c, w, '#ffe9a8')
            fill(c, w * [.6, 1] + [-2, 0], '#ffffff')
        for k in range(4):
            u = (t * .55 + k / 4) % 1
            ring(c, wx + 14, wy, 60 + 620 * u, 34 * (1 - u) + 6, '#ffcf70', .75 * (1 - u) ** 1.5)
        flare(c, TIP[0] - 18, TIP[1] + 4, .85 * beat, .95 + .3 * cr, '#ffcf70', False, 1.0)
        for i in range(46):                  # sparks thrown off the point
            u = (t * 1.7 + hash1(i * 3.1)) % 1
            an = -1.2 + 2.6 * hash1(i * 5.3 + math.floor(t * 1.7 + hash1(i * 3.1)))
            v = 300 + 560 * hash1(i * 7.7)
            p = np.array([TIP[0] + math.cos(an) * v * u, TIP[1] - math.sin(an) * v * u + 420 * u * u])
            dv = np.array([math.cos(an), -math.sin(an) + .9 * u]) * 26
            pen(c, A(p - dv, p), 4.5 * (1 - u) + 1, '#ffe6a0', (.8, .1), 1 - u, mode=PLUS)
    return dict(bloom=.75, vig=.65, bars=1, flash=.95 * (1 - ss(0, .45, t)) + .9 * ss(d - .10, d, t), flash_color='#fff6dc', ca=2 + 5 * cr, rays=(wx, wy, .35, .7, .6))


# ----------------------------------------------------------------- the break
def _shards():
    top = resample(spline([(0, 0), (70, -62), (220, -112), (420, -106), (610, -30), (742, 110), (806, 262)]), 15)
    bot = resample(spline([(0, 62), (90, 44), (230, 4), (400, 0), (560, 44), (690, 130), (806, 262)]), 15)
    out = []
    for i in range(14):
        j = lambda p, k: p + (np.array([hash1(k), hash1(k * 2.3)]) - .5) * 22
        m = j((top[i] + bot[i + 1]) / 2, i + .5)
        a, b, e, f = top[i], top[i + 1], bot[i + 1], bot[i]
        out += [np.array([a, b, m]), np.array([b, e, m]), np.array([e, f, m]), np.array([f, a, m])]
    return out


SHARDS = _shards()


def shatter(c, t, d, fr):
    wx, wy = wound_xy()
    cut = 1.12
    if t < cut:
        u = .30 * ease_out(t / .14, 2) + .55 * t / cut      # snap, then hang in the air
        c.save()
        sh = 22 * math.exp(-t * 6)
        c.translate(sh * math.sin(t * 91), sh * math.cos(t * 83))
        standoff_bg(c, t + 4, 1)
        im = cel(lambda q: stand_off(q, PAL_GOLD, PAL_DEATH_LIT, 0, 0, False))
        glow(c, wx, wy, 1100, '#ffe09a', .9)
        paste(c, im)
        rim(c, im, 7, -4, '#fff0b8', 1, 2)
        ring(c, wx, wy, 1500 * u, 90, '#ffe0a0', 1 - u)
        ring(c, wx, wy, 900 * u, 40, '#ffffff', .9 - u)
        sc, a = 1.62, math.radians(9)
        for i, s in enumerate(SHARDS + [x * .45 + x.mean(0) * .55 for x in SHARDS]):
            q = s * [-sc, sc]
            q = np.stack([q[:, 0] * math.cos(a) - q[:, 1] * math.sin(a), q[:, 0] * math.sin(a) + q[:, 1] * math.cos(a)], 1)
            tip = np.array([-806 * sc * math.cos(a) - 262 * sc * math.sin(a), -806 * sc * math.sin(a) + 262 * sc * math.cos(a)])
            q = q - tip + np.array(TIP)
            m = q.mean(0)
            dr = m - np.array([wx, wy])
            ra = hash1(i * 6.1) * 6.283
            dr = dr / (np.linalg.norm(dr) + 1e-6) * .5 + np.array([math.cos(ra), math.sin(ra)]) * .95
            sp = 500 + 1500 * hash1(i * 3.3)
            dep = 1 + 3.4 * u * hash1(i * 7.1) ** 3
            m2 = m + dr * sp * u + np.array([0, 160 * u * u]) + (np.array([hash1(i), hash1(i * 9)]) - .5) * 260 * u
            an = (hash1(i * 5) - .5) * 520 * u
            with at(c, m2[0], m2[1], dep, an, .35 + .65 * abs(math.cos(u * 5 * hash1(i * 2.7)))):
                v = q - m
                fill(c, v, mix('#6b4a4a', '#fffbe6', hash1(i * 4.4)), blur=2.2 if dep > 2 else 0)
                fill(c, np.array([v[0], v[1], v.mean(0) * .2]), '#fffdf0', .8)
                outline(c, v, 3, '#ffb040')
        embers(c, t * .7 + 2, 90, 41, (300, 200, 1700, 1000), (160, -160), (1.5, 5), '#ffd58a', 1, 1.4)
        flare(c, wx + 20, wy, 1, 1.35, '#ffd070', True, 1.3)
        c.restore()
        return dict(bloom=.8, vig=.5, bars=1, ca=12 * math.exp(-t * 4) + 2, flash=max(0, 1 - t / .20), flash_color='#ffffff', rays=(wx, wy, .5, .9, .6))
    u = t - cut                              # Death sees it
    T = on_twos(t)
    dd = d - cut
    shade(c, None, lin((0, 0), (0, H), [col('#5a2418'), col('#12060e')]))
    speed_lines(c, W / 2, H / 2, t, 80, '#ffb060', .30, 560, 26)
    glow(c, -100, 700, 1500, '#ffb050', .75, SCREEN)
    sh = 7 + 8 * ss(.6, dd, u)
    z = lerp(1.95, 2.15, u / dd)

    def f(q):
        with at(q, W / 2 + sh * math.sin(t * 97), 560 + sh * math.cos(t * 89), z, 4):
            death_head(q, dict(jaw=.9, eye=1, fear=ss(0, .25, u), light=-1, yaw=.12, crack=0), PAL_DEATH_LIT, T, 3)
            if u > .45:
                cracks(q, (-60, -170), 520, ease_out((u - .45) / .9, 2), 6, 5, 7)

    im = cel(f)
    paste(c, im)
    rim(c, im, -10, 4, '#fff0b0', .9, 2)
    for i in range(12):                      # shards drift through the foreground
        x = (hash1(i * 3.7) * 2200 + u * (600 + 700 * hash1(i))) % 2300 - 200
        y = 200 + 700 * hash1(i * 5.9) - 60 * u
        with at(c, x, y, 1.1 + 1.6 * hash1(i * 2.1), u * 160 * (hash1(i) - .5) + i * 40):
            v = SHARDS[i * 4] - SHARDS[i * 4].mean(0)
            fill(c, v, '#fff0c8', .95, blur=3)
            outline(c, v, 3, '#ff9a3a')
    return dict(bloom=.75, vig=.7, bars=lerp(1, 1.75, ease_out(u / .16)), ca=4, flash=(1 - ss(0, .10, u)) * .8, flash_color='#fff0c8')


# ----------------------------------------------------------------- the glory
def mix_arm(a, b, k):
    return {q: ([tuple(np.array(x) * (1 - k) + np.array(y) * k) for x, y in zip(a[q], b[q])] if q in 'RL' else tuple(lerp(x, y, k) for x, y in zip(a[q], b[q]))) for q in a}


def glory_bg(c, t, g, x=W / 2, y=360):
    shade(c, None, rad((x, y), 1500, [col('#ffedb0'), col('#ffa838'), col('#d2461f'), col('#6e1230')], [0, .20, .52, 1]))
    set_paint(c, 'hades', W / 2, H / 2, 1.2, 0, .22, cf=skia.ColorFilters.Blend(col('#ff9a60'), skia.BlendMode.kModulate))
    mist(c, 'smoke', t, 60, 40, 1.4, '#ff8a3a', .32, SCREEN)
    burst_rays(c, x, y, t, 34, '#fff0c0', .55 * g, 90, 2100, 5, .5, 7, 8)


def glory(c, t, d, fr):
    T = on_twos(t)
    A_ = BAR
    if t < A_:
        u = t / A_
        g = ease_out(t / .5)
        z = lerp(1.16, 1.0, ease_out(u, 2))
        sh = 10 * math.exp(-t * 2.2) + 1.5
        with at(c, W / 2 + sh * math.sin(t * 81), 620 + sh * math.cos(t * 73), z):
            c.translate(-W / 2, -620)
            fy, s = 1010, .80
            hy = fy - 932 * s
            glory_bg(c, t, g, W / 2, hy)
            shaft(c, W / 2, -200, 0, 210, 300, 1500, '#fff4d0', .8 * g, 40)
            # broken floor, lit from the feet
            fl = spline([(-200, 1000), (400, 978), (960, 968), (1520, 978), (2120, 1000), (2120, 1300), (-200, 1300)], True)
            with clip(c, fl):
                paste(c, sets.load('hades_rock'), -150, 940, cf=skia.ColorFilters.Blend(col('#e09a70'), skia.BlendMode.kModulate))
                glow(c, W / 2, 1010, 800, '#ffd070', .9)
                for k in range(16):
                    an = k / 16 * 2 * math.pi + .2
                    L = 900 * ease_out(t / .6) * (.5 + .5 * hash1(k))
                    q = np.array([(W / 2 + math.cos(an) * L * f + 26 * (hash1(k * 7 + f * 9) - .5), 1012 + math.sin(an) * L * f * .16) for f in np.linspace(.06, 1, 8)])
                    pen(c, q, 15, '#ff9a2a', (0, .9), .7, blur=6, mode=PLUS)
                    pen(c, q, 6, '#fff6d0', (0, .9))
            for k in range(3):
                v = (t * .8 + k / 3) % 1
                ring(c, W / 2, 1010, 1100 * v, 60, '#ffe0a0', .9 * (1 - v), .16)
            debris(c, t, 34, 6, (0, -330), box=(80, 0, 1840, H))
            nimbus(c, W / 2, hy, 158 * back_out(clamp((t - .15) / .5)), t, ss(.1, .4, t))
            ar = mix_arm(ARMS['rest'], ARMS['wide'], back_out(clamp((T - .08) / .55), 1.1))

            hands = {}

            def him(q):
                with at(q, W / 2, fy, s):
                    hands.update(figure(q, dict(arms=ar, wind=36 * math.sin(T * 2.3), lift=210 + 60 * math.sin(T * 3.1), hem=70, mfan=560, fan=330, stern=.8, glow=1, windx=70 * math.sin(T * 2.1), windy=-330, gust=1.7, flow=1.4, point=.3, light=-1), PAL_GOLD, T * 1.5, 3))

            im = cel(him, W, H + 120)
            paste(c, im)
            rim(c, im, 5, 4, '#fffbe0', 1, 1.6)
            rim(c, im, -5, 4, '#fffbe0', 1, 1.6)
            for px, py in hands.values():    # light from the wounds
                flare(c, W / 2 + px * s, fy + py * s, .6 * g, .36, '#ffd070', False, .7)
        embers(c, t * 1.4, 110, 19, (0, 200, W, H + 200), (0, -420), (1.5, 6), '#ffe09a', 1, 2)
        return dict(bloom=.55, th=.70, vig=.45, bars=1 - ease_out(clamp((t - .05) / .45)), ca=8 * math.exp(-t * 3), flash=(1 - ss(0, .30, t)), flash_color='#fffbe8', rays=(W / 2, hy, .28, .8, .7))
    u = t - A_                               # face, speaking
    dd = d - A_
    z = lerp(.98, 1.22, ss(0, dd, u))
    talk = 0
    for a, b in ((.35, 2.25), (2.85, 4.75)):
        if a < u < b:
            talk = .12 + .42 * abs(math.sin(T * 8.1)) * (.55 + .45 * math.sin(T * 3.7))
    hx, hy = W / 2 - 10, 500
    glory_bg(c, t, 1, hx, hy - 60)
    with at(c, hx, hy - 30, z):
        nimbus(c, 0, 0, 440, t, .95)
    debris(c, t, 16, 9, (0, -260), box=(0, 0, W, H), size=(10, 44))

    def f(q):
        with at(q, hx + 2 * math.sin(t * 31), hy + 4 * math.sin(t * 1.7), z * .98):
            bust(q, dict(open=.96, glow=1, stern=.95, squint=.2, yaw=.06 * math.sin(t * .5) - .05, pitch=-.03, windx=90 * math.sin(T * 1.6), windy=-210, fan=250, gust=1.8, light=-1, mouth=talk), PAL_GOLD, T * 1.35, 3.5)

    im = cel(f)
    paste(c, im)
    rim(c, im, 9, 5, '#fffbe0', 1, 2)
    rim(c, im, -9, 5, '#fffbe0', 1, 2)
    embers(c, t * 1.4, 100, 29, (0, 200, W, H + 200), (0, -380), (2, 7), '#ffe09a', 1, 2)
    return dict(bloom=.5, th=.70, vig=.5, bars=0, flash=(1 - ss(0, .12, u)) * .7 + ss(d - .12, d, t) * .8, flash_color='#fff6d8',
                sub=sub(u, .25, 2.6, 'O Death, where is your victory?', 'voice') if u < 2.65 else sub(u, 2.75, dd - .05, 'O Death, where is your sting?', 'voice'))


# ------------------------------------------------- swallowed up in victory
def swallowed(c, t, d, fr):
    T = on_twos(t)
    g = ss(0, 4.6, t)
    dis = ss(1.1, 4.7, t)
    sh = 6 + 10 * g
    with at(c, W / 2 + sh * math.sin(t * 79), H / 2 + sh * math.cos(t * 67), 1.0 + .10 * g):
        c.translate(-W / 2, -H / 2)
        set_paint(c, 'hades', W / 2, 520, 1.05, cf=skia.ColorFilters.Blend(col(mix('#7a3c46', '#c86a40', g)), skia.BlendMode.kModulate))
        glow(c, W / 2, 860, 1700, '#ff8a2a', .55 + .45 * g, SCREEN)
        burst_rays(c, W / 2, 850, t, 40, '#ff9c3a', .42 + .5 * g, 60, 2100, 8, .5, 10, 7)

        def dth(q):
            r = ss(0, .8, T)
            with at(q, W / 2 + 14 * math.sin(t * 40) * g, 610 - 30 * r, .60, -5 * r + 3 * math.sin(T * 5)):
                death_full(q, dict(R=((-650, 40 - 60 * r), (-430, -470 - 60 * r)), L=((650, 60 - 60 * r), (450, -450 - 80 * r)), jaw=1, fear=1, eye=1 - .4 * g, light=-1, wx=260 * math.sin(T * 3), headtilt=-10 * r + 5 * math.sin(T * 9), heady=-20 * r, grip=-.08), PAL_DEATH_LIT, T * 2, 5)
                for i, (o, R) in enumerate((((0, 300), 760), ((-260, 160), 560), ((240, 200), 560), ((10, -250), 480))):
                    cracks(q, o, R, ease_out(clamp((t - .25 - .35 * i) / 1.2), 2), 6, 3 + i * 9, 13)

        im = cel(dth, W, 1380)
        nm = sets.load('dissolve')
        th = lerp(-.02, 1.02, dis)
        k = 26.0

        def cut(e):
            return skia.ColorFilters.Matrix([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, k, -k * (th + e)])

        with layer(c):
            paste(c, im)
            paste(c, nm, mode=skia.BlendMode.kDstIn, cf=cut(0))
        with layer(c, 1, 0, PLUS):           # burning edge
            paste(c, im, cf=tint('#ffb030'))
            paste(c, nm, mode=skia.BlendMode.kDstIn, cf=cut(0))
            paste(c, nm, mode=skia.BlendMode.kDstOut, cf=cut(.055))
        with layer(c, .8):
            rim(c, im, 0, -7, '#fff0b0', .9 * (1 - dis), 2)
        n = int(150 * math.sin(min(1, dis * 1.15) * math.pi) ** .6) if dis > 0 else 0
        for i in range(n):                   # flakes torn upward
            v = (t * (.5 + .5 * hash1(i * 1.7)) + hash1(i * 3.1)) % 1
            a = hash1(i * 5.7) * 6.283
            x = W / 2 + (hash1(i * 7.3) - .5) * 1000 + math.cos(a) * 260 * v
            y = lerp(980, 260, hash1(i * 2.9)) - 520 * v
            r = (8 + 22 * hash1(i * 4.3)) * (1 - v)
            with at(c, x, y, 1, a * 57 + 300 * v):
                fill(c, A((-r, -r * .4), (r * .7, -r), (r, r * .5), (-r * .4, r)), '#1c0e18' if i % 3 else '#ffb648', 1 - v * .4)
        if t > 1.9:                          # the crown comes down
            u = t - 1.9
            with at(c, W / 2 + 180 * u, 150 + 60 * u + 170 * u * u, .56 + .20 * u, 34 * u + 6 * math.sin(u * 3)):
                crown(c, PAL_DEATH_LIT, 5)
                if u > .7:
                    cracks(c, (20, -250), 460, ease_out((u - .7) / 1.0), 7, 31, 14)
        # He stands
        R = lerp(120, 1500, ease_in(clamp((t - .2) / (d - .2)), 2.2))
        glow(c, W / 2, 850, R * 1.5, '#fff0c0', .85)
        ring(c, W / 2, 850, R, 60, '#fff0c0', .8 * (1 - g * .5))
        ring(c, W / 2, 850, R * .6, 30, '#ffffff', .6)
        floor_ = np.concatenate([spline([(-100, 1010), (400, 994), (960, 982), (1500, 996), (2050, 1014)]), A((2050, 1400), (-100, 1400))])
        fill(c, floor_, '#2a1018')
        glow(c, W / 2, 1010, 700, '#ffd070', .8)
        nimbus(c, W / 2, 1000 - 932 * .25, 52, t, 1)

        def him(p):
            with at(p, W / 2, 1000, .50):
                figure(p, dict(arms='wide', wind=50 * math.sin(T * 2), lift=200, hem=60, mfan=520, fan=300, stern=.7, glow=1, windy=-300, windx=50 * math.sin(T * 2.4), gust=1.6, flow=1.5), PAL_GOLD, T * 1.5, 4.5)

        hm = cel(him, W, 1080)
        with at(c, W / 2, 1000, .5):
            c.translate(-W / 2, -1000)
            paste(c, hm)
            rim(c, hm, 6, 4, '#fffbe0', 1, 1.6)
            rim(c, hm, -6, 4, '#fffbe0', 1, 1.6)
    embers(c, t * 1.5, 90, 51, (0, 200, W, H + 200), (0, -460), (1.5, 6), '#ffe09a', 1, 2)
    return dict(bloom=.6, th=.68, vig=.4 * (1 - g), ca=3 + 5 * g, flash=max((1 - ss(0, .15, t)) * .7, ss(3.9, d - .1, t)), flash_color='#fffaf0', rays=(W / 2, 850, .35, .9, .7))
