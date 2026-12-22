#!/bin/sh
# ./encode.sh song.mp3   build/fin/*.jpg + the song -> build/film.mp4 (full), build/site/film-{hevc,h264}.mp4 (streaming, under 32 MiB)
set -e
F='scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p'
C='-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'
IN="-hide_banner -loglevel error -stats -y -framerate 30 -i build/fin/%05d.jpg -i $1 -map 0:v -map 1:a"
case "${2:-all}" in
  full|all) ffmpeg $IN -vf "$F" -c:v libx264 -preset slow -crf 21 -maxrate 14M -bufsize 28M $C -c:a aac -b:a 256k -shortest -movflags +faststart build/film.mp4 ;;
esac
case "${2:-all}" in
  hevc|all) for p in 1 2; do ffmpeg $IN -vf "$F" -c:v libx265 -preset medium -b:v 1480k -x265-params "pass=$p:stats=build/x265.log:log-level=error:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited" -tag:v hvc1 $C -c:a aac -b:a 160k -shortest -movflags +faststart build/site/film-hevc.mp4; done ;;
esac
case "${2:-all}" in
  h264|all) for p in 1 2; do ffmpeg $IN -vf "$F,scale=1280:720:flags=lanczos" -c:v libx264 -preset slower -b:v 1480k -pass $p -passlogfile build/x264 $C -c:a aac -b:a 160k -shortest -movflags +faststart build/site/film-h264.mp4; done ;;
esac
