"""Death: crowned, hooded, and carrying the scythe that is about to break."""
import math
import numpy as np
import skia
from ink import *

PAL_DEATH = dict(bone='#9fa8b8', bone_sh='#4d5570', bone_dp='#22253c', bone_hi='#e2ecf2', line='#06050d',
                 cloak='#1d1930', cloak_sh='#0d0a18', cloak_hi='#453d6b', cloak_mid='#2b2547', void='#050409',
                 eye='#ff3a2a', eye_hi='#ffd0a0', metal='#7d8aa4', metal_sh='#323a55', metal_hi='#e8f6ff', wood='#2a2030', wood_hi='#5a4a63', crown='#5a6076', crown_sh='#252941', crown_hi='#b8c6da')
PAL_DEATH_LIT = dict(bone='#e8cfa8', bone_sh='#8f5f4c', bone_dp='#3c1d24', bone_hi='#fff6d8', line='#12060c',
                     cloak='#3a2436', cloak_sh='#1a0e1c', cloak_hi='#a8694a', cloak_mid='#54344a', void='#10060c',
                     eye='#ff3a2a', eye_hi='#ffe0b0', metal='#c9b9a6', metal_sh='#6b4a4a', metal_hi='#fffbe6', wood='#3a2430', wood_hi='#a06a50', crown='#a08870', crown_sh='#4b3036', crown_hi='#fff0c0')


def both(pts):
    a = spline(pts)
    return np.concatenate([a, mirror(a)])


