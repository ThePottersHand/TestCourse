"""Timeline and renderer.

  python render.py --still 12.5 out.png          one frame at a film time
  python render.py --shots golgotha,descent      render shots to build/shots/*.mp4 (4 workers)
  python render.py --all                         every shot
  python render.py --join out.mp4 score.wav [MiB] join shots, add score, two-pass encode to a size (30.5)
  python render.py --stills dir                  scene pictures and poster for index.html
"""
import os
import subprocess
import sys
import importlib
from multiprocessing import Process, Queue

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
OUT = os.path.join(HERE, '..', 'build')
from ink import W, H, FPS, surf

BARF = 64
TL = [  # shot, module, bars
    ('golgotha', 'act1', 3), ('tomb_seal', 'act1', 2), ('descent', 'act1', 2.5), ('throne_room', 'act1', 2.5), ('death_closeup', 'act1', 1.5), ('eyes_open', 'act1', 2.5),
    ('reap', 'act2', 1), ('strike', 'act2', .5), ('stayed', 'act2', 1.5), ('shatter', 'act2', 1), ('glory', 'act2', 3), ('swallowed', 'act2', 2),
    ('captives', 'act3', 2), ('third_day', 'act3', 2), ('risen', 'act3', 3), ('alive', 'act3', 1.5), ('title', 'act3', 3.5),
]


def timeline():
    f = 0
    for n, m, b in TL:
        k = int(b * BARF)
        yield n, m, f, k
        f += k


def frame(name, mod, i, n):
    from fx import finish
    m = importlib.import_module(mod)
    s = surf()
    t = i / FPS
    c = s.getCanvas()
    c.clear(0xFF000000)
    opts = getattr(m, name)(c, t, n / FPS, i)
    return finish(s, i, **opts)


def still(ft, path):
    f = int(round(ft * FPS))
    for n, m, a, k in timeline():
        if a <= f < a + k:
            frame(n, m, f - a, k).makeImageSnapshot().save(path)
            return n, (f - a) / FPS


def _chunk(name, mod, a, b, n, path):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12',
                          '-threads', '1', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', path], stdin=subprocess.PIPE)
    import skia
    for i in range(a, b):
        p.stdin.write(frame(name, mod, i, n).toarray(colorType=skia.kRGBA_8888_ColorType).tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit('encode failed ' + path)


def render(names, workers=4):
    d = os.path.join(OUT, 'shots')
    os.makedirs(d, exist_ok=True)
    jobs = []
    for n, m, a, k in timeline():
        if n in names:
            for old in os.listdir(d):
                if old.startswith(n + '.'):
                    os.remove(os.path.join(d, old))
            for j, x in enumerate(range(0, k, 16)):
                jobs.append((n, m, x, min(k, x + 16), k, os.path.join(d, f'{n}.{j:03d}.mp4')))
    q = Queue()
    for j in jobs:
        q.put(j)
    for _ in range(workers):
        q.put(None)

    def work():
        while (j := q.get()) is not None:
            _chunk(*j)
    ps = [Process(target=work) for _ in range(workers)]
    [p.start() for p in ps]
    [p.join() for p in ps]
    if any(p.exitcode for p in ps):
        raise SystemExit('a worker failed')
    print('rendered', ', '.join(names))


def join(master, audio=None, mib='30.5'):
    """Two-pass encode to a size budget, so the film always fits a 32 MiB per-file host."""
    d = os.path.join(OUT, 'shots')
    lst = os.path.join(OUT, 'list.txt')
    total = 0
    with open(lst, 'w') as f:
        for n, m, a, k in timeline():
            total += k
            for x in sorted(p for p in os.listdir(d) if p.startswith(n + '.')):
                f.write(f"file '{os.path.join(d, x)}'\n")
    akb = 256 if audio else 0
    vkb = int(float(mib) * 8388.608 / (total / FPS)) - akb
    src = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst]
    enc = ['-map', '0:v', '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-b:v', f'{vkb}k', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p',
           '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-passlogfile', os.path.join(OUT, 'x264')]
    subprocess.run(src + enc + ['-pass', '1', '-an', '-f', 'null', os.devnull], check=True)
    if audio:
        enc += ['-map', '1:a', '-c:a', 'aac', '-b:a', f'{akb}k', '-shortest']
    subprocess.run(src + (['-i', audio] if audio else []) + enc + ['-pass', '2', '-movflags', '+faststart', master], check=True)


def stills(out):
    """Scene pictures and poster for the viewing page: name, film time, crop (w:h:x:y), size"""
    wide, bars, top = '1920:1080:0:0', '1428:803:246:138', '1600:900:160:0'
    os.makedirs(out, exist_ok=True)
    shots = {n: (a, k) for n, m, a, k in timeline()}
    for name, shot, t, crop, size in (
            ('golgotha', 'golgotha', 3.6, bars, 640), ('tomb_seal', 'tomb_seal', 2.6, bars, 640), ('descent', 'descent', 4.4, bars, 640), ('throne_room', 'throne_room', 5.4, bars, 640),
            ('eyes_open', 'eyes_open', 3.7, bars, 640), ('reap', 'reap', 1.5, bars, 640), ('stayed', 'stayed', 2.9, bars, 640), ('shatter', 'shatter', .4, bars, 640), ('glory', 'glory', 1.6, wide, 640),
            ('swallowed', 'swallowed', 1.3, wide, 640), ('captives', 'captives', 3.4, top, 640), ('third_day', 'third_day', 3.2, wide, 640), ('risen', 'risen', 5.4, wide, 640), ('alive', 'alive', 2.2, top, 640),
            ('poster', 'swallowed', 1.3, wide, 1280)):
        i = min(shots[shot][1] - 1, int(t * FPS))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(OUT, 'shots', f'{shot}.{i // 16:03d}.mp4'), '-vf', f'select=eq(n\\,{i % 16}),crop={crop},scale={size}:-2:flags=lanczos', '-frames:v', '1', '-q:v', '3',
                        os.path.join(out, name + '.jpg')], check=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == '--still':
        print(still(float(a[1]), a[2]))
    elif a[0] == '--shots':
        render(a[1].split(','))
    elif a[0] == '--all':
        render([n for n, *_ in TL])
    elif a[0] == '--join':
        join(*a[1:])
    elif a[0] == '--stills':
        stills(a[1])
    elif a[0] == '--times':
        for n, m, f, k in timeline():
            print(f'{n:14s} {f / FPS:7.3f}  {k / FPS:6.3f}s  {k}f')
