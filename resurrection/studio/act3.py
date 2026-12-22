"""ACT III - the captives freed, the third day, the risen Lord, the title."""
from ink import *
from fx import *
import sets
from cast_jesus import *
from act1 import sub, set_paint, mist, cross, BAR


# ------------------------------------------------------------- the captives
def captive(k, i, t, up, col_):
    """one of the dead seen from behind; arms lift as the chains fall"""
    h1, h2 = hash1(i * 3.1), hash1(i * 5.7)
    s = 2.4 * math.sin(t * 1.2 + i)
    fill(k, spline([(-20, -300), (-62, -286), (-92, -256), (-104, -190), (-128, 90), (128, 90), (104, -190), (92, -256), (62, -286), (20, -300)], True), col_)
    if h1 > .55:                             # veil
        fill(k, spline([(-40 + s, -330), (-44 + s, -372), (-26 + s, -406), (4 + s, -414), (32 + s, -400), (44 + s, -366), (52, -310), (66, -262), (-66, -262), (-52, -306)], True), col_)
    else:
        fill(k, spline([(-32 + s, -346), (-34 + s, -380), (-14 + s, -406), (14 + s, -406), (34 + s, -380), (32 + s, -344), (18, -314), (22, -290), (-22, -290), (-18, -314)], True), col_)
        if h2 > .5:
            fill(k, spline([(-36 + s, -350), (-38 + s, -388), (0 + s, -416), (38 + s, -388), (36 + s, -346), (42, -286), (0, -270), (-42, -288)], True), col_)
    wr = []
    for sg in (-1, 1):
        lift = ss(0, 1, up * 1.4 - .4 * hash1(i * 2.3 + sg)) * (.55 + .45 * h2)
        a = math.radians(lerp(172, 18 + 14 * h1, lift))
        sh = np.array([sg * 82, -248.0])
        el = sh + np.array([sg * math.sin(a) * .8 + sg * .25, -math.cos(a)]) * 108
        a2 = math.radians(lerp(178, 4, lift))
        w = el + np.array([sg * math.sin(a2) * .4, -math.cos(a2)]) * 112
        pen(k, spline([sh, el, w]), 44, col_, (0, .25), lo=.7)
        with at(k, w[0], w[1], .20, sg * lerp(178, 8, lift)):
            hand(k, {q: col_ for q in ('skin', 'skin_sh', 'skin_hi', 'skin_dp', 'line')}, 4, .9, 0, 0, -sg)
        wr.append(w)
    return wr


