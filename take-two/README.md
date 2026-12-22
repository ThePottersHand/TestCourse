# Take two: The Art of Making Up My Mind, inside the book

A film of *The Art of Making Up My Mind* (song by thepottershand, made with Suno), set inside the 1894 *Pride and Prejudice* illustrated by Hugh Thomson. Every picture is his. Nobody lip-syncs: the song is what Elizabeth is thinking. One small thing changes in each picture, such as an eye, a lid or the scales.

It opens on Darcy's line "She is tolerable: but not handsome enough to tempt me". At the end, three words fade off the page.

| File | What it is |
| --- | --- |
| `src/film.py` | **The film**, 2 min 31 s |
| `src/book.py` | The 15-second test that led to it |
| `src/shot.py` | An earlier test with a sculpted 3D Elizabeth who sings. The verdict was "uncanny valley", so it is kept only for reference |

## How the film works

Everything is in `src/film.py`:

- `SHOTS` is the cut: when each shot starts, which picture, and where the camera goes.
- `ACT` is the acting: which eyes change, and when. Anything not listed is left as Thomson drew it.
- `TIPS` and `WORDS` run the scales, `WARM` is the blush and `CAPS` is the lyrics.
- `restore()` cleans up the scans. They are 400 dots per inch, so his thin lines arrive as wide grey ones, and this turns them back into thin black ones.

## Making it

You need Python 3 with numpy, scipy, Pillow and numba, plus ffmpeg. The song is not in this folder.

```sh
python3 src/film.py plates                              # restore the drawings once, about 4 minutes
python3 src/film.py 1920x1080 24 build/h 0 151.334      # draw every frame
sh join.sh /full/path/to/song.mp3 /full/path/to/out.mp4
```

A 1080p frame takes well under a second. To share either Python step between processes, start several copies and add `0/4`, `1/4`, `2/4` or `3/4` at the end. For a quick draft, use `640x360 12`.

The 15-second test: `python3 src/book.py 1920x1080 24 build/g 0 15.25`, then `sh cut.sh song.mp3 out.mp4 g 15.25`.

## The dropped test: how she is drawn

She is a sculpted 3D head with 34 face muscles. Every frame is redrawn as pen strokes, twelve drawings a second. No image or video generator is used.

| File | What it does |
| --- | --- |
| `src/act.py` | The performance: mouth shapes, brows, glances, head, blinks and blush, timed to the song |
| `src/shot.py` | The page, the camera, the handover and the captions |
| `src/figure.py` | Elizabeth: skin, gown, eyes, lashes, mouth and blush as pen strokes |
| `src/hair.py` | Her hair, lock by lock |
| `src/lizzy.py`, `src/human.py`, `src/rig.py` | Her features, face muscles and joints |
| `src/ink.py`, `src/ink.c` | Pen strokes and outlines |
| `src/clay.py`, `src/tri.c` | The camera and what hides what |

### Making it

Needs Python 3 with numpy, scipy and Pillow, plus gcc and ffmpeg. The song is not in this folder.

```sh
mkdir -p build
for l in tri ink; do gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC src/$l.c -o build/lib$l.so -lm; done
python3 src/shot.py 1920x1080 24 build/f 0 14.334
sh cut.sh /full/path/to/song.mp3 /full/path/to/out.mp4
```

One 1080p drawing takes about 5 seconds. To share the work, start several copies and add `0/4`, `1/4`, `2/4` or `3/4` at the end.

## Credits

- **Illustration:** Hugh Thomson, *Pride and Prejudice* (London: George Allen, 1894). Nine pages (15, 24, 95, 221, 228, 235, 253, 339 and the frontispiece), scanned by the Internet Archive (`prideprejudice00aust`), marked there as not in copyright. The changed eyes, brows, mouths and blush are additions.
- **Base head, face shapes, eyes, teeth and joints:** MakeHuman, CC0 (`assets/mh`).
- **Type:** Baskervville, SIL Open Font License (`assets/Baskervville-OFL.txt`).