def skull(c, P, pal, t=0.0, lw=3.6):
    """Origin between the sockets, about 700 units tall. P: jaw, eye, crack, yaw, fear."""
    P = dict(dict(jaw=.15, eye=1.0, crack=0.0, yaw=0.0, fear=0.0, light=1), **P)
    j = P['jaw'] * 95
    ln, Lx = pal['line'], P['light']
    Y = P['yaw']
    d = lambda a, z: np.asarray(a, float) * [1 - abs(Y) * .12, 1] + [z * Y, 0]
    # jaw
    jaw = both([(0, 372 + j), (62, 366 + j), (112, 322 + j), (142, 236 + j * .8), (162, 120 + j * .3), (138, 110), (112, 190 + j * .6), (92, 236 + j), (0, 250 + j)])
    fill(c, d(jaw, 30), pal['bone'])
    with clip(c, d(jaw, 30)):
        fill(c, d(spline([(-Lx * 20, 220), (-Lx * 60, 300 + j), (-Lx * 20, 400 + j), (-Lx * 240, 400 + j), (-Lx * 240, 60)], True), 30), pal['bone_sh'])
        for sg in (-1, 1):
            fill(c, d(spline([(sg * 118, 130), (sg * 126, 220 + j * .7), (sg * 92, 300 + j), (sg * 108, 200 + j * .6)], True), 30), pal['bone_dp'], .75)
        fill(c, d(spline([(-46, 318 + j), (0, 306 + j), (46, 318 + j), (0, 340 + j)], True), 30), pal['bone_sh'], .9)
        for x in (-30, 26):
            pen(c, d(spline([(x, 370 + j), (x + 6, 336 + j), (x - 3, 312 + j)]), 30), lw * .8, pal['bone_dp'], (.1, .7))
    outline(c, d(jaw, 30), lw * 1.1, ln)
    # dark of the mouth
    mo = spline([(-112, 176), (0, 196), (112, 176), (98, 250 + j), (0, 262 + j), (-98, 250 + j)], True)
    fill(c, d(mo, 34), pal['void'])
    if P['jaw'] > .25:
        glow(c, 0 + 34 * Y, 216 + j * .6, 120, pal['eye'], .35 * P['eye'])
    # lower teeth
    for k in range(9):
        x = (k - 4) * 20.5
        q = spline([(x - 9, 262 + j - abs(k - 4) * 3), (x - 8, 226 + j - abs(k - 4) * 3), (x + 8, 226 + j - abs(k - 4) * 3), (x + 9, 262 + j - abs(k - 4) * 3)], True)
        fill(c, d(q, 34), pal['bone_sh'] if x * -Lx > 10 else pal['bone'])
        outline(c, d(q, 34), lw * .7, ln)
    # cranium with cheekbones
    cr = both([(0, -300), (100, -286), (190, -222), (226, -120), (216, -30), (222, 18), (214, 70), (172, 112), (136, 128), (120, 172), (104, 200), (40, 208), (0, 206)])
    CR = d(cr, 0)
    fill(c, CR, pal['bone'])
    with clip(c, CR):
        s = -Lx
        fill(c, d(spline([(s * 60, -310), (s * 128, -200), (s * 140, -110), (s * 100, -60), (s * 160, 40), (s * 90, 110), (s * 80, 220), (s * 260, 230), (s * 260, -310)], True), 0), pal['bone_sh'])
        for sg in (-1, 1):          # temple hollows, under-cheek hollows
            fill(c, d(spline([(sg * 196, -150), (sg * 178, -90), (sg * 190, -40), (sg * 230, -30), (sg * 236, -140)], True), 0), pal['bone_dp'], .8)
            fill(c, d(spline([(sg * 214, 62), (sg * 160, 92), (sg * 118, 112), (sg * 96, 170), (sg * 108, 206), (sg * 134, 150), (sg * 190, 120)], True), 8), pal['bone_dp'], .85)
            fill(c, d(spline([(sg * 70, 78), (sg * 130, 88), (sg * 190, 60), (sg * 140, 74), (sg * 84, 62)], True), 12), pal['bone_hi'] if sg == Lx else pal['bone'], .8)
        fill(c, d(spline([(Lx * 40, -262), (Lx * 120, -226), (Lx * 158, -150), (Lx * 110, -130), (Lx * 58, -160)], True), 0), pal['bone_hi'], .8, blur=2)
        for pts in ([(-20, -290), (-34, -232), (-12, -190), (-30, -150)], [(96, -240), (70, -196), (92, -160), (80, -126)], [(-150, -200), (-130, -160), (-142, -128)]):
            pen(c, d(spline(pts), 0), lw * .9, pal['bone_dp'], (.1, .8))
    outline(c, CR, lw * 1.1, ln)
    # brow ridge scowl and sockets
    for sg in (-1, 1):
        so = spline([(sg * 26, -4), (sg * 46, -40 - 22 * P['fear']), (sg * 100, -72 - 10 * P['fear']), (sg * 158, -62 - 4 * P['fear']), (sg * 178, -14), (sg * 154, 44), (sg * 100, 62), (sg * 50, 44)], True)
        SO = d(so, 22)
        fill(c, SO, pal['bone_dp'])
        with clip(c, SO):
            fill(c, d(so + [0, 9], 22), pal['void'])
            ex, ey = d([(sg * 100, -2)], 26)[0]
            e = P['eye']
            if e > 0:
                r = lerp(13, 8, P['fear']) * (1 + .10 * math.sin(t * 9 + sg))
                glow(c, ex, ey, 120, pal['eye'], .75 * e)
                glow(c, ex, ey, 46, pal['eye'], .9 * e)
                fill(c, spline([(ex - r * 1.9, ey), (ex, ey - r * .9), (ex + r * 1.9, ey), (ex, ey + r * .9)], True), pal['eye'], e)
                fill(c, skia.Path().addCircle(ex, ey, r * .62), pal['eye_hi'], e)
        outline(c, SO, lw, ln)
        br = spline([(sg * 10, -8 - 30 * P['fear']), (sg * 40, -50 - 24 * P['fear']), (sg * 104, -88), (sg * 176, -76), (sg * 200, -28), (sg * 168, -66), (sg * 104, -72), (sg * 48, -36 - 22 * P['fear'])], True)
        fill(c, d(br, 26), pal['bone_hi'] if sg == Lx else pal['bone'])
        pen(c, d(br[: int(len(br) * .5)], 26), lw, ln, (.2, .2))
    # nose
    for sg in (-1, 1):
        n = spline([(sg * 3, 56), (sg * 20, 84), (sg * 32, 122), (sg * 20, 134), (sg * 4, 116)], True)
        fill(c, d(n, 40), pal['void'])
        outline(c, d(n, 40), lw * .8, ln)
    # upper teeth
    for k in range(9):
        x = (k - 4) * 21.5
        y = 196 - abs(k - 4) * 3.4
        q = spline([(x - 10, y - 12), (x - 9, y + 27), (x, y + 32), (x + 9, y + 27), (x + 10, y - 12)], True)
        fill(c, d(q, 36), pal['bone_sh'] if x * -Lx > 10 else pal['bone_hi'])
        outline(c, d(q, 36), lw * .7, ln)
        pen(c, d(A((x, y - 12), (x - 2, y - 44)), 34), lw * .7, pal['bone_dp'], (0, .8), .7)
    if P['crack'] > 0:
        cracks(c, d([(20, -40)], 0)[0], 420, P['crack'], 7, 5)