def captives(c, t, d, fr):
    T = on_twos(t)
    up = ss(1.15, 2.6, t)
    lx, ly = W / 2, 250
    z = 1.0 + .07 * t / d
    with at(c, W / 2, H / 2, z):
        c.translate(-W / 2, -H / 2)
        shade(c, None, rad((lx, ly), 1500, [col('#fff2c0'), col('#ffb84a'), col('#c0602e'), col('#4a2038'), col('#120c22')], [0, .16, .42, .72, 1]))
        set_paint(c, 'hades', W / 2, 560, 1.0, 0, .34)
        burst_rays(c, lx, ly, t, 36, '#ffb850', .50, 90, 1900, 12, .5, 3, 10)
        for k, a in enumerate((-26, -9, 10, 28)):
            shaft(c, lx, ly - 60, a, 60, 210, 1300, '#ffe2a0', .30 + .06 * math.sin(t * 2 + k), 34)
        mist(c, 'smoke', t, 50, 330, 1.2, '#e8a860', .35, SCREEN)
        nimbus(c, lx, ly - 82, 96, t, 1)

        def him(q):
            with at(q, lx, 700, .64):
                figure(q, dict(arms='open', wind=26 * math.sin(T * 1.4), lift=120, hem=50, mfan=420, fan=90, stern=.05, smile=.8, glow=.35, pitch=.14, point=.9, windy=-80, windx=40 * math.sin(T * 1.2), flow=1.2), PAL_GOLD, T, 3.6)

        im = cel(him)
        paste(c, im)
        rim(c, im, 5, 4, '#fffbe0', 1, 1.6)
        rim(c, im, -5, 4, '#fffbe0', 1, 1.6)
        for i in range(34):                  # souls rising as small flames
            v = (t * (.16 + .16 * hash1(i * 1.9)) + hash1(i * 3.7)) % 1
            x = lerp(80 + 1760 * hash1(i * 5.3), lx, v ** 2 * .8) + 30 * math.sin(t * 1.5 + i)
            y = lerp(900, 120, v)
            r = 11 * (1 - v * .6)
            glow(c, x, y, r * 7, '#ffe2a0', .6 * math.sin(v * math.pi) * up)
            fill(c, spline([(x, y - r * 2.6, 1), (x + r, y), (x, y + r), (x - r, y)], True), '#fff8e0', .9 * math.sin(v * math.pi) * up)
        for row, (y0, s, tone, n) in enumerate(((930, .56, '#4a3440', 15), (1040, .78, '#2a1c2c', 11), (1210, 1.16, '#110a16', 8))):
            wrs = []
            fill(c, A((-80, y0 - 110 * s), (W + 80, y0 - 110 * s), (W + 80, H + 200), (-80, H + 200)), tone, blur=24)

            def crowd(q):
                fill(q, A((-200, y0 - 178 * s), (W + 200, y0 - 178 * s), (W + 200, H + 300), (-200, H + 300)), tone)
                for i in range(n):
                    x = (i + .5 + .24 * (hash1(i * 7 + row) - .5)) * (W + 240) / n - 120
                    dip = 60 * s * hash1(i * 3 + row)
                    with at(q, x, y0 + dip, s):
                        for w in captive(q, i + row * 20, t, up, tone):
                            wrs.append((x + w[0] * s, y0 + dip + w[1] * s, s))

            cr = cel(crowd, W, H)
            paste(c, cr)
            rim(c, cr, 0, 4 + 3 * row, '#ffd890', .95, 1.2)
            if row > 0:
                for i, (x, y, s_) in enumerate(wrs):      # shackles: whole, then bursting
                    if i % 2 and t < 1.35:
                        px, py, _ = wrs[i - 1]
                        q = spline([(px, py), ((px + x) / 2, max(py, y) + 46 * s_), (x, y)])
                        chain(c, q, .62 * s_, ('#7a7088', '#2a2236', '#ffe0a0', '#0a0610'))
                    elif t >= 1.35 and i % 2:
                        u = t - 1.35
                        glow(c, x, y, 150 * s_, '#ffe0a0', .9 * math.exp(-u * 5))
                        for m in range(6):
                            h1, h2 = hash1(i * 5 + m), hash1(i * 9 + m * 2)
                            xx = lerp(wrs[i - 1][0], x, m / 5) + (h1 - .5) * 620 * u
                            yy = y + 30 - (260 + 300 * h2) * u + 900 * u * u
                            link(c, xx, yy, .62 * s_, 500 * u * (h1 - .5) + m * 50, m % 2, ('#a08a90', '#3a2a3a', '#fff0c0', '#0a0610'))
    embers(c, t, 90, 61, (0, 200, W, H + 100), (0, -190), (1.5, 5), '#ffe0a0', .9, 3.4)
    return dict(bloom=.6, th=.66, vig=.6, bars=0, rays=(lx, ly, .40, .9, .6), flash=max(1 - ss(0, .5, t), ss(d - .5, d - .05, t) * 0), black=ss(d - .45, d - .03, t), flash_color='#fffaf0',
                sub=sub(t, 1.5, 4.8, 'He led the captives free.', 'narr'))


# ------------------------------------------------------------- the third day
def olive(k, x, y, s, t, tone, leaf, seed=0, flip=1):
    """gnarled olive tree"""
    with at(k, x, y, s, 0, flip):
        fill(k, spline([(-46, 20), (-30, -60), (-44, -140), (-22, -220), (-60, -300), (-40, -308), (-6, -246), (10, -320), (30, -322), (22, -236), (70, -290), (84, -278), (34, -196), (26, -110), (44, -40), (60, 20)], True), tone)
        for q in range(3):
            pen(k, spline([(-20 + 18 * q, 6), (-14 + 16 * q, -80), (-20 + 20 * q, -170)]), 5, leaf[0], (.3, .6), .7)
        for cx_, cy_, r_ in ((-90, -350, 120), (40, -400, 150), (120, -310, 110), (-10, -300, 90)):
            for m in range(16):
                a_ = m / 16 * 6.283
                fill(k, skia.Path().addCircle(cx_ + math.cos(a_) * r_ * .8, cy_ + math.sin(a_) * r_ * .5, r_ * (.26 + .14 * hash1(m + r_))), leaf[0])
            fill(k, skia.Path().addCircle(cx_, cy_, r_ * .72), leaf[0])
        for i in range(620):
            a, r = hash1(i * 1.3 + seed) * 6.283, hash1(i * 2.9 + seed) ** .5
            cxy = [(-90, -350, 120), (40, -400, 150), (120, -310, 110), (-10, -300, 90)][i % 4]
            px, py = cxy[0] + math.cos(a) * r * cxy[2] * 1.25, cxy[1] + math.sin(a) * r * cxy[2] * .8
            an = hash1(i * 5.1) * 6.283 + .12 * math.sin(t * 1.6 + i)
            L = 13 + 9 * hash1(i * 3.3)
            dx, dy = math.cos(an) * L, math.sin(an) * L
            li = leaf[2] if (py - cxy[1]) < -cxy[2] * .25 and i % 3 else leaf[1] if i % 2 else leaf[0]
            fill(k, spline([(px - dx, py - dy, 1), (px - dy * .22, py + dx * .22), (px + dx, py + dy, 1), (px + dy * .22, py - dx * .22)], True, 4), li)


