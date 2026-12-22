#!/usr/bin/env bash
# Rebuild the whole film from nothing. Needs ffmpeg, fluidsynth and the FluidR3 GM soundfont:
#   apt-get install ffmpeg fluidsynth fluid-soundfont-gm libegl1 libgl1
#   pip install -r requirements.txt
set -euo pipefail
cd "$(dirname "$0")"
python3 sets.py          # paint the backgrounds
python3 score.py         # score and sound effects
python3 render.py --all  # 2240 frames, 4 workers
python3 render.py --join ../he-is-risen.mp4 ../build/score.wav
python3 render.py --stills ../stills
