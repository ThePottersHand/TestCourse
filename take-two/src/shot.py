"""page 15 of the 1894 edition, and the woman on it. python3 src/shot.py WxH fps outdir [t0 t1] [every]"""
import sys, os, time, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import clay as C, figure as Fg, act
from ink import ss
A = os.path.join(os.path.dirname(__file__), '..', 'assets') + '/'
PAGE = Image.open(A + 'page-15.jpg').convert('RGB'); PW, PH = PAGE.size
FACE = np.array([421., 1337.]); K0 = 960.                       # where Thomson put her face, and how big (our head at the same size)
low = np.asarray(PAGE.resize((PW // 8, PH // 8), Image.BOX).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(6)).resize((PW, PH), Image.BICUBIC), np.float32) / 255
_p = np.asarray(PAGE, np.float32) / 255; INK = np.clip((low - _p).mean(2) * 1.55 - .06, 0, 1); FIBRE = np.clip(_p / np.maximum(low, .3), .92, 1.05) * (INK[..., None] < .05) + (INK[..., None] >= .05); INKI = Image.fromarray((INK * 255).astype('u1')); LOWI = Image.fromarray((low * 255).astype('u1'))
_m = Image.new('L', (PW, PH)); ImageDraw.Draw(_m).polygon([(300, 1175), (440, 1150), (510, 1260), (520, 1440), (570, 1520), (585, 1760), (560, 2300), (300, 2300), (230, 1560), (260, 1430), (310, 1390)], fill=255); HER = _m.filter(ImageFilter.GaussianBlur(14))
CAM = [(0.0, (950, 2700, 1.03)), (1.12, (950, 2700, 1.075)), (1.66, (1120, 1130, 1.55)), (1.78, (1090, 1135, 1.55)), (2.30, (812, 1240, 1.60)), (3.3, (838, 1262, 1.66)), (8.3, (846, 1256, 1.74)), (13.10, (856, 1246, 1.84)), (13.36, (850, 1250, 1.78)), (20, (850, 1250, 1.80))]
GROW = [(0, 0), (2.70, 0), (3.25, 1), (20, 1)]; NEAR = [(0, (.262, .490, 4350)), (8.3, (.262, .490, 4550)), (11.2, (.262, .490, 4650)), (13.10, (.270, .487, 5000)), (13.36, (.255, .490, 4750)), (20, (.255, .490, 4800))]
def eyes(im):
    """he looks at her: Thomson's lowered lids opened, in the same pen"""
    im = im.copy(); q = 4; box = (1110, 985, 1200, 1030); a = im.crop(box).resize(((box[2] - box[0]) * q, (box[3] - box[1]) * q), 3); d = ImageDraw.Draw(a); P = lambda x, y: ((x - box[0]) * q, (y - box[1]) * q)
    for (cx, cy, w) in ((1136.5, 1011.5, 9.5), (1176, 1009.5, 10.5)):
        d.ellipse([*P(cx - w - 1, cy - 5.5), *P(cx + w + 1, cy + 8)], fill=0); t = np.linspace(np.pi, 0, 24); d.line([P(cx + w * np.cos(k), cy - 5.0 * np.sin(k)**.8) for k in t], fill=255, width=6); d.line([P(cx + w * .8 * np.cos(k), cy + 4.0 * np.sin(k)) for k in t], fill=170, width=3); x = cx - w * .40; d.ellipse([*P(x - 3.4, cy - 3.9), *P(x + 3.4, cy + 2.9)], fill=255); d.ellipse([*P(x - .2, cy - 2.6), *P(x + 1.6, cy - .8)], fill=0)
    im.paste(a.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2]); return im
INKO = eyes(INKI); _q = Image.new('L', (PW, PH)); [ImageDraw.Draw(_q).rectangle(b_, fill=255) for b_ in ((1000, 2668, 1830, 2742), (80, 2752, 1078, 2830))]; SAID = _q.filter(ImageFilter.GaussianBlur(7))
LOOK = 13.10
def cam_at(t): i = max(0, np.searchsorted([k[0] for k in CAM], t, 'right') - 1); (a, x), (b, y) = CAM[i], CAM[min(i + 1, len(CAM) - 1)]; q = act.ez(np.clip((t - a) / max(b - a, 1e-6), 0, 1)); x, y = np.array(x, float), np.array(y, float); z = np.exp(np.log(x[2]) * (1 - q) + np.log(y[2]) * q); return np.array([*(x[:2] * (1 - q) + y[:2] * q), z])
LINES = [(3.18, 8.55, [("I", 3.18), ("swear", 4.3), ("that", 4.74), ("boy", 5.36), ("is", 5.94), ("just", 6.54), ("the", 6.92), ("worst", 7.44)]), (8.78, 13.1, [("And", 8.78), ("he’s", 9.86), ("the", 10.46), ("worst", 10.7), ("to", 11.2), ("think", 11.5), ("about", 11.82)])]
_rng = np.random.default_rng(1); GR = _rng.normal(size=(1100, 1940)).astype(np.float32); GR = np.asarray(Image.fromarray(GR).filter(ImageFilter.GaussianBlur(.8))) if False else GR
def order_(wake, W, H): return np.clip(wake * 1.5 - .5 * np.asarray(Image.fromarray(np.random.default_rng(8).random((H // 30 + 2, W // 30 + 2)).astype(np.float32)).resize((W, H), Image.BICUBIC)), 0, 1)
class Shot:
    def __init__(s, W, H): s.W, s.H, s.L = W, H, Fg.Lady(); s.sw = act.swing([k / 12 for k in range(0, 12 * 15)]); s.last = None
    def page(s, img, c, mode): W, H = s.W, s.H; z = c[2] * H / 1080; return img.transform((W, H), Image.AFFINE, (1 / z, 0, c[0] - W / 2 / z, 0, 1 / z, c[1] - H / 2 / z), mode)
    def frame(s, t):
        W, H = s.W, s.H; t = np.floor(t * 12 + 1e-6) / 12 if t >= 3.25 else t; c = cam_at(t); z = c[2] * H / 1080; tt = np.floor(t * 12 + 1e-6) / 12; paper = np.asarray(s.page(LOWI, c, Image.BICUBIC), np.float32) / 255
        ink = np.asarray(s.page(INKO if t >= LOOK else INKI, c, Image.BICUBIC), np.float32) / 255; sharp = np.clip((c[2] - 1.1) / .5, 0, 1); ink = ink * (1 - sharp) + ss(.22, .62, ink) * sharp
        if t < 1.7: ink = ink * (1 - .66 * ss(.10, .45, t) * (1 - ss(1.15, 1.5, t)) * (1 - np.asarray(s.page(SAID, c, Image.BILINEAR), np.float32) / 255))
        wake = ss(2.36, 2.70, t); her = np.asarray(s.page(HER, c, Image.BILINEAR), np.float32) / 255
        cov = np.zeros((H, W), np.float32); wash = np.zeros((H, W), np.float32); lip = wash
        if wake > 0:
            f, g, b = act.moment(tt); s.L.pose(f, g, b, s.sw[min(s.sw, key=lambda q: abs(q - tt))]); g_ = float(act.key([(q, (v,)) for q, v in GROW], t)[0]); nr = act.key(NEAR, t); k = float(np.exp(np.log(K0 * z) * (1 - g_) + np.log(nr[2] * H / 1080) * g_)); at = (((FACE[0] - c[0]) * z + W / 2) * (1 - g_) + nr[0] * W * g_, ((FACE[1] - c[1]) * z + H / 2) * (1 - g_) + nr[1] * H * g_); cm = C.camera(-14, 3, 16, (0, s.L.ey - .48, .3), 10, W, H); cm = (cm[0], cm[1], k, at)
            cov, *_ = s.L.draw(cm, W, H + 32, seed=int(round(tt * 12)) % 3, scale=1., blush=float(act.key(act.BLUSH, tt))); bl = float(act.key(act.BLUSH, tt)); cov = cov[:H]; s.L.wash, s.L.lipmap, s.L.solid = s.L.wash[:H], s.L.lipmap[:H], s.L.solid[:H]; s.L.rose = s.L.rose[:H] if bl > 0 else None; wash = bl * .27 * ss(.04, 1.0, s.L.wash); lip = s.L.lipmap * bl * .42; rl = s.L.rose if bl > 0 else wash; wash = np.maximum(wash, rl * .72 * order_(wake, W, H))
            hl = 2 * int(3.5 * H / 1080 * g_ + .5) + 1; solid = np.asarray(Image.fromarray((s.L.solid * 255).astype('u1')).filter(ImageFilter.MaxFilter(hl)).filter(ImageFilter.GaussianBlur(1.0)), np.float32) / 255; order = np.clip(wake * 1.5 - .5 * np.asarray(Image.fromarray(np.random.default_rng(8).random((H // 30 + 2, W // 30 + 2)).astype(np.float32)).resize((W, H), Image.BICUBIC)), 0, 1); below = ss(1.05, 1.45, (np.arange(H)[:, None] - at[1]) / (k / 16)) * (1 - ss(.10, .45, g_)); solid = solid * (1 - below); cov = cov * (1 - below); hide = np.maximum(her * np.maximum(ss(0, .7, wake) * (1 - below), ss(.05, .40, g_)), solid * order); yy_ = np.arange(H)[:, None] / H; ink = ink * (1 - hide) * (1 - .34 * wake) * (1 - ss(.70, .82, yy_ + .02 * np.sin(np.arange(W)[None] / W * 9)) * ss(2.7, 3.2, t)); cov = cov * order
        ink = np.maximum(ink, cov)
        for a, b_, ws_ in LINES:
            if t < a or t > b_ + .35: continue
            out = 1 - ss(b_, b_ + .35, t); u = H / 1080; big = [ImageFont.truetype(A + 'Baskervville-500i.ttf', int(62 * u))] * len(ws_); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); sp = 19 * u; w = [f_.getlength(q) for f_, (q, _) in zip(big, ws_)]; x = W * .655 - (sum(w[:4]) + 3 * sp) / 2; y = H * .815; rows = [(0, 4), (4, len(ws_))]
            for r, (i, j) in enumerate(rows):
                x = W * .765 - (sum(w[i:j]) + (j - i - 1) * sp) / 2
                for q in range(i, j): al = ss(ws_[q][1] - .04, ws_[q][1] + .12, t); d.text((x, y + r * 78 * u), ws_[q][0], font=big[q], fill=int(255 * al)); x += w[q] + sp
            ink = np.maximum(ink, np.asarray(im, np.float32) / 255 * out * .96)
        dark = np.array([.115, .085, .085], np.float32); rose = np.array([.86, .20, .30], np.float32); q = np.clip(wash + lip * (1 - wash), 0, 1)[..., None] * wake; col = paper * (1 - q) + paper * rose * 1.12 * q; tex = 1 + .012 * GR[:H, :W, None] if H <= 1100 else 1; ink = ink[..., None] * (.95 + .05 * GR[:H, :W, None].clip(-1, 1)); im = (col * tex) * (1 - ink) + dark * ink
        yy, xx = np.mgrid[0:H, 0:W]; vg = 1 - .20 * (((xx / W - .5) / .72)**2 + ((yy / H - .5) / .72)**2)**1.4; return (np.clip(im * vg[..., None], 0, 1) * 255 + .5).astype('u1')
if __name__ == '__main__':
    W, H = map(int, sys.argv[1].split('x')); fps = float(sys.argv[2]); out = sys.argv[3]; os.makedirs(out, exist_ok=True); t0, t1 = (float(a) for a in sys.argv[4:6]) if len(sys.argv) > 5 else (0, 14.2); part, parts = (int(a) for a in sys.argv[6].split('/')) if len(sys.argv) > 6 else (0, 1)
    a = time.time(); s = Shot(W, H); ks = [k for k in range(int(round(t0 * fps)), int(round(t1 * fps))) if not (k / fps >= 3.25 and fps == 24 and k % 2)][part::parts];         # on twos: cut.sh repeats each drawing a = time.time()
    for k in ks:
        f = f'{out}/{k:05d}.jpg'
        if os.path.exists(f): continue
        Image.fromarray(s.frame(k / fps)).save(f + '.tmp', 'JPEG', quality=95, subsampling=0); os.replace(f + '.tmp', f)
    print('done', part, len(ks), round(time.time() - a), 's')