def grass(k, y, n, seed, t, tones, h=(30, 90), w=7, wind_=14, x0=-40, x1=W + 40):
    for i in range(n):
        x = lerp(x0, x1, hash1(i * 1.7 + seed))
        hh = lerp(h[0], h[1], hash1(i * 2.9 + seed))
        b = y + 26 * hash1(i * 4.3 + seed)
        ln = (hash1(i * 3.1 + seed) - .4) * 34 + wind_ * math.sin(t * 2.2 + x * .008 + i * .3)
        pen(k, spline([(x, b), (x + ln * .3, b - hh * .6), (x + ln, b - hh)]), w, tones[i % len(tones)], (0, .95))


def lily(k, x, y, s, t, seed, pet=('#ffffff', '#c9c4de'), stem='#3c5a3a'):
    sw = 7 * math.sin(t * 1.6 + seed)
    with at(k, x, y, s):
        pen(k, spline([(0, 0), (4 + sw * .4, -70), (10 + sw, -140)]), 7, stem, (0, .2))
        for sg in (-1, 1):
            fill(k, spline([(2, -20, 1), (sg * 26, -60), (sg * 38 + sw, -100, 1), (sg * 12, -62)], True), stem)
        with at(k, 10 + sw, -140, 1, 16 + sw):
            for a in (-52, 52, -26, 26, 0):
                with at(k, 0, 0, 1, a):
                    fill(k, spline([(0, 6), (-13, -26), (-9, -52), (0, -70, 1), (9, -52), (13, -26)], True), pet[0] if abs(a) < 40 else pet[1])
                    pen(k, A((0, 0), (0, -52)), 2.6, pet[1], (.2, .6))
            for a in (-12, 0, 12):
                pen(k, A((0, -6), (a * .8, -46)), 2.6, '#f0b040', (0, 0))


STONE = (850, 640, 250)


def garden(c, t, lit, roll, cl='cliff', st='stone', pal=0, inside=1.0):
    """cliff with the tomb. lit: light from within. roll: stone displaced to the left"""
    sx, sy, R = STONE
    edge = spline([(-200, -200, 1), (1180, -200, 1), (1236, -60), (1296, 60), (1280, 170), (1352, 300), (1384, 460), (1452, 600), (1476, 760), (1560, 900), (1580, 1000, 1), (-200, 1000, 1)], True)
    with clip(c, edge):
        set_paint(c, cl, 700, 480, 1.0)
        shade(c, None, lin((300, 0), (1560, 0), [col('#04061a', .62), col('#04061a', .18), col('#ffc0b0', .20)], [0, .7, 1]))
        shade(c, None, lin((0, 560), (0, 1000), [col('#04061a', 0), col('#04061a', .6)]))
    pen(c, edge[14 * 1: 14 * 10], 6, '#f0b8a8', (.1, .1), .6)
    # hewn face and doorway
    fr_ = skia.Path().addCircle(sx + 8, sy + 10, R + 74)
    shade(c, fr_, rad((sx, sy), R + 74, [col('#03040c', 1), col('#03040c', .92), col('#03040c', 0)], [0, .84, 1]))
    hole = skia.Path().addCircle(sx, sy, R - 6)
    fill(c, hole, mix('#04040a', '#fff6d8', lit))
    if lit > 0:
        glow(c, sx, sy, R * (1.3 + 1.2 * lit), '#ffd070', .9 * lit)
        with clip(c, hole):
            shade(c, None, rad((sx, sy), R, [col('#ffffff', lit), col('#fff0c0', lit), col('#ffb84a', .8 * lit)], [0, .6, 1]))
    # channel the stone runs in
    ch = spline([(180, 912, 1), (1230, 886, 1), (1250, 934, 1), (170, 966, 1)], True)
    fill(c, ch, '#12132c')
    pen(c, A((180, 914), (1230, 888)), 6, '#6a6a98', (.1, .1), .8)
    return sx - roll, sy + roll * .024


