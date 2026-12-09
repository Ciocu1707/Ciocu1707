// One timeline for picture, sound and subtitles. Times in seconds.
// Designed on a 41 s draft (T0, LBL0, CAM0, in draft time). When the voice arrives, DRAFT anchors map each draft line
// start/end onto the real one and every draft time is warped piecewise-linearly; fixed motion lengths in main.js stay.
const DRAFT = [[0, 0], [.5, .5], [5.5, 7.46], [6.4, 8.36], [9.2, 11.93], [9.7, 12.6], [14.3, 18.21], [14.6, 18.8], [18.0, 23.08], [18.4, 23.7],
  [21.6, 28.03], [22.2, 28.65], [25.8, 32.45], [26.4, 33.05], [29.4, 36.36], [30.4, 37.36], [36.0, 43.21], [36.8, 44.0], [38.6, 45.61], [41, 48.0]];
export const warp = t => { for (let i = 1; i < DRAFT.length; i++) { const [a0, b0] = DRAFT[i - 1], [a1, b1] = DRAFT[i]; if (t <= a1) return +(b0 + (t - a0) * (b1 - b0) / (a1 - a0)).toFixed(3); } return t; };
export const DUR = 48.0;
export const LINE = [0.5, 8.36, 12.6, 18.8, 23.7, 28.65, 33.05, 37.36, 44.0];
// spoken length of each line (audio/lines/NN.wav, without the tail)
export const LINE_LEN = [6.96, 3.57, 5.61, 4.28, 4.33, 3.8, 3.31, 5.85, 1.61];

const T0 = {
  in0: .4, turn0: 2.3, pop0: 2.85, back0: 4.7, out0: 5.4, shut0: 5.95,    // opening: key in, turn, shackle up; back, out, shackle down
  ghost: 6.45,                                                            // body turns to glass, camera to the side
  spread: 9.9, unspread: 13.7,                                            // the pin stacks open up a little
  shear: 15.3, try1: 16.3, try2: 16.9,                                    // no key: the line, two blocked turns
  in1: 18.6,                                                              // the right key, slowly
  line: 22.4, turn1: 24.3, back1: 25.6, out1: 26.1,                       // all gaps on the line, the plug turns
  in2: 26.9, try3: 28.9, try4: 29.45, out2: 30.2,                         // the wrong key: one pin in the way
  shells: 30.6, hero: 30.9, egypt: 31.2, yale: 33.3, heroBack: 36.0,      // history: the key shown flat, with its cuts
  in3: 36.7, turn3: 37.9, pop3: 38.45,                                    // closing: the right key opens the lock
  title: 38.6,
};

// labels [t0, t1]
const LBL0 = {
  model: [0.3, 5.4],
  plug: [7.2, 9.6], pins: [7.7, 9.6],
  keyPins: [10.1, 14.2], drivers: [11.4, 14.2], springs: [12.4, 14.2],
  shear: [15.3, 18.2],
  aligned: [22.4, 24.9],
  wrong: [28.0, 30.2],
  egypt: [31.2, 36.2], yale: [33.3, 36.2], cuts: [34.0, 36.2],
  title: [38.6, 41.0],
};

// subtitles: the narration, numbers as digits; a line in two parts is split by character count
export const CUES = [
  { line: 0, text: 'Cheia intră, se rotește, și lacătul se deschide.' },
  { line: 0, text: 'Dar de ce merge doar cheia ta?' },
  { line: 1, text: 'Înăuntru e un cilindru cu 5 perechi de știfturi.' },
  { line: 2, text: 'Jos, știfturi de lungimi diferite.' },
  { line: 2, text: 'Sus, altele, apăsate de câte un arc.' },
  { line: 3, text: 'Fără cheie, arcurile le împing în jos și cilindrul e blocat.' },
  { line: 4, text: 'Cheia potrivită ridică fiecare pereche exact cât trebuie.' },
  { line: 5, text: 'Toate se opresc pe aceeași linie, iar cilindrul se poate roti.' },
  { line: 6, text: 'Cu o cheie greșită, măcar un știft rămâne în cale.' },
  { line: 7, text: 'Principiul ar putea avea 4.000 de ani.' },
  { line: 7, text: 'Cheia plată cu zimți e din 1861.' },
  { line: 8, text: 'Așa e construit un lacăt.' },
];

// camera keys: [t, azimuth°, elevation°, distance mm, [x,y,z] target, fov°, shift px]  (az 0 = front, 90 = from the right side)
const CAM0 = [
  [0.0, 30, 10, 300, [0, 22, 6], 24, 0],
  [2.6, 24, 8, 275, [0, 23, 6], 24, 0],
  [5.6, 18, 7, 260, [0, 23, 4], 24, 0],
  [6.4, 30, 6, 230, [0, 22, 0], 24, 60],
  [7.6, 88, 4, 185, [0, 15, 0], 24, 180],
  [14.2, 92, 4, 180, [0, 15, 0], 24, 180],
  [18.2, 90, 3, 190, [0, 15, 4], 24, 180],
  [23.8, 90, 3, 185, [0, 15, 2], 24, 180],
  [24.6, 62, 18, 175, [0, 16, 2], 24, 160],
  [26.2, 88, 4, 190, [0, 15, 4], 24, 180],
  [30.0, 92, 4, 185, [0, 15, 4], 24, 180],
  [31.2, 4, 4, 235, [1.5, 92, 20], 24, 0],
  [35.8, -3, 4, 225, [1.5, 92, 20], 24, 0],
  [36.8, 22, 9, 290, [0, 24, 4], 24, -150],
  [41.0, 10, 10, 300, [0, 26, 2], 24, -150],
];

export const T = Object.fromEntries(Object.entries(T0).map(([k, v]) => [k, warp(v)]));
export const LBL = Object.fromEntries(Object.entries(LBL0).map(([k, v]) => [k, v.map(warp)]));
export const CAM = CAM0.map(([t, ...r]) => [warp(t), ...r]);

export function cueTimes() {
  const out = [];
  for (let i = 0; i < LINE.length; i++) {
    const parts = CUES.filter(c => c.line === i), a = LINE[i], len = LINE_LEN[i];
    const tot = parts.reduce((s, c) => s + c.text.length, 0); let t = a;
    for (const c of parts) { const d = len * c.text.length / tot; out.push({ t0: +(t - .05).toFixed(2), t1: +(t + d + .25).toFixed(2), text: c.text }); t += d; }
  }
  for (let k = 0; k < out.length - 1; k++) out[k].t1 = +Math.min(out[k].t1, out[k + 1].t0 - .05).toFixed(2);
  return out;
}
