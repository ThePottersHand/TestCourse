"""contact sheet: python3 sheet.py out.jpg WxH cols t t t ..."""
import sys, time
from multiprocessing import Pool
def go(a):
    i, t, W, H = a
    import film; t0 = time.time(); ra = film.Raster(W, H); f = film.frame(ra, t, sub=SUB).copy(); return i, t, f, time.time() - t0
SUB = None
if __name__ == '__main__':
    import numpy as np; from PIL import Image, ImageDraw
    out, wh, cols = sys.argv[1], sys.argv[2], int(sys.argv[3]); W, H = map(int, wh.split('x')); ts = [float(x) for x in sys.argv[4:]]
    with Pool(4) as p: r = p.map(go, [(i, t, W, H) for i, t in enumerate(ts)], chunksize=max(1, len(ts) // 8))
    rows = -(-len(ts) // cols); im = Image.new('RGB', (W * cols, H * rows))
    for i, t, f, dt in r: q = Image.fromarray(f); ImageDraw.Draw(q).text((4, 2), f'{t:.2f} {dt:.1f}s', fill=(255, 0, 80)); im.paste(q, (i % cols * W, i // cols * H))
    im.save(out, quality=88); print('avg s/frame', np.mean([x[3] for x in r]))
