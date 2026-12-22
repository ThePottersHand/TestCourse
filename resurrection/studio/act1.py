"""ACT I - Golgotha, the sealed tomb, the descent, Death enthroned, the eyes open."""
from ink import *
from fx import *
import sets
from cast_jesus import *
from cast_death import *

BAR = 64 / 24          # one bar at 90 bpm = 64 frames


def sub(t, a, b, s, who):
    return (s, who, ss(a, a + .35, t) * (1 - ss(b - .35, b, t)))


def set_paint(c, name, cx, cy, s, r=0.0, alpha=1.0, ax=.5, ay=.5, cf=None, blur=0):
    """place a background with its (ax, ay) anchor at (cx, cy)"""
    im = sets.load(name)
    with at(c, cx, cy, s, r):
        paste(c, im, -im.width() * ax, -im.height() * ay, alpha, cf=cf, blur=blur)


def mist(c, name, t, vx, y, s, color, a, mode=None, vy=0):
    """drifting fog; the plate repeats every width-260 pixels (the rest is its cross-fade)"""
    im = sets.load(name)
    pw, ph = im.width() - 260, im.height()
    w = pw * s
    x = -((t * vx) % w)
    p = skia.Paint(ColorFilter=tint(color))
    p.setAlphaf(clamp(a))
    if mode is not None:
        p.setBlendMode(mode)
    for k in range(-1, int(W / w) + 3):
        c.drawImageRect(im, skia.Rect.MakeWH(pw, ph), skia.Rect.MakeXYWH(x + k * w, y + vy * t, w + .5, ph * s), skia.SamplingOptions(skia.FilterMode.kLinear), p, skia.Canvas.SrcRectConstraint.kFast_SrcRectConstraint)


# ------------------------------------------------------------------ Golgotha
def crucified(c, s, color):
    """figure at rest on the cross, silhouette only"""
    for sg in (-1, 1):
        arm = spline([(sg * 12, 8), (sg * 60, -14), (sg * 118, -34)])
        pen(c, arm, 17 * s, color, (0, .25), lo=.6)
        fill(c, skia.Path().addCircle(sg * 122, -36, 7), color)
    fill(c, spline([(-24, 4), (0, -2), (24, 4), (21, 44), (15, 84), (19, 104), (15, 170), (10, 236), (-6, 238), (-10, 170), (-19, 104), (-15, 84), (-21, 44)], True), color)
    fill(c, spline([(-21, 92), (0, 86), (21, 92), (25, 134), (8, 142), (-22, 130)], True), color)
    fill(c, spline([(8, -30), (19, -20), (19, -4), (9, 10), (-3, 4), (-6, -14), (-1, -27)], True), color)
    pen(c, spline([(0, -22), (-6, 0), (-5, 22)]), 9, color, (.1, .6))
    pen(c, spline([(16, -18), (20, 4), (15, 26)]), 8, color, (.1, .6))


def cross(c, h, color, body=True, w=20, rimc=None):
    y = -h
    fill(c, A((-w / 2, 0), (-w / 2 + 1, y), (w / 2, y - 4), (w / 2 + 1, 0)), color)
    b = h * .33
    fill(c, A((-b, y + h * .20), (b, y + h * .185), (b, y + h * .185 + w), (-b, y + h * .20 + w)), color)
    if body:
        fill(c, A((-15, y - 15), (15, y - 16), (15, y + 1), (-15, y + 2)), color)
        with at(c, 0, y + h * .235, h / 430 * .98):
            crucified(c, 1, color)


