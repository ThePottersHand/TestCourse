"""Jesus: the head rig. Front-drawn features carry a depth so the head can turn."""
import math
import numpy as np
import skia
from ink import *

PAL_DAY = dict(skin='#d9a27a', skin_sh='#a96d52', skin_dp='#7e4a3c', skin_hi='#f3cba2', blush='#c97a5c',
               hair='#4b2c22', hair_sh='#2c1717', hair_hi='#94603f', line='#20100f', eyew='#f4ece2', eyew_sh='#a9958f',
               iris_t='#2c1410', iris='#7a431f', iris_b='#d9963f', lip='#a3604d',
               robe='#f4eee2', robe_sh='#b5a9ae', robe_dp='#7f7389', sash='#a5282c', sash_sh='#66141f', sash_hi='#de5a48')
PAL_DARK = dict(skin='#8f7280', skin_sh='#513f5c', skin_dp='#332844', skin_hi='#c9a5a0', blush='#7a4f62',
                hair='#2a1f31', hair_sh='#150f1e', hair_hi='#5d4a6b', line='#0b0712', eyew='#c4bccb', eyew_sh='#6a5f7c',
                iris_t='#170b16', iris='#4e2c2c', iris_b='#a06a3c', lip='#6c4456',
                robe='#a9a2bd', robe_sh='#5f5880', robe_dp='#3a3458', sash='#6d1f39', sash_sh='#380f27', sash_hi='#a53c4c')
PAL_GOLD = dict(skin='#e9b27e', skin_sh='#b5694a', skin_dp='#7d3f30', skin_hi='#ffe6b4', blush='#d9805a',
                hair='#5a3220', hair_sh='#331713', hair_hi='#d99a4e', line='#2a120c', eyew='#fff8e6', eyew_sh='#c5a488',
                iris_t='#6a2f08', iris='#e08a1c', iris_b='#fff0a0', lip='#b06448',
                robe='#fffaf0', robe_sh='#d9b48c', robe_dp='#a3745c', sash='#c4302c', sash_sh='#7c171c', sash_hi='#ff8a54')


class Turn:
    """2.5D head turn: x,y drawn from the front, z from an ellipsoid skull."""

    def __init__(self, yaw=0.0, pitch=0.0):
        self.cy, self.sy = math.cos(yaw), math.sin(yaw)
        self.cp, self.sp = math.cos(pitch), math.sin(pitch)

    def __call__(self, a, z=0.0, flat=None):
        a = np.asarray(a, float)
        x, y = a[:, 0], a[:, 1]
        y = np.where(y < -70, -70 + (y + 70) * .86, y)          # anime forehead
        if flat is None:
            j = np.clip((y - 90) / 260, 0, 1)
            x = x * (1 - .15 * j * j * (3 - 2 * j))              # tapered jaw
            y = np.where(y > 200, 200 + (y - 200) * .93, y)
            d = np.clip(1 - (x / 262) ** 2 - ((y - 10) / 430) ** 2, 0, 1)
            zz = np.sqrt(d) * 205 + z
        else:
            zz = np.full(len(a), flat, float)
        X = x * self.cy + zz * self.sy
        Z = zz * self.cy - x * self.sy
        return np.stack([X, y * self.cp + Z * self.sp], 1)


FACE_R = [(0, -330), (120, -300), (196, -180), (213, -60), (207, 40), (193, 128), (163, 212), (112, 288), (58, 334), (0, 347)]
FACE = np.concatenate([spline(FACE_R), mirror(spline(FACE_R))[1:]])


def _tufts(a, amp, freq, seed):
    """serrate an edge into little beard points"""
    n = len(a)
    u = np.arange(n) / freq
    saw = (u % 1.0)
    h = np.array([.55 + .6 * hash1(math.floor(x) + seed) for x in u])
    return a - normals(a) * (amp * h * saw ** 1.6)[:, None]


def _eye(c, T, side, P, pal, lw):
    """side=+1 is screen right"""
    o = P['open']
    def m(pts):
        q = np.array(pts, float)
        q = (q - [103, 8]) * [1.13, 1.17] + [101, 6]
        q[:, 1] -= (q[:, 0] - 101) * .06                         # outer corners lift
        return T(q * [side, 1], P.get('eye_z', -18))
    up_open = np.array([(41, 13), (62, -9), (96, -21), (130, -15), (152, 0), (162, 12)], float)
    lo_line = np.array([(41, 13), (68, 25), (100, 30), (132, 25), (151, 17), (162, 12)], float)
    closed = np.array([(41, 13), (68, 25), (100, 31), (132, 27), (152, 19), (165, 10)], float)
    sq = P.get('squint', 0.0)
    lo_line[1:5, 1] -= sq * 7
    up = lerp(closed, up_open, o)
    up[1:5, 1] += sq * 5 * o
    U, L = spline(up), spline(lo_line)
    eye = np.concatenate([U, L[::-1]])
    E = m(eye)
    if o > .05:
        fill(c, E, pal['eyew'])
        with clip(c, E):
            cx, cy = 101 + P.get('gx', 0) * side * 1.0, 3 + P.get('gy', 0)
            g = P['glow']
            th = np.linspace(0, 2 * np.pi, 48)
            circ = lambda rx, ry, dx=0, dy=0: m(np.stack([cx + dx * side + rx * np.cos(th), cy + dy + ry * np.sin(th)], 1))
            iris = circ(27.5, 31)
            top, bot = m([(cx, cy - 31)])[0], m([(cx, cy + 31)])[0]
            shade(c, iris, lin(top, bot, [col(pal['iris_t']), col(pal['iris']), col(pal['iris_b'])], [.05, .5, 1]))
            for k in range(22):       # iris fibres
                an = k / 22 * 2 * np.pi
                r0, r1 = .5, .92
                q = m([(cx + 27 * r0 * math.cos(an), cy + 31 * r0 * math.sin(an)), (cx + 27 * r1 * math.cos(an), cy + 31 * r1 * math.sin(an))])
                pen(c, q, 1.8, pal['iris_b'], alpha=.35 + .3 * g)
            fill(c, circ(12.5, 15), mix(pal['iris_t'], '#7a3300', g * .6))
            if g > 0:
                fill(c, circ(20, 23), '#ffcf5a', g * .55, blur=7, mode=skia.BlendMode.kPlus)
                outline(c, circ(16, 19), 2.6, '#fff3b8', alpha=g * .9)
            outline(c, iris, lw * .95, pal['iris_t'])
            # lid casts a shadow on the ball
            sh = np.concatenate([up, (up + [0, 13 + 3 * o])[::-1]])
            fill(c, m(np.concatenate([spline(up), spline(up + [0, 13])[::-1]])), pal['eyew_sh'], .72, mode=skia.BlendMode.kMultiply)
            fill(c, circ(7.2, 8.6, -9 * side, -11), '#ffffff')
            fill(c, circ(3.4, 3.8, 10 * side, 12), '#ffffff', .85)
    # lower lid
    pen(c, m(L[int(len(L) * .22):]), lw * .8, pal['line'], (.7, .1), .85)
    # upper lash: thick, with a flick at the outer corner
    lash = np.concatenate([up[:-1], [[167, 9 - 3 * o]]])
    S = spline(lash)
    n = len(S)
    u = np.linspace(0, 1, n)
    w = (3.2 + 9.5 * np.sin(np.clip(u * 1.08, 0, 1) * np.pi / 1.45) ** 1.1) * np.where(u > .93, (1 - u) / .07 * .9 + .1, 1) * lerp(.72, 1, o)
    nn = normals(S)
    fill(c, m(np.concatenate([S + nn * 1.0, (S - nn * w[:, None])[::-1]])), pal['line'])
    pen(c, m(spline([(150, 0 + 14 * (1 - o)), (163, 6 + 6 * (1 - o)), (175, 5 + 8 * (1 - o))])), lw * 1.5, pal['line'], (.1, .9))
    # crease
    cr = spline([(54, -16 + 14 * (1 - o)), (90, -35 + 17 * (1 - o)), (130, -31 + 17 * (1 - o)), (160, -12 + 10 * (1 - o))])
    pen(c, m(cr), lw * .8, pal['skin_dp'], (.4, .4), .9)


