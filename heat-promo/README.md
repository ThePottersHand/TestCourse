# Heat: Pedal to the Metal, promo film

A 70-second film that plays live in the browser. Open `index.html` (one file, works offline) and press **Play the film**.

- **Keys:** space plays and pauses, left and right arrows jump 2 seconds, `,` and `.` step one frame, `F` full screen, `M` mute.
- **Picture size:** starts at the largest size your graphics card can hold, up to 1080p, and drops if it falls behind. The button in the control bar locks a size, up to 4K.
- **Phones:** get half-size textures and shadows, and at most 720p.
- **Needs:** a current browser with WebGL 2 and hardware acceleration on.
- **One moment:** `index.html?at=38.5`. **One shot:** `index.html?shot=forest&t=2`.

## Changing it

`npm install`, then `npm run build` rewrites `index.html`. Rebuilding the soundtrack also needs `ffmpeg`.

| File | What it holds |
| --- | --- |
| `src/timeline.js` | The cut: shot order, timings, dissolves |
| `src/shots-*.js` | The shots |
| `src/car.js`, `src/nature.js`, `src/sculpt.js` | Cars, landscape, people |
| `src/post.js` | Camera and film look |
| `src/index.html` | Start screen, title card, controls |
| `audio.mjs` | The soundtrack, synthesised from code |

Cars, liveries, circuits, cards and music are original designs. The game's logo and artwork are not used.