def mourner(c, k, t, color):
    """veiled women and a disciple, in silhouette"""
    s = 1.6 * math.sin(t * 1.4 + k)
    if k % 2:                                # kneeling, face in hands
        fill(c, spline([(-34, 0), (-36, -16), (-26, -34), (-22, -54), (-12 + s, -68), (2 + s, -66), (10, -52), (13, -36), (30, -28), (38, -10), (40, 0)], True), color)
        fill(c, spline([(-10 + s, -66), (-9 + s, -82), (2 + s, -92), (14 + s, -88), (19 + s, -76), (15 + s, -66), (5 + s, -62)], True), color)
        pen(c, spline([(4, -50), (22 + s, -52), (17 + s, -72)]), 8, color, (0, .3), lo=.6)
        fill(c, spline([(-8 + s, -80), (-20, -60), (-32, -30), (-46, -2), (-20, -2)], True), color)
    else:                                    # standing, head bowed
        fill(c, spline([(-9, -92), (-17, -84), (-20, -58), (-18, -30), (-25, 0), (24, 0), (18, -34), (17, -62), (15, -84), (7, -92)], True), color)
        fill(c, spline([(-9 + s, -92), (-10 + s, -108), (-1 + s, -118), (10 + s, -114), (14 + s, -102), (10 + s, -92), (0, -88)], True), color)
        fill(c, spline([(-10 + s, -108), (-16, -88), (-26, -60), (-34, -26), (-22, -30)], True), color)
        pen(c, spline([(13, -76), (22, -60), (12 + s, -82), (11 + s, -94)]), 7, color, (.1, .3), lo=.6)


def golgotha(c, t, d, fr):
    z = 1 + .16 * ss(0, d, t) + .02 * t / d
    L = 0.0                                  # lightning envelope
    for t0, k in ((3.30, 1.0), (3.52, .7), (3.86, .35), (6.55, .6)):
        if t >= t0:
            L = max(L, k * math.exp(-(t - t0) * 7))
    cx, cy = W / 2, 430
    with at(c, cx, cy, z):
        c.translate(-cx, -cy)
        set_paint(c, 'storm', cx, cy, 1.12, t * .55, ax=.5, ay=.40)
        mist(c, 'smoke', t, 60, 120, 1.25, '#1a0d1c', .55)
        if L > .02:
            shade(c, None, lin((0, 0), (0, H), [col('#ffc9a0', .42 * L), col('#ff8a60', .08 * L)]), mode=SCREEN)
            if t < 4.4:
                bolt(c, (1340, -80), (1190, 640), 5 + int(t * 8), 9, '#fff3e0', '#ffb070', min(1, L * 1.6))
                bolt(c, (420, -80), (560, 560), 15 + int(t * 8), 6, '#fff3e0', '#ffb070', min(1, L * 1.2))
        # far ridge
        far = spline([(-200, 800), (120, 730), (380, 762), (620, 716), (960, 744), (1300, 706), (1580, 756), (1840, 720), (2120, 790)])
        fill(c, np.concatenate([far, A((2200, 1300), (-300, 1300))]), '#3a1622')
        pen(c, far, 4, '#c0563a', (.2, .2), .8)
        mist(c, 'smoke2', t, 34, 520, .9, '#a8452f', .30)
        # Calvary
        ink_ = mix('#0b0610', '#2a1018', L * .5)
        hill = spline([(-260, 1010), (120, 960), (430, 872), (650, 804), (820, 778), (960, 770), (1110, 780), (1290, 812), (1520, 884), (1800, 966), (2200, 1010)])

        def fg(k):
            for x, y, h, r in ((560, 846, 300, -2.5), (1362, 846, 300, 2.5)):
                with at(k, x, y, 1, r):
                    cross(k, h, ink_, True, 15)
            with at(k, 960, 792, 1):
                cross(k, 452, ink_, True, 21)
            for i, (x, y, s) in enumerate(((848, 792, .92), (800, 800, .82), (1078, 792, .95), (1132, 802, .8))):
                with at(k, x, y, s, 0, 1 if x < 960 else -1):
                    mourner(k, i, t, ink_)
            fill(k, np.concatenate([hill, A((2300, 1400), (-300, 1400))]), ink_)
            for i in range(210):             # wind-blown grass on the ridge line
                f = hash1(i * 1.31)
                j = int(f * (len(hill) - 1))
                x, y = hill[j] + [hash1(i) * 10, 4]
                gh = 10 + 26 * hash1(i * 2.7)
                lean = 10 + 7 * math.sin(t * 5 + x * .012)
                pen(k, spline([(x, y + 6), (x + lean * .3, y - gh * .6), (x + lean, y - gh)]), 3.4, ink_, (0, .9))

        cel_ = cel(fg)
        paste(c, cel_)
        rim(c, cel_, 0, 5, '#ff8a4a', .85, 1.2)
        rim(c, cel_, 0, 2, '#ffe0a8', .8, .6)
        if L > .05:
            rim(c, cel_, -5, 4, '#fff6e8', L, .8)
        fill(c, spline([(-100, 1000), (500, 930), (960, 890), (1450, 940), (2050, 1010), (2050, 1300), (-100, 1300)], True), '#050308', .75, blur=26)
    mist(c, 'smoke', t, -90, 640, 1.1, '#4a1a24', .34)
    rain(c, t, 200, 3, .52, 14, 110, '#ffd0b4')
    return dict(rays=(cx, cy - 6, .62, .9, .50), bloom=.75, vig=.7, bars=1, flash=.30 * L ** 2, flash_color='#ffe2c4', black=1 - ss(0, 1.6, t) + ss(d - .25, d, t),
                sub=sub(t, 4.7, 7.6, '“It is finished.”', 'voice'), wash=((0, 0), (0, H), '#40103a', .22, '#ff7a3a', .10, SCREEN))


