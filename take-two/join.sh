#!/bin/sh
# join the film's frames to the song: sh join.sh song.mp3 out.mp4 [frame folder]
cd "$(dirname "$0")/build" || exit 1
ffmpeg -v error -y -framerate 24 -i "${3:-h}/%05d.jpg" -i "$1" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 256k -movflags +faststart "$2"