def cracks(c, o, R, a, n, seed, w=9, color='#ffe9a0', hot='#ffffff'):
    """light breaking out of something from the inside"""
    for k in range(n):
        an = k / n * 2 * math.pi + hash1(seed + k) * .8
        pts = [np.array(o, float)]
        L = R * a * (.55 + .45 * hash1(seed * 3 + k))
        m = 6
        for i in range(m):
            an += (hash1(seed + k * 9 + i) - .5) * 1.1
            pts.append(pts[-1] + np.array([math.cos(an), math.sin(an)]) * L / m)
            if i in (2, 3) and hash1(seed + k + i * 5) > .35:
                b = an + (1 if hash1(k + i) > .5 else -1) * .9
                q = np.array([pts[-1], pts[-1] + np.array([math.cos(b), math.sin(b)]) * L * .16, pts[-1] + np.array([math.cos(b + .3), math.sin(b + .3)]) * L * .3])
                pen(c, q, w * .6, color, (0, .9), mode=skia.BlendMode.kPlus)
        q = np.array(pts)
        pen(c, q, w * 3.4, '#ff9a2a', (0, .9), .5, blur=w * 1.3, mode=skia.BlendMode.kPlus)
        pen(c, q, w, color, (0, .9))
        pen(c, q, w * .5, hot, (0, .9))


def crown(c, pal, lw=3.6, broken=0.0, t=0.0):
    """iron thorns; origin at skull centre"""
    sp = [(-196, 190), (-128, 260), (-62, 318), (0, 372), (62, 318), (128, 260), (196, 190)]
    for k, (x, h) in enumerate(sp):
        lean = x * .32
        b = 40
        y0 = -196 - (1 - (x / 210) ** 2) * 66
        q = spline([(x - b, y0 + 22), (x - b * .42 + lean * .4, y0 - h * .4), (x + lean * 1.1, y0 - h, 1), (x + b * .42 + lean * .5, y0 - h * .4), (x + b, y0 + 22)], True)
        fill(c, q, pal['crown'])
        fill(c, spline([(x + 2, y0 + 22), (x + 2 + lean * .4, y0 - h * .4), (x + lean * 1.1, y0 - h, 1), (x + b * .42 + lean * .5, y0 - h * .4), (x + b, y0 + 22)], True), pal['crown_sh'])
        pen(c, spline([(x - b * .55, y0), (x - b * .2 + lean * .4, y0 - h * .4), (x + lean * .95, y0 - h * .84)]), 7, pal['crown_hi'], (.2, .8), .9)
        outline(c, q, lw, pal['line'])
    band = np.concatenate([spline([(-232, -138), (-130, -214), (0, -240), (130, -214), (232, -138)]), spline([(226, -186), (130, -264), (0, -292), (-130, -264), (-226, -186)])])
    fill(c, band, pal['crown'])
    with clip(c, band):
        fill(c, A((20, -320), (260, -320), (260, -100), (20, -100)), pal['crown_sh'])
        for k in range(7):
            x = (k - 3) * 66
            glow(c, x, -262 + (x / 210) ** 2 * 72, 26, pal['eye'], .8)
    outline(c, band, lw, pal['line'])


