# Australia's Latest Export: the music video

A vertical (1080×1920, 30 fps) cartoon music video for the song, made for TikTok, Reels and Shorts.

- **`australias-latest-export.mp4`**: the finished video, ready to post.
- **`index.html`**: the same animation running live in a browser, in sync with `song.mp3`. Tap to pause, and tap the bar along the bottom to seek. It loads its fonts from Google Fonts, and it needs to be served over http(s), as GitHub Pages does. Opening the file directly from disk won't work.

## What's in it

The cast is an everyday Aussie (bucket hat, zinc on the nose, singlet, stubbies and thongs), a gang of bin chickens in hoodies (the hackers), the same bin chickens in hi-vis (the "leading external experts") and a sweaty corporate spokesperson.

Each line of the song gets its own gag: the self-serve checkout's "unexpected item in bagging area", a free data sausage sizzle, "Sorry we missed you" while you're standing at the door, an express parcel to Singapore racing a snail, a passport on holiday while you mow the lawn, a reverse auction ("SOLD for 2¢"), "DOWN, DOWN" glitching into "DOWNLOAD, DOWNLOAD", an energy bill that knows every fridge opening, Aussie Data Breach Bingo for the instrumental, a 2020 toilet-paper flashback, a password that needs Canberra, ROO+ and 6430, "Season's Breachings", and a crowd of clones at the harbour fireworks.

Running gags: a **TIMES HACKED** counter that keeps climbing, and the "1,284 trusted partners" that your data keeps getting shared with. Karaoke-style captions highlight each word as it's sung. The spoken corporate parts appear as a news chyron instead.

Companies are named only where the lyrics name them. The visuals use generic shops and vans, with no logos.

## Rebuilding the video

```bash
cd hacked-again
npm install
node render.mjs                      # full video -> build/australias-latest-export.mp4
node render.mjs --from 40 --to 60    # a quick preview clip
node render.mjs --stills 44.5,123    # PNG stills for checking a moment
```

You need Node 18+ and `ffmpeg`. The Node renderer also uses the Noto Color Emoji and IPAGothic system fonts (see `fontsetup.mjs`).

## How it works

- `data.js` holds the lyric timing for every word, plus the beat times and loudness of the song. The words were transcribed with Whisper and aligned to the written lyrics. The beats were tracked with librosa at about 136 BPM.
- `lib.js` is the drawing kit: the characters, props, the map of Australia, stamps, confetti and so on.
- `scenes.js` is the timeline. Every shot is keyed to the time of a lyric word, so to move a gag, change which word it hangs off.
- `render.mjs` draws each frame with `@napi-rs/canvas` and pipes them to ffmpeg, then muxes in the song.

The fonts are Luckiest Guy, Bowlby One, Permanent Marker and Inter. Their licences are in `fonts/`.
