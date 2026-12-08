# Mix: narration (Google AI Studio, user's file) + earshot foley on window.EV + a small mallet score → out/mix.wav (48 kHz stereo)
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, add, compress, limit, hp, lp, thump

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; EV = ev['ev']
N = int((DUR + .2) * SR)
fx, mus, vo = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))

def load(name):
    x, sr = sf.read(os.path.join(HERE, 'audio', name), always_2d=True)
    x = x.mean(axis=1)
    if sr != SR: x = resample_poly(x, SR, sr)
    return x
S = {k: load(f'sfx/{k}.wav') for k in ['click', 'release', 'whoosh', 'lift', 'tick', 'pen', 'plastic', 'spring', 'thud', 'glint', 'room', 'marimba', 'vib', 'catch']}
S['pen'] = S['pen'][int(.3 * SR):int(1.1 * SR)] * np.hanning(int(.8 * SR))   # a short stroke of the pencil take
S['whoosh'] = S['whoosh'][int(.9 * SR):int(2.3 * SR)]                        # the swell around its peak
S['spring'] = hp(S['spring'], 900) * .7
def pitch(x, semis):   # resample: shift by semitones (length changes with it)
    r = 2 ** (semis / 12); n = int(len(x) / r)
    return np.interp(np.arange(n) * r, np.arange(len(x)), x)

# ---- foley, every sound on its frame
G = {'click': (1.0, 0), 'release': (.45, 0), 'whoosh': (.38, 0), 'lift': (.45, 0), 'tick': (.35, 0), 'pen': (.22, 0),
     'whooshIn': (.32, 0), 'settle': (.4, 0), 'pressStart': (.0, 0), 'catch': (.35, 0), 'dive': (.3, 0), 'spring': (.5, 0),
     'clack': (.6, 0), 'landPlastic': (.8, 0), 'landSpring': (.55, 0), 'glint': (.35, 0), 'thud': (.9, 0)}
SRC = {'whooshIn': 'whoosh', 'settle': 'plastic', 'dive': 'whoosh', 'clack': 'plastic', 'landPlastic': 'plastic', 'landSpring': 'spring', 'catch': 'catch'}
for e in EV:
    ty = e['type']; g, _ = G.get(ty, (0, 0))
    if g <= 0: continue
    x = S[SRC.get(ty, ty)]
    pan = e.get('pan', 0)
    if ty == 'lift': x = pitch(x, 3)
    if ty in ('click',): add(fx, x, e['t'] - .05, g, pan)        # the click's transient sits on the frame
    elif ty in ('whoosh', 'whooshIn', 'dive'): add(fx, x, e['t'] - .45, g, pan)
    elif ty == 'thud': add(fx, x, e['t'], g, pan); add(fx, thump(.5, 80), e['t'], .35, 0)
    else: add(fx, x, e['t'], g, pan)
# room tone under everything (looped)
room = np.tile(S['room'], int(DUR / 6) + 2)[:N]; fx[:, 0] += room * .05; fx[:, 1] += room * .05

# ---- score: 96 BPM, marimba outside the object, vibraphone inside it
B = 60 / 96
mar, vib = S['marimba'], S['vib']                 # marimba sample is C5, vibraphone F4
def M(t, semis, v=.3, pan=0): add(mus, pitch(mar, semis), t, v, pan)
def V(t, semis, v=.25, pan=0): x = pitch(vib, semis); add(mus, x * np.linspace(1, 0, len(x)) ** .5, t, v, pan)
def bass(t, f, d=B * 1.8, v=.18):
    tt = np.arange(int(d * SR)) / SR; x = (np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .15 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / .5)
    add(mus, x, t, v, 0)
# separation 6.7 → 14.8: pentatonic marimba figure, two bars repeating, gentle
fig = [0, 7, 4, 9, 2, 7, 4, 12]
t = 6.74
while t < 14.6:
    for i, s in enumerate(fig):
        tt = t + i * B / 2
        if tt < 14.6: M(tt, s - 12 if i % 4 == 0 else s - 5, .16 if i % 2 else .22, -.25 if i % 2 else .25)
    bass(t, 65.41, v=.16); bass(t + 2 * B, 98.0, v=.12)
    t += 4 * B
# inside the mechanism 14.8 → 30.1: sustained vibraphone, airy
for t0, ch in [(14.85, [0, 4, 7]), (17.35, [-2, 2, 5]), (19.55, [0, 4, 9]), (22.35, [-5, 0, 4]), (25.55, [-2, 2, 7]), (27.65, [0, 4, 7])]:
    for j, s in enumerate(ch): V(t0 + j * .06, s - 5 + 12, .12, (-.3, 0, .3)[j])
# closing: marimba accents on the landings
M(31.25, 0, .4, -.2); M(32.1, 4, .35, .2); M(33.1, 7, .35, 0); M(33.75, -12, .45, 0); bass(33.75, 65.41, d=1.6, v=.22)
M(34.5, 0, .2); M(34.5 + B, 7, .16); M(34.5 + 2 * B, 12, .18)
# coda: one vibraphone note after the last click
V(36.95, 7, .22, 0)

# ---- voice: the user's AI Studio file, compressed, from 0 s
v = load('voice.wav'); v = hp(v, 70); v = compress(v / (np.abs(v).max() + 1e-9) * .9, thr=.3, ratio=3)
vo[:len(v), 0] += v[:N]; vo[:len(v), 1] += v[:N]
# duck the music under the voice
envv = np.convolve(np.abs(vo[:, 0]), np.ones(int(.25 * SR)) / int(.25 * SR), 'same')
duck = 1 - .45 * np.clip(envv / (envv.max() * .25 + 1e-9), 0, 1)
mus *= duck[:, None]
# balance by RMS: voice ≈ 10 dB over music, foley a touch under the voice
rms = lambda x: np.sqrt(np.mean(x[np.abs(x).sum(1) > 1e-4] ** 2) + 1e-12)
mus *= (rms(vo) / 10 ** (10 / 20)) / rms(mus)
fx *= (rms(vo) / 10 ** (4 / 20)) / rms(fx)
mix = vo + mus + fx
mix = mix / np.abs(mix).max() * .9 * 3.2   # tame the click transients so loudness, not peaks, sets the level
mix = np.stack([limit(limit(mix[:, c], .89, .002), .89, .005) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix', mix.shape[0] / SR, 's')
