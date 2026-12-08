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
G = {'strike': 1.0, 'lever': .5, 'leverUp': .4, 'ignite': .75, 'whoosh': .38, 'lift': .4, 'tick': .33, 'glass': .35,
     'whooshIn': .3, 'settle': .45, 'spring': .45, 'pen': .22, 'thud': .85}
SRC = {'leverUp': 'lever', 'whooshIn': 'whoosh', 'settle': 'metal'}
for e in EV:
    ty = e['type']; g = G.get(ty, 0)
    if g <= 0: continue
    x = S[SRC.get(ty, ty)]; pan = e.get('pan', 0)
    if ty == 'lift': x = pitch(x, 3)
    if ty == 'leverUp': x = pitch(x, 2)
    if ty in ('whoosh', 'whooshIn'): add(fx, x, e['t'] - .45, g, pan)
    elif ty == 'strike': add(fx, x, e['t'] - .04, g, pan)
    elif ty == 'ignite': add(fx, x, e['t'] - .12, g, pan)
    elif ty == 'thud': add(fx, x, e['t'], g, pan); add(fx, thump(.5, 80), e['t'], .3, 0)
    else: add(fx, x, e['t'], g, pan)
# the slow roll: the strike stretched an octave and a half down, grains across the roll, with sparkles
for e in at('slowStrike'):
    slow = lp(pitch(S['strike'], -16), 3500)
    for k in range(5): add(fx, slow, e['t'] + k * e['dur'] / 5, .5 - .05 * k, (-.15, .1, -.05, .15, 0)[k])
    rnd = np.random.default_rng(7)
    for k in range(14): add(fx, pitch(S['glint'], rnd.uniform(-2, 6)), e['t'] + .3 + rnd.uniform(0, e['dur'] - .8), .09, rnd.uniform(-.6, .6))
# flame and gas beds
on = at('flameOn'); off = at('flameOff')
bed(S['flame'], on[0]['t'], off[0]['t'] + .1, .55, fo=.12)
bed(S['flame'], on[1]['t'], DUR, .55, fo=.6)
gas = hp(S['gas'], 1800)
bed(gas, first('gasOn'), first('gasOff') + .05, .45, fi=.3, fo=.08)
room = np.tile(S['room'], int(DUR / 6) + 2)[:N]; fx[:, 0] += room * .05; fx[:, 1] += room * .05

# ---- score: 96 BPM, marimba outside the object, vibraphone inside it
B = 60 / 96
mar, vib = S['marimba'], S['vib']                 # marimba sample is C5, vibraphone F4
def M(t, semis, v=.3, pan=0): add(mus, pitch(mar, semis), t, v, pan)
def V(t, semis, v=.25, pan=0): x = pitch(vib, semis); add(mus, x * np.linspace(1, 0, len(x)) ** .5, t, v, pan)
def bass(t, f, d=B * 1.8, v=.18):
    tt = np.arange(int(d * SR)) / SR; x = (np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .15 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / .5)
    add(mus, x, t, v, 0)
EXP, COL, HUSH, IGN, TITLE = first('whoosh'), first('whooshIn'), first('hush'), at('ignite')[1]['t'], DUR - 3.9
fig = [0, 7, 4, 9, 2, 7, 4, 12]
t = EXP + .05
while t < COL - .2:
    for i, s in enumerate(fig):
        tt = t + i * B / 2
        if tt < COL - .2: M(tt, s - 12 if i % 4 == 0 else s - 5, .16 if i % 2 else .22, -.25 if i % 2 else .25)
    bass(t, 65.41, v=.16); bass(t + 2 * B, 98.0, v=.12)
    t += 4 * B
chords = [[0, 4, 7], [-2, 2, 5], [0, 4, 9], [-5, 0, 4], [-2, 2, 7], [0, 4, 7]]
marks = [COL + .7, first('spring'), first('pen') + .9, at('slowStrike')[0]['t'], at('lever')[1]['t'], HUSH - 1.6]
for t0, ch in zip(marks, chords):
    for j, s in enumerate(ch): V(t0 + j * .06, s - 5 + 12, .12, (-.3, 0, .3)[j])
M(IGN, -12, .45, 0); bass(IGN, 65.41, d=1.6, v=.22); M(IGN + B, 7, .25, .2); M(IGN + 2 * B, 12, .22, -.2)
M(TITLE, 0, .2); M(TITLE + B, 7, .16); M(TITLE + 2 * B, 12, .18); V(TITLE + 3 * B, 7, .2, 0)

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
# the near-silence before the strike: music and room drop away
h = np.ones(N); a, b = int((HUSH - .3) * SR), int((IGN - .15) * SR); h[a:b] = .08; h = np.convolve(h, np.ones(int(.2 * SR)) / int(.2 * SR), 'same')
mus *= h[:, None]
rms = lambda x: np.sqrt(np.mean(x[np.abs(x).sum(1) > 1e-4] ** 2) + 1e-12)
mus *= (rms(vo) / 10 ** (10 / 20)) / rms(mus)
fx *= (rms(vo) / 10 ** (4 / 20)) / rms(fx)
mix = vo + mus + fx
mix = mix / np.abs(mix).max() * .9 * 4.0
mix = np.stack([limit(limit(mix[:, c], .89, .002), .89, .005) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
print('mix', mix.shape[0] / SR, 's')