def hood(c, P, pal, t, lw, front=False):
    ln = pal['line']
    Lx = P.get('light', 1)
    sw = lambda k: 10 * math.sin(t * 1.6 + k)
    if not front:
        out = both([(0, -520), (120, -496), (246, -392), (330, -210), (356, 0), (366, 190), (400, 340), (360, 430), (0, 470)])
        fill(c, out, pal['cloak'])
        with clip(c, out):
            for k in range(8):
                for sg in (-1, 1):
                    f = k / 7
                    q = spline([(sg * (20 + 120 * f), -520 + 40 * f), (sg * (190 + 90 * f), -300 + 60 * f), (sg * (236 + 112 * f), 40), (sg * (240 + 240 * f), 440), (sg * (260 + 420 * f), 700)])
                    pen(c, q, 34, pal['cloak_sh'], (.4, .1), .9)
                    if sg == Lx:
                        pen(c, q + [sg * 18, 0], 9, pal['cloak_hi'], (.6, .5), .8)
        outline(c, out, lw * 1.2, ln)
        inn = both([(0, -416), (110, -396), (204, -300), (256, -130), (262, 60), (236, 260), (190, 420), (0, 520)])
        fill(c, inn, pal['void'])
        outline(c, inn, lw * 1.1, ln)
    else:
        for sg in (-1, 1):            # lip of the hood in front of the skull
            lip = np.concatenate([spline([(0, -470), (130, -446), (240, -330), (296, -140), (300, 70), (290, 240), (318, 380), (250, 520, 1)]),
                                  spline([(150, 470, 1), (190, 380), (206, 250), (226, 60), (214, -120), (166, -272), (90, -350), (0, -372)])]) * [sg, 1]
            fill(c, lip, pal['cloak_mid'] if sg == Lx else pal['cloak'])
            with clip(c, lip):
                pen(c, spline([(0, -384), (92, -362), (176, -280), (226, -122), (240, 60), (216, 256), (190, 440), (130, 640)]) * [sg, 1], 26, pal['cloak_sh'], (0, 0), .95)
                pen(c, spline([(20, -452), (140, -420), (236, -310), (280, -130), (284, 80), (268, 270), (310, 470)]) * [sg, 1], 13, pal['cloak_hi'], (.3, .5), .95 if sg == Lx else .4)
                for k in range(4):
                    q = spline([(200 + 20 * k, -260 + 150 * k), (250 + 6 * k, -200 + 170 * k), (282, -90 + 170 * k)]) * [sg, 1]
                    pen(c, q, 12, pal['cloak_sh'], (.6, .3), .9)
            outline(c, lip, lw * 1.1, ln)


def death_head(c, P, pal, t=0.0, lw=3.6, shoulders=True):
    P = dict(dict(light=1), **P)
    if shoulders:
        mantle(c, P, pal, t, lw)
    hood(c, P, pal, t, lw)
    with at(c, 0, 14 + 4 * math.sin(t * 1.3)):
        with at(c, 0, 0, .98):
            skull(c, P, pal, t, lw)
        # hood casts its shadow over the brow
        fill(c, both([(0, -340), (240, -330), (250, 40), (214, -60), (130, -150), (0, -176)]), pal['void'], .55, blur=16)
    hood(c, P, pal, t, lw, True)
    with at(c, 0, -70, 1.12):
        crown(c, pal, lw)


def mantle(c, P, pal, t, lw):
    """shoulders and spiked pauldrons of rag"""
    ln, Lx = pal['line'], P.get('light', 1)
    sh = both([(0, 260), (260, 300), (520, 400), (800, 560), (1000, 800), (1080, 1200), (1200, 1800), (0, 1900)])
    fill(c, sh, pal['cloak'])
    with clip(c, sh):
        for k in range(12):
            for sg in (-1, 1):
                f = k / 11
                q = spline([(sg * (120 + 420 * f), 300 + 110 * f), (sg * (240 + 560 * f), 640 + 60 * f), (sg * (200 + 800 * f) + 14 * math.sin(t + k), 1200), (sg * (160 + 1000 * f), 1800)])
                pen(c, q, 74, pal['cloak_sh'], (.4, .1), .85)
                if sg == Lx or k % 3 == 0:
                    pen(c, q + [sg * 34, 0], 14, pal['cloak_hi'], (.5, .5), .75 if sg == Lx else .35)
    outline(c, sh, lw * 1.3, ln)