def third_day(c, t, d, fr):
    T = on_twos(t)
    sx, sy, R = STONE
    leak = ss(1.7, 2.62, t)
    b0 = BAR
    u = max(0.0, t - b0)
    burst = ss(0, .10, u) if t > b0 else 0
    roll = 640 * ease_out(clamp((u - .04) / 1.5), 2.6) if t > b0 else 0
    sh = (3.5 * leak if t < b0 else 26 * math.exp(-u * 2.2) + 3)
    z = lerp(1.0, 1.09, ss(0, b0, t)) if t < b0 else lerp(1.14, 1.22, ss(0, d - b0, u))
    lit = max(.62 * leak, burst)
    with at(c, sx + sh * math.sin(t * 87), sy + sh * math.cos(t * 73), z):
        c.translate(-sx, -sy)
        set_paint(c, 'predawn', 1060, 470, .98)
        hills = spline([(1180, 742), (1330, 700), (1480, 716), (1620, 672), (1760, 700), (1900, 662), (2060, 700)])
        fill(c, np.concatenate([hills, A((2100, 1200), (1100, 1200))]), '#39406f')
        with at(c, 1580, 684, .25):
            for x, h in ((-150, 300), (0, 400), (150, 300)):
                with at(c, x, 0):
                    cross(c, h, '#262c55', False, 24)
        h2 = spline([(1100, 850), (1300, 800), (1520, 812), (1760, 776), (2060, 806)])
        fill(c, np.concatenate([h2, A((2100, 1300), (1000, 1300))]), '#262d58')
        pen(c, h2, 4, '#d99aa0', (.2, .2), .6)
        px, py = garden(c, t, lit, roll)
        if leak > 0 and t < b0:              # light finds the edges of the stone
            burst_rays(c, sx, sy, t, 44, '#ffd88a', .8 * leak, R - 8, R + 620 * leak, 4, .42, 6, 5)
        if t >= b0:
            burst_rays(c, sx, sy, t, 30, '#ffe6a8', .85, 20, 1900, 7, .55, 12, 9)
        ang = -math.degrees(roll / (R + 4))
        with at(c, px, py, R / 330 * 1.02, ang):
            st = sets.load('stone')
            if lit > 0:
                glow(c, 0, 0, 420, '#ffd070', .5 * lit)
            paste(c, st, -330, -330, cf=skia.ColorFilters.Matrix([1.35, 0, 0, 0, .05, 0, 1.30, 0, 0, .045, 0, 0, 1.22, 0, .05, 0, 0, 0, 1, 0]))
            shade(c, skia.Path().addCircle(0, 0, 326), lin((-240, -280), (240, 280), [col('#e8c0c8', .30), col('#e8c0c8', 0), col('#04061a', .55)], [0, .45, 1]))
        if lit > 0:
            with clip(c, skia.Path().addCircle(px, py, R)):
                e = (px - sx)
                shade(c, None, rad((sx + (0 if roll < 5 else 60), sy), R * 2.4, [col('#ffd890', .55 * burst), col('#ffb050', 0)]), mode=SCREEN)
            outline(c, skia.Path().addCircle(px, py, R + 1), 6 + 6 * lit, '#fff0b8', alpha=.9 * lit)
        if t < b0 and leak > .2:
            cracks_local(c, sx, sy, R, leak)
        gr = '#141a3c'
        ground = np.concatenate([spline([(-100, 936), (400, 958), (900, 950), (1400, 940), (2050, 918)]), A((2050, 1400), (-100, 1400))])
        fill(c, ground, gr)
        with clip(c, ground):
            glow(c, sx, 960, 900, '#ffc870', .75 * lit)
            shade(c, None, lin((0, 930), (0, 1090), [col('#5a5f96', .35), col('#0a0d24', .7)]))
        grass(c, 962, 260, 3, T, ('#2a3260', '#3a4478', '#1c2450') if lit < .5 else ('#8a6a50', '#c89a5a', '#3a3450'), (16, 46), 5)
        if t >= b0:                          # dust and broken rock thrown out
            for i in range(16):
                a = -2.9 + 2.7 * hash1(i * 3.1)
                v = 260 + 620 * hash1(i * 5.3)
                k = ease_out(u / 1.7, 2)
                puff(c, sx - 60 + math.cos(a) * v * k * 1.3, 930 + math.sin(a) * v * k * .45, (46 + 74 * hash1(i)) * (.4 + .9 * k), t, i, ('#8a5a50', '#e0a070', '#fff0c8'), (1 - ss(.7, 2.5, u)) * .95)
            for i in range(26):
                a = -2.8 + 2.5 * hash1(i * 4.7)
                v = 560 + 1000 * hash1(i * 6.1)
                x, y = sx + math.cos(a) * v * u, sy + 120 + math.sin(a) * v * u + 1100 * u * u
                s = 10 + 26 * hash1(i * 7.7)
                with at(c, x, y, 1, 400 * u * (hash1(i) - .5)):
                    q = A((-s, -s * .3), (-s * .2, -s), (s, -s * .4), (s * .7, s * .7), (-s * .6, s * .8))
                    fill(c, q, '#5a4458')
                    fill(c, q[:3], '#ffd8a0')
                    outline(c, q, 3, '#120a18')

        def near(q):
            olive(q, 1945, 1010, 1.22, T, '#0d1030', ('#101638', '#1c2650', '#3c4e88'), 3)
            grass(q, 1080, 170, 9, T, ('#0a0e28', '#121836', '#1c2650'), (60, 150), 10, 20)
            for i, (x, s) in enumerate(((250, 1.0), (330, .8), (180, .72), (1330, .9), (1400, .7))):
                lily(q, x, 1070, s * 1.1, T, i, ('#b8bce8', '#6c74b4'), '#1c2a4c')

        nr = cel(near, W, H + 60)
        paste(c, nr)
        rim(c, nr, 6 if True else 0, 3, '#ffd890', .95 * lit, 1.4)
        rim(c, nr, -4, 4, '#e8a0a8', .5 * (1 - lit), 1.2)
    embers(c, t, int(20 + 80 * lit), 71, (300, 300, 1500, 1000), (0, -90), (1.2, 4), '#ffdf9a', .9 * max(lit, .15), 3)
    return dict(bloom=.6 + .2 * lit, th=.66, vig=.6 - .2 * burst, bars=1 - ease_out(clamp(u / .4)), black=1 - ss(0, .7, t), ca=(16 * math.exp(-u * 4) if t > b0 else 0),
                flash=max(.95 * math.exp(-u * 5) if t > b0 else 0, ss(d - .8, d - .05, t)), flash_color='#fff8e4', rays=(sx, sy, .55 * lit, .9, .58),
                sub=sub(t, .35, 2.45, 'On the third day…', 'narr'))


