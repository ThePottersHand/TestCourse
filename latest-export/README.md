# Australia's Latest Export: music video

A procedural music video for **"Australia's Latest Export"**, a song by thepottershand about being hacked again, mate. It is made in the same way as *Turn the Eighties Up*: a WebGL2 page draws every frame live from code. Neon and pencil line art morphs between drawings, the lyrics are part of each scene, and the cuts land on the beat.

Open `index.html` in a browser and press **Play**. Everything (fonts, timings, the song) ships with the page, so it also works from `file://`.

Keys: <kbd>Space</kbd> play/pause · <kbd>←</kbd><kbd>→</kbd> seek 5 s · <kbd>F</kbd> fullscreen · <kbd>C</kbd> lyric captions (off by default) · <kbd>H</kbd> hide the controls · <kbd>D</kbd> debug readout.

A rendered 1920×1080 copy is in `australias-latest-export.mp4`.

## The story, section by section

| Time | Section | What happens |
|---|---|---|
| 0:00 | Intro | A corporate "media statement" in stock-video blue with a LIVE bug and a news ticker. A padlock quietly pops open on *highest priority*. Three bin chickens in hi-vis and hard hats arrive as the *external experts*. A mail-merge apology ("Dear [CUSTOMER_FIRST_NAME]") multiplies into a pile. A *Rewards+* pop-up gets a click on YES, and the screen corrupts into a rain of personal details. |
| 0:18 | Title | The band kicks in on an outback night (slit sun, mesas, Southern Cross, green neon grid): **AUSTRALIA'S LATEST EXPORT** in green-and-gold chrome. A **TIMES HACKED** counter starts in the corner. |
| 0:20 | Verse 1 | A supermarket thermal receipt prints each line as an item with a price. In thermal ink, a chook turns into a loaf, half the map, the self-checkout (UNEXPECTED ITEM IN BAGGING AREA), a loyalty card, the Christmas ham, a laptop with a hooded ibis, and finally your ID. |
| 0:34 | Pre-chorus | A media statement gets **EXTREMELY** and **SERIOUSLY** rubber stamps on the beat. Then, on a suburban nature strip at night, a box marked FREE spills data and the bin chickens move in. |
| 0:42 | Chorus 1 | Neon outback highway. **HACKED / AGAIN, / MATE** slams in while the bloke facepalms. IDs fan out to *a million brand-new friends*, the crowd fills the horizon, the DOB lands on a birthday cake, and a map pin drops on the Queenslander. A crane loads you onto a container ship as the *latest export*, and the price tag drops from $99.99 to **2¢**. |
| 0:58 | Verse 2 | Kraft parcel paper. The van has TROUBLE, the filing cabinet is EXPOSED, and the files go ZOOOM. *Nobody really knows.* A "Sorry we missed you" card arrives while you're standing at the door, and your details fly EXPRESS to Singapore. |
| 1:13 | Verse 3 | A split-flap departures board spells out each line, with a status row (INCIDENT, ON HOLIDAY, NOT YOU, AT HOME…). Below it, the passport flies off, has the beach holiday you couldn't afford, and visits Paris while you mow the lawn in Woop Woop. Then it sends a postcard. |
| 1:27 | Chorus 2 | Sydney Harbour at night. *Never shopped here*: they got you via Gazza, your mate since Year 7. The container ship sails under the bridge, sold for 2¢. |
| 1:42 | Verse 4 | **DOWN, DOWN** with falling price tags. Hooded hacker ibises hear the call: DOWNLOAD, DOWNLOAD, then a trolley full of ALL OF IT. Power lines and a cyber-scare ghost (BOO!), a lucky horseshoe flipping, the meter spinning, and an energy bill that knows *every kilowatt you burned*. |
| 1:57 | Break | The **Breach Bonanza** pokie machine. The reels stop on the beat (so close… nearly!) until three bin chooks hit the JACKPOT. |
| 2:09 | Verse 5 | A toilet roll unspools your details (cyber scare!), a 2020 trolley of TP, and BACKUP NOT FOUND. Then a password form ticks its rules: a capital, a symbol, a sign, a kangaroo's blood type (ROO+), a mine's postcode (6430). Strength: UNHACKABLE. Then it is shared with 1,284 partners. |
| 2:30 | Chorus 3 | An Aussie Christmas (festoon lights): a letterbox buried in breach notices, MERRY BREACHMAS, a certificate of free credit monitoring, eternity (∞), and an email that values you at $0.02. |
| 2:45 | Finale | A target locks on: *hack me here / there*. Pins drop all over the map, and the camera sweeps from the bush to Bondi Beach before the continent cracks: **ENORMOUS DATA BREACH**. Green-and-gold fireworks over the harbour for **ADVANCE AUSTRALIA FAIR**, then a crowd of copies of you, *everywhere*. |
| 3:01 | Outro | *Thank you for listening.* An unsubscribe form fills itself in with Barry "Bazza" Battler's details and gets submitted. *Oh, not again*: the bin chickens close in, NOT AGAIN!, and the set powers off. |

## How it works

- `js/core.js`, `render.js`, `strokes.js`, `text.js`, `fx.js`, `director.js`, `main.js` make up the engine shared with *Turn the Eighties Up*. It has:
  - instanced neon, ink and pencil strokes with a morph engine;
  - SDF typography;
  - particles, cards and meshes;
  - a layered compositor with bloom, feedback, VHS, CRT and glitch effects;
  - a word-synced lyric typographer and the player.
- `js/backgrounds.js` holds the full-screen shader worlds: outback, corporate, kerb, harbour, flapboard, paper, tunnel, burst, beams and void.
- `js/shapes.js` holds the line-art cast: the bloke, bin chickens (plain, hooded, hi-vis), Woolies-run groceries, the Queenslander, crane and container ship, the pokie, toilet paper, the kangaroo, the mine pit, the map of Australia and more.
- `js/shots.js` holds the choreography. Every shot is a function of time, and every hit is timed to a sung word or a beat.
- `js/track-data.js` is generated by `tools/build_track_data.py`. It holds the beat grid, downbeats, kick/snare/vocal envelopes and the lyric word timings (from `tools/analysis/`).
- `js/fonts-data.js` is generated by `tools/build_fonts.js` from `fonts/src/` (licences in `fonts/LICENSES.md`).

## Rendering the MP4

Rendering needs Node, Playwright's Chromium and ffmpeg:

```sh
node tools/render.js --out australias-latest-export.mp4            # 1920×1080, 30 fps, CPU (SwiftShader)
node tools/render.js --out australias-latest-export.mp4 --gpu      # much faster on a machine with a GPU
node tools/render.js --out with-captions.mp4 --captions            # burn in lyric captions
node tools/stills.js 43.7 54.9 127.6 --sheet sheet.png             # stills / contact sheet for checking shots
```

## Credits

- Song, lyrics and vocals: **thepottershand** ("Australia's Latest Export").
- Visuals: procedural code in this folder. Real companies appear only by name, through the lyrics; no logos or trade dress are used.
- Fonts: Inter, Bowlby One, Luckiest Guy, Anton, Pacifico, Permanent Marker, VT323 and Architects Daughter (Google Fonts, via Fontsource). See `fonts/LICENSES.md`.