# ------------------------------------------------------------ the sealed tomb
def shroud(c, light):
    """the body, wrapped in linen, on the bench"""
    pal = [mix('#2a2436', '#cdb79a', light), mix('#120e1c', '#6e5560', light), mix('#0a0812', '#352838', light), mix('#40384c', '#fff0cc', light)]
    b = spline([(-560, 0), (-580, -52), (-566, -104), (-520, -132), (-470, -120), (-442, -86), (-400, -98), (-300, -138), (-180, -146), (-60, -124), (80, -104), (240, -96), (390, -92), (480, -116), (530, -138), (556, -110), (562, -40), (560, 0)], True)
    fill(c, b, pal[0])
    with clip(c, b):
        fill(c, spline([(-600, 20), (-560, -40), (-470, -52), (-420, -30), (-300, -56), (-120, -62), (80, -46), (300, -42), (480, -50), (580, -30), (580, 40)], True), pal[1])
        for k in range(13):                  # wound bands, uneven and slanting
            x = -500 + 82 * k + 26 * hash1(k * 3.1)
            sl = 34 + 30 * hash1(k * 5.3)
            q = spline([(x - sl, -160), (x - 6, -96), (x + sl * .5, -40), (x + sl * .7, 10)])
            pen(c, q, 7, pal[1], (.25, .1), .85)
            pen(c, q + [7, 0], 5, pal[3], (.2, .6), .55 * light + .1)
        for k in range(9):
            x = -420 + 104 * k
            pen(c, spline([(x, -70 - 30 * hash1(k)), (x + 60, -56), (x + 130, -66 - 12 * hash1(k * 2))]), 6, pal[1], (.5, .6), .7)
        pen(c, spline([(-270, -140), (-190, -100), (-90, -96), (-10, -124)]), 34, pal[0], (.2, .2))
        pen(c, spline([(-270, -128), (-190, -86), (-90, -82), (-10, -110)]), 5, pal[2], (.2, .2))
    outline(c, b, 4.5, '#07050c')