def bone_hand(c, pal, lw=3.4, grip=0.0, flip=1, reach=1.0):
    """skeletal hand; wrist at origin, fingers up"""
    ln = pal['line']

    def bone(p, q, w):
        p, q = np.array(p, float) * [flip, 1], np.array(q, float) * [flip, 1]
        a = p + np.outer(np.linspace(0, 1, 9), q - p)
        w_ = w * np.array([1.15, 1.2, .85, .7, .66, .7, .85, 1.12, 1.0])
        nn = normals(a) * (w_ / 2)[:, None]
        poly = np.concatenate([a + nn, (a - nn)[::-1]])
        fill(c, poly, pal['bone'])
        fill(c, np.concatenate([a + nn * .1, (a - nn)[::-1]]), pal['bone_sh'])
        outline(c, poly, lw, ln)

    bone((-16, 150), (-18, -4), 26)
    bone((20, 150), (18, -4), 22)
    carp = spline([(-44, 6), (-40, -40), (0, -52), (40, -40), (42, 4), (0, 18)], True) * [flip, 1]
    fill(c, carp, pal['bone_sh'])
    outline(c, carp, lw, ln)
    for k, (x, an, L) in enumerate([(34, 13, 1.0), (12, 4, 1.1), (-12, -6, 1.04), (-34, -17, .86)]):
        a = math.radians(an)
        p = np.array([x, -44.0])
        ang = a
        for seg, w in ((104, 19), (76, 17), (54, 15), (46, 13)):
            q = p + np.array([math.sin(ang), -math.cos(ang)]) * seg * L * reach
            bone(p, q, w)
            p = q
            ang = ang + grip * .9 * (1 if k < 4 else 0) + .08 * np.sign(an)
        d = np.array([math.sin(ang), -math.cos(ang)])
        n = np.array([-d[1], d[0]])
        claw = A(p + n * 7, p + d * 44 * L, p - n * 7) * [flip, 1]
        fill(c, claw, pal['bone_dp'])
        outline(c, claw, lw * .8, ln)
    p = np.array([40.0, -14])
    for (dx, dy), w in (((52, -44), 19), ((34, -56), 17), ((12, -44), 13)):
        q = p + [dx, dy]
        bone(p, q, w)
        p = q


BLADE = np.concatenate([spline([(0, 0), (70, -62), (220, -112), (420, -106), (610, -30), (742, 110), (806, 262, 1)]),
                        spline([(806, 262, 1), (690, 130), (560, 44), (400, 0), (230, 4), (90, 44), (0, 62, 1)])[1:]])


def scythe(c, pal, lw=4, crack=0.0, shaft=1500, blade=True, hitx=430):
    """shaft hangs down from the origin; the blade curves to +x"""
    ln = pal['line']
    sh = spline([(-15, -90), (15, -90), (24, 200), (6, 600), (24, 1000), (12, shaft), (-18, shaft), (-6, 1000), (-24, 600), (-6, 200)], True)
    fill(c, sh, pal['wood'])
    pen(c, spline([(-7, -80), (0, 200), (-17, 600), (1, 1000), (-10, shaft)]), 8, pal['wood_hi'], (.05, .05), .9)
    outline(c, sh, lw, ln)
    for y in (90, 130, 170, 620, 660, 700):
        pen(c, A((-26, y), (26, y - 16)), 12, pal['metal_sh'], (0, 0))
    if not blade:
        return
    fill(c, BLADE, pal['metal'])
    with clip(c, BLADE):
        fill(c, np.concatenate([spline([(-10, 20), (110, -22), (250, -54), (410, -52), (580, 10), (706, 120), (806, 262)]), A((820, -200), (-20, -200))]), pal['metal_sh'])
        pen(c, spline([(20, 52), (110, 30), (240, -8), (400, -12), (556, 34), (690, 124), (800, 256)]), 11, pal['metal_hi'], (.1, .3), 1)
        for k in range(5):
            x = 90 + 120 * k
            pen(c, A((x, -110 + 26 * abs(k - 2.4)), (x + 50, -30 + 12 * abs(k - 2.4))), 5, pal['metal'], (.2, .5), .8)
        if crack > 0:
            cracks(c, (hitx, 0), 640, crack, 9, 21, 8)
    outline(c, BLADE, lw * 1.1, ln)
    kn = spline([(-40, -60), (30, -72), (62, -10), (40, 74), (-34, 80)], True)
    fill(c, kn, pal['crown_sh'])
    pen(c, spline([(-28, -48), (24, -58), (48, -10)]), 8, pal['crown_hi'], (.3, .4))
    outline(c, kn, lw, ln)
    glow(c, 6, 4, 60, pal['eye'], .8)
    fill(c, skia.Path().addCircle(6, 4, 10), pal['eye_hi'])


