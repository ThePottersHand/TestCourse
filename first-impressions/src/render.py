"""Render the film. python3 src/render.py WxH fps outdir [t0 t1]   resumable: frames already on disk are kept.
Each frame is written as a JPEG, so the encoder can be re-run without drawing again."""
import sys, os, time
from multiprocessing import Pool
W, H = map(int, sys.argv[1].split('x')); FPS = float(sys.argv[2]); OUT = sys.argv[3]
def go(k):
    global ra
    import film; from PIL import Image
    p = f'{OUT}/{k:05d}.jpg'
    if os.path.exists(p): return 0
    if 'ra' not in globals(): ra = film.Raster(W, H)
    f = film.frame(ra, k / FPS, fps=FPS); Image.fromarray(f).save(p + '.tmp', 'JPEG', quality=95, subsampling=0); os.replace(p + '.tmp', p); return 1
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); t0, t1 = map(float, sys.argv[4:6]) if len(sys.argv) > 5 else (0, 151.32)
    ks = [k for k in range(int(t0 * FPS), int(t1 * FPS + .5)) if not os.path.exists(f'{OUT}/{k:05d}.jpg')]; s = time.time(); n = 0
    with Pool(4) as p:
        for i, d in enumerate(p.imap_unordered(go, ks, chunksize=6)):
            n += d
            if i % 120 == 119: print(i + 1, 'of', len(ks), round((time.time() - s) / (i + 1), 3), 's/frame', flush=True)
    print('done', len(ks), round(time.time() - s), 's', flush=True)
