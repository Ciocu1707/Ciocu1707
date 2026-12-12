#!/bin/sh
# Rebuild the film. LIB = the Lemo-Opuscar library; ffmpeg 7+ must be first on PATH.
# Before: audio/voice.wav (the AI Studio file) → python voice_split.py → LINE_LEN / LINE in src/timeline.js
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
node -e "import('$HERE/src/timeline.js').then(m => require('fs').writeFileSync('$HERE/cues.json', JSON.stringify(m.cueTimes(), null, 1)))"
"$LIB/.venv/bin/python" core/render/srt.py "$HERE/cues.json" "$HERE/telecomanda-tv.srt"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
# 4× oversampled peak limiter: the strikes leave inter-sample peaks that loudnorm cannot hold under −1 dBTP
ffmpeg -hide_banner -loglevel error -y -i "$HERE/out/mix.wav" -af "aresample=192000,alimiter=limit=0.45:attack=0.5:release=30:level=false,aresample=48000" -c:a pcm_f32le "$HERE/out/mix_tp.wav"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix_tp.wav" "$HERE/telecomanda-tv.mp4" 24 1