def tomb_seal(c, t, d, fr):
    roll = ease_in(clamp((t - .9) / 3.0), 1.7)
    if t > 3.9:
        roll = 1.0
    shake = 14 * math.exp(-(t - 3.9) * 6) if t > 3.9 else 3.2 * ss(.9, 2.2, t)
    ox, oy, R = 1190, 440, 300
    sx = lerp(ox - 640, ox + 2, roll)
    dist = abs(sx - ox)
    open_ = clamp(dist / 640) ** .8          # how much light still comes in
    z = 1.05 + .06 * t / d
    with at(c, W / 2 + shake * math.sin(t * 71), H / 2 + shake * math.cos(t * 57), z):
        c.translate(-W / 2, -H / 2)
        set_paint(c, 'cave', W / 2, H / 2, 1.0, cf=skia.ColorFilters.Blend(col(mix('#08060e', '#e0a070', open_ * .55)), skia.BlendMode.kModulate))
        fill(c, A((0, 0), (0, 0)), '#000000')
        hole = skia.Path().addCircle(ox, oy, R)
        glow(c, ox, oy, 900, '#ff9a5a', .5 * open_, SCREEN)
        with clip(c, hole):
            set_paint(c, 'storm', ox - 40, oy + 60, .62, 0, ax=.5, ay=.62)
            shade(c, None, lin((0, oy - R), (0, oy + R), [col('#ffd9a0', .25), col('#ffb070', .75)]), mode=SCREEN)
            ridge = spline([(ox - 340, oy + 150), (ox - 120, oy + 120), (ox + 60, oy + 140), (ox + 340, oy + 110)])
            fill(c, np.concatenate([ridge, A((ox + 400, oy + 400), (ox - 400, oy + 400))]), '#5a2830')
            for k, x in enumerate((-60, -8, 8, 60)):
                with at(c, ox + x * .5 + 60, oy + 128, .22):
                    cross(c, 420, '#2a0f18', False, 26) if k == 1 else None
            with at(c, ox - 92, oy + 178, .30):
                cross(c, 420, '#3a1520', False, 26)
            for k, (x, s) in enumerate(((40, 1.7), (92, 1.45), (-150, 1.5))):
                with at(c, ox + x, oy + 262, s, 0, -1 if x > 0 else 1):
                    mourner(c, k * 2, t, '#241019')
            # the stone, rolling in its channel
            with at(c, sx, oy + 4, .98, math.degrees((sx - ox) / 330)):
                paste(c, sets.load('stone_dark'), -330, -330)
            shade(c, skia.Path().addCircle(sx, oy + 4, 322), rad((sx, oy), 330, [col('#000000', .25), col('#000000', .1), col('#ff9a5a', .30 * open_)], [0, .8, 1]))
            shade(c, None, rad((ox, oy), R, [col('#000000', 0), col('#000000', 0), col('#1a0a10', .8)], [0, .86, 1]))
        outline(c, hole, 26, '#0a070f')
        outline(c, skia.Path().addCircle(ox, oy, R + 14), 5, mix('#1a1420', '#ffb478', open_), alpha=.8)
        # the shaft of daylight on the bench
        if open_ > .01:
            q = lerp(0, 1, open_)
            shaft(c, ox + (1 - q) * 210, oy, -52, 250 * q + 6, 460 * q + 10, 1500, '#ffb878', .62 * q, 30)
            for i in range(60):
                h1, h2 = hash1(i * 1.7), hash1(i * 2.9)
                x, y = 260 + 900 * h1 + 26 * math.sin(t * .8 + i), 380 + 520 * h2 + 18 * math.sin(t * .6 + i * 2)
                glow(c, x, y, 5 + 7 * hash1(i * 4.1), '#ffd9a8', .7 * q * (.5 + .5 * math.sin(t * 2 + i)))

        def bench(k):
            slab = spline([(20, 806, 1), (1370, 806, 1), (1440, 862, 1), (1410, 1200, 1), (-60, 1200, 1), (-40, 862, 1)], True)
            fill(k, slab, mix('#0c0912', '#6e4c4a', open_ * .8))
            fill(k, A((20, 806), (1370, 806), (1440, 862), (-40, 862)), mix('#15101d', '#c08a68', open_ * .9))
            outline(k, slab, 4, '#07050c')
            pen(k, A((-40, 862), (1440, 862)), 4, '#07050c', (0, 0))
            with at(k, 700, 832, 1.0):
                shroud(k, open_ * .95)
            cloth = mix('#2a2436', '#cdb79a', open_ * .95)
            fall = spline([(1010, 828), (1140, 834), (1176, 862), (1186, 960), (1160, 1030), (1130, 1010), (1098, 1046), (1066, 1012), (1030, 1034), (1016, 940), (990, 862)], True)
            fill(k, fall, cloth)
            with clip(k, fall):
                for q in range(5):
                    pen(k, spline([(1020 + 36 * q, 830), (1026 + 36 * q, 930), (1018 + 38 * q, 1050)]), 13, mix('#120e1c', '#6e5560', open_ * .95), (.4, .05), .9)
            outline(k, fall, 4, '#07050c')

        b = cel(bench)
        paste(c, b)
        rim(c, b, -4, 6, '#ffc890', .9 * open_, 1)
    dark = ss(3.86, 3.95, t)
    crack = .0
    return dict(bloom=.7, vig=.8, bars=1, black=max(1 - ss(0, .3, t), dark * .93 * ss(3.86, 4.0, t), ss(d - .7, d - .2, t)), rays=(ox, oy, .5 * open_, .8, .55),
                flash=.0, wash=((0, 0), (0, H), '#1a1030', .2, '#ff8a4a', .08 * open_, SCREEN))


