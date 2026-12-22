#!/bin/sh
# join the drawings to the song: sh cut.sh song.mp3 out.mp4 [frame folder] [seconds]
cd "$(dirname "$0")/build" || exit 1
D=${3:-f}; L=${4:-14.333}
D=$D L=$L python3 - <<'P'
import os
d = os.environ['D']
for k in range(round(float(os.environ['L']) * 24)):      # on twos: a missing odd frame repeats the one before
    f = f'{d}/{k:05d}.jpg'
    if not os.path.exists(f): os.link(f'{d}/{k-1:05d}.jpg', f)
P
F=$(python3 -c "print($L - .9)")
ffmpeg -v error -y -framerate 24 -i "$D/%05d.jpg" -i "$1" -t "$L" -af "afade=t=out:st=$F:d=0.9" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 14 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 256k -movflags +faststart "$2"