def _brow(c, T, side, P, pal):
    s, r = P.get('stern', 0.3), P.get('sad', 0.0)
    pts = np.array([(36, -46 + 15 * s - 13 * r), (76, -67 + 5 * s - 5 * r), (124, -74), (158, -63 + 3 * r), (183, -42 + 7 * r)], float)
    S = spline(pts)
    n = len(S)
    u = np.linspace(0, 1, n)
    w = np.interp(u, [0, .08, .4, .75, 1], [8, 18, 19, 12, 0])
    nn = normals(S)
    poly = np.concatenate([S - nn * (w * .5)[:, None], (S + nn * (w * .5)[:, None])[::-1]]) * [side, 1]
    fill(c, T(poly, -5), pal['hair_sh'])
    for k in range(5):
        i = int(n * (.04 + .13 * k))
        q = np.stack([S[i] + [0, 6], S[min(n - 1, i + int(n * .13))] - [0, 5]]) * [side, 1]
        pen(c, T(q, -5), 3, pal['hair_hi'], (.3, .6), .35)


def head(c, P, pal, t=0.0, lw=3.4, body=None):
    """Draw the head. Origin is between the eyes; chin is near y=+347.

    P: yaw pitch open glow stern sad smile mouth gx gy windx windy gust light(+1/-1) back(bool)
    """
    P = dict(dict(yaw=0, pitch=0, open=1, glow=0, stern=.3, sad=0, smile=0, mouth=0, windx=0, windy=0, gust=1.0,
                  light=-1, back=True, front=True), **P)
    T = Turn(P['yaw'], P['pitch'])
    ln = pal['line']
    Lx = P['light']              # -1: key light comes from screen left
    push = lambda k: (P['windx'] * k, P['windy'] * k)
    G = P['gust']

    # ---- crown volume
    dome = T(spline([(-226, -230), (-172, -340), (-84, -412), (0, -432), (84, -412), (172, -340), (226, -230)]), flat=20)
    fill(c, dome, pal['hair'])
    with clip(c, dome):
        fill(c, T(spline([(-P['light'] * x, y) for x, y in [(20, -440), (60, -380), (120, -330), (150, -230), (260, -220), (260, -440)]], True), flat=20), pal['hair_sh'])
    pen(c, dome, lw * 1.1, pal['line'], (.05, .05))
    # ---- hair behind the neck
    if P['back']:
        for k, (x0, w) in enumerate([(-190, 150), (190, 150), (-120, 150), (120, 150), (-40, 140), (55, 140)]):
            s = np.sign(x0)
            cl = spline([(x0 * .55, -250), (x0 * 1.12, -110), (x0 * 1.22, 90), (x0 * 1.18 + 14 * s, 290), (x0 * 1.36, 470), (x0 * 1.2 + 20 * s, 640)], n=12)
            cl = T(cl, flat=-70)
            fan = P.get('fan', 0)
            cl = wind(cl, t, 17 * G, 6, 2.6, k * 1.3, (P['windx'] * 1.1 + s * fan * (.5 + .5 * abs(x0) / 190), P['windy'] * 1.1), .25)
            lock(c, cl, w, dict(pal, hair=pal['hair_sh'], hair_sh=mix(pal['hair_sh'], '#000000', .35)), lw, k + 11, .7, .3, 1 if s < 0 else -1, hi=False)

    # ---- neck
    neck = [(-92, 215), (-88, 340), (-104, 420), (-190, 470), (-190, 640), (190, 640), (190, 470), (104, 420), (88, 340), (92, 215)]
    N = T(spline(neck, True), flat=-10)
    if P.get('neck', True):
        fill(c, N, pal['skin'])
        with clip(c, N):
            fill(c, T(spline([(-200, 200), (-200, 420), (-60, 446), (10, 470), (70, 440), (200, 430), (200, 200)], True), flat=0), pal['skin_sh'])
            sx = -Lx
            fill(c, T(spline([(sx * 30, 300), (sx * 52, 420), (sx * 28, 520), (sx * 60, 660), (sx * 260, 660), (sx * 260, 300)], True), flat=0), pal['skin_sh'])
            pen(c, T(spline([(-74, 330), (-54, 420), (-22, 492)]), flat=0), lw * .9, pal['skin_dp'], alpha=.8)
            pen(c, T(spline([(74, 330), (54, 420), (22, 492)]), flat=0), lw * .9, pal['skin_dp'], alpha=.8)
            pen(c, T(spline([(-20, 505), (-80, 512), (-170, 494)]), flat=0), lw, pal['skin_dp'], alpha=.8)
            pen(c, T(spline([(20, 505), (80, 512), (170, 494)]), flat=0), lw, pal['skin_dp'], alpha=.8)

    if body:
        body()
    # ---- face
    F = T(FACE)
    fill(c, F, pal['skin'])
    with clip(c, F):
        s = -Lx
        # cel shadow down the far side of the face: brow, cheekbone, jaw
        shp = spline([(s * 262, -260), (s * 150, -250), (s * 168, -120), (s * 150, -62), (s * 178, -20), (s * 166, 34), (s * 140, 78), (s * 118, 128),
                      (s * 128, 190), (s * 70, 262), (s * 30, 350), (s * 262, 380)], True)
        fill(c, T(shp), pal['skin_sh'])
        # eye sockets
        for e in (-1, 1):
            soc = spline([(e * 34, -34), (e * 30, 4), (e * 44, 20), (e * 40, -8), (e * 66, -30), (e * 120, -42), (e * 172, -26), (e * 184, -44), (e * 120, -62), (e * 66, -52)], True)
            fill(c, T(soc), pal['skin_sh'], .85)
        # cheek warmth + light plane
        fill(c, T(spline([(Lx * 176, 34), (Lx * 120, 48), (Lx * 92, 76), (Lx * 128, 98), (Lx * 168, 80)], True)), pal['blush'], .30, blur=14)
        fill(c, T(spline([(Lx * 186, 20), (Lx * 142, 40), (Lx * 104, 52), (Lx * 140, 58), (Lx * 180, 44)], True)), pal['skin_hi'], .55, blur=3)
        fill(c, T(spline([(Lx * 20, -230), (Lx * 110, -205), (Lx * 150, -130), (Lx * 90, -100), (Lx * 26, -112)], True)), pal['skin_hi'], .28, blur=16)
    # nose: side plane, underplane, nostrils, bridge line
    s = -Lx
    nose_z = lambda pts, z: T(np.array(pts, float), z)
    def nz(pts):       # depth grows towards the tip
        a = np.asarray(pts, float)
        z = np.interp(a[:, 1], [-30, 100, 122, 142], [8, 66, 60, 26]) * np.clip(1 - np.abs(a[:, 0]) / 52, 0.1, 1)
        return T(a, z)
    fill(c, nz(spline([(s * 9, -30), (s * 13, 30), (s * 12, 86), (s * 20, 108), (s * 33, 124), (s * 20, 138), (s * 2, 142), (s * 27, 141), (s * 40, 124), (s * 32, 88), (s * 26, 30), (s * 30, -28)], True)), pal['skin_sh'])
    fill(c, nz(spline([(-26, 131), (-10, 136), (0, 143), (10, 136), (26, 131), (16, 146), (0, 153), (-16, 146)], True)), pal['skin_sh'])
    pen(c, nz(spline([(-9, 141), (-20, 136), (-31, 137), (-36, 126), (-33, 113)])), lw * .95, pal['skin_dp'], (.2, .5))
    pen(c, nz(spline([(9, 141), (20, 136), (31, 137), (36, 126), (33, 113)])), lw * .95, pal['skin_dp'], (.2, .5))
    pen(c, nz(spline([(-7, 146), (0, 149), (7, 146)])), lw * .8, pal['skin_dp'], (.4, .4))
    pen(c, nz(spline([(s * 13, 52), (s * 15, 86), (s * 10, 112)])), lw * .8, pal['skin_dp'], (.6, .5), .75)
    fill(c, nz(spline([(-Lx * -3 - 5 * s, 12), (-6 * s, 60), (-7 * s, 104), (0, 108), (1 * s, 60), (0, 12)], True)), pal['skin_hi'], .75, blur=1.6)

    # ---- beard
    sm = P['smile']
    m = P['mouth']
    side_out = spline([(214, -6), (214, 70), (203, 150), (172, 234), (122, 312), (66, 366), (22, 391), (0, 398)], n=22)
    side_out = _tufts(side_out, 17, 17, 3)
    outR = side_out
    outL = _tufts(spline([(214, -6), (214, 70), (203, 150), (172, 234), (122, 312), (66, 366), (22, 391), (0, 398)], n=22), 17, 17, 8) * [-1, 1]
    inR = spline([(206, -6), (194, 60), (172, 122), (134, 162), (94, 180), (68, 204 - 5 * sm), (57, 226 + m * 14), (36, 241 + m * 22), (18, 236 + m * 22), (0, 239 + m * 22)], n=14)
    beard = np.concatenate([outR, outL[::-1], (inR * [-1, 1]), inR[::-1]])
    B = T(beard, 6)
    fill(c, B, pal['hair'])
    with clip(c, B):
        s = -Lx
        fill(c, T(spline([(s * 240, -40), (s * 176, 90), (s * 150, 180), (s * 112, 250), (s * 52, 300), (s * 26, 330), (s * 8, 420), (s * 240, 420)], True), 6), pal['hair_sh'])
        fill(c, T(spline([(-60, 262), (0, 268), (60, 262), (40, 292), (0, 300), (-40, 292)], True), 6), pal['hair_sh'])
        for k in range(26):
            u = k / 25 * 2 - 1
            a0 = np.array([u * 186, 190 + 88 * (1 - abs(u) ** 1.7) + 12 * hash1(k)])
            dr = np.array([u * 10 - 4 * u, 34 + 26 * hash1(k * 7)])
            hi = (u * Lx) > -.15
            pen(c, T(spline([a0, a0 + dr * [1, .5] + [2 * u, 0], a0 + dr * [-.4 if abs(u) > .5 else .2, 1]]), 6), 4.2, pal['hair_hi'] if hi and k % 2 == 0 else pal['hair_sh'], (.5, .7), .55 if hi else .8)
    pen(c, T(outR, 6), lw * .95, ln, (.15, .02), lo=.3)
    pen(c, T(outL, 6), lw * .95, ln, (.15, .02), lo=.3)
    for sgn in (-1, 1):      # soft hatch where beard meets cheek
        for k in range(12):
            q = inR[8 + k * 5] * [sgn, 1]
            pen(c, T(np.stack([q + [sgn * 7, 15], q + [sgn * (1 - k * .35), -9 - 5 * hash1(k + 40)]]), 6), 5.0, pal['hair'], (.0, .9))

    # ---- mouth
    zM = 26
    if m > .02:
        mo = spline([(-46 - 4 * sm, 207 - 6 * sm), (-18, 201), (0, 204), (18, 201), (46 + 4 * sm, 207 - 6 * sm), (30, 214 + 22 * m), (0, 218 + 30 * m), (-30, 214 + 22 * m)], True)
        fill(c, T(mo, zM), '#3a1318')
        with clip(c, T(mo, zM)):
            fill(c, T(spline([(-40, 198), (0, 200), (40, 198), (34, 209), (0, 212), (-34, 209)], True), zM), pal['eyew'])
            fill(c, T(spline([(-24, 222 + 16 * m), (0, 214 + 18 * m), (24, 222 + 16 * m), (0, 240 + 26 * m)], True), zM), '#9c4a48')
    lipy = m * 22
    fill(c, T(spline([(-38, 212 + lipy), (0, 216 + lipy), (38, 212 + lipy), (22, 230 + lipy), (0, 234 + lipy), (-22, 230 + lipy)], True), zM), pal['lip'], .62)
    fill(c, T(spline([(-16, 219 + lipy), (0, 221 + lipy), (14, 219 + lipy), (0, 225 + lipy)], True), zM), pal['skin_hi'], .5, blur=1.4)
    pen(c, T(spline([(-52 - 5 * sm, 205 - 9 * sm), (-24, 209), (-7, 205), (0, 208), (7, 205), (24, 209), (52 + 5 * sm, 205 - 9 * sm)]), zM), lw * 1.15, ln, (.25, .25))
    # moustache, two wings
    for sgn in (-1, 1):
        top = [(-2, 158), (26, 163), (56, 172), (82, 192), (101, 226 - 6 * sm), (104, 252 - 6 * sm)]
        bot = [(88, 236 - 6 * sm), (70, 212 - 8 * sm), (44, 200 - 2 * sm), (20, 197), (-2, 193)]
        w = np.concatenate([spline(top), spline(bot)]) * [sgn, 1]
        M = T(w, 24)
        shad = sgn == -Lx
        fill(c, M, pal['hair_sh'] if shad else pal['hair'])
        for k in range(7):
            f = k / 6
            a0 = np.array([8 + 62 * f, 166 + 18 * f * f])
            q = spline([a0, a0 + [12, 10], a0 + [16 + 8 * f, 25 + 12 * f]]) * [sgn, 1]
            pen(c, T(q, 24), 3.4, pal['hair_hi'] if not shad else pal['hair'], (.4, .7), .6)
        pen(c, T(spline(bot) * [sgn, 1], 24), lw * .8, ln, (.3, .3), .9)
        pen(c, T(spline(top)[8:] * [sgn, 1], 24), lw * .6, pal['hair_sh'], (.6, .2), .9)

    # ---- eyes & brows
    for sd in (-1, 1):
        _eye(c, T, sd, P, pal, lw)
        _brow(c, T, sd, P, pal)
    if P['stern'] > .5:
        for sd in (-1, 1):
            pen(c, T(spline([(sd * 17, -58), (sd * 13, -40), (sd * 16, -22)]), 10), lw * .8, pal['skin_dp'], alpha=(P['stern'] - .5) * 1.8)

    pen(c, F[: len(F) // 2], lw, ln, (.05, .3), .85)
    pen(c, F[len(F) // 2:], lw, ln, (.3, .05), .85)

    if P['front']:
        hair_front(c, T, P, pal, t, lw, F)


def hair_front(c, T, P, pal, t, lw, F):
    G = P['gust']
    Lx = P['light']
    push = lambda k: (P['windx'] * k, P['windy'] * k)
    # silhouette of the crown
    cap = [(-6, -404), (70, -398), (160, -352), (226, -250), (256, -110), (256, 20, 1), (214, -8, 1), (209, -110), (178, -190), (118, -252), (48, -290), (-4, -306, 1)]
    capR = spline(cap, n=12)
    capL = spline([(-x, y) + tuple(r) for x, y, *r in cap], n=12)
    CR, CL = T(capR, flat=26), T(capL, flat=26)

    strands = []
    for sgn in (1, -1):
        j = 0 if sgn > 0 else 20
        strands += [
            (sgn, [(4, -372), (122, -360), (222, -238), (262, -50), (254, 130), (288, 300), (262, 470), (288, 640)], 104, 10, 1.15, 1 + j),
            (sgn, [(2, -346), (104, -326), (198, -210), (236, -56), (222, 104), (250, 262), (226, 420), (248, 560)], 88, 34, .95, 2 + j),
            (sgn, [(0, -322), (76, -292), (164, -205), (212, -84), (204, 46), (226, 176), (204, 310), (222, 430)], 66, 60, .8, 3 + j),
        ]
    strands.append((1, [(-2, -316), (62, -268), (126, -180), (164, -70), (184, 24), (178, 110)], 30, 80, .55, 9))
    strands.append((-1, [(6, -316), (48, -262), (98, -170), (150, -84), (184, 4), (192, 96), (178, 170)], 26, 80, .6, 31))

    strands.append((1, [(0, -314), (34, -262), (66, -206), (96, -140), (108, -96)], 17, 84, .5, 44))
    strands.append((-1, [(2, -316), (66, -276), (142, -196), (190, -96), (206, -10), (196, 70)], 34, 78, .55, 52))
    polys = []
    for sgn, pts, w, z, k, seed in strands:
        cl = spline(np.array(pts, float) * [sgn, 1], n=12)
        cl = T(cl, flat=z)
        cl = wind(cl, t, 22 * G * k, 7.5, 2.8, seed * 1.1, (P['windx'] * k + sgn * P.get('fan', 0) * k * (.8 + .4 * hash1(seed)), P['windy'] * k * (.7 + .5 * hash1(seed * 2))), .34)
        polys.append((cl, w, seed, sgn))
    # shadow the hair throws on the face
    with clip(c, F):
        for cl, w, seed, sgn in polys:
            L, R = ribbon(cl, w, .3, .25)
            fill(c, np.concatenate([L, R[::-1]]) + [-Lx * 9, 15], pal['skin_sh'], 1.0)
        for C in (CR, CL):
            fill(c, C + [-Lx * 6, 17], pal['skin_sh'])
    for C, sgn in ((CL, -1), (CR, 1)):
        fill(c, C, pal['hair'])
        with clip(c, C):
            shad = sgn == -Lx
            sh = spline([(-10, -400), (30, -330), (120, -290), (186, -200), (214, -90), (222, 40), (270, 40), (270, -400)], n=10)
            sh = spline([(4, -318), (70, -300), (150, -236), (204, -130), (212, 30), (190, 30), (186, -90), (140, -196), (60, -262), (0, -290)], True) if not shad else \
                spline([(0, -350), (110, -330), (190, -240), (226, -120), (236, 40), (170, 40), (150, -120), (90, -220), (0, -280)], True)
            fill(c, T(sh * [sgn, 1], flat=26), pal['hair_sh'])
            # gloss band, broken into teeth
            for k in range(11):
                f = k / 10
                a0 = np.array([26 + 196 * f, -362 + 28 * f + 172 * f ** 2.2])
                d = np.array([.55 + .2 * f, .55 + .5 * f]) * (24 + 20 * hash1(k * 3 + sgn))
                q = np.stack([a0 + [0, 14], a0 + [0, 14] + d]) * [sgn, 1]
                pen(c, T(q, flat=26), 13 - 5 * hash1(k + 5), pal['hair_hi'], (.5, .6), .9 if not shad else .45)
            for k in range(8):      # flow lines from the parting
                f = (k + 1) / 9
                q = spline([(2, -376 + 60 * (1 - f)), (60 + 80 * f, -362 + 74 * (1 - f)), (128 + 108 * f, -268 + 60 * (1 - f)), (176 + 72 * f, -120)]) * [sgn, 1]
                pen(c, T(q, flat=26), lw * .7, ln_(pal), (.2, .6), .75)
        pen(c, C[: int(len(C) * .47)], lw * 1.1, ln_(pal), (.05, .1))
        pen(c, C[int(len(C) * .53):], lw * .8, ln_(pal), (.1, .1), .7)
    for cl, w, seed, sgn in polys:
        if w > 60:
            for q in range(2):
                i0 = int(len(cl) * (.42 + .14 * q))
                br = cl[i0:].copy()
                v = np.linspace(0, 1, len(br))
                br[:, 0] += sgn * (1 if q else -1) * (10 + 46 * v ** 1.6) + np.sin(v * 6 + t * 2.4 + seed) * 9 * v * G
                br = br[: int(len(br) * (.86 - .14 * q))]
                lock(c, br, w * .3, pal, lw * .8, seed + q, .3, .3, 1 if sgn < 0 else -1, hi=False)
        lock(c, cl, w, pal, lw * .95, seed, .28, .3, 1 if sgn < 0 else -1)
        if w > 60:                        # broad gloss, cut into teeth
            L, Rr = ribbon(cl, w, .28, .3)
            n = len(cl)
            for q in range(4):
                f = .16 + .2 * q
                i0 = int(n * (.30 + .03 * hash1(seed + q) - .01 * q))
                i1 = int(n * (.40 + .07 * hash1(seed * 2 + q)))
                pen(c, (L * (1 - f) + Rr * f if sgn < 0 else Rr * (1 - f) + L * f)[i0:i1], w * .12, pal['hair_hi'], (.45, .6), .9)
    pen(c, T(spline([(-1, -402), (2, -355), (-3, -306)]), flat=26), lw, ln_(pal), (.2, .3))


def ln_(pal):
    return pal['line']


# ----------------------------------------------------------------------- bust
def robe_bust(c, P, pal, t, lw=3.4):
    """Tunic, mantle and shoulders for close and medium shots (head units)."""
    sway = P.get('gust', 1) * 6
    ln = pal['line']
    Lx = P.get('light', -1)
    rb = spline([(-104, 412), (-230, 456), (-392, 520), (-486, 640), (-540, 860), (-560, 1300), (560, 1300), (540, 860), (486, 640), (392, 520), (230, 456), (104, 412),
                 (74, 520), (6, 640, 1), (-74, 520)], True)
    fill(c, rb, pal['robe'])
    with clip(c, rb):
        s = -Lx
        fill(c, spline([(s * 70, 520), (s * 150, 620), (s * 120, 760), (s * 190, 900), (s * 160, 1300), (s * 700, 1300), (s * 700, 480), (s * 240, 440)], True), pal['robe_sh'])
        for k, (x0, y0, x1, y1, w) in enumerate([(-120, 470, -40, 900, 26), (-220, 480, -130, 1000, 34), (-330, 530, -250, 1100, 40), (120, 480, 60, 880, 26), (230, 490, 150, 1000, 34), (-20, 650, -6, 1100, 22), (330, 560, 280, 1100, 40), (-420, 600, -400, 1100, 30)]):
            m = ((x0 + x1) / 2 + 26 * math.sin(k * 2.1) + sway * math.sin(t * 2 + k), (y0 + y1) / 2)
            q = spline([(x0, y0), m, (x1, y1)])
            pen(c, q, w, pal['robe_sh'] if (x0 * s < 0) else pal['robe_dp'], (.5, .5), .8)
            pen(c, q + [w * .4, 0], lw * .9, pal['robe_dp'], (.4, .5), .9)
    # neckline trim
    for a, w, cl in ((0, 24, 'robe_dp'), (0, 17, 'sash_hi')):
        pen(c, spline([(-104, 408), (-76, 520), (4, 646, 1)]), w, pal[cl], (0, .05), lo=.8)
        pen(c, spline([(104, 408), (76, 520), (-4, 646, 1)]), w, pal[cl], (0, .05), lo=.8)
    outline(c, spline([(-104, 412), (-230, 456), (-392, 520), (-486, 640), (-540, 860), (-560, 1300)]), lw * 1.1, ln, False)
    outline(c, spline([(104, 412), (230, 456), (392, 520), (486, 640), (540, 860), (560, 1300)]), lw * 1.1, ln, False)
    # crimson mantle over one shoulder, across the chest
    mt = spline([(96, 424), (170, 416), (300, 462), (430, 520), (520, 640), (590, 900), (620, 1300), (40, 1300), (-240, 1300), (-120, 1060), (10, 860), (90, 640), (116, 520)], True)
    fill(c, mt, pal['sash'])
    with clip(c, mt):
        for k in range(9):
            f = k / 8
            q = spline([(110 + 330 * f, 420 + 120 * f), (120 + 400 * f + 14 * math.sin(t * 1.7 + k), 660 + 60 * f), (-20 + 470 * f, 940), (-190 + 640 * f, 1300)])
            pen(c, q, 46 - 10 * f, pal['sash_sh'], (.35, .1), .95)
            pen(c, q + [27, 0], 8, pal['sash_hi'], (.6, .5), .8)
            pen(c, q + [-22, 0], lw * .8, ln, (.3, .1), .8)
    outline(c, mt, lw * 1.1, ln)


def bust(c, P, pal, t, lw=3.4):
    """hair behind, shoulders, then the head on top"""
    head(c, P, pal, t, lw, body=lambda: robe_bust(c, dict(P), pal, t, lw))


# ---------------------------------------------------------------------- hands
def _finger(base, ang, L, w0, w1, curl=0.0):
    """palm-side finger: slightly bulged joints and a round tip"""
    v = np.concatenate([np.linspace(0, .84, 16), .84 + .16 * np.sin(np.linspace(.12, 1, 14) * np.pi / 2)])
    a = math.radians(ang)
    d = np.array([math.sin(a), -math.cos(a)])
    cl = base + np.outer(v * L * (1 - .45 * curl), d)
    cl[:, 0] += np.sin(v * np.pi) * L * .02 * np.sign(ang + .01)
    w = lerp(w0, w1, v) * (1 + .055 * np.cos(v * 3 * 2 * np.pi))
    w = w * np.sqrt(np.clip(1 - np.clip((v - .84) / .16, 0, 1) ** 2, 0.0, 1))
    nn = normals(cl) * (w / 2)[:, None]
    return cl, np.concatenate([cl + nn, (cl - nn)[::-1]]), nn


def hand(c, pal, lw=4.0, spread=1.0, curl=0.0, wound=1.0, flip=1, light=1, t=0.0):
    """Open palm, wrist at the origin, fingers up. flip=1: thumb on screen right."""
    m = np.array([flip, 1.0])
    F = [((56, -196), 9 * spread + 1, 158, 45, 33), ((13, -210), 1.5 * spread, 178, 47, 34), ((-31, -204), -7 * spread, 163, 44, 32), ((-68, -178), -18 * spread, 126, 38, 27)]
    palm = spline([(-54, 60), (-54, 0), (-70, -60), (-88, -128), (-88, -180), (-66, -206), (-10, -226), (40, -222), (78, -206), (84, -168), (88, -110), (84, -50), (58, 0), (52, 60)], True) * m
    thumb = spline([(40, 6), (84, -22), (124, -84), (150, -142), (166, -192), (163, -216), (146, -222), (130, -206), (110, -158), (84, -130), (50, -120)], True) * m
    whole = skia.Path(path(palm))
    whole = skia.Op(whole, path(thumb), skia.kUnion_PathOp)
    fs = []
    for b, a, L, w0, w1 in F:
        cl, poly, nn = _finger(np.array(b, float), a, L, w0, w1, curl)
        fs.append((cl * m, poly * m, nn * m, w0))
        whole = skia.Op(whole, path(poly * m), skia.kUnion_PathOp)
    fill(c, whole, pal['skin'])
    s = light * flip
    with clip(c, whole):
        # heel and thumb mound, little-finger mound
        fill(c, spline([(58, 70), (30, 10), (16, -50), (30, -100), (64, -128), (52, -84), (60, -40), (96, -20), (110, 70)], True) * m, pal['skin_sh'], .75)
        fill(c, spline([(-100, -190), (-66, -170), (-60, -110), (-46, -40), (-40, 70), (-110, 70)], True) * m, pal['skin_sh'], .9)
        fill(c, spline([(-70, -196), (-20, -196), (30, -200), (84, -190), (84, -214), (30, -216), (-20, -216), (-70, -206)], True) * m, pal['skin_sh'], .55, blur=3)
        fill(c, spline([(-22, -170), (30, -176), (50, -140), (24, -120), (-16, -130)], True) * m, pal['skin_hi'], .35, blur=12)
        for cl, poly, nn, w0 in fs:
            fill(c, np.concatenate([cl - nn, (cl - nn * .28)[::-1]]), pal['skin_sh'], .95)
            pen(c, (cl + nn * .5)[3:19], w0 * .13, pal['skin_hi'], (.4, .4), .6)
        th = spline([(150, -142), (166, -192), (163, -216), (146, -222), (150, -190), (134, -140), (100, -84), (124, -84)], True) * m
        fill(c, th, pal['skin_sh'], .9)
    for cl, poly, nn, w0 in fs:       # creases and gaps between fingers
        for f in (.36, .68):
            i = int(f / .84 * 15)
            q = np.stack([cl[i] - nn[i] * .8, cl[i] + [0, 3], cl[i] + nn[i] * .7])
            pen(c, spline(q), lw * .7, pal['skin_dp'], (.3, .5), .85)
        q = np.stack([cl[0] - nn[0] * .8 + [0, 1], cl[0] + [0, 5], cl[0] + nn[0] * .8])
        pen(c, spline(q), lw * .75, pal['skin_dp'], (.3, .3), .85)
    for pts in ([(-80, -132), (-30, -150), (20, -172), (44, -194)], [(82, -140), (30, -138), (-24, -112), (-64, -84)], [(80, -146), (36, -124), (14, -70), (22, -6)]):
        pen(c, spline(pts) * m, lw * .85, pal['skin_dp'], (.25, .5), .9)
    outline(c, whole, lw, pal['line'])
    if wound > 0:                     # the mark that remains, turned to light
        w = spline([(-4, -146), (7, -128), (4, -108), (-5, -92), (-13, -110), (-14, -130)], True) * m
        fill(c, w, pal['skin_dp'])
        outline(c, w, lw * .6, pal['line'], alpha=.7)
    return np.array([-4.0 * flip, -118.0])


# ------------------------------------------------------------------ full body
def _sleeve(c, sh, el, wr, pal, t, lw, seed, drape=1.0, wpush=(0, 0), wide=1.0):
    """bell sleeve hung on a two-bone arm; slides to the elbow when the arm is raised"""
    sh, el, wr = (np.array(p, float) for p in (sh, el, wr))
    fore = wr - el
    up = clamp((-fore[1] / (np.linalg.norm(fore) + 1e-6) - .45) / .4)
    if up > 0:                        # bare forearm
        a = np.linspace(0, 1, 14)
        cl = el + np.outer(a, fore * 1.06)
        nn = normals(cl) * np.interp(a, [0, .3, 1], [25, 25, 16])[:, None]
        poly = np.concatenate([cl + nn, (cl - nn)[::-1]])
        fill(c, poly, pal['skin'])
        fill(c, np.concatenate([cl + nn * .15, (cl - nn)[::-1]]) if nn[0, 0] < 0 else np.concatenate([cl + nn, (cl - nn * .15)[::-1]]), pal['skin_sh'])
        outline(c, np.concatenate([cl + nn]), lw, pal['line'], False)
        outline(c, np.concatenate([cl - nn]), lw, pal['line'], False)
        wr = el + fore * lerp(1, .34, up)
    arm = spline([sh, el, wr], n=16)
    n = len(arm)
    u = np.linspace(0, 1, n)
    nn = normals(arm)
    down = np.array([0, 1.0])
    sg = 1 if np.sum(nn[: n // 2, 1]) >= 0 else -1
    nn = nn * sg
    top = arm - nn * np.interp(u, [0, .5, 1], [30, 28, 27])[:, None] * wide
    dr = np.interp(u, [0, .35, .7, 1], [30, 44, 66, 104]) * drape * wide * lerp(1, .8, up)
    sway = np.sin(u * 5 - t * 3 + seed) * 9 * u
    bot = arm + nn * np.interp(u, [0, .5, 1], [34, 28, 24])[:, None] * wide
    bot += np.outer(dr * u ** .6, down) + np.outer(u ** 2, wpush) + np.stack([sway, sway * .4], 1)
    ax = (arm[-1] - arm[-5]) / (np.linalg.norm(arm[-1] - arm[-5]) + 1e-6)
    cuff = spline([top[-1], (top[-1] + bot[-1]) / 2 + ax * 14, bot[-1]], n=8)
    cap = spline([bot[0], arm[0] - (arm[4] - arm[0]) * 1.1, top[0]], n=6)
    poly = np.concatenate([cap, top, cuff, bot[::-1]])
    fill(c, poly, pal['robe'])
    back = spline([bot[-1], (top[-1] + bot[-1]) / 2 - ax * 12, top[-1]], n=8)
    with clip(c, poly):
        mid = arm + (bot - arm) * .42
        fill(c, np.concatenate([mid, (bot + [0, 30])[::-1]]), pal['robe_sh'])
        for k in range(6):
            i = min(n - 1, int((.28 + .13 * k) * n))
            q = spline([arm[max(0, i - 5)], (arm[i] + bot[i]) / 2 + [4, 0], bot[min(n - 1, i + 2)]])
            pen(c, q, 10, pal['robe_dp'], (.7, .1), .6)
            pen(c, q + [5, 0], lw * .7, pal['robe_dp'], (.6, .2), .9)
    fill(c, np.concatenate([cuff, back]), pal['robe_dp'])
    sd = np.sign(sh[0]) or 1
    pen(c, spline([(sd * 46, sh[1] - 41), (sd * 74, sh[1] - 35), top[1], top[5]]), lw * 1.15, pal['line'], (.2, 0))
    pen(c, top[4:], lw * 1.15, pal['line'], (0, 0))
    pen(c, bot[3:], lw * 1.15, pal['line'], (.12, 0))
    pen(c, cuff, lw, pal['line'], (0, 0))
    pen(c, back, lw * .8, pal['line'], (.1, .1))


ARMS = dict(
    open=dict(R=[(-92, -806), (-158, -668), (-236, -560)], L=[(92, -806), (158, -668), (236, -560)], hr=(-148, .30), hl=(148, .30)),
    fall=dict(R=[(-90, -800), (-196, -770), (-296, -842)], L=[(90, -800), (190, -742), (300, -776)], hr=(-52, .30), hl=(66, .30)),
    raise_=dict(R=[(-92, -806), (-196, -752), (-226, -930)], L=[(92, -806), (168, -660), (232, -548)], hr=(-6, .33), hl=(150, .30)),
    wide=dict(R=[(-92, -806), (-226, -764), (-362, -806)], L=[(92, -806), (226, -764), (362, -806)], hr=(-72, .31), hl=(72, .31)),
    rest=dict(R=[(-90, -800), (-132, -640), (-128, -500)], L=[(90, -800), (134, -640), (134, -500)], hr=(-176, .27), hl=(176, .27)),
)


def figure(c, P, pal, t, lw=2.6):
    """Full figure, feet at the origin, about 1000 units tall.
    P: arms, wind (sideways cloth push), lift (cloth rising), step, plus head parameters."""
    P = dict(dict(arms='open', wind=0, lift=0, step=0, mantle=1, flow=1.0, breathe=0), **P)
    ar = ARMS[P['arms']] if isinstance(P['arms'], str) else P['arms']
    w, lift, fl = P['wind'], P['lift'], P['flow']
    hl = P.get('hem', min(lift, 90))                       # the tunic itself stays modest
    ln = pal['line']
    Lx = P.get('light', -1)
    br = P['breathe']
    ripple = lambda x, k: math.sin(t * 2.6 * 1.2 + k * 1.7) * 13 * fl

    # mantle streaming behind
    if P['mantle']:
        nf = 9 if P.get('mfan', 0) > 250 else 6
        for k in sorted(range(nf), key=lambda q: -abs(q / (nf - 1) - .5)):
            f = k / (nf - 1)
            root = np.array([lerp(-66, 118, f), -812 + 16 * abs(f - .5)])
            fan = P.get('mfan', 0) * (f - .5) * 2
            end = root + [fan * 1.25 + w * 2.3 * (0.75 + .3 * f) + lerp(-150, 190, f), 700 + 60 * math.sin(k * 2) - lift * (1.9 - .3 * f)]
            cl = spline([root, root + [fan * .22 + w * .35 + lerp(-60, 74, f), 190 - lift * .10], root + [fan * .72 + w * 1.15 + lerp(-110, 140, f), 450 - lift * .8], end], n=12)
            cl = wind(cl, t, 34 * fl, 6.5, 3.4, k * .8, start=.12)
            pp = dict(pal, hair=pal['sash'], hair_sh=pal['sash_sh'], hair_hi=pal['sash_hi'])
            L, R = ribbon(cl, lerp(176, 92, clamp(lift / 500)), .55, .5, .42 * (1 - clamp(lift / 500)) * (1 - .92 * clamp(P.get('mfan', 0) / 350)))
            poly = np.concatenate([L, R[::-1]])
            fill(c, poly, pal['sash'] if k % 2 else mix(pal['sash'], pal['sash_sh'], .45))
            fill(c, np.concatenate([R, (cl * .55 + R * .45)[::-1]]), pal['sash_sh'])
            pen(c, L * .7 + cl * .3, 9, pal['sash_hi'], (.5, .4), .7)
            outline(c, poly, lw, ln)

    # feet
    st = P['step']
    if P.get('feet', True):
        pt = P.get('point', 0.0)      # toes pointed while adrift
        for sgn in (-1, 1):
            fx, fy = sgn * lerp(40, 27, pt), -10 + (sgn * st) * 16
            leg = spline([(fx - 34, -330), (fx - 31, -230), (fx - 19, fy - 60), (fx - 21, fy - 22), (fx - 28, fy + lerp(6, 14, pt)), (fx - 18, fy + lerp(20, 50, pt)), (fx + 4, fy + lerp(23, 58, pt)),
                          (fx + lerp(24, 19, pt), fy + lerp(14, 40, pt)), (fx + 24, fy - 14), (fx + 19, fy - 60), (fx + 31, -230), (fx + 34, -330)], True)
            fill(c, leg, pal['skin_sh'] if sgn == -Lx else pal['skin'])
            with clip(c, leg):
                fill(c, A((fx - 60, -400), (fx + 60, -400), (fx + 60, -34 - hl * .5), (fx - 60, -20 - hl * .5)), pal['skin_dp'])
                fill(c, spline([(fx - Lx * 4, -340), (fx - Lx * 6, -120), (fx - Lx * 2, fy + 60), (fx - Lx * 60, fy + 60), (fx - Lx * 60, -340)], True), pal['skin_sh'])
            for q in range(4):
                pen(c, A((fx - 17 + q * 10, fy + lerp(18, 48, pt)), (fx - 16 + q * 10, fy + lerp(6, 30, pt))), lw * .6, pal['skin_dp'], (.1, .6))
            wd = np.array([fx, fy - 14])
            fill(c, spline([wd + [0, -8], wd + [4, 0], wd + [0, 8], wd + [-4, 0]], True), pal['skin_dp'])
            outline(c, leg, lw * .9, ln)

    # tunic
    hem = []
    m = 9
    for k in range(m):
        f = k / (m - 1)
        x = lerp(-196, 196, f) + w * (.95 + .2 * f) + ripple(0, k)
        y = -34 + (12 if k % 2 else -10) - hl * (.55 + .5 * abs(f - .5)) + math.sin(t * 3 + k * 2) * 8 * fl
        hem.append((x, y))
    left = [(-44, -846), (-100, -822), (-118, -770), (-98, -690), (-88, -600), (-104, -470), (-140 + w * .35, -290 - hl * .2), (hem[0][0], hem[0][1], 1)]
    right = [(hem[-1][0], hem[-1][1], 1), (140 + w * .42, -290 - hl * .2), (106, -470), (88, -600), (98, -690), (118, -770), (100, -822), (44, -846)]
    hemline = spline(hem, n=8)
    tun = np.concatenate([spline(left), hemline[1:-1], spline(right)])
    fill(c, tun, pal['robe'])
    with clip(c, tun):
        s = -Lx
        sp = [(s * 26, -840), (s * 60, -760), (s * 34, -640), (s * 58, -520), (s * 30 + w * .3, -330), (s * 74 + w * .8, 40), (s * 420 + w, 40), (s * 300, -400), (s * 160, -840)]
        fill(c, spline(sp, True), pal['robe_sh'])
        for k in range(9):
            f = (k + .5) / 9
            x0 = lerp(-78, 78, f)
            hx, hy = hem[k]
            q = spline([(x0, -596 + 22 * math.sin(k * 3)), (x0 * 1.18 + w * .12, -440), (lerp(x0, hx, .55) + 8 * math.sin(k + t * 2), -230), (hx, hy + 14)])
            pen(c, q, 30, pal['robe_sh'] if x0 * s < 10 else pal['robe_dp'], (.85, .02), .8)
            pen(c, q + [13, 0], lw * .85, pal['robe_dp'], (.7, .05), .95)
            if x0 * s < 0:
                pen(c, q - [12, 0], 7, '#ffffff', (.7, .3), .5)
        for k in range(5):
            x0 = -70 + 35 * k
            pen(c, spline([(x0, -800 + 8 * abs(k - 2)), (x0 * .8 + 5, -720), (x0 * .55, -618)]), 12, pal['robe_sh'] if x0 * s < 0 else pal['robe_dp'], (.5, .4), .75)
        pen(c, hemline - [0, 15], 7, pal['sash_hi'], (0, 0), .9)
    outline(c, tun, lw, ln)
    # chest opening
    vee = spline([(-37, -852), (-26, -806), (0, -756, 1), (26, -806), (37, -852)])
    fill(c, vee, pal['skin'])
    with clip(c, vee):
        fill(c, A((-60, -860), (60, -860), (60, -822), (0, -806), (-60, -824)), pal['skin_sh'])
        fill(c, A((0, -860), (60, -860), (60, -740), (2, -740)) * [-Lx, 1], pal['skin_sh'])
    pen(c, vee, 7.5, pal['sash_hi'], (0, 0))
    pen(c, vee, lw * .7, ln, (0, 0), .8)
    # belt
    belt = spline([(-91, -622), (0, -606), (91, -622), (90, -588), (0, -570), (-90, -588)], True)
    fill(c, belt, pal['sash'])
    fill(c, spline([(-Lx * 20, -606), (-Lx * 91, -622), (-Lx * 90, -588), (-Lx * 20, -574)], True), pal['sash_sh'])
    outline(c, belt, lw * .9, ln)
    for k, dx in enumerate((-6, 16)):
        cl = wind(spline([(26, -592), (30 + dx + w * .22, -500 - lift * .1), (34 + dx * 2 + w * .7, -380 - lift * .5)]), t, 13 * fl, 5, 3.3, k)
        L, R = ribbon(cl, 25, .7, .6, .7)
        fill(c, np.concatenate([L, R[::-1]]), pal['sash'] if k else pal['sash_sh'])
        outline(c, np.concatenate([L, R[::-1]]), lw * .8, ln)
    # arms: hand first, then the sleeve over the wrist
    hands = {}
    for key, hk, seed in (('R', 'hr', 0), ('L', 'hl', 3)):
        sh, el, wr = ar[key]
        ang, sc = ar[hk]
        ex = np.array(wr, float) - np.array(el, float)
        ex /= np.linalg.norm(ex)
        hx, hy = np.array(wr, float) + ex * 14
        with at(c, hx, hy, sc, ang):
            hand(c, pal, lw / sc * .85, P.get('spread', .9), P.get('curl', .1), 1, 1 if key == 'R' else -1, Lx)
        a = math.radians(ang)
        px, py = (-4 if key == 'R' else 4), -118
        hands[key] = (hx + sc * (px * math.cos(a) - py * math.sin(a)), hy + sc * (px * math.sin(a) + py * math.cos(a)))
        _sleeve(c, sh, el, wr, pal, t, lw, seed, 1 - lift / 900, (w * .35, -lift * .35))
    # mantle across the chest
    if P['mantle']:
        mt = spline([(36, -848), (92, -838), (124, -800), (116, -740), (70, -690), (0, -640), (-88, -596), (-94, -636), (-30, -694), (24, -760)], True)
        fill(c, mt, pal['sash'])
        with clip(c, mt):
            for k in range(5):
                f = k / 4
                q = spline([(42 + 70 * f, -850 + 26 * f), (40 + 66 * f, -768 + 40 * f), (-20 + 40 * f, -690 + 42 * f), (-100 + 10 * f, -632 + 34 * f)])
                pen(c, q, 14, pal['sash_sh'], (.3, .2), .95)
                pen(c, q - [5, 6], 4, pal['sash_hi'], (.4, .4), .85)
        outline(c, mt, lw, ln)

    # head
    hs = .172
    with at(c, P.get('hx', 0), -932 + br, hs, P.get('tilt', 0)):
        head(c, dict(P, windx=P.get('windx', w * 2.4), windy=P.get('windy', -lift * 1.5)), pal, t, lw / hs * .8)
    return hands
