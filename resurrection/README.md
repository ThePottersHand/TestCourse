# He Is Risen

An original anime short of Christ's victory over death. 93 seconds, 1920×1080, 24 fps, stereo.

**Watch:** `he-is-risen.mp4`, or open `index.html` beside it.

## The film

| Time | Shot | On screen |
|---|---|---|
| 0:00 | Golgotha under a darkened sun | "It is finished." (John 19:30) |
| 0:08 | The stone closes the tomb | |
| 0:13 | He descends among the dead | He went down into the realm of the dead. |
| 0:20 | Death enthroned | All who enter here are mine. |
| 0:27 | Death, close | No one walks out. |
| 0:31 | His eyes open | I am the resurrection and the life. (John 11:25) |
| 0:37 | The scythe falls | |
| 0:41 | The point is stopped by the pierced hand | |
| 0:45 | The scythe shatters | |
| 0:48 | Glory | O Death, where is your victory? O Death, where is your sting? (1 Cor 15:55) |
| 0:56 | Death is undone | |
| 1:01 | The chains fall | He led the captives free. (Eph 4:8) |
| 1:07 | The stone is rolled away | On the third day… |
| 1:12 | The risen Lord at dawn | |
| 1:20 | His face | I was dead, and behold, I am alive forevermore. (Rev 1:18) |
| 1:24 | Title | "Death is swallowed up in victory." (1 Cor 15:54) |

Death's two lines, the personified Death, and the duel are dramatic invention. The rest follows
Scripture and the creed's "He descended to the dead".

## How it is made

No stock footage, no generated images: every frame is drawn by the Python in `studio/`.

| File | Job |
|---|---|
| `ink.py` | Splines, tapered pen lines, cel fills, rim light |
| `cast_jesus.py`, `cast_death.py` | Character rigs (head turn, eyes, mouth, hands, cloth, hair) |
| `sets.py` | Painted backgrounds |
| `fx.py` | Effects and compositing: bloom, light shafts, grain, letterbox, subtitles |
| `act1.py`, `act2.py`, `act3.py` | The storyboard, one function per shot |
| `score.py` | Orchestral score and sound effects |
| `render.py` | Timeline, frame renderer, final encode |

Characters are held for two frames like cel animation, while camera and effects move on every
frame. One bar of music is exactly 64 frames, so cuts land on the beat.

Run `studio/make.sh` to rebuild. To change one shot, edit its function and run
`python3 render.py --shots risen`, then the `--join` and `--stills` lines from `make.sh`.
The film is encoded to about 31 MiB; for a larger, higher-quality file add a size in MiB to `--join`.
`python3 render.py --still 48.5 frame.png` draws a single frame.

## Credits and licences

Fonts: Cinzel, Cormorant Garamond and Shippori Mincho (SIL Open Font License, texts in
`studio/fonts`). Instruments: FluidR3 GM soundfont by Frank Wen (MIT).
