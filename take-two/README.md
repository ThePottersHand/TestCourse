# Take two: Elizabeth

An acting test for a new film of *The Art of Making Up My Mind* (song by thepottershand, made with Suno).

It opens on page 15 of the 1894 *Pride and Prejudice*, on the line "She is tolerable: but not handsome enough to tempt me". Elizabeth then lifts off Hugh Thomson's page and sings the first two lines. Darcy stays in the drawing behind her.

## How she is drawn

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

## Making the clip

Needs Python 3 with numpy, scipy and Pillow, plus gcc and ffmpeg. The song is not in this folder.

```sh
mkdir -p build
for l in tri ink; do gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC src/$l.c -o build/lib$l.so -lm; done
python3 src/shot.py 1920x1080 24 build/f 0 14.334
sh cut.sh /full/path/to/song.mp3 /full/path/to/out.mp4
```

One 1080p drawing takes about 5 seconds. To share the work, start several copies and add `0/4`, `1/4`, `2/4` or `3/4` at the end.

## Credits

- **Illustration:** Hugh Thomson, *Pride and Prejudice* (London: George Allen, 1894). Page 15, scanned by the Internet Archive (`prideprejudice00aust`), marked there as not in copyright. Darcy's opened eyes at the end are my addition.
- **Base head, face shapes, eyes, teeth and joints:** MakeHuman, CC0 (`assets/mh`).
- **Type:** Baskervville, SIL Open Font License (`assets/Baskervville-OFL.txt`).
