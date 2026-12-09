# Mix: narration (the user's AI Studio file, cut into lines and placed at LINE) + earshot foley on window.EV + a small mallet score
# → out/mix.wav (48 kHz stereo)
import json, os, sys, glob
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
from sfx import SR, add, compress, limit, hp, lp, thump

HERE = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; EV = ev['ev']
N = int((DUR + .2) * SR)
fx, mus, vo = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
at = lambda ty: [e for e in EV if e['type'] == ty]
first = lambda ty: at(ty)[0]['t']

def load(path):
    x, sr = sf.read(path, always_2d=True); x = x.mean(axis=1)
    if sr != SR: x = resample_poly(x, SR, sr)
    return x
S = {os.path.basename(f)[:-4]: load(f) for f in glob.glob(os.path.join(HERE, 'audio', 'sfx', '*.wav'))}
S['pen'] = S['pen'][int(.3 * SR):int(1.1 * SR)] * np.hanning(int(.8 * SR))
S['whoosh'] = S['whoosh'][int(.9 * SR):int(2.3 * SR)]
S['spring'] = hp(S['spring'], 900) * .7
def pitch(x, semis):
    r = 2 ** (semis / 12); n = int(len(x) / r)
    return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def bed(x, t0, t1, g, fi=.08, fo=.25, pan=0):   # a looped sound held from t0 to t1 with fades
    n = int((t1 - t0) * SR)
    if n <= 0: return
    y = np.tile(x, n // len(x) + 2)[:n].copy(); a, b = int(fi * SR), int(fo * SR)
    y[:a] *= np.linspace(0, 1, a); y[-b:] *= np.linspace(1, 0, b)
    add(fx, y, t0, g, pan)

# ---- foley
mot = S['motor'][int(1.0 * SR):int(3.2 * SR)]
S['whir'] = lp(pitch(mot, 7), 3500) * .8
S['rollbed'] = lp(pitch(mot, -2), 1800)
S['squish'] = lp(S['crunch'][:int(.55 * SR)], 1400) * np.hanning(int(.55 * SR)) ** .3
def whine(d=.5):   # the flash recharging: a thin rising whine
    tt = np.arange(int(d * SR)) / SR; f = 2200 + 5200 * (tt / d) ** .7
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / .05) * (1 - tt / d) ** .5 * .5
rng = np.random.default_rng(3)
def smear(d):      # reagent spreading: soft wet noise
    n = int(d * SR); x = lp(rng.standard_normal(n), 700) * np.sin(np.pi * np.arange(n) / n) ** .6
    return x / (np.abs(x).max() + 1e-9)
G = {'button': .55, 'shutter': .7, 'flash': .5, 'paper': .5, 'whoosh': .38, 'glass': .35, 'lift': .4, 'settle': .35,
     'tick': .33, 'shOpen': .6, 'shShut': .6, 'crush': .8, 'clear': .3, 'rise': .3, 'glint': .3}
SRC = {'settle': 'thud', 'shOpen': 'shopen', 'shShut': 'shshut', 'crush': 'squish', 'clear': 'glass', 'rise': 'glint'}
for e in EV:
    ty = e['type']; t = e['t']; pan = e.get('pan', 0)
    if ty == 'motor': bed(S['whir'], t, t + e['d'], .5, .05, .12); continue
    if ty == 'roll': bed(S['rollbed'], t, t + e['d'], .35, .1, .3, .1); continue
    if ty == 'spread': add(fx, smear(2.6), t, .35, 0); continue
    if ty == 'flash': add(fx, hp(thump(.12, 160), 200), t, .4, -.2); add(fx, whine(.55), t + .12, .12, -.2); add(fx, hp(S['glint'], 3000), t, .25, -.2); continue
    g = G.get(ty, 0)
    if g <= 0: continue
    x = S[SRC.get(ty, ty)]
    if ty == 'whoosh': add(fx, S['whoosh'], t - .45, g, pan)
    elif ty == 'settle': add(fx, pitch(x, 4), t, g, pan)
    elif ty == 'crush': add(fx, x, t - .05, g, 0); add(fx, thump(.2, 70), t, .25, 0)
    else: add(fx, x, t, g, pan)
