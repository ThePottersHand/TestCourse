#!/bin/sh
# join the drawings to the song: sh cut.sh song.mp3 out.mp4
cd "$(dirname "$0")/build" || exit 1
python3 - <<'P'
import os
for k in range(344):                      # on twos: a missing odd frame repeats the one before
    f = f'f/{k:05d}.jpg'
    if not os.path.exists(f): os.link(f'f/{k-1:05d}.jpg', f)
P
ffmpeg -v error -y -framerate 24 -i f/%05d.jpg -i "$1" -t 14.333 -af "afade=t=out:st=13.45:d=0.85" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 14 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 256k -movflags +faststart "$2"