def cracks_local(c, x, y, R, a):
    from cast_death import cracks
    with clip(c, skia.Path().addCircle(x, y, R)):
        cracks(c, (x + 40, y - 20), R * 1.25, a, 6, 17, 7)


# ----------------------------------------------------------------- the risen
def doves(c, t, n, seed, tone='#fffaf0', sh='#c9a0a0', y0=300, sp=170, s0=1.0):
    for i in range(n):
        h1, h2, h3 = hash1(seed + i * 1.9), hash1(seed + i * 3.7), hash1(seed + i * 5.1)
        s = (.5 + .8 * h1) * s0
        x = (h2 * 1500 + t * sp * (.7 + .5 * h1)) % 2300 - 200
        y = y0 + 260 * h3 - 40 * t + 16 * math.sin(t * 2 + i)
        f = math.sin(t * 13 + i * 2)
        with at(c, x, y, s, -12):
            fill(c, spline([(-8, -4, 1), (-26, -30 - 34 * f), (-62, -44 - 62 * f, 1), (-44, -12 - 20 * f), (6, 4, 1)], True), sh)
            fill(c, spline([(-52, 6, 1), (-26, -2), (6, -9), (26, -12), (38, -6, 1), (28, 2), (4, 10), (-24, 9), (-54, 16, 1)], True), tone)
            fill(c, spline([(12, -5, 1), (2, -36 - 40 * f), (-26, -58 - 74 * f, 1), (-22, -20 - 26 * f), (-14, 3, 1)], True), tone)


