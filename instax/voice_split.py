# Cut the narration (audio/voice.wav, the user's AI Studio file) into its 9 lines → audio/lines/NN.wav.
# The ranges are the speech bursts (RMS > peak − 38 dB) mapped to the script lines by hand.
import os, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
R = [(0.12, 6.61), (7.71, 12.86), (13.33, 15.90), (16.97, 22.31), (22.96, 27.03), (27.80, 31.38), (32.42, 36.53), (37.41, 40.66), (41.43, 43.66)]
x, sr = sf.read(os.path.join(HERE, 'audio', 'voice.wav'), always_2d=True); x = x.mean(1)
os.makedirs(os.path.join(HERE, 'audio', 'lines'), exist_ok=True)
for k, (a, b) in enumerate(R):
    a0, b0 = max(0, int((a - .04) * sr)), min(len(x), int((b + .12) * sr))
    y = x[a0:b0].copy(); f = int(.01 * sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    sf.write(os.path.join(HERE, 'audio', 'lines', f'{k:02d}.wav'), y, sr)
    print(f'{k}: len {b - a:.2f}')