def tatters(c, pal, t, x0, x1, y, L, n, seed=0, lw=4, wx=0, spread=1.0, amp=60, w=None):
    """rag strips that make the ragged hem of the cloak"""
    for k in range(n):
        f = (k + .5) / n
        x = lerp(x0, x1, f)
        ln = L * (.65 + .6 * hash1(k * 3.3 + seed))
        a = spline([(x, y), (x + (f - .5) * 200 * spread + wx * .3, y + ln * .4), (x + (f - .5) * 520 * spread + wx, y + ln)], n=14)
        a = wind(a, t, amp, 6.5, 3.0, k * 1.9 + seed)
        l, r = ribbon(a, w or abs(x1 - x0) / n * 2.3, .75, .3)
        fill(c, np.concatenate([l, r[::-1]]), pal['cloak'] if k % 2 else pal['cloak_mid'])
        fill(c, np.concatenate([r, (a * .6 + r * .4)[::-1]]), pal['cloak_sh'])
        pen(c, l * .75 + a * .25, 9, pal['cloak_hi'], (.3, .6), .7 if k % 2 else .35)
        pen(c, l, lw, pal['line'], (.02, .1))
        pen(c, r, lw, pal['line'], (.02, .1))


def rag_arm(c, sh, el, wr, pal, t, seed, w0=230, lw=5):
    """huge ragged sleeve; returns the direction of the wrist"""
    a = spline([sh, el, wr], n=16)
    n = len(a)
    u = np.linspace(0, 1, n)
    nn = normals(a)
    if nn[:, 1].sum() < 0:
        nn = -nn
    top = a - nn * np.interp(u, [0, .5, 1], [w0 * .5, w0 * .42, w0 * .30])[:, None]
    bot = a + nn * np.interp(u, [0, .5, 1], [w0 * .5, w0 * .5, w0 * .34])[:, None]
    for k in range(7):                 # rags under the sleeve
        i = int(n * (.30 + .098 * k))
        i = min(i, n - 1)
        L = w0 * (1.0 + .9 * hash1(seed + k))
        q = wind(spline([a[i], bot[i] + [0, L * .35], bot[i] + [30 * math.sin(k), L]]), t, 26, 5, 3, k + seed)
        l, r = ribbon(q, w0 * .42, .8, .3)
        fill(c, np.concatenate([l, r[::-1]]), pal['cloak'] if k % 2 else pal['cloak_sh'])
        pen(c, l, lw, pal['line'], (0, .1))
        pen(c, r, lw, pal['line'], (0, .1))
    poly = np.concatenate([top, bot[::-1]])
    fill(c, poly, pal['cloak_mid'])
    with clip(c, poly):
        fill(c, np.concatenate([a + nn * w0 * .06, (bot + nn * 40)[::-1]]), pal['cloak_sh'])
        for k in range(8):
            i = int(n * (.08 + .11 * k))
            i = min(n - 2, i)
            pen(c, spline([top[i], a[i] + (a[min(n - 1, i + 4)] - a[i]) * .5, bot[min(n - 1, i + 2)]]), w0 * .10, pal['cloak_sh'], (.2, .3), .9)
        pen(c, top + nn * w0 * .10, w0 * .06, pal['cloak_hi'], (.2, .3), .9)
    pen(c, top, lw * 1.2, pal['line'], (.05, .02))
    pen(c, bot, lw * 1.2, pal['line'], (.05, .02))
    v = a[-1] - a[-6]
    return math.degrees(math.atan2(v[0], -v[1]))


