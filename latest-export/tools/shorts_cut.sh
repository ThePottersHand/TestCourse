#!/usr/bin/env bash
# Cuts the full vertical render (3:25) down to a YouTube Short, which can be at most 3:00 long.
# Three pieces, joined on hard cuts (cut points are whole frames at 30 fps):
#   0:00.00 – 0:02.97  the cold open ("Your privacy is our highest priority"), ending in the quiet after "priority"
#   0:14.20 – 1:57.20  the Rewards+ pop-up through verse 4 ("every kilowatt I'd burned!"), skipping the
#                      experts and the apology letter
#   2:09.57 – 3:23.37  verse 5 through "Not again!", skipping the pokies break; ends in the gap after the last
#                      word with a short fade to black
# Total: 5,393 frames = 2:59.77. Audio is cut on the same boundaries in samples (48 kHz: 1,600 samples a frame).
#   tools/shorts_cut.sh [in.mp4] [out.mp4]
set -euo pipefail
IN=${1:-build/australias-latest-export-vertical.mp4}
OUT=${2:-build/australias-latest-export-shorts.mp4}
# Each piece opens the source on its own (a seek, then a frame-exact trim), so ffmpeg never has to buffer one
# piece's frames while it encodes another.
ffmpeg -hide_banner -loglevel error -y \
  -t 3.0 -i "$IN" -ss 14.1995 -t 103.05 -i "$IN" -ss 129.5665 -t 73.85 -i "$IN" -filter_complex "
[0:v]trim=end_frame=89,setpts=PTS-STARTPTS[v0];
[0:a]atrim=end_sample=142400,asetpts=PTS-STARTPTS,afade=t=out:st=2.90:d=0.06[a0];
[1:v]trim=end_frame=3090,setpts=PTS-STARTPTS[v1];
[1:a]atrim=end_sample=4944000,asetpts=PTS-STARTPTS,afade=t=in:d=0.08,afade=t=out:st=102.96:d=0.04[a1];
[2:v]trim=end_frame=2214,setpts=PTS-STARTPTS,fade=t=out:st=73.5:d=0.3[v2];
[2:a]atrim=end_sample=3542400,asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st=73.6:d=0.2[a2];
[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]" \
  -map "[v]" -map "[a]" -r 30 -c:v libx264 -preset medium -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -profile:v high \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT"
echo "wrote $OUT"