# ---------------------------------------------------------------- the descent
def abyss_bg(c, t, y):
    shade(c, None, lin((0, -y), (0, H * 1.6 - y), [col('#2b6a78'), col('#123348'), col('#0a1428'), col('#05050f')], [0, .3, .65, 1]))
    set_paint(c, 'hades', W / 2, H / 2 - y * .30 + 330, 1.05, alpha=.55)
    mist(c, 'smoke', t, 40, -200 - y * .5, 1.5, '#2f7f8c', .34, SCREEN)


def descent(c, t, d, fr):
    y = 760 * t / d
    abyss_bg(c, t, y)
    for k, (x, a, w1) in enumerate(((760, 4, 190), (1000, -2, 260), (1240, -8, 150))):
        shaft(c, x, -260, a, 60, w1, 1500, '#ffe2a8', (.40 - .06 * k) * (1 - .55 * t / d) * (.85 + .15 * math.sin(t * 1.7 + k)), 34)
    for k, (x, sp, s, bl) in enumerate(((180, 250, .8, 3), (1660, 330, 1.0, 2))):
        yy = 1500 - t * sp
        a = np.array([(x + 30 * math.sin(i * .5 + t), -300 + i * 60 + (-t * sp) % 60) for i in range(32)])
        with layer(c, .75, bl):
            chain(c, a, s, ('#24485a', '#0e2233', '#4c8c9a', '#040a12'))
    T = on_twos(t)
    zz = lerp(.66, .76, ss(0, d, t))
    fy = lerp(500, 590, ss(0, d, t)) + 12 * math.sin(t * 1.1)

    def him(k):
        with at(k, W / 2, fy, zz, -9 + 5 * math.sin(t * .6)):
            k.translate(0, 470)
            figure(k, dict(arms='fall', wind=-26 + 18 * math.sin(T * .9), lift=600, hem=110, open=0, stern=.05, sad=.5, point=1, flow=1.25, gust=1.4, windy=-560, windx=40, tilt=8, yaw=.12, pitch=.12, light=-1),
                   mix_pal(PAL_DARK, PAL_DAY, .22), T, 3)

    im = cel(him)
    glow(c, W / 2, fy - 60, 620, '#ffcf80', .30)
    paste(c, im)
    rim(c, im, 1, 8, '#ffe6b0', .95, 1.6)
    rim(c, im, -6, 3, '#6fd6dc', .55, 1.4)
    embers(c, t, 70, 5, (500, 100, 1420, 1300), (0, -240), (1.2, 4), '#ffd58a', .8, 2.4)
    embers(c, t, 60, 25, (0, 0, W, 1300), (0, -420), (1, 3), '#7fe0e0', .5, 2.2)
    # hands of the dead, reaching
    up = ss(3.0, 6.2, t)
    if up > 0:
        def hands(k):
            for i in range(15):
                x = 60 + i * 130 + 40 * hash1(i)
                hgt = (150 + 210 * hash1(i * 3.3)) * (1 - .55 * math.exp(-((x - 960) / 330) ** 2))
                hy = H + 260 - up * (hgt + 190) + 14 * math.sin(t * 1.4 + i)
                an = (960 - x) * .018 + 7 * math.sin(t * 1.1 + i * 1.7)
                with at(k, x, hy, .62 + .3 * hash1(i * 5), an):
                    pen(k, spline([(0, 40), (10, 260), (-10, 620)]), 104, '#071019', (0, 0), lo=1)
                    hand(k, {q: '#0a1622' for q in ('skin', 'skin_sh', 'skin_hi', 'skin_dp', 'line')}, 4, 1.1, .1, 0, 1 if i % 2 else -1)
        hi = cel(hands)
        paste(c, hi)
        rim(c, hi, 0, 7, '#58b8c4', .9, 1.4)
    mist(c, 'smoke2', t, -70, 700, 1.0, '#0a1a28', .7)
    return dict(bloom=.7, vig=.75, bars=1, rays=(W / 2, -160, .55, 1.0, .5), black=max(1 - ss(0, .7, t), ss(d - .3, d, t)),
                sub=sub(t, 1.1, 5.4, 'He went down into the realm of the dead.', 'narr'))


