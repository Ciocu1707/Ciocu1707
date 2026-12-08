// One timeline for picture, sound and subtitles. Times in seconds.
// The narration is cut into its 9 lines (audio/voice.wav, silence-detected) and each line is placed at LINE[i]:
// the picture sets the pace, the voice follows it. LINE is provisional until the user's WAV arrives.
export const DUR = 41.0;
export const LINE = [0.55, 5.3, 8.9, 14.6, 17.9, 21.2, 27.9, 33.5, 36.6];

export const T = {
  strike0: .3, press0: .38, ignite0: .5, release0: 4.1,      // opening: a real strike in macro, flame
  explode: 4.7,                                              // hood, wheel, nozzle, lever, flint, spring leave (staggered)
  tank: 10.2,                                                // camera down to the reservoir, body turns to glass
  collapse: 13.9,                                            // inner parts come back, shells stay ghosts
  pushArrow: 15.2,                                           // spring pushes the flint into the wheel
  strike: 18.55, renamed: 19.5,                              // "cremene" struck through → ferrocerium
  slowRoll: 21.5, slowEnd: 26.6,                             // the wheel turns slowly, sparks in slow motion
  press: 28.7, gasOn: 29.0,                                  // lever down, valve opens, gas out of the nozzle
  hush: 32.3, strike1: 33.0, ignite1: 33.13,                 // near-silence, then the real-speed strike and flame
  shellsIn: 35.4,
  title: 37.1,
};

// labels [t0, t1]
export const LBL = {
  model: [0.3, 4.4],
  column: [5.7, 10.4],
  butane: [10.9, 14.3], boil: [11.9, 14.3],
  spring: [15.0, 17.6], flint: [15.4, 20.9], wheel: [15.8, 17.6],
  ferro: [19.5, 21.1],
  sparks: [24.4, 27.6],
  lever: [28.9, 32.4], valve: [29.7, 32.4], nozzle: [30.5, 32.4],
  flame: [34.6, 36.4],
  title: [37.1, 41.0],
};

// subtitles: the narration, numbers written as digits (retimed to LINE once the voice is in)
export const CUES = [
  { line: 0, text: 'Un deget, o rotiță, și apare focul. Cum?' },
  { line: 1, text: 'O brichetă are doar câteva piese.' },
  { line: 2, text: 'Jos, butan. Fierbe la 0 °C,', part: 0 },
  { line: 2, text: 'dar aici stă lichid, sub presiune.', part: 1 },
  { line: 3, text: 'Un arc împinge cremenea în rotița de oțel.' },
  { line: 4, text: 'Doar că nu e cremene. E ferroceriu.' },
  { line: 5, text: 'Rotița rupe din el bucăți mici, care ard:', part: 0 },
  { line: 5, text: 'scântei de până la 3.300 de grade.', part: 1 },
  { line: 6, text: 'În aceeași clipă, pârghia deschide supapa,', part: 0 },
  { line: 6, text: 'iar gazul iese prin duză.', part: 1 },
  { line: 7, text: 'Scânteia întâlnește gazul. Flacără.' },
  { line: 8, text: 'Așa e construit focul din buzunar.' },
];
// filled by build (voice lengths): [start, end] of each line; provisional estimates until then
export const LINE_LEN = [3.4, 2.4, 5.0, 2.8, 2.8, 6.0, 4.3, 2.6, 2.4];

// camera keys: [t, azimuth°, elevation°, distance mm, [x,y,z] target, fov°, shift px]
export const CAM = [
  [0.0, 14, 8, 165, [0, 70, 0], 24, 0],
  [3.6, 20, 9, 175, [0, 69, 0], 24, 0],
  [4.7, 24, 10, 300, [0, 50, 0], 24, 80],
  [6.0, 30, 11, 420, [0, 38, 0], 24, 160],
  [9.6, 38, 10, 410, [0, 38, 0], 24, 160],
  [11.0, 30, 16, 210, [0, 23, 0], 24, 150],
  [13.5, 22, 15, 200, [0, 23, 0], 24, 150],
  [14.6, 16, 6, 140, [-5, 54, 0], 24, 150],
  [17.5, 10, 6, 130, [-5, 55, 0], 24, 150],
  [18.4, 8, 4, 82, [-7, 59.5, 0], 24, 120],
  [20.9, 4, 4, 78, [-7, 59.5, 0], 24, 120],
  [21.7, 0, 6, 110, [-2, 66, 0], 24, 60],
  [26.6, -6, 8, 114, [-1, 67, 0], 24, 60],
  [27.8, -10, 12, 130, [1, 62, 0], 24, 150],
  [32.2, -14, 12, 124, [1, 63, 0], 24, 150],
  [33.0, -16, 9, 150, [0, 70, 0], 24, 0],
  [36.2, -24, 10, 165, [0, 70, 0], 24, 0],
  [37.4, -30, 12, 300, [0, 42, 0], 24, 0],
  [41.0, -40, 13, 290, [0, 40, 0], 24, 0],
];

// subtitle intervals from LINE / LINE_LEN; a line in two parts is split by character count
export function cueTimes() {
  const out = [];
  for (let i = 0; i < LINE.length; i++) {
    const parts = CUES.filter(c => c.line === i), a = LINE[i], len = LINE_LEN[i];
    const tot = parts.reduce((s, c) => s + c.text.length, 0); let t = a;
    for (const c of parts) { const d = len * c.text.length / tot; out.push({ t0: +(t - .05).toFixed(2), t1: +(t + d + .25).toFixed(2), text: c.text }); t += d; }
  }
  for (let k = 0; k < out.length - 1; k++) out[k].t1 = Math.min(out[k].t1, out[k + 1].t0 - .05);
  return out;
}
