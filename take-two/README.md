# Take two: Elizabeth

Two short tests for a new film of *The Art of Making Up My Mind* (song by thepottershand, made with Suno). Both open on page 15 of the 1894 *Pride and Prejudice*, on the line "She is tolerable: but not handsome enough to tempt me", and cover the first two lines of the song.

| Test | What it is |
| --- | --- |
| `src/book.py` (current) | Hugh Thomson's own Elizabeth and Darcy, reacting. Nobody lip-syncs. A few pen marks change and the rest is timing. |
| `src/shot.py` (dropped) | A sculpted 3D Elizabeth who sings. The verdict was "uncanny valley", so it is kept only for reference. |

## The current test

Everything is in `src/book.py`: `HER` and `HIM` are the held expressions and when they change, `SHOTS` is the camera, `BLUSH` is the colour and `CAPS` is the lyrics. The scan is 400 dots per inch, so his thin lines arrive as wide grey ones. `plate()` turns them back into thin black ones.

```sh
python3 src/book.py 1920x1080 24 build/g 0 15.25
sh cut.sh /full/path/to/song.mp3 /full/path/to/out.mp4 g 15.25
```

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

Both tests need Python 3 with numpy, scipy and Pillow, plus ffmpeg. This one also needs gcc. The song is not in this folder.

```sh
mkdir -p build
for l in tri ink; do gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC src/$l.c -o build/lib$l.so -lm; done
python3 src/shot.py 1920x1080 24 build/f 0 14.334
sh cut.sh /full/path/to/song.mp3 /full/path/to/out.mp4
```

One 1080p drawing takes about 5 seconds. To share the work, start several copies and add `0/4`, `1/4`, `2/4` or `3/4` at the end.

## Credits

- **Illustration:** Hugh Thomson, *Pride and Prejudice* (London: George Allen, 1894). Page 15, scanned by the Internet Archive (`prideprejudice00aust`), marked there as not in copyright. The changed eyes, brows, mouths and blush are additions.
- **Base head, face shapes, eyes, teeth and joints:** MakeHuman, CC0 (`assets/mh`).
- **Type:** Baskervville, SIL Open Font License (`assets/Baskervville-OFL.txt`).