# ---------------------------------------------------------- Death enthroned
def throne_room(c, t, d, fr):
    k = ss(1.1, 4.3, t)
    z = lerp(2.5, 1.0, k) * (1 + .04 * ss(4.3, d, t))
    fy = lerp(842, 540, k)                   # where the lens looks
    wake = ss(4.1, 4.5, t)
    L = max([a * math.exp(-(t - q) * 6) if t > q else 0 for q, a in ((.35, .45), (2.6, .4), (4.22, 1.0), (4.42, .6))])
    sh = 9 * math.exp(-(t - 4.2) * 3) if t > 4.2 else 0
    T, T2 = on_twos(t, 3), on_twos(t)
    with at(c, W / 2 + sh * math.sin(t * 60), H / 2 + sh * math.cos(t * 47), z):
        c.translate(-W / 2, -fy)
        set_paint(c, 'hades', W / 2, 520, 1.0 + .10 * (1 - k))
        mist(c, 'smoke', t, 50, 60, 1.2, '#3f98a0', .34, SCREEN)
        if L > .03:
            bolt(c, (240, -60), (430, 760), 40 + int(t * 9), 6, '#e8ffff', '#5ad0dc', min(1, L * 1.4))
            bolt(c, (1700, -60), (1500, 800), 60 + int(t * 9), 6, '#e8ffff', '#5ad0dc', min(1, L * 1.4))
            shade(c, None, lin((0, 0), (0, H), [col('#a8f4f4', .35 * L), col('#2a8090', .1 * L)]), mode=SCREEN)

        def dth(q):
            with at(q, W / 2, 648 + 5 * math.sin(t * 1.1), .56):
                death_full(q, dict(R=((-640, 210), (-600, -260)), L=((670, 330), (590, 760)), scythe=(-620, -640, -5, 1.12, 1), jaw=.05 + .25 * wake * abs(math.sin(T2 * 7)) * (t > 4.7), eye=wake, hrR=4, light=1, headtilt=2 * math.sin(t * .7)), PAL_DEATH, T, 6)

        im = cel(dth, W, H + 300)
        paste(c, im, cf=skia.ColorFilters.Matrix([.70, 0, 0, 0, .0, 0, .74, 0, 0, .012, 0, 0, .82, 0, .03, 0, 0, 0, 1, 0]))
        rim(c, im, 6, 5, '#66d8dc', .85, 1.6)
        rim(c, im, -4, 3, '#2f8f9c', .8, 1.4)
        if L > .03:
            rim(c, im, 9, 7, '#eaffff', L, 1.2)
        if wake > 0:
            for sg in (-1, 1):
                flare(c, W / 2 + sg * 48, 516, .5 * wake * (.8 + .2 * math.sin(t * 13)), .34, '#ff4a34', False, 1.2)
        mist(c, 'smoke2', t, 60, 380, .95, '#17586a', .8)
        g = sets.load('hades_rock')
        floor_ = np.concatenate([spline([(-100, 912), (400, 896), (960, 884), (1500, 898), (2050, 916)]), A((2050, 1400), (-100, 1400))])
        with clip(c, floor_):
            paste(c, g, -150, 860, cf=skia.ColorFilters.Blend(col('#6f98a8'), skia.BlendMode.kModulate))
            shade(c, None, lin((0, 884), (0, 1030), [col('#04060e', 0), col('#04060e', .9)]))
            glow(c, 960, 912, 330, '#ffc060', .7)
        glow(c, 960, 830, 250, '#ffc868', .55 + .06 * math.sin(t * 3))
        if z > 1.5:                          # draw Him at the size He is seen
            q = z
        else:
            q = 1.5

        def him(p):
            with at(p, W / 2, 900, .178 * q):
                figure(p, dict(arms='rest', wind=70 + 24 * math.sin(T2 * 1.3), lift=60, stern=.4, windx=260, light=-1), mix_pal(PAL_DARK, PAL_DAY, .35), T2, 6)

        hm = cel(him, W, 1000)
        with at(c, 960, 922, 1 / q):
            c.translate(-W / 2, -900)
            paste(c, hm)
            rim(c, hm, 0, 3, '#ffe2a0', .9, 1)
            rim(c, hm, 3, 0, '#ffc060', .8, 1)
        embers(c, t, 46, 8, (800, 640, 1120, 940), (0, -70), (.8, 2.2), '#ffcf7a', .9, 2.6)
        mist(c, 'smoke', t, -60, 640, .62, '#0c2a3a', .8)
    embers(c, t, 40, 31, (0, 0, W, H), (20, -60), (1, 3), '#8af0ea', .5, 4)
    return dict(bloom=.75, vig=.75, bars=1, black=1 - ss(0, .4, t), flash=.30 * L ** 2, flash_color='#d8ffff', ca=5 * L,
                sub=sub(t, 4.6, d - .05, 'All who enter here are mine.', 'death'), rays=(W / 2, 540 + (640 - fy) * z, .35, .7, .5))


