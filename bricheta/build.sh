#!/bin/sh
# Rebuild the film. LIB = the Lemo-Opuscar library; ffmpeg 7+ must be first on PATH.
# Before: audio/voice.wav (the AI Studio file) → python voice_split.py → LINE_LEN / LINE in src/timeline.js
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
node -e "import('$HERE/src/timeline.js').then(m => require('fs').writeFileSync('$HERE/cues.json', JSON.stringify(m.cueTimes(), null, 1)))"
"$LIB/.venv/bin/python" core/render/srt.py "$HERE/cues.json" "$HERE/bricheta.srt"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/bricheta.mp4" 24 1
