"""Timeline and renderer.

  python render.py --still 12.5 out.png          one frame at a film time
  python render.py --shots golgotha,descent      render shots to build/shots/*.mp4 (4 workers)
  python render.py --all                         every shot
  python render.py --join                        join shots, add score, write the master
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


def join(master, audio=None, crf='19'):
    d = os.path.join(OUT, 'shots')
    lst = os.path.join(OUT, 'list.txt')
    with open(lst, 'w') as f:
        for n, m, a, k in timeline():
            for x in sorted(p for p in os.listdir(d) if p.startswith(n + '.')):
                f.write(f"file '{os.path.join(d, x)}'\n")
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst]
    if audio:
        cmd += ['-i', audio, '-c:a', 'aac', '-b:a', '256k', '-shortest']
    cmd += ['-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-tune', 'animation', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', master]
    subprocess.run(cmd, check=True)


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
    elif a[0] == '--times':
        for n, m, f, k in timeline():
            print(f'{n:14s} {f / FPS:7.3f}  {k / FPS:6.3f}s  {k}f')