def death_closeup(c, t, d, fr):
    T = on_twos(t)
    z = lerp(1.12, 1.30, ss(0, d, t)) if t < d - .5 else lerp(1.30, 1.75, ease_in((t - d + .5) / .5))
    talk = .22 + .55 * abs(math.sin(T * 7.3)) * (.6 + .4 * math.sin(T * 3.1)) if .5 < t < 2.7 else .12
    if t > d - .55:
        talk = 1.0
    sh = 8 * ss(d - .55, d - .4, t)
    set_paint(c, 'hades', W / 2, H / 2, 1.5, 3, blur=9, cf=skia.ColorFilters.Blend(col('#a07a98'), skia.BlendMode.kModulate))
    glow(c, W / 2, 380, 1100, '#8a1a2a', .5, SCREEN)
    mist(c, 'smoke', t, 90, -80, 1.4, '#6a1f34', .5, SCREEN)

    def f(q):
        with at(q, W / 2 + 26 + sh * math.sin(t * 90), 585 + sh * math.cos(t * 77), z, -5 + 1.5 * math.sin(t * .8)):
            death_head(q, dict(jaw=talk, eye=1 + .3 * math.sin(t * 17) * .5, light=1, yaw=-.12 + .1 * math.sin(t * .5)), PAL_DEATH, T, 4)

    im = cel(f)
    paste(c, im)
    rim(c, im, 9, 5, '#74e6e6', .8, 2)
    rim(c, im, -8, 4, '#ff4a3a', .55, 2)
    mist(c, 'smoke2', t, -140, 560, 1.1, '#1a0a18', .85)
    embers(c, t, 70, 12, (0, 200, W, H + 100), (40, -170), (1.4, 4.4), '#ff5a3a', .9, 2.6)
    return dict(bloom=.8, vig=.8, bars=1, ca=2 + 6 * ss(d - .5, d, t), flash=(1 - ss(0, .12, t)) * .6, flash_color='#ff5a40',
                sub=sub(t, .3, 3.3, 'No one walks out.', 'death'))


