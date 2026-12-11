// One timeline for picture, sound and subtitles. Times in seconds, designed on the real narration (audio/lines/NN.wav):
// LINE = where each line starts, LINE_LEN = its spoken length; word times inside a line were read from the speech bursts.
export const DUR = 55.5;
export const LINE = [0.5, 7.6, 13.6, 18.4, 21.6, 28.0, 36.2, 40.1, 45.1, 50.5];
export const LINE_LEN = [5.69, 4.95, 3.94, 2.54, 5.45, 6.83, 2.78, 3.94, 4.43, 2.21];

export const T = {
  open0: 6.0, open1: 7.4,                 // dial, hands and crystal lift away, the case turns to glass
  wind0: 7.7, wind1: 9.6,                 // the crown winds the spring tight
  unwind0: 13.7, unwind1: 17.6,           // the spring lets go a little: the barrel and the train turn
  free0: 17.6, stop: 20.55,               // the escape wheel runs free … the anchor drops in and stops it
  swing0: 22.6,                           // the balance starts to swing (slowed down: one beat every 0.9 s)
  tic: 33.71, tac: 34.61,                 // two beats on the spoken "Tic. Tac."
  fast0: 36.3, fast1: 37.3,               // up to real speed: 8 beats a second
  jewel: 40.3,                            // the jewels light up
  lapse0: 45.0, close0: 45.3, close1: 46.6,   // the dial comes back, the hands run fast
  title: 50.6,
};
export const BEAT = .9;                   // slowed-down beat, aligned so that beats fall on T.tic and T.tac

// labels [t0, t1]
export const LBL = {
  model: [0.3, 6.2],
  battery: [1.2, 5.6],
  spring: [8.9, 12.9], barrel: [11.7, 12.9],
  train: [15.9, 18.3],
  balance: [22.7, 27.4],
  anchor: [29.9, 34.9], escape: [30.5, 34.9],
  beats: [36.4, 39.9],
  jewels: [40.4, 44.4],
  sec: [47.1, 50.2], min: [47.8, 50.2], hour: [48.8, 50.2],
  title: [50.6, 55.5],
};

// subtitles: the narration, numbers as digits; a line in two parts is split by character count
export const CUES = [
  { line: 0, text: 'Ceasul ăsta nu are baterie.' },
  { line: 0, text: 'Și totuși ticăie. Cum?' },
  { line: 1, text: 'Totul pornește de la un arc de oțel,' },
  { line: 1, text: 'strâns spirală într-un butoi.' },
  { line: 2, text: 'Arcul vrea să se desfacă și împinge un șir de roți dințate.' },
  { line: 3, text: 'Dar roțile nu au voie să se învârtă liber.' },
  { line: 4, text: 'Le ține în frâu balansierul,' },
  { line: 4, text: 'o roată care se leagănă înainte și înapoi.' },
  { line: 5, text: 'La fiecare legănare, ancora lasă roțile să înainteze un pas mic.' },
  { line: 5, text: 'Tic. Tac.' },
  { line: 6, text: 'Multe ceasuri bat așa de 8 ori pe secundă.' },
  { line: 7, text: 'Axele se rotesc în rubine sintetice, ca să se frece cât mai puțin.' },
  { line: 8, text: 'Roțile adună bătăile în secunde, minute și ore.' },
  { line: 9, text: 'Așa e construit un ceas mecanic.' },
];
// cue start times fixed by hand where the char-count split would be off (line 5: "Tic. Tac." is spoken at its end)
const FIX = { 'Tic. Tac.': [33.55, 35.1], 'Și totuși ticăie. Cum?': [3.2, 6.5], 'strâns spirală într-un butoi.': [10.2, 12.9], 'o roată care se leagănă înainte și înapoi.': [24.0, 27.3] };

// camera keys: [t, azimuth°, elevation°, distance, [x,y,z] target, fov°, shift px]  (az 0 = front, the dial faces +z)
export const CAM = [
  [0.0, 14, 8, 1180, [0, -10, 0], 24, 0],
  [5.8, 8, 4, 1100, [0, -8, 0], 24, 0],
  [7.4, 12, 10, 800, [-14, 0, -8], 24, 100],
  [12.8, 8, 12, 640, [-24, 10, -8], 24, 120],
  [15.0, 10, 14, 820, [-2, -6, -8], 24, 120],
  [18.2, 12, 12, 700, [12, -22, -8], 24, 130],
  [21.2, 14, 14, 620, [26, -26, -8], 24, 130],
  [27.6, 10, 16, 560, [28, -30, -8], 24, 130],
  [29.0, 8, 14, 420, [26, -34, -8], 24, 130],
  [35.6, 4, 12, 400, [26, -34, -8], 24, 130],
  [36.6, 10, 16, 600, [28, -30, -8], 24, 130],
  [39.9, 16, 22, 860, [4, -8, -8], 24, 120],
  [44.6, 22, 20, 880, [0, -8, -8], 24, 120],
  [46.8, 10, 8, 1150, [0, -20, 0], 24, 40],
  [50.3, 6, 6, 1180, [0, -30, 0], 24, -60],
  [55.5, 2, 6, 1240, [0, -36, 0], 24, -60],
];

export function cueTimes() {
  const out = [];
  for (let i = 0; i < LINE.length; i++) {
    const parts = CUES.filter(c => c.line === i), a = LINE[i], len = LINE_LEN[i];
    const tot = parts.reduce((s, c) => s + c.text.length, 0); let t = a;
    for (const c of parts) { const d = len * c.text.length / tot; out.push({ t0: +(t - .05).toFixed(2), t1: +(t + d + .25).toFixed(2), text: c.text }); t += d; }
  }
  for (const c of out) if (FIX[c.text]) [c.t0, c.t1] = FIX[c.text];
  for (let k = 0; k < out.length - 1; k++) { out[k].t1 = +Math.min(out[k].t1, out[k + 1].t0 - .05).toFixed(2); if (k) out[k].t0 = Math.max(out[k].t0, out[k - 1].t1 + .05); }
  return out;
}