def death_full(c, P, pal, t, lw=4.5):
    """Reaper from the waist up, dissolving into rags. Origin at the neck.
    P: R/L = (elbow, wrist) lists, scythe=(x,y,rot,scale,sx), head params."""
    P = dict(dict(R=((-520, 260), (-640, -120)), L=((500, 330), (420, 700)), scythe=None, grip=.35, headtilt=0, headx=0, heady=0), **P)
    wx = P.get('wx', 0)
    tatters(c, pal, t, -560, 560, 420, 1500, 12, 3, lw, wx, 1.5, 80)
    body = both([(0, 40), (180, 60), (360, 130), (470, 270), (430, 520), (380, 760), (420, 1250), (0, 1300)])
    fill(c, body, pal['cloak'])
    with clip(c, body):
        for k in range(8):
            for sg in (-1, 1):
                f = k / 7
                q = spline([(sg * (60 + 250 * f), 60 + 40 * f), (sg * (110 + 280 * f), 400), (sg * (60 + 330 * f) + 12 * math.sin(t * 1.4 + k), 1300)])
                pen(c, q, 44, pal['cloak_sh'], (.4, .05), .9)
                pen(c, q + [sg * 22, 0], 10, pal['cloak_hi'], (.5, .5), .75 if sg == P.get('light', 1) else .3)
        fill(c, spline([(-150, 90), (0, 130), (150, 90), (120, 480), (0, 700), (-120, 480)], True), pal['void'])
        pen(c, A((0, 120), (0, 600)), 24, pal['bone_sh'], (.1, .3))
        for k in range(6):
            y = 230 + 66 * k
            wd = 122 - 9 * k
            for sg in (-1, 1):
                pen(c, spline([(sg * 6, y), (sg * wd * .7, y - 14), (sg * wd, y + 30)]), 21, pal['bone_sh'], (0, .4), .95)
                pen(c, spline([(sg * 6, y - 4), (sg * wd * .7, y - 19), (sg * wd, y + 22)]), 6, pal['bone'], (0, .5), .8)
    outline(c, body, lw * 1.2, pal['line'])
    tatters(c, pal, t, -430, -130, 520, 1250, 4, 9, lw, wx - 120, .8, 60, 210)
    tatters(c, pal, t, 130, 430, 520, 1250, 4, 14, lw, wx + 120, .8, 60, 210)
    order = [('L', (330, 170), 5), ('R', (-330, 170), 1)]
    for key, sh, seed in order:
        el, wr = P[key]
        if key == 'R' and P['scythe']:
            x, y, r, s, sx = P['scythe']
            with at(c, x, y, s, r, sx):
                scythe(c, pal, lw / s, P.get('blade_crack', 0), blade=P.get('blade', True))
        an = rag_arm(c, sh, el, wr, pal, t, seed)
        with at(c, wr[0], wr[1], P.get('hs', 1.25), an + P.get('hr' + key, 0)):
            bone_hand(c, pal, lw * .8, P['grip'], 1 if key == 'R' else -1)
    # ragged cowl over the shoulders
    for k in range(15):
        f = k / 14 * 2 - 1
        an = f * 1.12
        root = np.array([f * 200, 60 - 70 * (1 - abs(f))])
        L = 330 + 170 * hash1(k * 2.7) + 90 * abs(f)
        tip = root + np.array([math.sin(an) * L * 1.05, math.cos(an) * L * .95])
        q = wind(spline([root, (root + tip) / 2 + [f * 60, -60 * abs(f)], tip]), t, 16, 5, 2.6, k)
        l, r = ribbon(q, 150, .8, .35)
        if k > 7:
            l, r = r, l
        fill(c, np.concatenate([l, r[::-1]]), pal['cloak_mid'] if k % 2 else pal['cloak'])
        fill(c, np.concatenate([r, (q * .7 + r * .3)[::-1]]), pal['cloak_sh'])
        pen(c, l * .74 + q * .26, 9, pal['cloak_hi'], (.3, .6), .8)
        pen(c, l, lw, pal['line'], (.02, .1))
        pen(c, r, lw, pal['line'], (.02, .1))
    with at(c, P['headx'], -250 + P['heady'], .86, P['headtilt']):
        death_head(c, P, pal, t, lw * 1.05, shoulders=False)
