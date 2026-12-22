"""Anamorphic word sculptures.

Given K camera positions and, for each, a picture (a mask with a tone), place words in space so that the
one rigid cloud reproduces picture k when it is seen from camera k. A word is accepted only if both its
ends and its middle land inside all K pictures; among many accepted candidates the one that falls where
the pictures are still emptiest wins, which evens the ink out in every view at once.
"""
import numpy as np, numba as nb
from PIL import Image, ImageDraw, ImageFont
from engine import *

def text_mask(txt, font, h=600, track=0., stretch=1.):
    """white-on-black picture of a word; returns (img, aspect) cropped to the ink"""
    f = ImageFont.truetype(FONT(font), h); im = Image.new('L', (int(h * 6), int(h * 1.6)), 0); d = ImageDraw.Draw(im); x = h * .3
    for ch in txt: d.text((x, h * 1.2), ch, font=f, fill=255, anchor='ls'); x += f.getlength(ch) + track * h
    a = np.asarray(im.crop(im.getbbox())); return a

def letters_mask(txt, font, slots, H=400, W=1200):
    """each letter fitted to its own slot (x0, x1 in 0..1), so that different words share a skeleton"""
    out = Image.new('L', (W, H), 0)
    for ch, (a, b) in zip(txt, slots):
        g = Image.fromarray(text_mask(ch, font)).resize((max(1, int((b - a) * W)), H), Image.LANCZOS); out.paste(g, (int(a * W), 0))
    return np.asarray(out)

@nb.njit(fastmath=True, cache=True)
def _hit(mask, u, v, hw, hh, W, H):
    x = int((u / hw * .5 + .5) * W); y = int((.5 - v / hh * .5) * H)
    if x < 0 or y < 0 or x >= W or y >= H: return -1
    return y * W + x if mask[y, x] > 0 else -1

@nb.njit(fastmath=True, cache=True)
def _solve(n, wid, em, cams, masks, hw, hh, rows, ylo, yhi, zr, rt, tries, seed, soft):
    """cams: K x 4 x 3 (pos, right, up, fwd), camera plane scale 1 at its distance; hw/hh: half extents of the picture plane through the origin"""
    np.random.seed(seed); K, H, W = masks.shape; gw, gh = W // soft, H // soft
    den = np.zeros((K, gh, gw), np.float32); P = np.zeros((n, 3)); ok = np.zeros(n, np.bool_); dist = np.zeros(K)
    for k in range(K): dist[k] = np.sqrt((cams[k, 0] ** 2).sum())
    ys, xs = np.nonzero(masks[0] > 0); m = len(ys); idx = np.zeros((K, 5), np.int64); best = np.zeros((K, 5), np.int64); p = np.zeros(3); q = np.zeros(3)
    for i in range(n):
        bs = 1e18; got = 0; acc = 0; hwid = wid[i] * em[i] * .5; hhei = em[i] * .22
        for t in range(tries):
            j = np.random.randint(m); u = ((xs[j] + np.random.random()) / W * 2 - 1) * hw[0]; v = (1 - (ys[j] + np.random.random()) / H * 2) * hh[0]
            dz = (np.random.random() * 2 - 1) * zr; s = (dist[0] - dz) / dist[0]
            for c in range(3): p[c] = u * s * cams[0, 1, c] + v * s * cams[0, 2, c] - dz * cams[0, 3, c]
            if rows > 0:
                r = np.floor((p[1] - ylo) / (yhi - ylo) * rows); p[1] = ylo + (r + .5) / rows * (yhi - ylo)
            good = True; sc = 0.
            for k in range(K):
                for e in range(5):
                    a = -1. if e in (0, 3) else (1. if e in (1, 4) else 0.); b = -1. if e < 2 else (1. if e > 2 else 0.)
                    if e == 2: a = 0.
                    for c in range(3): q[c] = p[c] + rt[c] * hwid * a - cams[k, 0, c]
                    q[1] += hhei * b
                    z = q[0] * cams[k, 3, 0] + q[1] * cams[k, 3, 1] + q[2] * cams[k, 3, 2]
                    uu = (q[0] * cams[k, 1, 0] + q[1] * cams[k, 1, 1] + q[2] * cams[k, 1, 2]) / z * dist[k]
                    vv = (q[0] * cams[k, 2, 0] + q[1] * cams[k, 2, 1] + q[2] * cams[k, 2, 2]) / z * dist[k]
                    h = _hit(masks[k], uu, vv, hw[k], hh[k], W, H)
                    if h < 0: good = False; break
                    idx[k, e] = h
                if not good: break
            if not good: continue
            acc += 1
            for k in range(K):
                sk = 0.
                for e in range(5):
                    y, x = idx[k, e] // W, idx[k, e] % W; sk = max(sk, den[k, min(y // soft, gh - 1), min(x // soft, gw - 1)] / masks[k, y, x])
                sc += sk
            if sc < bs:
                bs = sc; got += 1; ok[i] = True
                for c in range(3): P[i, c] = p[c]
                for k in range(K):
                    for e in range(5): best[k, e] = idx[k, e]
            if bs == 0 or acc >= 14: break
        if ok[i]:
            for k in range(K):
                for e in range(5):
                    y, x = best[k, e] // W, best[k, e] % W; den[k, min(y // soft, gh - 1), min(x // soft, gw - 1)] += 1
    return P, ok, den

def sculpt(pics, az, D, height, wid, em, face_az, rows=0, depth=1.2, tries=3000, seed=1, soft=6, half_w=None):
    """pics: list of HxW float pictures (0 = empty, else tone), az: view azimuths in degrees, D: camera distance"""
    H, W = pics[0].shape; masks = np.stack(pics).astype('f4'); cams = []
    for a in az:
        a = np.radians(a); pos = np.array([np.sin(a), 0, np.cos(a)]) * D; f = -pos / D; r = np.array([np.cos(a), 0, -np.sin(a)]); cams.append([pos, r, [0, 1, 0], f])
    hh = np.full(len(az), height / 2); hw = np.array(half_w) if half_w is not None else hh * W / H; fa = np.radians(face_az); rt = np.array([np.cos(fa), 0, -np.sin(fa)])
    P, ok, den = _solve(len(wid), np.asarray(wid, 'f8'), np.asarray(em, 'f8'), np.array(cams, 'f8'), masks, hw.astype('f8'), hh, rows, -height * .62, height * .62, depth, rt, tries, seed, soft)
    return P, ok, rt