def hillscape(c, t):
    """the same three crosses, now empty and far behind"""
    a = spline([(-100, 752), (180, 700), (420, 716), (640, 690), (900, 726), (1180, 700), (1460, 722), (1720, 684), (2050, 730)])
    fill(c, np.concatenate([a, A((2050, 1300), (-100, 1300))]), '#d58a78')
    pen(c, a, 4, '#fff0c0', (.1, .1), .8)
    with at(c, 430, 716, .34):
        for x, h in ((-170, 300), (0, 410), (170, 300)):
            with at(c, x, 6):
                cross(c, h, '#8a4a50', False, 22)
    for k in range(17):                      # a walled city waking up
        x = 1330 + k * 27
        h = 22 + 34 * hash1(k * 3.3)
        fill(c, A((x, 716), (x, 716 - h), (x + 25, 716 - h), (x + 25, 716)), '#c07a70')
        fill(c, A((x, 716), (x, 716 - h), (x + 8, 716 - h), (x + 8, 716)), '#f0b08a')
    fill(c, A((1316, 724), (1316, 700), (1800, 700), (1800, 724)), '#b06a66')
    for y0, tone, lit_, sd in ((800, '#b0686c', '#ffd8a0', 1), (872, '#7f4a5c', '#ffc890', 2)):
        b = spline([(-100, y0 + 30), (260, y0 - 14 * sd), (620, y0 + 14), (960, y0 - 10), (1340, y0 + 16), (1700, y0 - 18 * sd), (2050, y0 + 22)])
        fill(c, np.concatenate([b, A((2050, 1300), (-100, 1300))]), tone)
        pen(c, b, 5, lit_, (.1, .1), .9)
        for i in range(26):
            x = hash1(i * 3.3 + sd) * 2000 - 40
            y = np.interp(x, b[:, 0], b[:, 1])
            r = 16 + 24 * hash1(i * 1.7 + sd)
            fill(c, spline([(x - r, y + 8), (x - r * .8, y - r * .7), (x, y - r * 1.3), (x + r * .8, y - r * .6), (x + r, y + 8)], True), mix(tone, '#3a2440', .3))
            pen(c, spline([(x - r * .7, y - r * .75), (x, y - r * 1.28), (x + r * .7, y - r * .7)]), 4, lit_, (.3, .3), .9)


PAL_DAWN = mix_pal(PAL_DAY, PAL_GOLD, .45)


def risen(c, t, d, fr):
    T = on_twos(t)
    e = ss(0, d, t)
    sunx, suny = W / 2, 372
    z = lerp(1.12, 1.0, ss(0, 5, t))
    cam = lerp(150, 0, ss(0, 5.4, t))        # crane: sky first, then Him
    with at(c, W / 2, H / 2, z):
        c.translate(-W / 2, -H / 2 + cam * .5)
        set_paint(c, 'dawn', sunx - 6 * t, suny, .92, 0, ax=.5, ay=.66)
        burst_rays(c, sunx, suny, t, 30, '#fff0c0', .34, 60, 1900, 9, .5, 2, 10)
        flare(c, sunx, suny, .6, 1.1, '#ffe0a0', True)
        c.translate(0, cam * .5)
        hillscape(c, t)
        doves(c, t + 1, 9, 4, y0=330)
        # ground
        gy = 1000 + cam * .3
        g = np.concatenate([spline([(-100, gy + 10), (400, gy - 34), (960, gy - 54), (1500, gy - 32), (2050, gy + 14)]), A((2050, 1500), (-100, 1500))])
        fill(c, g, '#6a4a48')
        with clip(c, g):
            glow(c, W / 2, gy - 30, 900, '#ffd890', .55)
        grass(c, gy - 14, 330, 5, T, ('#8a6a4a', '#b8904e', '#5a4a48', '#e8c070'), (24, 70), 6, 16)
        s = lerp(.70, .84, e)
        fy = gy + 34 + 60 * e
        st = math.sin(T * 3.3)
        glow(c, W / 2, fy - 932 * s, 420, '#fff4d0', .55)

        def him(q):
            with at(q, W / 2 + 5 * math.sin(T * 1.65), fy - 5 * abs(st), s):
                figure(q, dict(arms='open', wind=92 + 26 * math.sin(T * 1.5), lift=70, hem=14, mfan=150, stern=.05, smile=.9, glow=.25, step=st, windx=150 + 50 * math.sin(T * 1.3), windy=-10, flow=1.1, breathe=1.5 * math.sin(t * 2), light=-1), PAL_DAWN, T, 3)

        im = cel(him, W, H + 260)
        paste(c, im, cf=skia.ColorFilters.Matrix([.93, 0, 0, 0, .01, 0, .88, 0, 0, .01, 0, 0, .90, 0, .025, 0, 0, 0, 1, 0]))
        rim(c, im, 6, 4, '#fff6d0', 1, 1.8)
        rim(c, im, -6, 4, '#fff6d0', 1, 1.8)
        rim(c, im, 0, 7, '#ffe0a0', .8, 2.4)

        def near(q):
            grass(q, 1130 + cam, 150, 19, T, ('#4a3440', '#7a5a48', '#a87a48'), (80, 210), 12, 26)
            for i, (x, sc) in enumerate(((140, 1.5), (260, 1.15), (370, .95), (1560, 1.0), (1680, 1.35), (1800, 1.6))):
                lily(q, x, 1120 + cam, sc, T, i * 1.7, ('#fff8ee', '#e0b0a8'), '#5a6a44')

        nr = cel(near, W, H + 160)
        paste(c, nr)
        rim(c, nr, 0, 5, '#fff0c0', .95, 1.6)
    petals(c, t + 3, 34, 11, (150, 46), (7, 16), .95)
    petals(c, t + 9, 7, 47, (260, 90), (30, 54), .8, blur=2.5)
    return dict(bloom=.42, th=.76, vig=.35, bars=0, flash=1 - ss(0, 1.1, t), flash_color='#fff8e4', rays=(sunx, suny - 30, .34, .9, .72), diff=.08)


