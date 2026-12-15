# Mix (cartela-hotel): narration (the user's AI Studio file, cut into lines and placed at LINE) + earshot foley on window.EV + a small mallet score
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
def pitch(x, semis):
    r = 2 ** (semis / 12); n = int(len(x) / r)
    return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def bed(x, t0, t1, g, fi=.08, fo=.25, pan=0):   # a looped sound held from t0 to t1 with fades
    n = int((t1 - t0) * SR)
    if n <= 0: return
    y = np.tile(x, n // len(x) + 2)[:n].copy(); a, b = int(fi * SR), int(fo * SR)
    y[:a] *= np.linspace(0, 1, a); y[-b:] *= np.linspace(1, 0, b)
    add(fx, y, t0, g, pan)

# ---- foley: the card, the radio, the lock
rng = np.random.default_rng(5)
def tone(f, d, v=1, a=.004, r=.04, shape='sine'):
    tt = np.arange(int(d * SR)) / SR; x = np.sin(2 * np.pi * f * tt) if shape == 'sine' else np.sign(np.sin(2 * np.pi * f * tt)) * .5
    env = np.minimum(1, tt / a) * np.minimum(1, (d - tt) / r); return x * env * v
def noise(d, lo=200, hi=9000):
    x = rng.standard_normal(int(d * SR)); return lp(hp(x, lo), hi) / 3
def whir(d, f0=180):   # a small geared motor
    tt = np.arange(int(d * SR)) / SR; f = f0 * (1 + .25 * np.minimum(1, tt / .08))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sign(np.sin(ph)) * .4 + .3 * np.sin(3 * ph) + .15 * rng.standard_normal(len(tt))
    return lp(hp(x, 120), 3500) * np.minimum(1, tt / .02) * np.minimum(1, (d - tt) / .05)
tap = lp(pitch(S['plastic'], 3), 6000)
for e in EV:
    ty = e['type']; t = e['t']; pan = e.get('pan', 0)
    if ty == 'tap': add(fx, tap, t, .45, .1); add(fx, S['tick'], t, .2, .1); continue
    if ty == 'beep': add(fx, tone(1568, .09, .3), t, 1, 0); add(fx, tone(2093, .14, .28), t + .11, 1, 0); continue
    if ty == 'motor': add(fx, whir(e.get('d', .35)), t, .22, .05); continue
    if ty == 'clutch': add(fx, S['tickm'], t, .4, 0); continue
    if ty == 'handle': add(fx, S['latch'], t, .45, .1); add(fx, pitch(S['metal'], -3), t + .05, .2, .1); continue
    if ty == 'door': add(fx, lp(pitch(S['lift'], -7), 1800), t, .35, -.1); continue
    if ty == 'shut': add(fx, thump(.18, 70), t, .4, 0); add(fx, S['latch'], t + .02, .5, 0); continue
    if ty == 'xray': add(fx, hp(S['glass'], 1500), t, .22, 0); continue
    if ty == 'rf':   # soft pulsing hum, in time with the drawn rings
        d = e['d']; tt = np.arange(int(d * SR)) / SR
        gate = ((tt % .28) < .12).astype(float); gate = np.convolve(gate, np.ones(240) / 240, 'same')
        x = (np.sin(2 * np.pi * 330 * tt) + .4 * np.sin(2 * np.pi * 990 * tt)) * gate * np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .3)
        add(fx, lp(x, 2500), t, .12, 0); continue
    if ty == 'charge':   # energy filling the antenna: a rising tone
        d = 1.4; tt = np.arange(int(d * SR)) / SR; f = 300 + 900 * (tt / d) ** 1.5
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / .3) * np.minimum(1, (d - tt) / .15); add(fx, x, t, .14, 0); continue
    if ty == 'wake': add(fx, tone(1320, .07, .25), t, 1, 0); add(fx, tone(1760, .09, .22), t + .08, 1, 0); continue
    if ty == 'bit': add(fx, tone(1480 if e['v'] else 990, .06, .16, shape='sq'), t, 1, .15 if e['v'] else -.15); continue
    if ty == 'ok': add(fx, tone(1760, .12, .22), t, 1, 0); add(fx, hp(S['glint'], 3000), t, .12, 0); continue
    if ty == 'row': add(fx, S['tick'], t, .3, 0); continue
    if ty in ('whoosh', 'whooshIn'): add(fx, S['whoosh'], t - .45, .32, pan); continue
    if ty == 'settle': add(fx, pitch(S['thud'], 5), t, .3, 0); continue
    if ty == 'snap': add(fx, S['latch'], t, .5, 0); add(fx, pitch(tap, -6), t + .03, .3, 0); continue
    if ty == 'tick': add(fx, S['tick'], t, .28, pan); continue
    if ty == 'card': add(fx, S['metal'], t, .25, 0); continue
    if ty == 'title': add(fx, S['glint'], t, .25, 0); continue
room = np.tile(S['room'], int(DUR / 6) + 2)[:N]; fx[:, 0] += room * .05; fx[:, 1] += room * .05

# ---- score: 100 BPM, light marimba with a vibraphone bed
B = 60 / 100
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
M(1.3, 0, .25, -.2); V(1.3, 7, .12, .2)
run(6.5, 31.6, 0, .75)
chords = [[0, 4, 7], [-2, 2, 5], [0, 4, 9], [-5, 0, 4]]
for t0, ch in zip([32.4, 34.8, 37.2, 39.6], chords):
    for j, s in enumerate(ch): V(t0 + j * .06, s - 5 + 12, .1, (-.3, 0, .3)[j])
run(42.0, TITLE + .1, 5, .85)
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
