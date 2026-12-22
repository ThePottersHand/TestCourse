"""who they are, and what their faces can do"""
import numpy as np, human as H
def both(d): return {k.replace('@', s): v for k, v in d.items() for s in (('l', 'r') if '@' in k else ('',))}
LIZZY = both({'macrodetails/caucasian-female-young': 1, 'macrodetails/universal-female-young-averagemuscle-averageweight': .6, 'macrodetails/universal-female-young-averagemuscle-minweight': .4,
    'head/head-oval': .62, 'forehead/forehead-scale-vert-decr': .55, 'head/head-scale-vert-decr': .10, 'head/head-scale-horiz-decr': .20, 'head/head-back-scale-depth-decr': .15,
    'eyes/@-eye-scale-incr': .34, 'eyes/@-eye-corner2-up': .38, 'eyes/@-eye-height2-incr': .15, 'eyes/@-eye-bag-decr': .5,
    'nose/nose-scale-horiz-decr': .34, 'nose/nose-scale-vert-decr': .10, 'nose/nose-point-up': .16, 'nose/nose-point-width-decr': .35, 'nose/nose-width2-decr': .35, 'nose/nose-width3-decr': .30, 'nose/nose-volume-decr': .20,
    'mouth/mouth-scale-horiz-decr': .06, 'mouth/mouth-upperlip-volume-incr': .35, 'mouth/mouth-lowerlip-volume-incr': .32, 'mouth/mouth-cupidsbow-incr': .35, 'mouth/mouth-angles-up': .24,
    'chin/chin-width-decr': .40, 'chin/chin-jaw-drop-decr': .20, 'cheek/@-cheek-bones-incr': .45, 'cheek/@-cheek-inner-decr': .20,
    'neck/neck-scale-horiz-decr': .35, 'neck/neck-scale-depth-decr': .30, 'neck/neck-scale-vert-decr': .30, 'torso/torso-scale-horiz-decr': .75})
U = 'expression/units/caucasian/'; SIDE = {'L': 'left', 'R': 'right'}
MUSCLE = {'open': 'mouth-open', 'smile': 'mouth-corner-puller', 'frown': 'mouth-depression', 'press': 'mouth-compression', 'pucker': 'mouth-protusion', 'purse': 'mouth-pursing', 'wide': 'mouth-retraction', 'part': 'mouth-part-later', 'lips': 'mouth-parling',
    'funnel': 'mouth-eversion', 'lipup': 'mouth-elevation', 'sneer': 'mouth-upward-retraction', 'grim': 'mouth-depression-retraction', 'neck': 'neck-platysma', 'nose': 'nose-compression', 'nosedown': 'nose-depression'}
for s, n in SIDE.items(): MUSCLE |= {'shut' + s: f'eye-{n}-closure', 'wideeye' + s: f'eye-{n}-opened-up', 'squint' + s: f'eye-{n}-slit', 'browdown' + s: f'eyebrows-{n}-down', 'browout' + s: f'eyebrows-{n}-extern-up', 'browin' + s: f'eyebrows-{n}-inner-up', 'brow' + s: f'eyebrows-{n}-up', 'flare' + s: f'nose-{n}-dilatation', 'nosewing' + s: f'nose-{n}-elevation'}
EYE, LASH, TEETH, TONGUE = [H.Proxy(H.X + 'sys/' + p) for p in ('eyes/high-poly/high-poly', 'eyelashes/eyelashes01/eyelashes01', 'teeth/teeth_base/teeth_base', 'tongue/tongue01/tongue01')]

class Head:
    def __init__(s, shape, low=5.2, lev=2):
        s.rest = H.BASE + H.morph(shape); f = H.FACES[H.GROUP == 'body']; s.skin = H.Smooth(len(s.rest), f[(s.rest[f][:, :, 1] > low).all(1)], lev)
        s.rest_eye = EYE.fit(s.rest); s.eyes = []
        for m in (s.rest_eye[:, 0] > 0, s.rest_eye[:, 0] < 0):
            fs = EYE.f[m[EYE.f].all(1)]; S = H.Smooth(len(s.rest_eye), fs, 1); v = s.rest_eye[S.used]; c = v[v[:, 2] < np.quantile(v[:, 2], .8)]; A = np.c_[2 * c, np.ones(len(c))]; q = np.linalg.lstsq(A, (c**2).sum(1), rcond=None)[0]; s.eyes.append((S, q[:3], np.sqrt(q[3] + q[:3] @ q[:3])))
        s.teeth = H.Smooth(len(TEETH.v0), TEETH.f, 0); s.tongue = H.Smooth(len(TONGUE.v0), TONGUE.f, 1); s.lash = H.Smooth(len(LASH.v0), LASH.f, 1)
    def pose(s, gaze=(0, 0), **m):
        """gaze: degrees (to her left, up). A name without L or R moves both sides."""
        w = {}
        for k, v in m.items():
            for n in ([k] if k in MUSCLE else [k + 'L', k + 'R']): w[U + MUSCLE[n]] = w.get(U + MUSCLE[n], 0) + v
        # the upper lids ride on the eyeballs
        for n in 'LR': k = U + MUSCLE['shut' + n]; w[k] = w.get(k, 0) + max(0, -gaze[1]) / 62; k = U + MUSCLE['wideeye' + n]; w[k] = w.get(k, 0) + max(0, gaze[1]) / 60
        V = s.rest + H.morph(w); a, b = np.radians(gaze); eyes = []
        R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]) @ np.array([[1, 0, 0], [0, np.cos(b), np.sin(b)], [0, -np.sin(b), np.cos(b)]])
        for S, c, r in s.eyes: v = S(s.rest_eye); eyes.append(((v - c) @ R.T + c, S.T, c, r, R[:, 2]))
        return V, eyes
def eyecolour(v, c, r, ax, iris=(.30, .20, .12)):
    d = (v - c) / np.linalg.norm(v - c, axis=1, keepdims=True); a = np.degrees(np.arccos(np.clip(d @ ax, -1, 1))); o = np.tile([.93, .92, .90], (len(v), 1)); o[a < 27] = iris; o[a < 12] = .02; return o
