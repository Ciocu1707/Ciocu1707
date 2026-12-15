// One timeline for picture, sound and subtitles. Times in seconds, designed on the real narration (audio/lines/NN.wav):
// LINE = where each line starts, LINE_LEN = its spoken length; word times inside a line were read from the speech bursts.
export const DUR = 56.0;
export const LINE = [0.5, 7.3, 12.6, 20.4, 24.2, 30.4, 36.7, 40.9, 45.4, 50.1];
export const LINE_LEN = [5.83, 4.40, 7.09, 2.86, 5.24, 5.36, 3.47, 3.58, 3.79, 2.65];

export const T = {
  tap0: 1.6, ok0: 2.2, open0: 2.6, shut0: 6.2,          // the opening: card on the reader, green, the door opens, then shuts
  xray0: 8.0, xray1: 8.9,                               // the card turns see-through: chip and antenna
  near0: 14.6, near1: 16.4,                              // the card goes up to the reader
  waves0: 14.8, waves1: 19.6,                            // "Cititorul din ușă trimite unde radio"
  power: 17.6,                                           // "iar antena prinde energie din ele"
  wake: 20.5, reply0: 21.76, reply1: 23.4,               // the chip wakes up, answers with its code
  away: 30.3,                                            // the card leaves
  ex0: 32.2, ex1: 33.2,                                  // the lock comes apart in layers
  check: 33.5,                                           // "Încuietoarea verifică singură codul"
  motor0: 38.0, motor1: 38.9,                            // "un motoraș eliberează mecanismul"
  as0: 39.9, as1: 40.7, tap1: 40.75, ok1: 40.95,        // back together, the card again, green
  handle1: 42.44, open1: 43.0,                           // "iar clanța trage limba ușii"
  log: 46.0,
  title: 50.1,
};

// labels [t0, t1]
export const LBL = {
  model: [0.3, 6.2],
  keys: [1.7, 6.3],
  chip: [8.7, 12.0], antenna: [9.6, 12.0],
  battery: [12.7, 16.6],
  reader: [14.9, 19.6],
  room: [25.3, 29.8],
  wires: [30.5, 33.1],
  mcu: [33.6, 36.3],
  motor: [37.2, 40.0],
  latch: [42.5, 45.0],
  log: [46.0, 49.6],
  title: [50.1, 56.0],
};

// subtitles: the narration; a line in two parts is split by character count
export const CUES = [
  { line: 0, text: 'Apropii o bucată de plastic de ușă și ea se deschide.' },
  { line: 0, text: 'Fără cheie. Cum?' },
  { line: 1, text: 'În cartelă stau ascunse un cip minuscul și o antenă subțire.' },
  { line: 2, text: 'Cartela nu are baterie.' },
  { line: 2, text: 'Cititorul din ușă trimite unde radio,' },
  { line: 2, text: 'iar antena prinde energie din ele.' },
  { line: 3, text: 'Cipul se trezește și răspunde cu codul lui.' },
  { line: 4, text: 'La recepție, cartela a primit codul camerei tale' },
  { line: 4, text: 'și până când are voie să deschidă.' },
  { line: 5, text: 'Ușa nu e legată cu fire de recepție.' },
  { line: 5, text: 'Încuietoarea verifică singură codul.' },
  { line: 6, text: 'Dacă se potrivește, un motoraș eliberează mecanismul.' },
  { line: 7, text: 'Lumina se face verde, iar clanța trage limba ușii.' },
  { line: 8, text: 'Multe încuietori țin minte fiecare cartelă care le-a deschis.' },
  { line: 9, text: 'Așa e construită o încuietoare cu cartelă.' },
];
// cue start times from the speech bursts where a line has a clear pause inside it
const FIX = { 'Fără cheie. Cum?': [4.65, 6.6], 'Cititorul din ușă trimite unde radio,': [14.76, 17.5], 'iar antena prinde energie din ele.': [17.58, 20.0], 'Încuietoarea verifică singură codul.': [33.43, 36.0] };

// camera keys: [t, azimuth°, elevation°, distance, [x,y,z] target, fov°, shift px]
// The door faces +z (az 0 = straight on); the lock is near the door's right edge (x ≈ 170), the edge with the latch at x = 250.
export const CAM = [
  [0.0, 22, 4, 1500, [70, 10, 0], 24, 0],
  [6.0, 28, 4, 1420, [80, 10, 0], 24, 0],
  [7.6, 4, 2, 640, [170, 85, 250], 24, 110],
  [11.8, -4, 2, 600, [170, 85, 255], 24, 110],
  [13.4, 50, 8, 760, [170, 85, 120], 24, 110],
  [17.2, 62, 8, 560, [170, 85, 60], 24, 120],
  [20.2, 66, 10, 520, [170, 85, 50], 24, 120],
  [23.4, 58, 10, 560, [170, 85, 50], 24, 120],
  [24.6, 18, 6, 640, [170, 80, 60], 24, 110],
  [29.6, 10, 6, 660, [170, 80, 60], 24, 110],
  [31.6, 34, 6, 1500, [90, 10, 0], 24, 40],
  [33.4, 50, 10, 1250, [150, -10, 95], 24, 0],
  [36.4, 48, 10, 1200, [150, -10, 95], 24, 0],
  [37.4, 40, 14, 380, [166, -40, 62], 24, 120],
  [39.6, 46, 14, 400, [166, -40, 62], 24, 120],
  [41.0, 34, 3, 1350, [130, -10, 0], 24, 40],
  [45.0, 26, 4, 1300, [120, 0, 0], 24, 40],
  [49.6, 20, 4, 1350, [110, 0, 0], 24, 40],
  [56.0, 14, 4, 1650, [70, 30, 0], 24, 0],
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