# ----------------------------------------------------------- the eyes open
def eyes_open(c, t, d, fr):
    T = on_twos(t)
    t0 = 2.55
    op = ease_out((T - t0) / .30, 2) if T > t0 else 0.0
    g = ss(t0 + .1, t0 + 1.0, t)
    pal = mix_pal(PAL_DARK, PAL_GOLD, .62 * g)
    close = t > 4.95
    shade(c, None, lin((0, 0), (0, H), [col(mix('#0d1a30', '#5a2a1c', g * .8)), col(mix('#05060f', '#2a0f14', g * .8))]))
    set_paint(c, 'hades', W / 2 - t * 6, H / 2, 1.5, -4, .40 * (1 - .5 * g), blur=12)
    if close:                                # letterboxed cut-in on the eyes
        u = t - 4.95
        z = lerp(3.05, 3.35, u / (d - 4.95))
        speed_lines(c, W / 2, H / 2, t, 80, '#ffb860', .30, 560, 30)
        with at(c, W / 2 - 40, H / 2 + 10, z, -3):
            head(c, dict(open=1, glow=1, stern=.95, squint=.25, yaw=-.10, light=-1, windx=60, gust=.8, back=False, neck=False), pal, T, 3.0)
        for sg in (-1, 1):
            flare(c, W / 2 - 58 + sg * 100 * z, H / 2 + 10 + 26 * -sg * .5, .50 + .1 * math.sin(t * 20), .62, '#ffc05a', sg < 0, 1.4)
        embers(c, t, 60, 9, (0, 0, W, H), (0, -260), (2, 5), '#ffcf7a', 1, 1.6)
        return dict(bloom=.9, vig=.7, bars=lerp(1.0, 2.05, ease_out(u / .22)), flash=(1 - ss(0, .14, u)) * .8, flash_color='#fff0c8', ca=3)
    z = lerp(1.04, 1.20, ss(0, 4.9, t))
    glow(c, W / 2, 480, 1000, '#ffb050', .12 + .5 * g, SCREEN)
    if g > 0:
        burst_rays(c, W / 2, 470, t, 26, '#ffcf80', .34 * g, 200, 1500, 2, .5, 5, 9)
    mist(c, 'smoke', t, 50, 0, 1.3, mix('#2a5a70', '#c07840', g), .30, SCREEN)

    def f(q):
        with at(q, W / 2 - 20, 500 + 5 * math.sin(t * 1.3), z, lerp(5, 0, ss(t0 - .5, t0 + .4, T))):
            bust(q, dict(open=op, glow=g, stern=lerp(.1, .8, ss(t0, t0 + .5, T)), sad=.4 * (1 - op), pitch=lerp(.17, -.02, ss(t0 - .6, t0 + .4, T)), yaw=lerp(-.16, -.05, ss(1, 4, t)),
                         windx=30 + 46 * math.sin(T * .7) + 70 * g, windy=-60 - 150 * g, gust=1.15 + .5 * g, light=-1, mouth=.32 * abs(math.sin(T * 8.4)) if 3.0 < t < 4.6 else 0), pal, T, 3.6)

    im = cel(f)
    paste(c, im)
    rim(c, im, 7, 5, mix('#5ac8d4', '#ffd48a', g), .85, 2)
    rim(c, im, -8, 3, mix('#2a7a90', '#fff0c0', g), .6 + .4 * g, 2)
    if g > 0:
        for sg in (-1, 1):
            flare(c, W / 2 - 24 + sg * 103 * z, 505, .42 * math.sin(clamp((t - t0) / 1.3) * math.pi) + .12 * g, .40, '#ffc860', False)
    embers(c, t, 80, 4, (0, 100, W, H + 100), (0, -100 - 130 * g), (1.4, 5), mix('#7fe0e0', '#ffc864', g), .85, 3)
    return dict(bloom=.6 + .25 * g, vig=.75, bars=1, flash=.2 * math.exp(-(t - t0 - .16) * 8) if t > t0 + .16 else 0, flash_color='#ffe8b0', black=1 - ss(0, .35, t),
                sub=sub(t, 2.95, 4.95, 'I am the resurrection and the life.', 'voice'))
