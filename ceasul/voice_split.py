# Cut the narration (audio/voice.wav, the user's AI Studio file) into its 10 lines → audio/lines/NN.wav.
# The ranges are the speech bursts (RMS > peak − 38 dB) mapped to the script lines by hand.
import os, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
R = [(0.0, 5.69), (7.09, 12.04), (13.11, 17.05), (17.90, 20.44), (21.08, 26.53), (27.46, 34.29), (35.67, 38.45), (39.53, 43.47), (44.52, 48.95), (49.90, 52.11)]
x, sr = sf.read(os.path.join(HERE, 'audio', 'voice.wav'), always_2d=True); x = x.mean(1)
os.makedirs(os.path.join(HERE, 'audio', 'lines'), exist_ok=True)
for k, (a, b) in enumerate(R):
    a0, b0 = max(0, int((a - .04) * sr)), min(len(x), int((b + .12) * sr))
    y = x[a0:b0].copy(); f = int(.01 * sr); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    sf.write(os.path.join(HERE, 'audio', 'lines', f'{k:02d}.wav'), y, sr)
    print(f'{k}: len {b - a:.2f}')
