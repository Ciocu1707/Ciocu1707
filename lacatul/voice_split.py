# Cut the narration (audio/voice.wav, the user's AI Studio file) into its lines at the silences → audio/lines/NN.wav
# Prints each line's length; copy them into LINE_LEN in src/timeline.js and adjust LINE if needed.
import os, sys, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); N_LINES = 9
x, sr = sf.read(os.path.join(HERE, 'audio', 'voice.wav'), always_2d=True); x = x.mean(1)
hop = int(.01 * sr); e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
db = 20 * np.log10(e + 1e-9); on = db > db.max() - 38
# runs of silence ≥ min_gap separate lines; raise min_gap until exactly N_LINES segments remain
def segs(min_gap):
    out, start, sil = [], None, 0
    for i, v in enumerate(on):
        if v:
            if start is None: start = i
            sil = 0; end = i
        elif start is not None:
            sil += 1
            if sil >= min_gap: out.append((start, end)); start = None
    if start is not None: out.append((start, end))
    return out
for g in range(20, 200, 5):
    s = segs(g)
    if len(s) <= N_LINES: break
print('min gap', g / 100, 's ·', len(s), 'segments (want', N_LINES, ')')
os.makedirs(os.path.join(HERE, 'audio', 'lines'), exist_ok=True)
for k, (a, b) in enumerate(s):
    a0, b0 = max(0, a * hop - int(.04 * sr)), min(len(x), (b + 1) * hop + int(.12 * sr))
    y = x[a0:b0].copy(); f = int(.01 * sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    sf.write(os.path.join(HERE, 'audio', 'lines', f'{k:02d}.wav'), y, sr)
    print(f'{k}: {a0 / sr:6.2f} → {b0 / sr:6.2f}  len {len(y) / sr:.2f}')
