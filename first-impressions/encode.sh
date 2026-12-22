#!/bin/sh
# ./encode.sh song.mp3 [full|light]
# build/fin/*.jpg + the song -> build/film.mp4 (1080p, about 125 MB) and build/site/film-light.mp4 (720p, under 32 MiB)
set -e
F='scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p'
C='-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'
IN="-hide_banner -loglevel error -stats -y -framerate 30 -i build/fin/%05d.jpg -i $1 -map 0:v -map 1:a"
W="${2:-all}"
enc() { # enc out filter audio-rate codec options...
  o=$1; f=$2; a=$3; shift 3
  ffmpeg $IN -vf "$f" "$@" $C -c:a aac -b:a $a -shortest -movflags +faststart $o
}
case $W in full|all) for p in 1 2; do
  enc build/film.mp4 "$F" 256k -c:v libx264 -preset slow -b:v 6500k -maxrate 16M -bufsize 32M -pass $p -passlogfile build/x264-full; done ;; esac
case $W in light|all) for p in 1 2; do
  enc build/site/film-light.mp4 "$F,scale=1280:720:flags=lanczos" 160k -c:v libx264 -preset slower -b:v 1480k -pass $p -passlogfile build/x264-light; done ;; esac
