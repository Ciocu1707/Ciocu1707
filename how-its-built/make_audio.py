import numpy as np, wave, sys, json
SR = 48000
T = dict(b1=0.0, b1b=2.4, b2=5.2, b3=7.9, b4=10.7, b5=15.2, b6=19.2, b7=22.1, end=25.0)
N = int(SR * T['end'])
music = np.zeros(N); sfx = np.zeros(N)
rng = np.random.default_rng(3)

def add(buf, t0, sig, g=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N: buf[i:j] += sig[:j - i] * g

def env(n, a=0.005, r=None):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    if r: e *= np.exp(-np.arange(n) / (r * SR))
    return e

def pluck(f, d=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    s = np.sin(2*np.pi*f*t) + 0.35*np.sin(2*np.pi*f*4*t)*np.exp(-t*18) + 0.15*np.sin(2*np.pi*f*2*t)
    return s * env(n, 0.003, 0.18)

def noise_sweep(d, f0, f1, g=1.0):
    n = int(d*SR); x = rng.standard_normal(n)
    # crude band sweep: one-pole low-pass with moving cutoff + high-pass by diff
    fc = np.geomspace(f0, f1, n); a = np.exp(-2*np.pi*fc/SR); y = np.zeros(n); p = 0
    for i in range(n): p = a[i]*p + (1-a[i])*x[i]; y[i] = p
    y = np.diff(np.concatenate([[0], y]))*3 + y*0.6
    e = np.sin(np.linspace(0, np.pi, n))**1.5
    return y * e * g / (np.abs(y).max() + 1e-9)

def tone(f, d, a=0.004, r=0.08, shape='sine'):
    n = int(d*SR); t = np.arange(n)/SR
    s = np.sin(2*np.pi*f*t) if shape == 'sine' else np.sign(np.sin(2*np.pi*f*t))*0.5
    return s * env(n, a, r)

def thud(d=0.35, f=80):
    n = int(d*SR); t = np.arange(n)/SR
    return np.sin(2*np.pi*(f + 90*np.exp(-t*30))*t) * np.exp(-t*12) + rng.standard_normal(n)*np.exp(-t*60)*0.4

def pop(f=600, d=0.18):
    n = int(d*SR); t = np.arange(n)/SR
    return np.sin(2*np.pi*(f*(1+2*np.exp(-t*40)))*t) * np.exp(-t*25)

def chime(f=880, d=1.6):
    n = int(d*SR); t = np.arange(n)/SR
    return sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(2+k))/k for k in (1, 2.01, 3.03, 4.2))

# ---- music bed: marimba plucks, C major pentatonic, 100 bpm ----
beat = 60/100
scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]
pattern = [0, 2, 4, 2, 3, 5, 4, 2, 0, 2, 3, 1, 2, 4, 5, 3]
bass = [130.81, 130.81, 110.0, 98.0]
k = 0; t = 0.0
while t < T['end'] - 0.5:
    add(music, t, pluck(scale[pattern[k % 16]]), 0.22 if k % 2 == 0 else 0.15)
    if k % 4 == 0: add(music, t, pluck(bass[(k//4) % 4], 1.2), 0.3)
    k += 1; t += beat/2
fade = np.ones(N); fo = int(1.0*SR); fade[-fo:] = np.linspace(1, 0, fo); fade[:int(0.3*SR)] = np.linspace(0, 1, int(0.3*SR))
music *= fade

# ---- sfx ----
add(sfx, 0.15, noise_sweep(0.9, 300, 4000), 0.35)              # card swoosh in
add(sfx, 2.0, pop(420), 0.35)                                   # tap bob
add(sfx, T['b1b']+0.3, pop(700), 0.45)                          # thought bubble
add(sfx, T['b2']+0.15, thud(), 0.7)                             # red X stamp
add(sfx, T['b2']+0.2, noise_sweep(0.6, 2000, 400), 0.25)        # x-ray reveal
for i in range(4): add(sfx, T['b3']+i*0.45, pop(500+i*120, 0.15), 0.3)   # antenna loops draw
# field hum
n = int((T['b6']+1.4 - T['b4'])*SR); tt = np.arange(n)/SR
hum = (np.sin(2*np.pi*110*tt) + 0.5*np.sin(2*np.pi*220*tt)) * (0.6+0.4*np.sin(2*np.pi*1.8*tt))
he = np.minimum(1, tt/0.6) * np.minimum(1, (tt[::-1])/0.8)
add(sfx, T['b4'], hum*he, 0.10)
# power-up rise + chip ding
n = int(1.0*SR); tt = np.arange(n)/SR
add(sfx, T['b4']+0.8, np.sin(2*np.pi*np.cumsum(np.linspace(300, 1200, n))/SR)*np.sin(np.linspace(0, np.pi, n)), 0.18)
add(sfx, T['b4']+1.8, chime(1320, 0.8), 0.18)
add(sfx, T['b5']+0.4, pop(900), 0.4)                            # code tag pops out
add(sfx, T['b5']+1.0, noise_sweep(1.3, 500, 6000), 0.3)         # code flies
add(sfx, T['b5']+2.3, thud(0.3, 120), 0.4)                      # lands at bank
add(sfx, T['b6']+0.15, chime(660, 1.0), 0.22)                   # bank check
add(sfx, T['b6']+0.5, noise_sweep(0.9, 5000, 600), 0.25)        # OK flies back
add(sfx, T['b6']+1.0, tone(1900, 0.16, r=0.2), 0.3)             # terminal beep
add(sfx, T['b7'], chime(784, 2.2), 0.3)                         # title
add(sfx, T['b7']+0.2, noise_sweep(1.4, 300, 3500), 0.25)        # card swoosh out

voice = None
if len(sys.argv) > 1:   # optional voice wav: duck music+sfx under it
    import subprocess
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    v = np.frombuffer(raw, np.int16).astype(float)/32768
    voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
    win = int(0.05*SR); e = np.sqrt(np.convolve(voice**2, np.ones(win)/win, 'same'))
    duck = 1 - 0.75*np.clip(e/0.02, 0, 1)
    duck = np.convolve(duck, np.ones(int(0.15*SR))/int(0.15*SR), 'same')
    music *= duck; sfx *= (0.5 + 0.5*duck)
mix = music*0.35*(0.55 if voice is None else 1) + sfx
if voice is not None: mix += voice*1.25
mix /= max(1e-9, np.abs(mix).max()/0.89)
out = (mix*32767).astype(np.int16)
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('ok', len(out)/SR)
