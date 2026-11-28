# Malachi, God's Messenger! — sing-along video

A 1080p, 30 fps lyric video for the Sunday school song *Mal-uh-kai!*
(`malachi-gods-messenger.mp4`, about 3 minutes 10 seconds).

What's in it:

- **Karaoke lyrics** timed word by word. Sung words fill gold, the kids' echo
  parts ("(Malachi!)", the bridge answers) fill blue, and a star bounces onto
  each word. Before a phrase that starts after a pause, three dots count down.
  The next line is always previewed underneath.
- **An illustration for every line**, for example: the Old Testament bookshelf
  with book 39 highlighted, the four chapters, Malachi pointing the way, sick
  sheep vs. the best sheep, the "worship test", John the Baptist at the Jordan,
  the 400-year gap, the manger, and a quiz-show bridge where the cards flip to
  reveal the answers.
- **Bible fact cards** with short references: Malachi 1:2, 1:8, 3:1, 3:6, 3:7,
  3:10, Mark 1:2–4 and 1 Samuel 16:7.
- **Audio-reactive motion**: backgrounds and characters pulse with the kick drum.

## How it was made

1. `align/` — Whisper large-v3 (via `faster-whisper`) transcribed the song with
   word timestamps. `align.py` then aligned that to the known lyric sheet
   (`lyrics.json`) and filled in the words Whisper missed. Chorus 2 reuses
   chorus 1's timing, offset by 51.52 s, because it is the same performance.
   `beats.py` extracts the tempo and the kick-drum envelope.
2. `render/` — an HTML canvas renderer. `renderFrame(t)` draws the frame for
   song time `t`, deterministically:
   - `lib.js`: drawing helpers and cartoon props
   - `scenes.js`: one scene per lyric line or pair of lines
   - `main.js`: background, scene schedule, fact cards and lyrics
   - `data.js`: generated timing and audio data
3. `capture.js` drives headless Chromium (Playwright) frame by frame and pipes
   the frames to ffmpeg (x264).

## Re-rendering

```bash
cd malachi-video/render
npm install                       # playwright + @fontsource fonts
npm run fonts                     # embeds the fonts into fonts.js
node preview.js prev 12.0 45.5    # spot-check frames -> prev/f_*.jpg
npm run render                    # -> out/final.mp4 (needs ffmpeg)
```

To change a lyric's timing, edit `align/align.py` (or `render/data.js`
directly) and re-render. To change a picture, edit the matching scene in
`scenes.js`; the `PLAN` list in `main.js` maps each line to its scene.

Fonts: Fredoka and Luckiest Guy, both under the SIL Open Font License.
