// One timeline for picture, sound and subtitles. Times in seconds, designed on the real narration (audio/lines/NN.wav):
// LINE = where each line starts, LINE_LEN = its spoken length; word times inside a line were read from the speech bursts.
export const DUR = 54.5;
export const LINE = [0.5, 7.5, 13.1, 19.2, 22.8, 27.9, 33.4, 38.4, 43.8, 49.6];
export const LINE_LEN = [6.04, 4.69, 5.24, 2.83, 4.40, 4.67, 4.11, 4.79, 5.04, 2.30];

export const T = {
  press0: 1.3,                            // "Apeși un buton": button 2 goes down
  ex0: 6.5, ex1: 7.6,                     // the remote comes apart in layers
  flip0: 8.3, flip1: 9.4, unflip0: 12.0, unflip1: 12.9,   // the keypad turns over: the pills underneath
  kdown0: 12.9, kdown1: 13.6,             // the keypad comes down over the board
  press1: 15.0, release1: 17.2,           // "Când apeși": the pill touches the pads, the circuit closes
  kup0: 18.3, kup1: 19.1,                 // the keypad goes back up: the chip shows
  chip: 19.4,                             // the chip lights up
  code: 22.9, bits: 25.23,                // the code runs along the trace to the LED; "un șir de unu și de zero"
  led0: 28.4, led1: 32.4,                 // IR pulses from the LED (drawn: the real light is invisible)
  as0: 32.5, as1: 33.4,                   // the remote closes up
  press2: 33.9,                           // pressed again: the eye sees nothing
  cam0: 35.76, cam1: 43.0,                // through a phone camera the LED glows
  press3: 36.0, press4: 39.6,
  tv0: 43.3, tv1: 44.6,                   // camera flies behind the remote, the TV is there
  press5: 44.5, beam0: 44.6, beam1: 48.0,
  read: 46.74, chan: 48.0,                // "citește codul" … the channel changes
  title: 49.6,
};

// labels [t0, t1]
export const LBL = {
  model: [0.3, 6.2],
  wires: [1.7, 6.2],
  keypad: [8.4, 12.2], pill: [9.7, 12.2],
  pads: [15.3, 18.2],
  chip: [19.5, 22.4],
  code: [25.2, 27.5],
  led: [28.4, 32.4],
  eye: [33.5, 35.7], camera: [35.76, 43.0],
  khz: [39.9, 43.1],
  sensor: [44.8, 48.8],
  title: [49.6, 54.5],
};

// subtitles: the narration, numbers as digits; a line in two parts is split by character count
export const CUES = [
  { line: 0, text: 'Apeși un buton și televizorul te ascultă' },
  { line: 0, text: 'din celălalt capăt al camerei. Cum?' },
  { line: 1, text: 'Sub fiecare buton de cauciuc stă o pastilă care conduce curentul.' },
  { line: 2, text: 'Când apeși, pastila atinge două contacte de pe placă' },
  { line: 2, text: 'și închide circuitul.' },
  { line: 3, text: 'Un cip mic află ce buton ai apăsat.' },
  { line: 4, text: 'Și îl transformă într-un cod,' },
  { line: 4, text: 'un șir de unu și de zero.' },
  { line: 5, text: 'În vârf, un LED trimite codul ca impulsuri de lumină infraroșie.' },
  { line: 6, text: 'Ochiul nostru nu o vede.' },
  { line: 6, text: 'Camera telefonului, însă, da.' },
  { line: 7, text: 'La multe telecomenzi,' },
  { line: 7, text: 'lumina pâlpâie de 38.000 de ori pe secundă.' },
  { line: 8, text: 'Senzorul televizorului prinde impulsurile,' },
  { line: 8, text: 'citește codul și schimbă canalul.' },
  { line: 9, text: 'Așa e construită o telecomandă.' },
];
// cue start times from the speech bursts where a line has a clear pause inside it
const FIX = { 'un șir de unu și de zero.': [25.18, 27.4], 'Camera telefonului, însă, da.': [35.71, 37.8], 'lumina pâlpâie de 38.000 de ori pe secundă.': [40.14, 43.4], 'citește codul și schimbă canalul.': [46.69, 49.1], 'din celălalt capăt al camerei. Cum?': [3.4, 6.8] };

// camera keys: [t, azimuth°, elevation°, distance, [x,y,z] target, fov°, shift px]
// The remote lies on the table, buttons up (+y), its LED end toward −z (where the TV stands). az 0 = camera on the +z side.
export const CAM = [
  [0.0, 8, 58, 700, [0, 10, -2], 24, 30],
  [6.2, 22, 50, 680, [0, 12, -2], 24, 30],
  [7.8, 34, 30, 980, [0, 52, -4], 24, 110],
  [9.6, 32, 30, 440, [0, 74, -10], 24, 120],
  [12.4, 26, 30, 470, [0, 72, -10], 24, 120],
  [13.8, 62, 10, 300, [0, 40, -59], 24, 130],
  [17.8, 70, 8, 270, [0, 40, -59], 24, 130],
  [19.4, 48, 26, 300, [0, 38, 36], 24, 120],
  [22.4, 42, 26, 320, [0, 38, 30], 24, 120],
  [23.6, 30, 22, 640, [0, 38, -22], 24, 110],
  [27.4, 36, 20, 620, [0, 38, -30], 24, 110],
  [28.6, 42, 18, 320, [0, 38, -92], 24, 120],
  [32.3, 52, 16, 340, [0, 38, -100], 24, 120],
  [33.6, 158, 22, 400, [0, 12, -88], 24, 40],
  [37.6, 166, 20, 380, [0, 12, -88], 24, 40],
  [43.0, 172, 18, 400, [0, 14, -86], 24, 30],
  [43.9, 100, 30, 520, [0, 40, -150], 28, 10],
  [44.8, 0, 6, 600, [0, 98, -300], 32, 0],
  [48.6, 0, 6, 580, [0, 100, -300], 32, 0],
  [54.5, 0, 9, 700, [0, 104, -320], 32, 0],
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