def alive(c, t, d, fr):
    T = on_twos(t)
    set_paint(c, 'dawn', W / 2 + 330 - 10 * t, 560, 1.5, 0, blur=8, ax=.5, ay=.60)
    for i in range(22):                      # out-of-focus light
        x, y = hash1(i * 3.1) * W + 20 * math.sin(t + i), 300 + hash1(i * 5.3) * 800 - 26 * t
        r = 26 + 60 * hash1(i * 7.7)
        shade(c, skia.Path().addCircle(x, y, r), rad((x, y), r, [col('#fff0c0', .10), col('#fff0c0', .16), col('#fff6d8', .34), col('#fff0c0', 0)], [0, .8, .94, 1]), mode=SCREEN)
    glow(c, W / 2 + 330, 520, 900, '#fff0c0', .5, SCREEN)
    z = lerp(1.12, 1.24, ss(0, d, t))
    bl = 1.0
    for q in (1.05,):                        # one slow blink
        v = abs(T - q)
        bl = 0.0 if v < .05 else .5 if v < .10 else 1.0
    talk = .10 + .26 * abs(math.sin(T * 7.7)) * (.55 + .45 * math.sin(T * 3.3)) if .5 < t < 3.3 else 0

    def f(q):
        with at(q, W / 2 - 90, 530 + 4 * math.sin(t * 1.5), z, 1.6):
            bust(q, dict(open=.92 * bl, glow=.12, stern=0, sad=.12, smile=1, squint=.35, yaw=lerp(.20, .10, ss(0, 2, t)), pitch=.02, windx=-110 + 46 * math.sin(T * 1.4), windy=-26, gust=1.25, light=1, mouth=talk), PAL_DAWN, T, 3.5)

    im = cel(f)
    paste(c, im)
    rim(c, im, -11, 4, '#fff8dc', 1, 2.4)
    rim(c, im, 5, 4, '#ffd0a0', .7, 1.8)
    petals(c, t + 5, 20, 23, (-190, 60), (9, 20), .95)
    petals(c, t + 2, 5, 61, (-330, 100), (36, 60), .8, blur=3)
    return dict(bloom=.45, th=.74, vig=.4, bars=0, rays=(W / 2 + 330, 480, .30, .8, .72), diff=.10,
                sub=sub(t, .35, 3.9, 'I was dead, and behold, I am alive forevermore.', 'voice'))