room = np.tile(S['room'], int(DUR / 6) + 2)[:N]; fx[:, 0] += room * .05; fx[:, 1] += room * .05

# ---- score: 96 BPM, a light marimba over the camera, vibraphone over the film
B = 60 / 96
mar, vib = S['marimba'], S['vib']                 # marimba sample is C5, vibraphone F4
def M(t, semis, v=.3, pan=0): add(mus, pitch(mar, semis), t, v, pan)
def V(t, semis, v=.25, pan=0): x = pitch(vib, semis); add(mus, x * np.linspace(1, 0, len(x)) ** .5, t, v, pan)
def bass(t, f, d=B * 1.8, v=.18):
    tt = np.arange(int(d * SR)) / SR; x = (np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .15 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / .5)
    add(mus, x, t, v, 0)
fl = at('flash'); E1 = [e['t'] for e in at('paper')]; TITLE = DUR - 4.7
M(fl[0]['t'], 0, .28, -.2); M(fl[0]['t'] + B / 2, 7, .22, .2); bass(fl[0]['t'], 65.41, v=.16)
fig = [0, 7, 4, 9, 2, 7, 4, 12]
def run(t0, t1, root=0, v=1):
    t = t0
    while t < t1 - .3:
        for i, s in enumerate(fig):
            tt = t + i * B / 2
            if tt < t1 - .3: M(tt, root + (s - 12 if i % 4 == 0 else s - 5), (.12 if i % 2 else .17) * v, -.25 if i % 2 else .25)
        bass(t, 65.41 * 2 ** (root / 12), v=.12 * v); bass(t + 2 * B, 98.0 * 2 ** (root / 12), v=.09 * v)
        t += 4 * B
run(E1[0], fl[1]['t'] - .2, 0, .8)
chords = [[0, 4, 7], [-2, 2, 5], [0, 4, 9], [-5, 0, 4], [-2, 2, 7], [0, 4, 7], [-5, -1, 2], [0, 4, 7]]
inside = sorted([e['t'] for e in at('tick')][4:12])
for t0, ch in zip(inside, chords):
    for j, s in enumerate(ch): V(t0 + j * .06, s - 5 + 12, .11, (-.3, 0, .3)[j])
run(first('rise'), TITLE + .1, 5, .9)
M(TITLE, -12, .4, 0); bass(TITLE, 65.41, d=1.6, v=.2); M(TITLE + B, 7, .22, .2); M(TITLE + 2 * B, 12, .2, -.2); V(TITLE + 3 * B, 7, .18, 0)

# ---- voice: each line of the user's file at its place on the timeline
for e in at('line'):
    f = os.path.join(HERE, 'audio', 'lines', f"{e['i']:02d}.wav")
    if not os.path.exists(f): continue
    v = hp(load(f), 70); a = int(e['t'] * SR); n = min(len(v), N - a)
    vo[a:a + n, 0] += v[:n]; vo[a:a + n, 1] += v[:n]
pk = np.abs(vo).max() + 1e-9
vo = np.stack([compress(vo[:, c] / pk * .9, thr=.3, ratio=3) for c in (0, 1)], 1)
envv = np.convolve(np.abs(vo[:, 0]), np.ones(int(.25 * SR)) / int(.25 * SR), 'same')
duck = 1 - .45 * np.clip(envv / (envv.max() * .25 + 1e-9), 0, 1)
mus *= duck[:, None]
rms = lambda x: np.sqrt(np.mean(x[np.abs(x).sum(1) > 1e-4] ** 2) + 1e-12)
mus *= (rms(vo) / 10 ** (10 / 20)) / rms(mus)
fx *= (rms(vo) / 10 ** (4 / 20)) / rms(fx)
mix = vo + mus + fx
mix = mix / np.abs(mix).max() * .9 * 4.0
mix = np.stack([limit(limit(mix[:, c], .89, .002), .89, .005) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix', mix.shape[0] / SR, 's')
