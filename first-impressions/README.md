# It depends where you stand

A music video for *The Art of Making Up My Mind* in which everything on screen is made of the words of
*Pride and Prejudice* (first called *First Impressions*): all 121,980 of them, in one shot with no cuts.

The chorus is a single rigid sculpture of 6,200 words. From 45° to the left it reads LIKE, from 45° to the right
it reads HATE, and from exactly halfway it reads LOVE. The camera swings through the middle every time she
changes her mind (first at about 0:40) and only stops there on the last word of the last chorus (2:14).

| file | what it does |
| --- | --- |
| `src/book.py` | the novel as words, paragraphs, italics and chapters |
| `src/solve.py` | places words so that a cloud reads as a different picture from each of several viewpoints |
| `src/figures.py` | the silhouettes, drawn as splines |
| `src/forms.py` | every world the words settle into: a place, direction, size and ink for each of them |
| `src/film.py` | the timeline: living forms, transitions, camera, ink floods, sung words, one frame |
| `src/raster.c`, `src/engine.py` | draws hundreds of thousands of words a frame, with depth of field, motion blur and glow |
| `src/sheet.py`, `src/render.py` | contact sheets; the resumable full render |
| `encode.sh`, `src/split.py` | the frames and the song as one film; the film as parts a page can carry |
| `src/export_web.py`, `web/index.html` | the page, with the chorus sculpture live in WebGL |

## Make it

Needs Python 3 with numpy, scipy, numba, Pillow and fontTools, a C compiler, and ffmpeg. The song is not in the repository.

    mkdir -p build/site
    gcc -O3 -march=native -ffast-math -shared -fPIC src/raster.c -o build/libraster.so -lm
    python3 src/engine.py                        # the type: every word of the book at every size
    python3 src/forms.py                         # the forms, cached in build/
    python3 src/sheet.py look.jpg 640x360 4 6 18 33.8 37.8 40.36 42 73 99 103.4 134.6
    python3 src/render.py 1920x1080 30 build/fin # about 40 minutes on four cores; run it again to resume
    ./encode.sh song.mp3                         # build/film.mp4, build/site/film-light.mp4
    python3 src/split.py
    python3 src/export_web.py
    cp web/index.html build/site/

After changing the timeline or a form, delete `build/sources.json` (which word each sung word is lifted from)
and the `build/form-*.npz` it touched.

`assets/lyrics-timing.json` holds the start and end of every sung word, the sections and the beats.
The novel is Project Gutenberg's edition 1342, in the public domain. Baskervville, Alfa Slab One and Ultra are under the SIL Open Font License.