# ----------------------------------------------------------------- the title
def title(c, t, d, fr):
    y = 210 * ease_out(clamp(t / d), 1.6)
    set_paint(c, 'dawn', W / 2, 860 + y, 1.14, 0, ax=.5, ay=.66)
    burst_rays(c, W / 2, 860 + y, t, 34, '#fff0c0', .38, 60, 2000, 15, .5, 2.4, 9)
    shade(c, None, lin((0, 0), (0, H), [col('#14306a', .55), col('#ff9a5a', .0)]), mode=MULT)
    doves(c, t + 2, 13, 9, y0=640, sp=150, s0=1.25)
    a = ss(.5, 1.5, t)
    # kanji: "resurrection", behind the lettering
    fk = font('ShipporiMincho-title', 560)
    for i, ch in enumerate('復活'):
        k = ss(.35 + .22 * i, 1.35 + .22 * i, t)
        x = W / 2 + (-330 if i == 0 else 330)
        with at(c, x, 590, lerp(1.18, 1.0, ease_out(k)) + .012 * t):
            text(c, ch, 0, 0, fk, '#fff6dc', .26 * k, blur=1.2)
            text(c, ch, 0, 0, fk, '#ffd070', .20 * k, blur=26, mode=PLUS)
    # lettering
    f = font('Cinzel-Bold', 176)
    s = 'HE IS RISEN'
    tr = lerp(26, 12, ease_out(clamp((t - .7) / 3)))
    w = text_w(s, f, tr)
    k = ss(.7, 1.5, t)
    with at(c, W / 2, 540, lerp(1.10, 1.0, ease_out(clamp((t - .7) / 1.1)))):
        text(c, s, 0, 8, f, '#5a1e10', .85 * k, tr, blur=16)
        text(c, s, 0, 0, f, '#4a160c', k, tr, stroke=15)
        text(c, s, 0, 0, f, '#ffe9b0', k, tr, stroke=5)
        text(c, s, 0, 0, f, '#ffffff', k, tr, shader=lin((0, -130), (0, 10), [col('#fffdf2'), col('#ffe08a'), col('#e0942e'), col('#fff0b0')], [0, .42, .58, 1]))
        g = (t - 1.6) / 1.5                  # a glint crosses the letters
        if 0 < g < 1:
            gx = lerp(-w / 2 - 200, w / 2 + 200, g)
            text(c, s, 0, 0, f, '#ffffff', 1, tr, shader=lin((gx - 130, -60), (gx + 130, 60), [col('#ffffff', 0), col('#ffffff', 1), col('#ffffff', 0)]))
            flare(c, gx, -62, .6 * math.sin(g * math.pi), .5, '#ffe0a0', False)
    ln = ease_out(clamp((t - 1.7) / 1.0))
    if ln > 0:
        for sg in (-1, 1):
            shade(c, A((W / 2 + sg * 34, 604), (W / 2 + sg * (34 + 520 * ln), 606), (W / 2 + sg * 34, 608)), lin((W / 2, 0), (W / 2 + sg * 560, 0), [col('#fff4d0'), col('#fff4d0', 0)]))
        with at(c, W / 2, 606, ln):
            fill(c, A((-3, -24), (3, -24), (3, -10), (13, -10), (13, -4), (3, -4), (3, 22), (-3, 22), (-3, -4), (-13, -4), (-13, -10), (-3, -10)), '#fff8e0')
    v = ss(2.3, 3.2, t)
    f2 = font('Cormorant-SemiBoldItalic', 66)
    text(c, '“Death is swallowed up in victory.”', W / 2, 706, f2, '#4a160c', .9 * v, 1, blur=10, stroke=12)
    text(c, '“Death is swallowed up in victory.”', W / 2, 706, f2, '#5a200e', .85 * v, 1, stroke=5)
    text(c, '“Death is swallowed up in victory.”', W / 2, 706, f2, '#fffaf0', v, 1)
    v = ss(2.9, 3.8, t)
    f3 = font('Cinzel-Bold', 34)
    text(c, '1 Corinthians 15:54', W / 2, 772, f3, '#4a160c', .9 * v, 4, blur=8, stroke=10)
    text(c, '1 Corinthians 15:54', W / 2, 772, f3, '#5a200e', .85 * v, 4, stroke=4.5)
    text(c, '1 Corinthians 15:54', W / 2, 772, f3, '#ffeec8', v, 4)
    petals(c, t + 1, 40, 31, (120, 50), (8, 18), .95)
    petals(c, t + 4, 6, 77, (230, 90), (34, 58), .75, blur=3)
    return dict(bloom=.42, th=.78, vig=.45, bars=0, flash=1 - ss(0, .5, t), flash_color='#fff8e4', rays=(W / 2, 860 + y, .28, .9, .74), diff=.06, black=ss(d - 1.5, d - .15, t))
