# Mix (ceasul): narration (the user's AI Studio file, cut into lines and placed at LINE) + earshot foley on window.EV + a small mallet score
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

# ---- foley: the watch itself
rng = np.random.default_rng(3)
tk, tc = S['tickm'], S['clock']
TICTAC = {33.71, 34.61}
nb = 0
for e in EV:
    ty = e['type']; t = e['t']; pan = e.get('pan', 0)
    if ty in ('beat', 'beatOpen', 'beatSlow'):
        nb += 1; alt = nb % 2
        if ty == 'beatSlow':     # slow motion: a big, low, clear tic / tac
            big = any(abs(t - x) < .05 for x in TICTAC)
            add(fx, lp(pitch(tc, -5 if alt else -3), 6000), t, .75 if big else .45, -.15 if alt else .15)
            add(fx, thump(.09, 120), t, .18 if big else .1, 0)
        else:                    # real speed: small, quick, alternating ticks
            add(fx, hp(pitch(tk, 3 if alt else 1), 1500), t, .16 * (1 + .1 * rng.standard_normal()), -.1 if alt else .1)
        continue
    if ty == 'ratchet': bed(S['ratchet'], t, t + e['d'], .5, .05, .2, .2); continue
    if ty == 'freewheel': bed(S['freewheel'], t, t + e['d'], .35, .3, .4, -.1); continue
    if ty == 'lapse': bed(lp(pitch(S['freewheel'], 5), 4000), t, t + e['d'], .22, .4, .6); continue
    if ty == 'stop': add(fx, S['latch'], t, .7, 0); add(fx, thump(.18, 80), t, .3, 0); add(fx, S['stopw'], t + .02, .4, .1); continue
    if ty == 'spring': add(fx, S['spring'], t, .45, -.2); continue
    if ty in ('whoosh', 'whooshIn'): add(fx, S['whoosh'], t - .45, .35, pan); continue
    if ty == 'glass': add(fx, S['glass'], t, .3, pan); continue
    if ty == 'glint': add(fx, hp(S['glint'], 2500), t, .3, .2); continue
    if ty == 'tick': add(fx, S['tick'], t, .3, pan); continue
    if ty == 'card': add(fx, S['metal'], t, .3, 0); continue
    if ty == 'title': add(fx, S['glint'], t, .25, 0); continue
room = np.tile(S['room'], int(DUR / 6) + 2)[:N]; fx[:, 0] += room * .05; fx[:, 1] += room * .05

# ---- score: 96 BPM marimba, quiet under the slow motion so the tic-tac carries it
B = 60 / 96
mar, vib = S['marimba'], S['vib']                 # marimba sample is C5, vibraphone F4
def M(t, semis, v=.3, pan=0): add(mus, pitch(mar, semis), t, v, pan)
def V(t, semis, v=.25, pan=0): x = pitch(vib, semis); add(mus, x * np.linspace(1, 0, len(x)) ** .5, t, v, pan)
def bass(t, f, d=B * 1.8, v=.18):
    tt = np.arange(int(d * SR)) / SR; x = (np.sin(2 * np.pi * f * tt) + .35 * np.sin(4 * np.pi * f * tt) + .15 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / .5)
    add(mus, x, t, v, 0)
TITLE = first('title')
fig = [0, 7, 4, 9, 2, 7, 4, 12]
def run(t0, t1, root=0, v=1):
    t = t0
    while t < t1 - .3:
        for i, s in enumerate(fig):
            tt = t + i * B / 2
            if tt < t1 - .3: M(tt, root + (s - 12 if i % 4 == 0 else s - 5), (.12 if i % 2 else .17) * v, -.25 if i % 2 else .25)
        bass(t, 65.41 * 2 ** (root / 12), v=.12 * v); bass(t + 2 * B, 98.0 * 2 ** (root / 12), v=.09 * v)
        t += 4 * B
M(1.2, 0, .25, -.2); V(1.2, 7, .12, .2)
run(first('ratchet'), first('stop') - .1, 0, .75)
M(first('stop'), -12, .3, 0); bass(first('stop'), 65.41, d=1.4, v=.16)
chords = [[0, 4, 7], [-2, 2, 5], [0, 4, 9], [-5, 0, 4], [-2, 2, 7], [0, 4, 7]]
pads = [22.7, 26.0, 29.9, 33.71, 40.4, 44.0]
for t0, ch in zip(pads, chords):
    for j, s in enumerate(ch): V(t0 + j * .06, s - 5 + 12, .09, (-.3, 0, .3)[j])
run(36.4, TITLE + .1, 5, .85)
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
