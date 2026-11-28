#!/usr/bin/env bash
# Renders the full video with 3 parallel workers, then adds the song.
# usage: ./render.sh [path/to/song.mp3]
set -euo pipefail
cd "$(dirname "$0")"
SONG="${1:-../song.mp3}"
FPS=30
N=$(python3 -c "import re,json;d=json.loads(re.search(r'window.TIMING=(.*?);\n',open('data.js').read()).group(1));import math;print(math.ceil(d['duration']*$FPS))")
A=$((N / 3)); B=$((2 * N / 3))
mkdir -p out
node capture.js 0 "$A" out/seg0.mp4 &
node capture.js "$A" "$B" out/seg1.mp4 &
node capture.js "$B" "$N" out/seg2.mp4 &
wait
printf "file 'seg0.mp4'\nfile 'seg1.mp4'\nfile 'seg2.mp4'\n" > out/list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i out/list.txt -c copy out/video.mp4
ffmpeg -y -loglevel error -i out/video.mp4 -i "$SONG" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest out/final.mp4
echo "wrote out/final.mp4"
