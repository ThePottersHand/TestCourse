"""Hand the LIKE / HATE / LOVE sculpture to the web page: the same words in the same places, plus an atlas of their type."""
import numpy as np
from PIL import Image
from forms import *
OUT = B('site') + '/'
f = load(['words3'])['words3']; i = np.nonzero(f['sc'] & (f['A'] > .1))[0]; bl = np.load(B('blob.npy'), mmap_mode='r'); tex = np.load(B('tex.npy'))
t = bk.tid[i]; u, inv = np.unique(t, return_inverse=True); PAD, W = 6, 4096; EM = 38
def pic(k):
    """glyph picture at EM px per em, whichever cut the word uses"""
    r = tex[k]; m = 0 if r['em'] < 60 else 1; h, w = r['h'][m], r['w'][m]; a = np.asarray(bl[r['off'][m]:r['off'][m] + h * w]).reshape(h, w); s = EM / (r['em'] / 2 ** m)
    if abs(s - 1) > .01: a = np.asarray(Image.fromarray(a).resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS))
    return a, r['ax'] / r['em'], r['ay'] / r['em']
P = [pic(k) for k in u]; o = np.argsort([-p[0].shape[0] * 10000 - p[0].shape[1] for p in P]); x = y = PAD; row = 0; pos = np.zeros((len(u), 4), int)
for k in o:
    h, w = P[k][0].shape
    if x + w + PAD > W: x = PAD; y += row + PAD; row = 0
    pos[k] = x, y, w, h; x += w + PAD; row = max(row, h)
H = 2 ** int(np.ceil(np.log2(y + row + PAD))); a = np.zeros((H, W), 'u1')
for k, (x, y, w, h) in enumerate(pos): a[y:y + h, x:x + w] = P[k][0]
Image.fromarray(((a.astype(int) + 8) // 17 * 17).astype('u1')).save(OUT + 'type.png', optimize=True)
an = np.array([[p[1], p[2]] for p in P])[inv]; r = np.stack([f['ra'][i], f['rb'][i], f['rc'][i], f['v'][i]], 1)
with open(OUT + 'sculpture.csv', 'w') as c:
    c.write('word,x,y,z,size,atlas_x,atlas_y,atlas_w,atlas_h,anchor_x,anchor_y,buried_left,buried_right,buried_middle,tint\n')
    for k, j in enumerate(i): c.write('"%s",%s\n' % (bk.words[j].replace('"', '""'), ','.join(f'{v:.4g}' if abs(v) < 1 else f'{v:.5g}' for v in [*f['P'][j], f['S'][j], *pos[inv[k]], *an[k], *r[k]])))
print(len(i), 'words', len(u), 'cuts', a.shape)
# the floor: a tile of prose
em = 30; w, h = 2048, 1024; fl = Image.new('L', (w, h)); from PIL import ImageFont, ImageDraw; fo = ImageFont.truetype(FONT('Baskervville-600.ttf'), em); d = ImageDraw.Draw(fl); k = 20000; rows = 22
for r in range(rows):
    ln = []; tot = 0
    while tot + fo.getlength(bk.words[k]) + 9 < w: ln.append(bk.words[k]); tot += fo.getlength(bk.words[k]) + 9; k += 1
    gap = (w - (tot - 9 * len(ln))) / len(ln); x = gap / 2
    for s in ln: d.text((x, (r + .72) * h / rows), s, fill=255, font=fo, anchor='ls'); x += fo.getlength(s) + gap
fl.save(OUT + 'floor.png', optimize=True)
